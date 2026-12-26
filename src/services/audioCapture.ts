import type { AudioSourceMode } from '../types/academic';

export interface AudioChunkPayload {
  wavBlob: Blob;
  speaker: 'Professor' | 'You';
  durationMs: number;
}

export interface AudioEngineCallbacks {
  onLevel: (level: number) => void;
  onSpeechState: (isSpeaking: boolean) => void;
  onChunkReady: (chunk: AudioChunkPayload) => void;
  onError: (message: string) => void;
}

function downsampleTo16k(buffer: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return buffer;
  const ratio = inputSampleRate / 16000;
  const outLength = Math.floor(buffer.length / ratio);
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), buffer.length);
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += buffer[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : 0;
  }
  return result;
}

function encodeWav16k(chunks: Float32Array[], inputSampleRate: number): Blob {
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const samples = downsampleTo16k(merged, inputSampleRate);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, 16000, true);
  view.setUint32(28, 16000 * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let dataOffset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(dataOffset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    dataOffset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

interface TrackPipeline {
  stream: MediaStream;
  context: AudioContext;
  processor: ScriptProcessorNode;
  cleanup: () => void;
}

export class DualTrackAudioEngine {
  private tracks: TrackPipeline[] = [];
  private active = false;

  async start(mode: Exclude<AudioSourceMode, 'demo'>, callbacks: AudioEngineCallbacks) {
    await this.stop();
    this.active = true;

    try {
      if (mode === 'system' || mode === 'dual') {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: true
        });
        // 立刻停止视频轨，只保留 macOS ScreenCaptureKit / WASAPI 无损系统音频轨
        for (const vTrack of displayStream.getVideoTracks()) {
          vTrack.stop();
          displayStream.removeTrack(vTrack);
        }
        if (displayStream.getAudioTracks().length === 0) {
          throw new Error(
            '未获取到系统音频轨。请在 macOS「系统设置 → 隐私与安全性 → 录屏与系统录音」中允许应用录音。'
          );
        }
        this.attachTrack(displayStream, 'Professor', false, callbacks);
      }

      if (mode === 'mic' || mode === 'dual') {
        if (window.scholarflow) {
          const granted = await window.scholarflow.requestMicPermission();
          if (!granted) {
            throw new Error('麦克风权限被拒绝，请在系统设置中开启麦克风权限。');
          }
        }
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          },
          video: false
        });
        this.attachTrack(
          micStream,
          mode === 'dual' ? 'You' : 'Professor',
          true,
          callbacks
        );
      }
    } catch (err) {
      await this.stop();
      callbacks.onError(err instanceof Error ? err.message : '音频采集启动失败');
      throw err;
    }
  }

  private attachTrack(
    stream: MediaStream,
    speaker: 'Professor' | 'You',
    enhanceFarField: boolean,
    callbacks: AudioEngineCallbacks
  ) {
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);

    // 端侧实时声学前端管线：切掉教室空调低频轰鸣 + 提升人声明晰度 + 动态压缩增强远场教授声音
    let tailNode: AudioNode = source;
    if (enhanceFarField) {
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 95;

      const presence = context.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2600;
      presence.Q.value = 1.1;
      presence.gain.value = 4.2;

      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -28;
      compressor.knee.value = 24;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.18;

      source.connect(highpass);
      highpass.connect(presence);
      presence.connect(compressor);
      tailNode = compressor;
    }

    const processor = context.createScriptProcessor(4096, 1, 1);
    const muteGain = context.createGain();
    muteGain.gain.value = 0;

    tailNode.connect(processor);
    processor.connect(muteGain);
    muteGain.connect(context.destination);

    // 智能能量 VAD + 预录环形缓冲（防首字截断）+ 静音剥离（省 40% 云端 ASR 费用）
    const speechThreshold = enhanceFarField ? 0.014 : 0.008;
    const silenceHangoverMs = 700;
    const minChunkMs = 1100;
    const maxChunkMs = 6800;

    const preRoll: Float32Array[] = [];
    const maxPreRollFrames = 4;
    let activeFrames: Float32Array[] = [];
    let isSpeaking = false;
    let speechStartedAt = 0;
    let lastVoiceAt = 0;

    const flushSegment = () => {
      if (activeFrames.length === 0) return;
      const now = performance.now();
      const durationMs = Math.round(now - speechStartedAt);
      const captured = activeFrames;
      activeFrames = [];
      isSpeaking = false;
      callbacks.onSpeechState(false);

      if (durationMs < minChunkMs) return;
      const wavBlob = encodeWav16k(captured, context.sampleRate);
      callbacks.onChunkReady({ wavBlob, speaker, durationMs });
    };

    processor.onaudioprocess = (event) => {
      if (!this.active) return;
      const input = event.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);

      let sumSq = 0;
      for (let i = 0; i < copy.length; i++) {
        sumSq += copy[i] * copy[i];
      }
      const rms = Math.sqrt(sumSq / copy.length);
      callbacks.onLevel(Math.min(1, rms * 10));

      const now = performance.now();

      if (rms >= speechThreshold) {
        if (!isSpeaking) {
          isSpeaking = true;
          speechStartedAt = now;
          activeFrames = [...preRoll];
          callbacks.onSpeechState(true);
        }
        lastVoiceAt = now;
        activeFrames.push(copy);

        if (now - speechStartedAt >= maxChunkMs) {
          flushSegment();
        }
      } else if (isSpeaking) {
        activeFrames.push(copy);
        if (now - lastVoiceAt >= silenceHangoverMs) {
          flushSegment();
        }
      } else {
        preRoll.push(copy);
        if (preRoll.length > maxPreRollFrames) {
          preRoll.shift();
        }
      }
    };

    this.tracks.push({
      stream,
      context,
      processor,
      cleanup: () => {
        processor.onaudioprocess = null;
        try {
          processor.disconnect();
          source.disconnect();
          muteGain.disconnect();
        } catch {
          // ignore
        }
        for (const t of stream.getTracks()) t.stop();
        context.close().catch(() => {});
      }
    });
  }

  async stop() {
    this.active = false;
    for (const track of this.tracks) {
      track.cleanup();
    }
    this.tracks = [];
  }
}
