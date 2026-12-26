export interface Env {
  UPSTREAM_LLM_URL: string;
  UPSTREAM_ASR_URL: string;
  UPSTREAM_LLM_KEY: string;
  UPSTREAM_ASR_KEY?: string;
  FAST_MODEL: string;
  SLOW_MODEL: string;
  ASR_MODEL: string;
  INVITE_CODES: string;
  MAX_TOKENS_CAP?: string;
  RATE_LIMIT_PER_MIN?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

// Edge-isolate 轻量滑动窗口防刷限流（单节点保护）
const rateBuckets = new Map<string, { count: number; windowStart: number }>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
}

function normalizeUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

function extractBearer(request: Request): string {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return '';
  return auth.slice(7).trim();
}

function parseInviteCodes(raw: string | undefined): Set<string> {
  return new Set(
    (raw || '')
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean)
  );
}

function validateInviteCode(request: Request, env: Env): { ok: boolean; code: string } {
  const provided = extractBearer(request).toUpperCase();
  if (!provided) return { ok: false, code: '' };
  const allowed = parseInviteCodes(env.INVITE_CODES);
  if (allowed.size === 0) return { ok: false, code: '' };
  return { ok: allowed.has(provided), code: provided };
}

function checkRateLimit(code: string, limitPerMin: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(code);
  if (!bucket || now - bucket.windowStart > 60_000) {
    rateBuckets.set(code, { count: 1, windowStart: now });
    return true;
  }
  if (bucket.count >= limitPerMin) {
    return false;
  }
  bucket.count += 1;
  return true;
}

async function handleChatProxy(request: Request, env: Env): Promise<Response> {
  if (!env.UPSTREAM_LLM_KEY) {
    return jsonResponse({ error: 'Gateway upstream LLM key not configured' }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  // 服务端强制模型路由，防止客户端任意指定昂贵模型刷爆账单
  const requestedModel = String(body.model || 'fast').toLowerCase();
  const resolvedModel =
    requestedModel === 'slow' || requestedModel.includes('refine')
      ? env.SLOW_MODEL
      : env.FAST_MODEL;

  const maxTokensCap = Math.max(256, Number(env.MAX_TOKENS_CAP || 1800));
  const requestedMaxTokens = Number(body.max_tokens || 600);
  const safeMaxTokens = Math.min(maxTokensCap, Math.max(16, requestedMaxTokens));

  const upstreamPayload: Record<string, unknown> = {
    model: resolvedModel,
    messages: body.messages,
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.15,
    max_tokens: safeMaxTokens,
    stream: Boolean(body.stream)
  };

  if (body.response_format) {
    upstreamPayload.response_format = body.response_format;
  }

  const upstreamUrl = `${normalizeUrl(env.UPSTREAM_LLM_URL)}/chat/completions`;

  // 针对 Google Gemini 2.5 思考模型，在实时翻译场景关闭/降低思考预算以实现 200ms 极速出字且避免 JSON 截断
  if (upstreamUrl.includes('generativelanguage.googleapis.com')) {
    upstreamPayload.reasoning_effort = requestedModel === 'slow' ? 'low' : 'none';
  }

  let upstreamRes: Response | null = null;
  const serializedBody = JSON.stringify(upstreamPayload);
  for (let attempt = 0; attempt < 3; attempt++) {
    upstreamRes = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.UPSTREAM_LLM_KEY.trim()}`
      },
      body: serializedBody
    });
    if (upstreamRes.status !== 503 && upstreamRes.status !== 429) break;
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
    }
  }
  if (!upstreamRes) {
    return jsonResponse({ error: 'Upstream fetch failed' }, 502);
  }

  // 透传 SSE 流式响应或 JSON 响应，零缓冲延迟
  const outHeaders = new Headers(CORS_HEADERS);
  const ct = upstreamRes.headers.get('Content-Type');
  if (ct) outHeaders.set('Content-Type', ct);

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: outHeaders
  });
}

async function handleAsrProxy(request: Request, env: Env): Promise<Response> {
  const asrKey = (env.UPSTREAM_ASR_KEY || env.UPSTREAM_LLM_KEY || '').trim();
  if (!asrKey) {
    return jsonResponse({ error: 'Gateway upstream ASR key not configured' }, 503);
  }

  const incomingForm = await request.formData();
  const file = incomingForm.get('file');
  if (!file || typeof file === 'string') {
    return jsonResponse({ error: 'Missing audio file field' }, 400);
  }

  // 防恶意大文件上传（单条实时切片正常 < 400KB，上限放宽至 10MB）
  const audioFile = file as unknown as Blob;
  if (audioFile.size > 10 * 1024 * 1024) {
    return jsonResponse({ error: 'Audio chunk exceeds 10MB limit' }, 413);
  }

  const upstreamForm = new FormData();
  upstreamForm.append('file', audioFile, 'chunk.wav');
  upstreamForm.append('model', env.ASR_MODEL);

  const language = incomingForm.get('language');
  if (typeof language === 'string' && language && language !== 'auto') {
    upstreamForm.append('language', language);
  }
  const prompt = incomingForm.get('prompt');
  if (typeof prompt === 'string' && prompt.trim()) {
    upstreamForm.append('prompt', prompt.slice(0, 800));
  }

  const upstreamUrl = `${normalizeUrl(env.UPSTREAM_ASR_URL)}/audio/transcriptions`;
  const upstreamRes = await fetch(upstreamUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${asrKey}`
    },
    body: upstreamForm
  });

  const outHeaders = new Headers(CORS_HEADERS);
  outHeaders.set('Content-Type', upstreamRes.headers.get('Content-Type') || 'application/json');

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: outHeaders
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (pathname === '/' || pathname === '/health') {
      return jsonResponse({
        ok: true,
        service: 'scholarflow-gateway',
        version: '0.1.0'
      });
    }

    const auth = validateInviteCode(request, env);
    if (!auth.ok) {
      return jsonResponse(
        { ok: false, error: '邀请码无效或已停用，请联系管理员获取有效内测码。' },
        401
      );
    }

    const limitPerMin = Math.max(10, Number(env.RATE_LIMIT_PER_MIN || 60));
    if (!checkRateLimit(auth.code, limitPerMin)) {
      return jsonResponse(
        { ok: false, error: '请求过于频繁，请稍后几秒再试。' },
        429
      );
    }

    if (pathname === '/v1/auth/verify' && request.method === 'POST') {
      return jsonResponse({
        ok: true,
        tier: 'beta',
        code: auth.code,
        fastModel: env.FAST_MODEL,
        slowModel: env.SLOW_MODEL,
        asrModel: env.ASR_MODEL
      });
    }

    if (pathname === '/v1/chat/completions' && request.method === 'POST') {
      return handleChatProxy(request, env);
    }

    if (pathname === '/v1/audio/transcriptions' && request.method === 'POST') {
      return handleAsrProxy(request, env);
    }

    return jsonResponse({ error: 'Not Found' }, 404);
  }
};
