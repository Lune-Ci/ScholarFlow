import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X
} from 'lucide-react';
import type {
  CourseProject,
  GlossaryTerm,
  LectureSession
} from '../types/academic';
import {
  DISCIPLINE_PACKS,
  FACULTY_GROUPS,
  type FacultyId
} from '../data/disciplinePacks';

interface SlideContextPanelProps {
  open: boolean;
  projects: CourseProject[];
  activeProject: CourseProject;
  activeSession: LectureSession;
  activeGlossary: GlossaryTerm[];
  customTermIds: Set<string>;
  activeSlidePage: number | null;
  isParsing: boolean;
  isReconciling: boolean;
  isExpandingTerms: boolean;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (sessionId: string) => void;
  onToggleDiscipline: (id: string) => void;
  onAddCustomDiscipline: (name: string) => void;
  onRemoveCustomDiscipline: (name: string) => void;
  onSelectSlide: (page: number) => void;
  onUploadFile: (file: File) => void;
  onClearDeck: () => void;
  onReconcileWithSlides: () => void;
  onAddGlossaryTerm: (term: GlossaryTerm) => void;
  onRemoveCustomTerm: (id: string) => void;
  onExpandInterdisciplinaryTerms: () => void;
}

export const SlideContextPanel: React.FC<SlideContextPanelProps> = ({
  open,
  projects,
  activeProject,
  activeSession,
  activeGlossary,
  customTermIds,
  activeSlidePage,
  isParsing,
  isReconciling,
  isExpandingTerms,
  onClose,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onToggleDiscipline,
  onAddCustomDiscipline,
  onRemoveCustomDiscipline,
  onSelectSlide,
  onUploadFile,
  onClearDeck,
  onReconcileWithSlides,
  onAddGlossaryTerm,
  onRemoveCustomTerm,
  onExpandInterdisciplinaryTerms
}) => {
  const [tab, setTab] = useState<'projects' | 'disciplines' | 'slides'>('projects');
  const [newProjectName, setNewProjectName] = useState('');
  const [facultyFilter, setFacultyFilter] = useState<'all' | FacultyId>('all');
  const [disciplineQuery, setDisciplineQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [termSearch, setTermSearch] = useState('');
  const [newForeign, setNewForeign] = useState('');
  const [newZh, setNewZh] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newProjectInputRef = useRef<HTMLInputElement>(null);

  const sourceLang = activeProject.sourceLang;
  const targetLang = activeProject.targetLang;
  const deck = activeSession.deck;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const visiblePacks = useMemo(() => {
    const q = disciplineQuery.trim().toLowerCase();
    return DISCIPLINE_PACKS.filter((p) => {
      if (facultyFilter !== 'all' && p.faculty !== facultyFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.enName.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [facultyFilter, disciplineQuery]);

  const filteredGlossary = useMemo(() => {
    const q = termSearch.trim().toLowerCase();
    if (!q) return activeGlossary;
    return activeGlossary.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.translation.toLowerCase().includes(q) ||
        (g.category && g.category.toLowerCase().includes(q))
    );
  }, [activeGlossary, termSearch]);

  if (!open) return null;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
      setTab('slides');
    }
  };

  const handleCreateProjSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed) {
      newProjectInputRef.current?.focus();
      return;
    }
    onCreateProject(trimmed);
    setNewProjectName('');
  };

  const handleAddTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForeign.trim() || !newZh.trim()) return;
    onAddGlossaryTerm({
      id: `custom-${Date.now()}`,
      term: newForeign.trim(),
      translation: newZh.trim(),
      definition: `「${activeProject.name}」专属个人热词，已实时注入同传引擎。`,
      category: '本课热词'
    });
    setNewForeign('');
    setNewZh('');
  };

  const selectedBuiltInNames = DISCIPLINE_PACKS.filter((p) =>
    activeProject.disciplines.includes(p.id)
  ).map((p) => p.name);
  const allSelectedNames = [...selectedBuiltInNames, ...activeProject.customDisciplines];
  const trimmedDiscQuery = disciplineQuery.trim();
  const canCreateCustomDiscipline =
    trimmedDiscQuery.length >= 2 &&
    !allSelectedNames.some((n) => n.toLowerCase() === trimmedDiscQuery.toLowerCase()) &&
    !DISCIPLINE_PACKS.some((p) => p.name.toLowerCase() === trimmedDiscQuery.toLowerCase());

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="slide-drawer left" aria-label="多课程项目、学科热词与课件核准抽屉">
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
            <FolderKanban size={15} color={activeProject.color} />
            <span>课程项目与学科大脑</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            title="关闭抽屉 (Esc)"
            aria-label="关闭抽屉"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="tab-pills">
            <button
              type="button"
              className={`tab-pill ${tab === 'projects' ? 'active' : ''}`}
              onClick={() => setTab('projects')}
            >
              课程 ({projects.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${tab === 'disciplines' ? 'active' : ''}`}
              onClick={() => setTab('disciplines')}
            >
              学科热词 ({activeGlossary.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${tab === 'slides' ? 'active' : ''}`}
              onClick={() => setTab('slides')}
            >
              课件核准 {deck ? `(${deck.slides.length}页)` : ''}
            </button>
          </div>

          {/* TAB 1: 多科目课程项目 + 本科多堂课次（多线程隔离） */}
          {tab === 'projects' && (
            <>
              <form onSubmit={handleCreateProjSubmit} style={{ display: 'flex', gap: 6 }}>
                <input
                  ref={newProjectInputRef}
                  className="clean-input"
                  placeholder="输入新科目名称（如 线性代数、数字经济）…"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
                <button
                  type="submit"
                  className="pill-btn"
                  style={{ height: 34, padding: '0 11px', flexShrink: 0, color: '#f8fafc' }}
                  title="新建课程项目"
                >
                  <Plus size={13} color="#38bdf8" />
                  <span>新建</span>
                </button>
              </form>

              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                全部科目（各科独立语言对、热词库与课堂记录，互不串台）
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {projects.map((proj) => {
                  const isActive = proj.id === activeProject.id;
                  return (
                    <div
                      key={proj.id}
                      className={`subtle-card ${isActive ? 'active' : ''}`}
                      style={{ cursor: 'pointer', padding: '10px 12px' }}
                      onClick={() => onSelectProject(proj.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: proj.color,
                              flexShrink: 0
                            }}
                          />
                          <strong
                            style={{
                              fontSize: 13,
                              color: '#f8fafc',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {proj.name}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <span className="term-category-pill" style={{ fontFamily: 'var(--font-mono)' }}>
                            {proj.sourceLang.replace('-CN', '').toUpperCase()}→{proj.targetLang.replace('-CN', '').toUpperCase()}
                          </span>
                          {projects.length > 1 && (
                            <button
                              type="button"
                              className="delete-mini-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteProject(proj.id);
                              }}
                              title="删除该科目项目"
                              aria-label={`删除科目 ${proj.name}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                        {proj.sessions.length} 堂课 · {proj.disciplines.length + proj.customDisciplines.length} 个学科标签
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 6,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-hairline)'
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 600, color: '#cbd5e1' }}>
                  「{activeProject.name}」下属课次
                </span>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ height: 26, fontSize: 11, padding: '0 9px' }}
                  onClick={onCreateSession}
                >
                  <Plus size={11} />
                  <span>新建一节课</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {activeProject.sessions.map((sess) => {
                  const isCurr = sess.id === activeSession.id;
                  return (
                    <div
                      key={sess.id}
                      className={`subtle-card ${isCurr ? 'active' : ''}`}
                      style={{ cursor: 'pointer', padding: '9px 11px' }}
                      onClick={() => onSelectSession(sess.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9' }}>
                          {sess.title}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {sess.reconciliation && (
                            <span style={{ fontSize: 10.5, color: '#34d399' }}>✓ 已核准</span>
                          )}
                          {sess.deck && !sess.reconciliation && (
                            <span style={{ fontSize: 10.5, color: '#38bdf8' }}>含课件</span>
                          )}
                          {activeProject.sessions.length > 1 && (
                            <button
                              type="button"
                              className="delete-mini-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteSession(sess.id);
                              }}
                              title="删除本课次"
                              aria-label={`删除 ${sess.title}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                        {sess.segments.length} 条译文 · {sess.deck ? `${sess.deck.slides.length} 页课件` : '无课件盲听模式'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: 本科目专属学科标签与累积热词 */}
          {tab === 'disciplines' && (
            <>
              <div className="subtle-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>
                    为「{activeProject.name}」配置学科标签
                  </span>
                  <span style={{ fontSize: 11, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                    {(sourceLang === 'auto' ? 'AUTO' : sourceLang.replace('-CN', '').toUpperCase())} → {targetLang.replace('-CN', '').toUpperCase()}
                  </span>
                </div>

                <div style={{ position: 'relative' }}>
                  <Search
                    size={13}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#64748b'
                    }}
                  />
                  <input
                    className="clean-input"
                    placeholder="搜学科（如 数字经济、电子通信、微积分、物理）或自定义…"
                    value={disciplineQuery}
                    onChange={(e) => setDisciplineQuery(e.target.value)}
                    style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 12 }}
                  />
                </div>

                <div className="faculty-strip">
                  <button
                    type="button"
                    className={`faculty-chip ${facultyFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setFacultyFilter('all')}
                  >
                    全部 ({DISCIPLINE_PACKS.length})
                  </button>
                  {FACULTY_GROUPS.map((fg) => (
                    <button
                      key={fg.id}
                      type="button"
                      className={`faculty-chip ${facultyFilter === fg.id ? 'active' : ''}`}
                      onClick={() => setFacultyFilter(fg.id)}
                    >
                      {fg.label}
                    </button>
                  ))}
                </div>

                <div className="discipline-grid" style={{ maxHeight: 165, overflowY: 'auto', paddingRight: 2 }}>
                  {activeProject.customDisciplines.map((name) => (
                    <button
                      key={`custom-disc-${name}`}
                      type="button"
                      className="discipline-tag selected"
                      onClick={() => onRemoveCustomDiscipline(name)}
                    >
                      <Sparkles size={10} color="#fbbf24" />
                      <span>{name}</span>
                      <X size={10} style={{ opacity: 0.7 }} />
                    </button>
                  ))}

                  {visiblePacks.map((pack) => {
                    const isSelected = activeProject.disciplines.includes(pack.id);
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        className={`discipline-tag ${isSelected ? 'selected' : ''}`}
                        onClick={() => onToggleDiscipline(pack.id)}
                      >
                        {isSelected && <Check size={11} color="#38bdf8" />}
                        <span>{pack.name}</span>
                      </button>
                    );
                  })}
                </div>

                {canCreateCustomDiscipline && (
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ height: 28, fontSize: 11.5, justifyContent: 'center' }}
                    onClick={() => {
                      onAddCustomDiscipline(trimmedDiscQuery);
                      setDisciplineQuery('');
                    }}
                  >
                    <Plus size={12} color="#38bdf8" />
                    <span>新增自定义学科「{trimmedDiscQuery}」</span>
                  </button>
                )}

                {allSelectedNames.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingTop: 6,
                      borderTop: '1px solid var(--border-hairline)'
                    }}
                  >
                    <span style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {allSelectedNames.join(' + ')}
                    </span>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ height: 26, fontSize: 11, padding: '0 9px', flexShrink: 0 }}
                      disabled={isExpandingTerms}
                      onClick={onExpandInterdisciplinaryTerms}
                    >
                      {isExpandingTerms ? <Loader2 size={11} className="spin" /> : <Sparkles size={11} color="#fbbf24" />}
                      <span>{isExpandingTerms ? '生成中…' : 'AI 扩充热词'}</span>
                    </button>
                  </div>
                )}
              </div>

              <form onSubmit={handleAddTerm} style={{ display: 'flex', gap: 6 }}>
                <input
                  className="clean-input"
                  placeholder="补加本课专业词"
                  value={newForeign}
                  onChange={(e) => setNewForeign(e.target.value)}
                />
                <input
                  className="clean-input"
                  placeholder="目标语译名"
                  value={newZh}
                  onChange={(e) => setNewZh(e.target.value)}
                  style={{ maxWidth: 110 }}
                />
                <button
                  type="submit"
                  className="icon-btn"
                  style={{ border: '1px solid var(--border-hairline)', flexShrink: 0 }}
                  title="添加到本科目热词库"
                >
                  <Plus size={14} />
                </button>
              </form>

              <div style={{ position: 'relative' }}>
                <Search
                  size={13}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#64748b'
                  }}
                />
                <input
                  className="clean-input"
                  placeholder={`筛选本科目生效的 ${activeGlossary.length} 个术语…`}
                  value={termSearch}
                  onChange={(e) => setTermSearch(e.target.value)}
                  style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 12 }}
                />
              </div>

              {filteredGlossary.map((item) => {
                const isRemovable = customTermIds.has(item.id);
                return (
                  <div key={item.id} className="subtle-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ color: '#bae6fd', fontSize: 12.5 }}>{item.term}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        {item.category && <span className="term-category-pill">{item.category}</span>}
                        {isRemovable && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomTerm(item.id)}
                            title="移除该热词"
                            style={{ color: '#64748b', display: 'inline-flex' }}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ color: '#f1f5f9', fontSize: 12.5, fontWeight: 500, marginTop: 2 }}>
                      {item.translation}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
                      {item.definition}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* TAB 3: 课后补传课件 + 一键核准盲听翻译 */}
          {tab === 'slides' && (
            <>
              <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.55 }}>
                <strong style={{ color: '#f1f5f9' }}>课前无课件直接盲听</strong>；下课收到教授补发的 PDF 后拖入此处，可一键拿课件原文<strong style={{ color: '#38bdf8' }}>核准纠偏刚才的翻译</strong>并精准对齐页码。
              </div>

              <div
                className={`dropzone-clean ${isDragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadFile(file);
                    e.target.value = '';
                  }}
                />
                {isParsing ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 12.5 }}>
                    <Loader2 size={14} className="spin" />
                    <span>正在解析补发课件并提取官方术语…</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#f8fafc', fontSize: 12.5, fontWeight: 500 }}>
                      <UploadCloud size={15} color="#38bdf8" />
                      <span>拖入「{activeSession.title}」的 PDF 课件</span>
                    </div>
                    <span style={{ fontSize: 11.5, color: '#64748b' }}>
                      课前上传可作热词辅助；课后补传可用于一键核准纠偏
                    </span>
                  </div>
                )}
              </div>

              {deck && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <BookOpen size={12} style={{ display: 'inline', marginRight: 5 }} />
                      {deck.courseTitle}
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={onClearDeck}
                      title="移除课件"
                      style={{ width: 26, height: 26 }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {/* 课后核准纠偏核心按钮 */}
                  <button
                    type="button"
                    className="listen-btn"
                    style={{ width: '100%', justifyContent: 'center', height: 36 }}
                    disabled={isReconciling || activeSession.segments.length === 0}
                    onClick={onReconcileWithSlides}
                  >
                    {isReconciling ? (
                      <Loader2 size={14} className="spin" />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    <span>
                      {isReconciling
                        ? '正在用课件逐句核准纠偏…'
                        : activeSession.segments.length === 0
                          ? '本课暂无待核准记录（录制后再点）'
                          : `用这份课件核准本课 ${activeSession.segments.length} 条翻译`}
                    </span>
                  </button>

                  {activeSession.reconciliation && (
                    <div
                      className="subtle-card"
                      style={{
                        borderColor: 'rgba(52, 211, 153, 0.35)',
                        background: 'rgba(52, 211, 153, 0.06)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399' }}>
                        ✓ 课件核准完成（{activeSession.reconciliation.reconciledAt}）
                      </div>
                      <div style={{ fontSize: 12, color: '#e2e8f0' }}>
                        {activeSession.reconciliation.summary}
                      </div>
                      {activeSession.reconciliation.corrections.map((c, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '7px 9px',
                            borderRadius: 8,
                            background: 'rgba(8, 11, 17, 0.65)',
                            fontSize: 11.5,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3
                          }}
                        >
                          <div style={{ color: '#fbbf24', fontWeight: 600 }}>
                            纠偏：{c.reason}{c.matchedSlidePage ? ` (P${c.matchedSlidePage})` : ''}
                          </div>
                          <div style={{ color: '#94a3b8', textDecoration: 'line-through' }}>
                            盲听：{c.beforeTranslation}
                          </div>
                          <div style={{ color: '#a7f3d0' }}>
                            核准：{c.afterTranslation}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {deck.slides.map((slide) => (
                    <div
                      key={slide.pageNumber}
                      className={`subtle-card ${activeSlidePage === slide.pageNumber ? 'active' : ''}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelectSlide(slide.pageNumber)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span className="entry-slide-link">P{slide.pageNumber}</span>
                        {activeSlidePage === slide.pageNumber && (
                          <span style={{ fontSize: 11, color: '#38bdf8' }}>当前页</span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>
                        {slide.title}
                      </div>
                      {slide.keyPoints.slice(0, 2).map((kp, idx) => (
                        <div key={idx} style={{ fontSize: 11.5, color: '#94a3b8' }}>
                          · {kp}
                        </div>
                      ))}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
};
