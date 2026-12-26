import React from 'react';
import {
  ArrowLeftRight,
  BookMarked,
  FileText,
  Minimize2,
  Play,
  Radio,
  Settings,
  Square
} from 'lucide-react';
import type { AudioSourceMode } from '../types/academic';

interface TopBarProps {
  workspaceView: 'live' | 'notebook';
  onChangeWorkspaceView: (view: 'live' | 'notebook') => void;
  projectName: string;
  projectColor: string;
  sessionTitle: string;
  sessionCount: number;
  activeSlidePage: number | null;
  slidesDrawerOpen: boolean;
  notesDrawerOpen: boolean;
  examAlertCount: number;
  sourceLang: string;
  targetLang: string;
  onChangeSourceLang: (lang: string) => void;
  onChangeTargetLang: (lang: string) => void;
  onSwapLanguages: () => void;
  audioSource: AudioSourceMode;
  onChangeAudioSource: (mode: AudioSourceMode) => void;
  isRunning: boolean;
  onToggleRun: () => void;
  hasApiKey: boolean;
  onToggleSlidesDrawer: () => void;
  onToggleNotesDrawer: () => void;
  onOpenSettings: () => void;
  onSwitchToHud: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  workspaceView,
  onChangeWorkspaceView,
  projectName,
  projectColor,
  sessionTitle,
  sessionCount,
  activeSlidePage,
  slidesDrawerOpen,
  notesDrawerOpen,
  examAlertCount,
  sourceLang,
  targetLang,
  onChangeSourceLang,
  onChangeTargetLang,
  onSwapLanguages,
  audioSource,
  onChangeAudioSource,
  isRunning,
  onToggleRun,
  hasApiKey,
  onToggleSlidesDrawer,
  onToggleNotesDrawer,
  onOpenSettings,
  onSwitchToHud
}) => {
  return (
    <header className="zen-topbar">
      <div className="topbar-left no-drag">
        <div className="mode-switcher" role="tablist" aria-label="主视图切换">
          <button
            type="button"
            className={`mode-switch-btn ${workspaceView === 'live' ? 'active' : ''}`}
            onClick={() => onChangeWorkspaceView('live')}
          >
            <Radio size={12} />
            <span>同传</span>
          </button>
          <button
            type="button"
            className={`mode-switch-btn ${workspaceView === 'notebook' ? 'active' : ''}`}
            onClick={() => onChangeWorkspaceView('notebook')}
          >
            <BookMarked size={12} />
            <span>Notebook ({sessionCount})</span>
          </button>
        </div>

        <button
          type="button"
          className={`pill-btn ${slidesDrawerOpen ? 'active' : ''}`}
          onClick={onToggleSlidesDrawer}
          title="切换课程项目、管理多堂课次、配置学科热词或课后补传课件核准"
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: projectColor,
              flexShrink: 0
            }}
          />
          <span style={{ maxWidth: 165, overflow: 'hidden', textOverflow: 'ellipsis', color: '#f1f5f9' }}>
            {projectName}
          </span>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>· {sessionTitle}</span>
          {activeSlidePage && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#38bdf8' }}>
              P{activeSlidePage}
            </span>
          )}
        </button>
      </div>

      <div className="topbar-right no-drag">
        <div className="lang-pair-pill" title="自由切换任意源语种与目标语种（支持法⇄英、法⇄中、英⇄法等）">
          <select
            className="lang-mini-select"
            value={sourceLang}
            onChange={(e) => onChangeSourceLang(e.target.value)}
            aria-label="源语种"
          >
            <option value="fr">法语</option>
            <option value="en">英语</option>
            <option value="zh-CN">中文</option>
            <option value="de">德语</option>
            <option value="ja">日语</option>
            <option value="es">西语</option>
            <option value="ko">韩语</option>
            <option value="auto">自动</option>
          </select>

          <button
            type="button"
            className="lang-swap-btn"
            onClick={onSwapLanguages}
            title="一键互换源语种与目标语种"
            aria-label="互换语种"
          >
            <ArrowLeftRight size={12} />
          </button>

          <select
            className="lang-mini-select"
            value={targetLang}
            onChange={(e) => onChangeTargetLang(e.target.value)}
            aria-label="目标语种"
          >
            <option value="zh-CN">中文</option>
            <option value="en">英语</option>
            <option value="fr">法语</option>
            <option value="de">德语</option>
            <option value="ja">日语</option>
            <option value="es">西语</option>
            <option value="ko">韩语</option>
          </select>
        </div>

        <select
          className="source-select"
          value={audioSource}
          onChange={(e) => onChangeAudioSource(e.target.value as AudioSourceMode)}
          aria-label="选择收音来源"
        >
          <option value="demo">实战演示</option>
          <option value="system">网课内录</option>
          <option value="mic">教室麦克风</option>
          <option value="dual">双轨分离</option>
        </select>

        <button
          type="button"
          className={`listen-btn ${isRunning ? 'recording' : ''}`}
          onClick={onToggleRun}
        >
          {isRunning ? (
            <>
              <span className="pulse-dot" />
              <Square size={11} />
              <span>停止</span>
            </>
          ) : (
            <>
              <Play size={12} />
              <span>{audioSource === 'demo' ? '开始演示' : '开始同传'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={`icon-btn ${notesDrawerOpen ? 'active' : ''}`}
          onClick={onToggleNotesDrawer}
          title="考点雷达与课后笔记"
        >
          <FileText size={15} />
          {examAlertCount > 0 && <span className="badge-count">{examAlertCount}</span>}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onSwitchToHud}
          title="切换为极简置顶悬浮字幕条"
        >
          <Minimize2 size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title={hasApiKey ? '云端模型已配置' : '配置云端 API Key'}
        >
          <Settings size={15} />
          <span
            className={`dot-indicator ${hasApiKey ? 'ok' : 'warn'}`}
            style={{ position: 'absolute', bottom: 4, right: 4 }}
          />
        </button>
      </div>
    </header>
  );
};
