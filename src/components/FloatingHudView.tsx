import React from 'react';
import { AlertTriangle, Maximize2, Play, Square } from 'lucide-react';
import type { TranscriptSegment } from '../types/academic';

interface FloatingHudViewProps {
  latestSegment: TranscriptSegment | null;
  isRunning: boolean;
  onToggleRun: () => void;
  opacity: number;
  onChangeOpacity: (val: number) => void;
  onReturnToStudio: () => void;
}

export const FloatingHudView: React.FC<FloatingHudViewProps> = ({
  latestSegment,
  isRunning,
  onToggleRun,
  opacity,
  onChangeOpacity,
  onReturnToStudio
}) => {
  return (
    <div className="hud-cinema">
      <div className="hud-chrome">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#94a3b8' }}>
          {isRunning && <span className="pulse-dot" />}
          <span>ScholarFlow</span>
          {latestSegment?.matchedSlidePage && (
            <span className="entry-slide-link">P{latestSegment.matchedSlidePage}</span>
          )}
        </div>

        <div className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="range"
            min={0.6}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => onChangeOpacity(Number(e.target.value))}
            title="调节窗口透明度"
            style={{ width: 58, accentColor: '#38bdf8' }}
          />

          <button
            type="button"
            className="icon-btn"
            style={{ width: 24, height: 24 }}
            onClick={onToggleRun}
            title={isRunning ? '停止同传' : '开始同传'}
          >
            {isRunning ? <Square size={11} color="#fb7185" /> : <Play size={11} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ width: 24, height: 24 }}
            onClick={onReturnToStudio}
            title="回到主窗口"
          >
            <Maximize2 size={12} />
          </button>
        </div>
      </div>

      <div className="hud-subtitle-area">
        {latestSegment ? (
          <>
            <div className="hud-en-line">{latestSegment.sourceText}</div>
            <div className="hud-zh-line">
              {latestSegment.refinedTranslation || latestSegment.fastTranslation}
            </div>
            {latestSegment.examAlert && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: '#fde68a',
                  fontSize: 12,
                  marginTop: 2
                }}
              >
                <AlertTriangle size={12} />
                <span>
                  <strong>{latestSegment.examAlert.tag}：</strong>
                  {latestSegment.examAlert.summary}
                </span>
              </div>
            )}
          </>
        ) : (
          <div style={{ color: '#94a3b8', fontSize: 14 }}>
            悬浮字幕已就绪 — 鼠标移至顶栏即可控制，平时自动隐匿无干扰
          </div>
        )}
      </div>
    </div>
  );
};
