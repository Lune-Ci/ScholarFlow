import type {
  ApiConfig,
  AsrProviderPreset,
  LlmProviderPreset
} from '../types/academic';

export const LLM_PRESETS: Record<
  LlmProviderPreset,
  {
    label: string;
    baseUrl: string;
    fastModel: string;
    slowModel: string;
    priceNote: string;
  }
> = {
  gemini: {
    label: 'Google Gemini（AI Studio 免费层 · 法语/多语种极强）',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    fastModel: 'gemini-3.5-flash-lite',
    slowModel: 'gemini-3.5-flash-lite',
    priceNote: '用 Google 账号免费领取 Key，法语与欧洲小语种精译极强且响应飞快'
  },
  ollama: {
    label: '本机 Ollama（Apple Silicon 永久 ¥0 免费）',
    baseUrl: 'http://127.0.0.1:11434/v1',
    fastModel: 'qwen2.5:7b',
    slowModel: 'qwen2.5:7b',
    priceNote: '运行在你本机 18GB Apple Silicon 统一内存上，永久免费且断网可用'
  },
  deepseek: {
    label: 'DeepSeek 官方（高性价比首选）',
    baseUrl: 'https://api.deepseek.com/v1',
    fastModel: 'deepseek-chat',
    slowModel: 'deepseek-chat',
    priceNote: '中英学术翻译极强，每小时成本约 ¥0.15~¥0.30'
  },
  siliconflow: {
    label: '硅基流动 SiliconFlow（国内直连低延迟）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    fastModel: 'Qwen/Qwen2.5-7B-Instruct',
    slowModel: 'deepseek-ai/DeepSeek-V3',
    priceNote: '快轨 7B 免费 + 慢轨 DeepSeek-V3 精译，国内免代理'
  },
  openai: {
    label: 'OpenAI 官方',
    baseUrl: 'https://api.openai.com/v1',
    fastModel: 'gpt-4o-mini',
    slowModel: 'gpt-4o',
    priceNote: '多语种均衡，适合英/日/欧小语种学术课堂'
  },
  openrouter: {
    label: 'OpenRouter（聚合全球模型）',
    baseUrl: 'https://openrouter.ai/api/v1',
    fastModel: 'google/gemini-2.0-flash-001',
    slowModel: 'anthropic/claude-3.5-sonnet',
    priceNote: '一个 Key 路由 Gemini Flash 快轨 + Claude 精译慢轨'
  },
  custom: {
    label: '自定义 OpenAI 兼容端点',
    baseUrl: 'http://127.0.0.1:11434/v1',
    fastModel: 'qwen2.5:7b',
    slowModel: 'qwen2.5:7b',
    priceNote: '可对接火山引擎、Gemini 兼容接口或自建 vLLM/MLX'
  }
};

export const ASR_PRESETS: Record<
  AsrProviderPreset,
  {
    label: string;
    baseUrl: string;
    model: string;
    priceNote: string;
  }
> = {
  local_whisper: {
    label: '本机 Whisper Metal GPU（永久 ¥0 免费离线）',
    baseUrl: 'http://127.0.0.1:8178/inference',
    model: 'ggml-large-v3-turbo-q5_0',
    priceNote: '原生 C++ Apple Metal GPU 加速，支持热词注入与强口音识别，永久免费'
  },
  groq: {
    label: 'Groq Whisper-v3-Turbo（海外极速首选）',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'whisper-large-v3-turbo',
    priceNote: '200x 实时速率，200ms 出字，支持热词 Prompt，每日免费额度'
  },
  siliconflow: {
    label: '硅基流动 SenseVoiceSmall（国内直连免费）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'FunAudioLLM/SenseVoiceSmall',
    priceNote: '中英混合与亚洲口音极佳，国内直连无须代理'
  },
  openai: {
    label: 'OpenAI Whisper / GPT-4o Transcribe',
    baseUrl: 'https://api.openai.com/v1',
    model: 'whisper-1',
    priceNote: '抗重口音与长学术名词稳定可靠'
  },
  custom: {
    label: '自定义 OpenAI Audio 兼容端点',
    baseUrl: 'http://127.0.0.1:8000/v1',
    model: 'whisper-large-v3-turbo',
    priceNote: '可对接自建 Faster-Whisper / MLX-Whisper 本地服务'
  }
};

