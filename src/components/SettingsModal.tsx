import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Cpu,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Sparkles,
  Ticket,
  X
} from 'lucide-react';
import type {
  ApiConfig,
  AsrProviderPreset,
  EngineMode,
  LlmProviderPreset,
  LocalEngineStatus
} from '../types/academic';
import {
  ASR_PRESETS,
  LLM_PRESETS,
  testLlmConnection,
  verifyInvitePass
} from '../services/llmRouter';

interface SettingsModalProps {
  open: boolean;
  config: ApiConfig;
  localStatus: LocalEngineStatus | null;
  onRefreshLocalStatus: () => Promise<void>;
  onStartLocalEngine: () => Promise<void>;
  onSave: (next: ApiConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  config,
  localStatus,
  onRefreshLocalStatus,
  onStartLocalEngine,
  onSave,
  onClose
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<ApiConfig>(config);
  const [testing, setTesting] = useState(false);
  const [startingLocal, setStartingLocal] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setDraft(config);
    setTestResult(null);
    if (open) {
      onRefreshLocalStatus();
    }
  }, [config, open, onRefreshLocalStatus]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleEngineModeSwitch = (mode: EngineMode) => {
    setTestResult(null);
    if (mode === 'gateway') {
      setDraft((prev) => ({
        ...prev,
        engineMode: 'gateway'
      }));
    } else if (mode === 'hybrid') {
      const cloudPreset: LlmProviderPreset =
        draft.llmPreset === 'ollama' ? 'siliconflow' : draft.llmPreset;
      setDraft((prev) => ({
        ...prev,
        engineMode: 'hybrid',
        asrPreset: 'local_whisper',
        asrBaseUrl: ASR_PRESETS.local_whisper.baseUrl,
        asrModel: ASR_PRESETS.local_whisper.model,
        llmPreset: cloudPreset,
        llmBaseUrl: LLM_PRESETS[cloudPreset].baseUrl,
        llmApiKey: prev.llmApiKey === 'ollama' ? '' : prev.llmApiKey,
        fastModel: LLM_PRESETS[cloudPreset].fastModel,
        slowModel: LLM_PRESETS[cloudPreset].slowModel
      }));
    } else if (mode === 'cloud') {
      const cloudPreset: LlmProviderPreset =
        draft.llmPreset === 'ollama' ? 'siliconflow' : draft.llmPreset;
      const cloudAsr: AsrProviderPreset =
        draft.asrPreset === 'local_whisper' ? 'siliconflow' : draft.asrPreset;
      setDraft((prev) => ({
        ...prev,
        engineMode: 'cloud',
        llmPreset: cloudPreset,
        llmBaseUrl: LLM_PRESETS[cloudPreset].baseUrl,
        llmApiKey: prev.llmApiKey === 'ollama' ? '' : prev.llmApiKey,
        fastModel: LLM_PRESETS[cloudPreset].fastModel,
        slowModel: LLM_PRESETS[cloudPreset].slowModel,
        asrPreset: cloudAsr,
        asrBaseUrl: ASR_PRESETS[cloudAsr].baseUrl,
        asrModel: ASR_PRESETS[cloudAsr].model
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        engineMode: 'local',
        llmPreset: 'ollama',
        llmBaseUrl: LLM_PRESETS.ollama.baseUrl,
        llmApiKey: 'ollama',
        fastModel: localStatus?.ollamaModels[0] || 'gemma3:4b',
        slowModel: localStatus?.ollamaModels[0] || 'gemma3:4b',
        asrPreset: 'local_whisper',
        asrBaseUrl: ASR_PRESETS.local_whisper.baseUrl,
        asrModel: ASR_PRESETS.local_whisper.model
      }));
    }
  };

  const handleLlmPresetChange = (preset: LlmProviderPreset) => {
    const info = LLM_PRESETS[preset];
    setDraft((prev) => ({
      ...prev,
      llmPreset: preset,
      llmBaseUrl: info.baseUrl,
      fastModel: info.fastModel,
      slowModel: info.slowModel
    }));
  };

  const handleAsrPresetChange = (preset: AsrProviderPreset) => {
    const info = ASR_PRESETS[preset];
    setDraft((prev) => ({
      ...prev,
      asrPreset: preset,
      asrBaseUrl: info.baseUrl,
      asrModel: info.model
    }));
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testLlmConnection(draft);
    setTestResult(result);
    setTesting(false);
  };

