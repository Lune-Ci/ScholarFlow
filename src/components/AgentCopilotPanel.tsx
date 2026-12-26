import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileCheck2,
  Loader2,
  Trash2,
  X
} from 'lucide-react';
import type {
  PostClassNotes,
  TranscriptSegment,
  TranslationTone
} from '../types/academic';
import { exportNotesAsMarkdown } from '../services/interpretationEngine';

interface AgentCopilotPanelProps {
  open: boolean;
  onClose: () => void;
  segments: TranscriptSegment[];
  tone: TranslationTone;
  onChangeTone: (tone: TranslationTone) => void;
  postNotes: PostClassNotes | null;
  isGeneratingNotes: boolean;
  onGenerateNotes: () => void;
  onClearSegments: () => void;
}

export const AgentCopilotPanel: React.FC<AgentCopilotPanelProps> = ({
  open,
  onClose,
  segments,
  tone,
  onChangeTone,
  postNotes,
  isGeneratingNotes,
  onGenerateNotes,
  onClearSegments
}) => {
  const [tab, setTab] = useState<'alerts' | 'notes'>('alerts');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const alerts = segments.filter((s) => Boolean(s.examAlert));

  const handleDownloadNotes = () => {
    if (!postNotes) return;
    const md = exportNotesAsMarkdown(postNotes);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${postNotes.courseTitle.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_复盘笔记.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="slide-drawer right" aria-label="考点与课后笔记抽屉">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
            <FileCheck2 size={15} color="#f59e0b" />
            <span>考点与课后复盘</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="drawer-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <select
              className="select-input"
              value={tone}
              onChange={(e) => onChangeTone(e.target.value as TranslationTone)}
              style={{ flex: 1 }}
              aria-label="译文风格"
            >
              <option value="academic">译文风格：学术严谨精译</option>
              <option value="exam">译文风格：极简直击考点</option>
              <option value="colloquial">译文风格：自然地道口语</option>
            </select>

            {segments.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                onClick={onClearSegments}
                title="清空本节字幕记录"
                style={{ border: '1px solid var(--border-hairline)' }}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>

          <div className="tab-pills">
            <button
              type="button"
              className={`tab-pill ${tab === 'alerts' ? 'active' : ''}`}
              onClick={() => setTab('alerts')}
            >
              隐形考点 ({alerts.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${tab === 'notes' ? 'active' : ''}`}
              onClick={() => setTab('notes')}
            >
              康奈尔复盘笔记
            </button>
          </div>

          {tab === 'alerts' ? (
            alerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 12px', color: '#64748b', fontSize: 12.5 }}>
                暂未触发考点预警。只要教授口头提到考试重点、推导或作业截止时间，这里会自动收集。
              </div>
            ) : (
              alerts.map((seg) => (
                <div
                  key={seg.id}
                  className="subtle-card"
                  style={{ borderColor: 'rgba(245, 158, 11, 0.34)', background: 'rgba(245, 158, 11, 0.06)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#fbbf24', marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                      <AlertTriangle size={12} />
                      {seg.examAlert!.tag}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>
                      {seg.timestamp}
                      {seg.matchedSlidePage ? ` · P${seg.matchedSlidePage}` : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#fffbeb', fontWeight: 600 }}>
                    {seg.examAlert!.summary}
                  </div>
                </div>
              ))
            )
          ) : (
            <>
              <button
                type="button"
                className="listen-btn"
                style={{ width: '100%', justifyContent: 'center', height: 36 }}
                disabled={isGeneratingNotes}
                onClick={onGenerateNotes}
              >
                {isGeneratingNotes ? <Loader2 size={14} className="spin" /> : <FileCheck2 size={14} />}
                <span>{isGeneratingNotes ? '正在提炼康奈尔双语笔记…' : '一键生成本节复盘笔记'}</span>
              </button>

              {postNotes && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b' }}>
                    <span>{postNotes.generatedAt}</span>
                    <button type="button" className="pill-btn" style={{ height: 26, fontSize: 11.5 }} onClick={handleDownloadNotes}>
                      <Download size={12} />
                      <span>导出 Markdown</span>
                    </button>
                  </div>

                  <div className="subtle-card">
                    <div style={{ fontSize: 11.5, color: '#38bdf8', fontWeight: 600, marginBottom: 4 }}>
                      核心脉络
                    </div>
                    <div style={{ fontSize: 12.5, color: '#e2e8f0' }}>{postNotes.executiveSummary}</div>
                  </div>

                  {postNotes.cornellSections.map((sec, idx) => (
                    <div key={idx} className="subtle-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                        <strong style={{ fontSize: 12.5 }}>{sec.cue}</strong>
                        {sec.slideRef && <span className="entry-slide-link">P{sec.slideRef}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: '#94a3b8' }}>{sec.notes}</div>
                    </div>
                  ))}

                  <div className="subtle-card">
                    <div style={{ fontSize: 11.5, color: '#34d399', fontWeight: 600, marginBottom: 6 }}>
                      课后待办
                    </div>
                    {postNotes.actionItems.map((item, idx) => (
                      <div key={idx} style={{ fontSize: 12, color: '#e2e8f0', marginBottom: 4 }}>
                        · {item}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
};