const DEFAULT_GATEWAY_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GATEWAY_URL) ||
  '';

export const DEFAULT_API_CONFIG: ApiConfig = {
  engineMode: DEFAULT_GATEWAY_URL ? 'gateway' : 'hybrid',
  gatewayUrl: DEFAULT_GATEWAY_URL,
  inviteCode: '',
  llmPreset: 'siliconflow',
  llmBaseUrl: LLM_PRESETS.siliconflow.baseUrl,
  llmApiKey: '',
  fastModel: LLM_PRESETS.siliconflow.fastModel,
  slowModel: LLM_PRESETS.siliconflow.slowModel,
  asrPreset: 'local_whisper',
  asrBaseUrl: ASR_PRESETS.local_whisper.baseUrl,
  asrApiKey: '',
  asrModel: ASR_PRESETS.local_whisper.model,
  sourceLang: 'fr',
  targetLang: 'zh-CN',
  tone: 'academic'
};

export function isLocalLlmConfig(config: ApiConfig): boolean {
  return (
    config.engineMode === 'local' ||
    (config.engineMode !== 'gateway' &&
      (config.llmPreset === 'ollama' ||
        config.llmBaseUrl.includes('127.0.0.1') ||
        config.llmBaseUrl.includes('localhost')))
  );
}

export function isLocalAsrConfig(config: ApiConfig): boolean {
  return (
    config.engineMode === 'hybrid' ||
    config.engineMode === 'local' ||
    (config.engineMode !== 'gateway' && config.asrPreset === 'local_whisper')
  );
}

export function isLlmReady(config: ApiConfig): boolean {
  if (config.engineMode === 'gateway') {
    return Boolean(config.gatewayUrl.trim() && config.inviteCode.trim());
  }
  return isLocalLlmConfig(config) || Boolean(config.llmApiKey.trim());
}

export function resolveEffectiveLlm(config: ApiConfig): {
  baseUrl: string;
  apiKey: string;
  fastModel: string;
  slowModel: string;
} {
  if (config.engineMode === 'gateway') {
    const base = normalizeBaseUrl(config.gatewayUrl);
    return {
      baseUrl: base.endsWith('/v1') ? base : `${base}/v1`,
      apiKey: config.inviteCode.trim(),
      fastModel: 'fast',
      slowModel: 'slow'
    };
  }
  return {
    baseUrl: config.llmBaseUrl,
    apiKey: config.llmApiKey,
    fastModel: config.fastModel,
    slowModel: config.slowModel
  };
}

export async function verifyInvitePass(
  gatewayUrl: string,
  inviteCode: string
): Promise<{ ok: boolean; message: string; tier?: string }> {
  const cleanUrl = normalizeBaseUrl(gatewayUrl).replace(/\/v1$/, '');
  const cleanCode = inviteCode.trim();
  if (!cleanUrl) {
    return { ok: false, message: '请先填写中转网关地址（如 https://xxx.workers.dev）' };
  }
  if (!cleanCode) {
    return { ok: false, message: '请输入内测邀请码' };
  }
  const start = performance.now();
  try {
    const res = await fetch(`${cleanUrl}/v1/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleanCode}`
      }
    });
    const ms = Math.round(performance.now() - start);
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      tier?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, message: data.error || `验证失败 (HTTP ${res.status})` };
    }
    return {
      ok: true,
      tier: data.tier || 'beta',
      message: `通行证已激活！云端网关连接正常 (${ms}ms)`
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : '无法连接到网关地址' };
  }
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function buildAuthHeaders(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  const key = apiKey.trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export async function streamChatCompletion(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  onToken: (accumulated: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const endpoint = `${normalizeBaseUrl(params.baseUrl)}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: buildAuthHeaders(params.apiKey),
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      temperature: params.temperature ?? 0.2,
      max_tokens: params.maxTokens ?? 400,
      stream: true
    }),
    signal: params.signal
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`LLM 请求失败 (${res.status}): ${errBody.slice(0, 220)}`);
  }

  if (!res.body) {
    throw new Error('响应不支持流式读取');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') continue;

      try {
        const parsed = JSON.parse(payload);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta.length > 0) {
          accumulated += delta;
          params.onToken(accumulated);
        }
      } catch {
        // 忽略不完整的 SSE 分片
      }
    }
  }

  return accumulated.trim();
}

export async function chatJson<T>(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<T> {
  const endpoint = `${normalizeBaseUrl(params.baseUrl)}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: buildAuthHeaders(params.apiKey),
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      temperature: params.temperature ?? 0.15,
      max_tokens: params.maxTokens ?? 1200,
      response_format: { type: 'json_object' }
    })
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`LLM JSON 请求失败 (${res.status}): ${errBody.slice(0, 220)}`);
  }

  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? '{}';
  const cleaned = content
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  return JSON.parse(jsonSlice) as T;
}

