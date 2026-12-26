import { ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface LocalEngineStatus {
  whisperBinaryFound: boolean;
  whisperModelReady: boolean;
  whisperServerRunning: boolean;
  whisperUrl: string;
  whisperModelPath: string;
  ollamaBinaryFound: boolean;
  ollamaRunning: boolean;
  ollamaModels: string[];
  ollamaUrl: string;
}

const WHISPER_PORT = 8178;
const WHISPER_URL = `http://127.0.0.1:${WHISPER_PORT}`;
const OLLAMA_URL = 'http://127.0.0.1:11434';

const MODEL_DIR = path.join(os.homedir(), '.scholarflow', 'models');
const PREFERRED_MODELS = [
  'ggml-large-v3-turbo-q5_0.bin',
  'ggml-large-v3-turbo.bin',
  'ggml-small.bin',
  'ggml-base.bin',
  'ggml-base.en.bin'
];

function findBinary(names: string[]): string | null {
  const dirs = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'];
  for (const dir of dirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function findWhisperModel(): string | null {
  if (!fs.existsSync(MODEL_DIR)) return null;
  for (const file of PREFERRED_MODELS) {
    const full = path.join(MODEL_DIR, file);
    if (fs.existsSync(full) && fs.statSync(full).size > 10_000_000) {
      return full;
    }
  }
  const anyBin = fs
    .readdirSync(MODEL_DIR)
    .find((f) => f.endsWith('.bin') && fs.statSync(path.join(MODEL_DIR, f)).size > 10_000_000);
  return anyBin ? path.join(MODEL_DIR, anyBin) : null;
}

async function pingUrl(url: string, timeoutMs = 1200): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

async function listOllamaModels(): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    return (data.models ?? []).map((m) => m.name);
  } catch {
    return [];
  }
}

export class LocalEngineManager {
  private whisperProc: ChildProcess | null = null;
  private ollamaProc: ChildProcess | null = null;
  private startingPromise: Promise<LocalEngineStatus> | null = null;

  async getStatus(): Promise<LocalEngineStatus> {
    const whisperBin = findBinary(['whisper-server']);
    const ollamaBin = findBinary(['ollama']);
    const modelPath = findWhisperModel();

    const [whisperRunning, ollamaRunning] = await Promise.all([
      pingUrl(`${WHISPER_URL}/`),
      pingUrl(`${OLLAMA_URL}/api/tags`)
    ]);

    const ollamaModels = ollamaRunning ? await listOllamaModels() : [];

    return {
      whisperBinaryFound: Boolean(whisperBin),
      whisperModelReady: Boolean(modelPath),
      whisperServerRunning: whisperRunning,
      whisperUrl: `${WHISPER_URL}/inference`,
      whisperModelPath: modelPath || path.join(MODEL_DIR, PREFERRED_MODELS[0]),
      ollamaBinaryFound: Boolean(ollamaBin),
      ollamaRunning,
      ollamaModels,
      ollamaUrl: `${OLLAMA_URL}/v1`
    };
  }

  async ensureStarted(): Promise<LocalEngineStatus> {
    if (this.startingPromise) {
      return this.startingPromise;
    }
    this.startingPromise = this.startInternal().finally(() => {
      this.startingPromise = null;
    });
    return this.startingPromise;
  }

  private async startInternal(): Promise<LocalEngineStatus> {
    const status = await this.getStatus();

    // 1. 启动本地 whisper-server（单例保护，561MB Apple Metal 零成本高精度 ASR）
    if (
      !status.whisperServerRunning &&
      !this.whisperProc &&
      status.whisperBinaryFound &&
      status.whisperModelReady
    ) {
      const whisperBin = findBinary(['whisper-server'])!;
      this.whisperProc = spawn(
        whisperBin,
        [
          '-m',
          status.whisperModelPath,
          '--host',
          '127.0.0.1',
          '--port',
          String(WHISPER_PORT),
          '-t',
          '6'
        ],
        {
          stdio: 'ignore',
          detached: false
        }
      );

      this.whisperProc.on('exit', () => {
        this.whisperProc = null;
      });
    }

    // 等待本机 Whisper 端口就绪（最多 4 秒；不再主动拉起占内存的本地 Ollama）
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const latest = await this.getStatus();
      if (!latest.whisperModelReady || latest.whisperServerRunning) return latest;
    }

    return this.getStatus();
  }

  shutdown() {
    if (this.whisperProc) {
      try {
        this.whisperProc.kill('SIGTERM');
      } catch {
        // ignore
      }
      this.whisperProc = null;
    }
  }
}