  const handleActivateInvite = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await verifyInvitePass(draft.gatewayUrl, draft.inviteCode);
    setTestResult(result);
    setTesting(false);
    if (result.ok) {
      onSave(draft);
      setTimeout(() => onClose(), 500);
    }
  };

  const handleBootLocal = async () => {
    setStartingLocal(true);
    await onStartLocalEngine();
    setStartingLocal(false);
  };

  return (
    <dialog
      ref={dialogRef}
      className="settings-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
            <KeyRound size={15} color="#38bdf8" />
            <span>连接与模型设置</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="dialog-body">
          <div className="tab-pills">
            <button
              type="button"
              className={`tab-pill ${draft.engineMode === 'gateway' ? 'active' : ''}`}
              onClick={() => handleEngineModeSwitch('gateway')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              <Ticket size={12} />
              <span>内测邀请码</span>
            </button>
            <button
              type="button"
              className={`tab-pill ${draft.engineMode === 'hybrid' ? 'active' : ''}`}
              onClick={() => handleEngineModeSwitch('hybrid')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              <Sparkles size={12} />
              <span>端云混动</span>
            </button>
            <button
              type="button"
              className={`tab-pill ${draft.engineMode === 'cloud' ? 'active' : ''}`}
              onClick={() => handleEngineModeSwitch('cloud')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              <Cloud size={12} />
              <span>自带 API Key</span>
            </button>
            <button
              type="button"
              className={`tab-pill ${draft.engineMode === 'local' ? 'active' : ''}`}
              onClick={() => handleEngineModeSwitch('local')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              <Cpu size={12} />
              <span>纯本地</span>
            </button>
          </div>

          {draft.engineMode === 'gateway' && (
            <div className="form-section">
              <div style={{ fontSize: 13, fontWeight: 600, color: '#38bdf8' }}>
                🎫 免 API Key · 输入内测邀请码即刻开听
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.55 }}>
                无需申请任何第三方大模型 Key。验证邀请码后，语音识别与学术精译全部通过云端安全网关自动路由（若本机装有 Apple Metal Whisper 会自动优先本机听写）。
              </div>

              <label className="field-label">
                <span>内测邀请码</span>
                <input
                  className="clean-input"
                  placeholder="例如：SCHOLAR-FR01"
                  value={draft.inviteCode}
                  onChange={(e) => setDraft({ ...draft, inviteCode: e.target.value })}
                  style={{ fontSize: 14, letterSpacing: '0.04em' }}
                />
              </label>

              <label className="field-label">
                <span>云端网关地址（若打包时已内置则无需修改）</span>
                <input
                  className="clean-input"
                  placeholder="https://scholarflow-gateway.xxx.workers.dev"
                  value={draft.gatewayUrl}
                  onChange={(e) => setDraft({ ...draft, gatewayUrl: e.target.value })}
                />
              </label>

              <button
                type="button"
                className="listen-btn"
                style={{ width: '100%', justifyContent: 'center', height: 36, marginTop: 4 }}
                onClick={handleActivateInvite}
                disabled={testing}
              >
                {testing ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                <span>{testing ? '正在验证通行证…' : '验证并激活内测通行证'}</span>
              </button>
            </div>
          )}

          {(draft.engineMode === 'hybrid' || draft.engineMode === 'local') && (
            <div className="form-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#34d399' }}>
                  1. 端侧语音听写（Apple Metal Whisper · 仅占 650MB）
                </span>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ height: 25, fontSize: 11 }}
                  onClick={handleBootLocal}
                  disabled={startingLocal}
                >
                  {startingLocal ? <Loader2 size={11} className="spin" /> : <RefreshCw size={11} />}
                  <span>{startingLocal ? '启动中…' : '检测/启动'}</span>
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#cbd5e1' }}>
                <span>支持法语/英语等 99 种语言 + 课件热词锁定</span>
                <strong style={{ color: localStatus?.whisperServerRunning ? '#34d399' : '#fbbf24' }}>
                  {localStatus?.whisperServerRunning ? '● 已就绪 (8178)' : '未安装/待启动'}
                </strong>
              </div>
            </div>
          )}

          {(draft.engineMode === 'hybrid' || draft.engineMode === 'cloud') && (
            <div className="form-section">
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#38bdf8' }}>
                {draft.engineMode === 'hybrid' ? '2. ' : '1. '}云端大模型精译配置（自带 Key）
              </div>

              <label className="field-label">
                <span>模型厂商预设</span>
                <select
                  className="select-input"
                  value={draft.llmPreset}
                  onChange={(e) => handleLlmPresetChange(e.target.value as LlmProviderPreset)}
                >
                  {(Object.keys(LLM_PRESETS) as LlmProviderPreset[])
                    .filter((k) => k !== 'ollama')
                    .map((key) => (
                      <option key={key} value={key}>
                        {LLM_PRESETS[key].label}
                      </option>
                    ))}
                </select>
              </label>

              <div className="form-grid">
                <label className="field-label">
                  <span>API Base URL</span>
                  <input
                    className="clean-input"
                    value={draft.llmBaseUrl}
                    onChange={(e) => setDraft({ ...draft, llmBaseUrl: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  <span>API Key（仅存本机）</span>
                  <input
                    type="password"
                    className="clean-input"
                    placeholder="sk-..."
                    value={draft.llmApiKey}
                    onChange={(e) => setDraft({ ...draft, llmApiKey: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-grid">
                <label className="field-label">
                  <span>快轨模型</span>
                  <input
                    className="clean-input"
                    value={draft.fastModel}
                    onChange={(e) => setDraft({ ...draft, fastModel: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  <span>慢轨精译模型</span>
                  <input
                    className="clean-input"
                    value={draft.slowModel}
                    onChange={(e) => setDraft({ ...draft, slowModel: e.target.value })}
                  />
                </label>
              </div>
            </div>
          )}

          {draft.engineMode === 'cloud' && (
            <div className="form-section">
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#34d399' }}>
                2. 云端语音识别 (ASR)
              </div>
              <label className="field-label">
                <span>语音服务商</span>
                <select
                  className="select-input"
                  value={draft.asrPreset}
                  onChange={(e) => handleAsrPresetChange(e.target.value as AsrProviderPreset)}
                >
                  {(Object.keys(ASR_PRESETS) as AsrProviderPreset[])
                    .filter((k) => k !== 'local_whisper')
                    .map((key) => (
                      <option key={key} value={key}>
                        {ASR_PRESETS[key].label}
                      </option>
                    ))}
                </select>
              </label>
              <div className="form-grid">
                <label className="field-label">
                  <span>ASR Base URL</span>
                  <input
                    className="clean-input"
                    value={draft.asrBaseUrl}
                    onChange={(e) => setDraft({ ...draft, asrBaseUrl: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  <span>ASR Key（硅基/OpenAI 可留空复用）</span>
                  <input
                    type="password"
                    className="clean-input"
                    placeholder="留空复用上方 Key"
                    value={draft.asrApiKey}
                    onChange={(e) => setDraft({ ...draft, asrApiKey: e.target.value })}
                  />
                </label>
              </div>
            </div>
          )}

          {draft.engineMode === 'local' && (
            <div className="form-section">
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#38bdf8' }}>
                2. 本机 Ollama 翻译模型（可选离线）
              </div>
              <div className="form-grid">
                <label className="field-label">
                  <span>本地模型名</span>
                  <input
                    className="clean-input"
                    value={draft.fastModel}
                    onChange={(e) =>
                      setDraft({ ...draft, fastModel: e.target.value, slowModel: e.target.value })
                    }
                  />
                </label>
                <label className="field-label">
                  <span>Ollama 状态</span>
                  <div className="clean-input" style={{ color: localStatus?.ollamaRunning ? '#34d399' : '#fbbf24' }}>
                    {localStatus?.ollamaRunning
                      ? `已运行 (${localStatus.ollamaModels.length} 个模型)`
                      : '未运行'}
                  </div>
                </label>
              </div>
            </div>
          )}

          {testResult && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                fontSize: 12,
                background: testResult.ok ? 'rgba(52, 211, 153, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                color: testResult.ok ? '#6ee7b7' : '#fda4af'
              }}
            >
              {testResult.message}
            </div>
          )}
        </div>

        <div className="dialog-footer">
          <button type="button" className="pill-btn" onClick={handleTest} disabled={testing}>
            {testing ? <Loader2 size={13} className="spin" /> : <PlugZap size={13} />}
            <span>{testing ? '检测中…' : '测试连通性'}</span>
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="pill-btn" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              className="listen-btn"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
            >
              <CheckCircle2 size={13} />
              <span>保存设置</span>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