export async function transcribeAudioChunk(params: {
  config: ApiConfig;
  wavBlob: Blob;
  hotwordPrompt: string;
  preferLocalWhisper?: boolean;
}): Promise<string> {
  const { config, wavBlob, hotwordPrompt, preferLocalWhisper } = params;

  // 1) 本机零成本 whisper-server (Apple Metal GPU，端云混动 / 本地离线 / 网关+本地协同)
  if (isLocalAsrConfig(config) || preferLocalWhisper) {
    const base =
      config.engineMode === 'gateway'
        ? ASR_PRESETS.local_whisper.baseUrl
        : config.asrBaseUrl;
    const endpoint = base.includes('/inference')
      ? base.trim()
      : `${normalizeBaseUrl(base)}/inference`;

    const form = new FormData();
    form.append('file', wavBlob, 'chunk.wav');
    form.append('response_format', 'json');
    form.append('temperature', '0.0');
    if (config.sourceLang && config.sourceLang !== 'auto') {
      form.append('language', config.sourceLang.split('-')[0]);
    }
    if (hotwordPrompt.trim()) {
      form.append('prompt', hotwordPrompt.slice(0, 600));
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      body: form
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`本机 Whisper 识别失败 (${res.status}): ${errBody.slice(0, 180)}`);
    }

    const data = await res.json();
    const raw: string = (data?.text ?? '').trim();
    // 过滤 Whisper 在极低噪音下偶发的空白占位标签
    return raw.replace(/\[(?:BLANK_AUDIO|MUSIC|SILENCE|APPLAUSE)\]/gi, '').trim();
  }

  // 2) 云端网关或 OpenAI 兼容语音识别端点
  const isGateway = config.engineMode === 'gateway';
  const asrBase = isGateway
    ? `${normalizeBaseUrl(config.gatewayUrl).replace(/\/v1$/, '')}/v1`
    : normalizeBaseUrl(config.asrBaseUrl);
  const asrKey = isGateway ? config.inviteCode.trim() : config.asrApiKey.trim();

  const endpoint = `${asrBase}/audio/transcriptions`;
  const form = new FormData();
  form.append('file', wavBlob, 'chunk.wav');
  form.append('model', isGateway ? 'asr' : config.asrModel);
  if (config.sourceLang && config.sourceLang !== 'auto') {
    form.append('language', config.sourceLang.split('-')[0]);
  }
  if (hotwordPrompt.trim()) {
    form.append('prompt', hotwordPrompt.slice(0, 800));
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${asrKey}`
    },
    body: form
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`ASR 语音识别失败 (${res.status}): ${errBody.slice(0, 220)}`);
  }

  const data = await res.json();
  return (data?.text ?? '').trim();
}

export async function testLlmConnection(config: ApiConfig): Promise<{ ok: boolean; message: string }> {
  if (config.engineMode === 'gateway') {
    return verifyInvitePass(config.gatewayUrl, config.inviteCode);
  }
  if (!isLlmReady(config)) {
    return { ok: false, message: '请先填写 API Key 或切换为「内测邀请码模式」' };
  }
  const eff = resolveEffectiveLlm(config);
  const start = performance.now();
  try {
    const res = await fetch(`${normalizeBaseUrl(eff.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: buildAuthHeaders(eff.apiKey || 'ollama'),
      body: JSON.stringify({
        model: eff.fastModel,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        max_tokens: 8
      })
    });
    const ms = Math.round(performance.now() - start);
    if (!res.ok) {
      const err = await res.text().catch(() => '');
      return { ok: false, message: `HTTP ${res.status}: ${err.slice(0, 140)}` };
    }
    return {
      ok: true,
      message: `${isLocalLlmConfig(config) ? '本机引擎' : '云端引擎'}连接成功！响应 ${ms}ms (${eff.fastModel})`
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : '网络请求异常' };
  }
}
