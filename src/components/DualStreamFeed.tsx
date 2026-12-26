import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Play,
  Sparkles,
  UploadCloud
} from 'lucide-react';
import type { GlossaryTerm, TranscriptSegment } from '../types/academic';

interface DualStreamFeedProps {
  segments: TranscriptSegment[];
  glossary: GlossaryTerm[];
  onSelectSlide: (page: number) => void;
  onQuickStartDemo: () => void;
  onOpenSlidesDrawer: () => void;
}

function renderHighlightedEnglish(
  text: string,
  matchedTerms: string[],
  glossary: GlossaryTerm[]
): React.ReactNode {
  const candidates = Array.from(
    new Set([...matchedTerms, ...glossary.map((g) => g.term)])
  )
    .filter((t) => t.length >= 3)
    .sort((a, b) => b.length - a.length);

  if (candidates.length === 0) return text;

  const escaped = candidates.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const found = glossary.find((g) => g.term.toLowerCase() === part.toLowerCase());
    const isMatched =
      found || matchedTerms.some((t) => t.toLowerCase() === part.toLowerCase());
    if (!isMatched) return <React.Fragment key={idx}>{part}</React.Fragment>;

    const tooltip = found
      ? `${found.term} · ${found.translation}\n${found.definition}`
      : `课件专业术语：${part}`;

    return (
      <span key={idx} className="term-highlight" title={tooltip}>
        {part}
      </span>
    );
  });
}

export const DualStreamFeed: React.FC<DualStreamFeedProps> = ({
  segments,
  glossary,
  onSelectSlide,
  onQuickStartDemo,
  onOpenSlidesDrawer
}) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [segments]);

  if (segments.length === 0) {
    return (
      <main className="reading-stage">
        <div className="zen-empty">
          <div className="zen-logo-mark">
            <Sparkles size={22} />
          </div>
          <h1>ScholarFlow</h1>
          <p>
            按科目隔离的学术同传空间——课前无课件直接盲听，靠专属学科热词实时精译；
            <br />
            下课收到教授 PDF 后一键补传核准纠偏，直接沉淀进 Notebook 闪卡与押题复习。
          </p>
          <div className="quick-actions-row">
            <button type="button" className="listen-btn" onClick={onQuickStartDemo}>
              <Play size={12} />
              <span>运行课堂双流演示</span>
            </button>
            <button type="button" className="pill-btn" onClick={onOpenSlidesDrawer}>
              <UploadCloud size={13} />
              <span>切换课程 / 配置学科热词</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="reading-stage">
      <div className="reading-column">
        {segments.map((seg) => {
          const isDrafting = seg.stage !== 'refined';
          return (
            <article
              key={seg.id}
              className={`transcript-entry ${isDrafting ? 'live-draft' : ''} ${seg.examAlert ? 'exam-hit' : ''}`}
            >
              <div className="entry-meta">
                <span>{seg.timestamp}</span>
                {seg.speaker === 'You' && (
                  <span style={{ color: '#34d399', fontWeight: 600 }}>我方发言</span>
                )}
                {seg.matchedSlidePage && (
                  <button
                    type="button"
                    className="entry-slide-link"
                    onClick={() => onSelectSlide(seg.matchedSlidePage!)}
                    title="点击查看对应讲义"
                  >
                    <BookOpen size={10} style={{ display: 'inline', marginRight: 4, verticalAlign: '-1px' }} />
                    P{seg.matchedSlidePage}
                  </button>
                )}
                {isDrafting && (
                  <span style={{ color: '#38bdf8', fontSize: 11 }}>正在学术精修…</span>
                )}
              </div>

              <div className="entry-en">
                {renderHighlightedEnglish(seg.sourceText, seg.matchedTerms, glossary)}
              </div>

              <div className={`entry-zh ${isDrafting ? 'drafting' : ''}`}>
                {seg.refinedTranslation || seg.fastTranslation || '…'}
              </div>

              {seg.examAlert && (
                <div className="entry-alert-inline">
                  <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>{seg.examAlert.tag}：</strong>
                    {seg.examAlert.summary}
                  </span>
                </div>
              )}

              {seg.culturalNote && (
                <div className="entry-nuance">提示：{seg.culturalNote}</div>
              )}
            </article>
          );
        })}
        <div ref={endRef} />
      </div>
    </main>
  );
};
