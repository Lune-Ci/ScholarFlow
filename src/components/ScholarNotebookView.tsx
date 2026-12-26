import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  UploadCloud,
  Volume2,
  VolumeX
} from 'lucide-react';
import type {
  ApiConfig,
  CourseProject,
  GlossaryTerm,
  LectureSession,
  NotebookFlashcard,
  NotebookQaMessage,
  NotebookQuizQuestion,
  PostClassNotes,
  StudyNotebook
} from '../types/academic';
import {
  askNotebookGroundedQuestion,
  generateNotebookFlashcards,
  generateNotebookQuiz
} from '../services/notebookAgent';
import {
  exportNotesAsMarkdown,
  generatePostClassNotes
} from '../services/interpretationEngine';

interface ScholarNotebookViewProps {
  projects: CourseProject[];
  activeProject: CourseProject;
  activeSession: LectureSession;
  activeGlossary: GlossaryTerm[];
  disciplineNames: string[];
  config: ApiConfig;
  isReconciling: boolean;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (sessionId: string) => void;
  onUploadSlideToSession: (file: File) => void;
  onReconcileSession: () => void;
  onUpdateSession: (sessionId: string, updater: (s: LectureSession) => LectureSession) => void;
  onError: (msg: string) => void;
}

const STARTER_QUESTIONS = [
  '教授口头强调了哪些 PPT 上没写全的考试重点？',
  '把这节课（或整门课）的核心逻辑与推导串成 3 分钟考前速记',
  '帮我梳理本课最容易考混淆的 3 组专业概念与区别'
];

export const ScholarNotebookView: React.FC<ScholarNotebookViewProps> = ({
  projects,
  activeProject,
  activeSession,
  activeGlossary,
  disciplineNames,
  config,
  isReconciling,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onUploadSlideToSession,
  onReconcileSession,
  onUpdateSession,
  onError
}) => {
  // 'course-all' 表示跨本科目全部课次合并复习，否则为单个 sessionId
  const [scope, setScope] = useState<'single' | 'course-all'>('single');
  const [subTab, setSubTab] = useState<'qa' | 'flashcards' | 'quiz' | 'notes'>('qa');
  const [showNewCourseForm, setShowNewCourseForm] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [isGeneratingCards, setIsGeneratingCards] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  const [courseAllQa, setCourseAllQa] = useState<NotebookQaMessage[]>([]);
  const [courseAllCards, setCourseAllCards] = useState<NotebookFlashcard[]>([]);
  const [courseAllQuiz, setCourseAllQuiz] = useState<NotebookQuizQuestion[]>([]);
  const [courseAllNotes, setCourseAllNotes] = useState<PostClassNotes | null>(null);

  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [isSpeakingRecap, setIsSpeakingRecap] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newCourseInputRef = useRef<HTMLInputElement>(null);

  // 切换科目笔记本时重置合并复习临时态，避免跨科串台
  useEffect(() => {
    setCourseAllQa([]);
    setCourseAllCards([]);
    setCourseAllQuiz([]);
    setCourseAllNotes(null);
    setCardIndex(0);
    setCardFlipped(false);
    setQuizAnswers({});
  }, [activeProject.id]);

  useEffect(() => {
    if (showNewCourseForm) {
      newCourseInputRef.current?.focus();
    }
  }, [showNewCourseForm]);

  const handleCreateCourseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCourseName.trim();
    if (!trimmed) {
      newCourseInputRef.current?.focus();
      return;
    }
    onCreateProject(trimmed);
    setNewCourseName('');
    setShowNewCourseForm(false);
    setScope('single');
  };

  const activeNotebook: StudyNotebook = useMemo(() => {
    if (scope === 'course-all') {
      const allSegments = activeProject.sessions.flatMap((s) => s.segments);
      const allSlides = activeProject.sessions.flatMap((s) => s.deck?.slides ?? []);
      return {
        id: `course-all-${activeProject.id}`,
        title: `${activeProject.name} · 整门课全量复习 (${activeProject.sessions.length} 讲合并)`,
        createdAt: activeProject.createdAt,
        updatedAt: activeProject.createdAt,
        sourceLang: activeProject.sourceLang,
        disciplines: disciplineNames,
        segments: allSegments,
        slides: allSlides,
        glossary: activeGlossary,
        qaHistory: courseAllQa,
        flashcards: courseAllCards,
        quiz: courseAllQuiz,
        postNotes: courseAllNotes
      };
    }

    return {
      id: activeSession.id,
      title: `${activeProject.name} · ${activeSession.title}`,
      createdAt: activeSession.createdAt,
      updatedAt: activeSession.updatedAt,
      sourceLang: activeProject.sourceLang,
      disciplines: disciplineNames,
      segments: activeSession.segments,
      slides: activeSession.deck?.slides ?? [],
      glossary: activeGlossary,
      qaHistory: activeSession.qaHistory,
      flashcards: activeSession.flashcards,
      quiz: activeSession.quiz,
      postNotes: activeSession.postNotes
    };
  }, [
    scope,
    activeProject,
    activeSession,
    activeGlossary,
    disciplineNames,
    courseAllQa,
    courseAllCards,
    courseAllQuiz,
    courseAllNotes
  ]);

  const applyUpdate = (updater: (nb: StudyNotebook) => StudyNotebook) => {
    const next = updater(activeNotebook);
    if (scope === 'course-all') {
      setCourseAllQa(next.qaHistory);
      setCourseAllCards(next.flashcards);
      setCourseAllQuiz(next.quiz);
      setCourseAllNotes(next.postNotes);
      return;
    }
    onUpdateSession(activeSession.id, (s) => ({
      ...s,
      qaHistory: next.qaHistory,
      flashcards: next.flashcards,
      quiz: next.quiz,
      postNotes: next.postNotes
    }));
  };

  const examAlerts = useMemo(
    () => activeNotebook.segments.filter((s) => Boolean(s.examAlert)),
    [activeNotebook.segments]
  );

  const masteredCount = activeNotebook.flashcards.filter((c) => c.mastered).length;
  const safeCardIndex =
    activeNotebook.flashcards.length > 0
      ? Math.min(cardIndex, activeNotebook.flashcards.length - 1)
      : 0;
  const currentCard: NotebookFlashcard | undefined = activeNotebook.flashcards[safeCardIndex];

  const handleAsk = async (rawQ?: string) => {
    const q = (rawQ ?? questionInput).trim();
    if (!q || isAsking) return;
    setQuestionInput('');
    setIsAsking(true);

    const userMsg: NotebookQaMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      createdAt: new Date().toLocaleTimeString('zh-CN', { hour12: false })
    };

    applyUpdate((nb) => ({ ...nb, qaHistory: [...nb.qaHistory, userMsg] }));

    try {
      const reply = await askNotebookGroundedQuestion({
        notebook: { ...activeNotebook, qaHistory: [...activeNotebook.qaHistory, userMsg] },
        question: q,
        config
      });
      applyUpdate((nb) => ({ ...nb, qaHistory: [...nb.qaHistory, reply] }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Notebook 溯源问答失败');
    } finally {
      setIsAsking(false);
    }
  };

  const handleBuildFlashcards = async () => {
    setIsGeneratingCards(true);
    try {
      const cards = await generateNotebookFlashcards({ notebook: activeNotebook, config });
      setCardIndex(0);
      setCardFlipped(false);
      applyUpdate((nb) => ({ ...nb, flashcards: cards }));
    } catch (err) {
      onError(err instanceof Error ? err.message : '生成记忆闪卡失败');
    } finally {
      setIsGeneratingCards(false);
    }
  };

  const handleToggleMastered = (cardId: string, mastered: boolean) => {
    applyUpdate((nb) => ({
      ...nb,
      flashcards: nb.flashcards.map((c) => (c.id === cardId ? { ...c, mastered } : c))
    }));
    setCardFlipped(false);
    if (safeCardIndex < activeNotebook.flashcards.length - 1) {
      setCardIndex(safeCardIndex + 1);
    }
  };

  const handleBuildQuiz = async () => {
    setIsGeneratingQuiz(true);
    setQuizAnswers({});
    try {
      const questions = await generateNotebookQuiz({ notebook: activeNotebook, config });
      applyUpdate((nb) => ({ ...nb, quiz: questions }));
    } catch (err) {
      onError(err instanceof Error ? err.message : '生成押题测验失败');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleBuildNotes = async () => {
    setIsGeneratingNotes(true);
    try {
      const fakeDeck =
        activeNotebook.slides.length > 0
          ? {
              id: activeNotebook.id,
              fileName: activeNotebook.title,
              courseTitle: activeNotebook.title,
              discipline: disciplineNames.join(' + '),
              slides: activeNotebook.slides,
              glossary: activeGlossary,
              loadedAt: Date.now()
            }
          : null;
      const notes = await generatePostClassNotes({
        segments: activeNotebook.segments,
        deck: fakeDeck,
        config
      });
      applyUpdate((nb) => ({ ...nb, postNotes: notes }));
    } catch (err) {
      onError(err instanceof Error ? err.message : '生成康奈尔笔记失败');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleToggleAudioRecap = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeakingRecap) {
      window.speechSynthesis.cancel();
      setIsSpeakingRecap(false);
      return;
    }

    const summaryText = activeNotebook.postNotes
      ? `课程 ${activeNotebook.title} 考前速听精华。${activeNotebook.postNotes.executiveSummary}。重点提醒：${activeNotebook.postNotes.examAlerts.map((a) => a.detail).join('；')}。`
      : examAlerts.length > 0
        ? `本节 ${activeNotebook.title} 共捕获 ${examAlerts.length} 个核心考点：${examAlerts.map((e) => e.examAlert!.summary).join('；')}。`
        : `当前 ${activeNotebook.title} 共有 ${activeNotebook.segments.length} 条记录，先点生成康奈尔笔记即可收听完整语音精华。`;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(summaryText);
    utter.lang = 'zh-CN';
    utter.rate = 1.08;
    utter.onend = () => setIsSpeakingRecap(false);
    utter.onerror = () => setIsSpeakingRecap(false);
    setIsSpeakingRecap(true);
    window.speechSynthesis.speak(utter);
  };

  const handleExportMd = () => {
    if (!activeNotebook.postNotes) return;
    const md = exportNotesAsMarkdown(activeNotebook.postNotes);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNotebook.title.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_复习笔记.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = activeNotebook.quiz.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="notebook-layout">
      {/* 左侧：科目笔记本管理 + 本科多课次复习导航 */}
      <aside className="notebook-sidebar">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '2px 4px 2px'
          }}
        >
          <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
            科目笔记本 ({projects.length})
          </span>
          <button
            type="button"
            onClick={() => setShowNewCourseForm((v) => !v)}
            style={{
              fontSize: 11.5,
              color: '#38bdf8',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontWeight: 500
            }}
          >
            <Plus size={12} />
            <span>新建科目</span>
          </button>
        </div>

        {showNewCourseForm && (
          <form
            onSubmit={handleCreateCourseSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              padding: 8,
              borderRadius: 10,
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.3)'
            }}
          >
            <input
              ref={newCourseInputRef}
              className="clean-input"
              placeholder="输入科目名（如 线性代数、数字经济）"
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setShowNewCourseForm(false);
                  setNewCourseName('');
                }
              }}
              style={{ padding: '6px 9px', fontSize: 12 }}
            />
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="pill-btn"
                style={{ height: 24, fontSize: 11, padding: '0 8px' }}
                onClick={() => {
                  setShowNewCourseForm(false);
                  setNewCourseName('');
                }}
              >
                取消
              </button>
              <button
                type="submit"
                className="listen-btn"
                style={{ height: 24, fontSize: 11, padding: '0 10px' }}
              >
                创建
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {projects.map((proj) => {
            const isProjActive = proj.id === activeProject.id;
            return (
              <div
                key={proj.id}
                role="button"
                tabIndex={0}
                className={`nb-item ${isProjActive ? 'active' : ''}`}
                style={{ padding: '8px 10px' }}
                onClick={() => {
                  onSelectProject(proj.id);
                  setScope('single');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectProject(proj.id);
                    setScope('single');
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: proj.color,
                        flexShrink: 0
                      }}
                    />
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: isProjActive ? 600 : 500,
                        color: isProjActive ? '#f8fafc' : '#cbd5e1',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {proj.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                    <span style={{ fontSize: 10.5, color: '#64748b' }}>
                      {proj.sessions.length}讲
                    </span>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        className="delete-mini-btn"
                        title={`删除科目「${proj.name}」`}
                        aria-label={`删除科目 ${proj.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteProject(proj.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ height: 1, background: 'var(--border-hairline)', margin: '2px 0' }} />

        <button
          type="button"
          className={`nb-item ${scope === 'course-all' ? 'active' : ''}`}
          onClick={() => {
            setScope('course-all');
            setCardIndex(0);
            setCardFlipped(false);
            setQuizAnswers({});
          }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#38bdf8' }}>
            🌐 整门课合并复习（期中/期末）
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
            汇总「{activeProject.name}」全部 {activeProject.sessions.length} 讲
          </div>
        </button>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 4px 0'
          }}
        >
          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
            本科目课次 ({activeProject.sessions.length} 讲)
          </span>
          <button
            type="button"
            onClick={() => {
              onCreateSession();
              setScope('single');
            }}
            style={{ fontSize: 11.5, color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: 3 }}
          >
            <Plus size={11} />
            <span>新课次</span>
          </button>
        </div>

        {activeProject.sessions.map((sess) => {
          const isSelected = scope === 'single' && sess.id === activeSession.id;
          return (
            <div
              key={sess.id}
              role="button"
              tabIndex={0}
              className={`nb-item ${isSelected ? 'active' : ''}`}
              onClick={() => {
                setScope('single');
                onSelectSession(sess.id);
                setCardIndex(0);
                setCardFlipped(false);
                setQuizAnswers({});
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setScope('single');
                  onSelectSession(sess.id);
                  setCardIndex(0);
                  setCardFlipped(false);
                  setQuizAnswers({});
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {sess.title}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  {sess.reconciliation && (
                    <span style={{ fontSize: 10, color: '#34d399' }}>✓ 已核准</span>
                  )}
                  {activeProject.sessions.length > 1 && (
                    <button
                      type="button"
                      className="delete-mini-btn"
                      title={`删除「${sess.title}」`}
                      aria-label={`删除 ${sess.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(sess.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                {sess.segments.length} 句原声 · {sess.deck ? `${sess.deck.slides.length} 页课件` : '待补传课件'}
              </div>
            </div>
          );
        })}
      </aside>

      {/* 右侧 NotebookLM 级主复习空间 */}
      <section className="notebook-main">
        <div className="notebook-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.01em' }}>
                {activeNotebook.title}
              </h2>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                一手材料：{activeNotebook.segments.length} 条原声 · {activeNotebook.slides.length} 页课件 · {examAlerts.length} 个隐形考点
                {scope === 'single' && activeSession.reconciliation && (
                  <span style={{ color: '#34d399', marginLeft: 8 }}>
                    ✓ 已用课件核准（纠偏 {activeSession.reconciliation.correctedCount} 处）
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
              {scope === 'single' && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadSlideToSession(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => fileInputRef.current?.click()}
                    title="下课收到教授 PDF 后点击补传"
                  >
                    <UploadCloud size={13} color="#38bdf8" />
                    <span>{activeSession.deck ? '更换课件 PDF' : '课后补传课件'}</span>
                  </button>

                  {activeSession.deck && activeSession.segments.length > 0 && (
                    <button
                      type="button"
                      className="listen-btn"
                      disabled={isReconciling}
                      onClick={onReconcileSession}
                      title="拿补传的教授官方 PDF 逐句核准纠偏盲听翻译并对齐页码"
                    >
                      {isReconciling ? <Loader2 size={13} className="spin" /> : <CheckCircle2 size={13} />}
                      <span>{isReconciling ? '核准纠偏中…' : '用课件核准翻译'}</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                className={`pill-btn ${isSpeakingRecap ? 'active' : ''}`}
                onClick={handleToggleAudioRecap}
              >
                {isSpeakingRecap ? <VolumeX size={13} /> : <Volume2 size={13} />}
                <span>{isSpeakingRecap ? '停止速听' : '考前语音速听'}</span>
              </button>

              {activeNotebook.postNotes && (
                <button type="button" className="pill-btn" onClick={handleExportMd}>
                  <Download size={13} />
                  <span>导出 MD</span>
                </button>
              )}
            </div>
          </div>

          {/* 若刚刚完成课件核准，顶部给出精简纠偏提示条 */}
          {scope === 'single' && activeSession.reconciliation && (
            <div
              className="subtle-card"
              style={{
                borderColor: 'rgba(52, 211, 153, 0.35)',
                background: 'rgba(52, 211, 153, 0.06)',
                padding: '10px 13px',
                fontSize: 12
              }}
            >
              <strong style={{ color: '#34d399', marginRight: 8 }}>
                ✓ 课件核准报告（{activeSession.reconciliation.slideFileName}）：
              </strong>
              <span style={{ color: '#e2e8f0' }}>{activeSession.reconciliation.summary}</span>
            </div>
          )}

          <div className="tab-pills" style={{ maxWidth: 560 }}>
            <button
              type="button"
              className={`tab-pill ${subTab === 'qa' ? 'active' : ''}`}
              onClick={() => setSubTab('qa')}
            >
              🎯 溯源问答
            </button>
            <button
              type="button"
              className={`tab-pill ${subTab === 'flashcards' ? 'active' : ''}`}
              onClick={() => setSubTab('flashcards')}
            >
              🃏 记忆闪卡 ({activeNotebook.flashcards.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${subTab === 'quiz' ? 'active' : ''}`}
              onClick={() => setSubTab('quiz')}
            >
              📝 押题测验 ({activeNotebook.quiz.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${subTab === 'notes' ? 'active' : ''}`}
              onClick={() => setSubTab('notes')}
            >
              📋 笔记与考点
            </button>
          </div>

          {subTab === 'qa' && (
            <>
              <div className="notebook-scroll">
                {activeNotebook.qaHistory.length === 0 ? (
                  <div className="subtle-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, color: '#38bdf8' }}>
                      <BookMarked size={16} />
                      <span>Scholar Notebook · 严格溯源一手复习问答</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#94a3b8', lineHeight: 1.65 }}>
                      {scope === 'course-all'
                        ? `正在综合检索「${activeProject.name}」全部 ${activeProject.sessions.length} 讲课堂原声与课件原文，适合期中期末跨章节串讲！`
                        : '只抓本节一手重点并标注具体 PPT 页码与教授原声时间戳。如果刚拿到教授 PDF，建议先点上方「课后补传课件 → 用课件核准翻译」再复习！'}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {STARTER_QUESTIONS.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="quiz-option"
                          onClick={() => handleAsk(q)}
                        >
                          <Sparkles size={12} color="#38bdf8" style={{ display: 'inline', marginRight: 7, verticalAlign: '-1px' }} />
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  activeNotebook.qaHistory.map((msg) => (
                    <div key={msg.id} className={`qa-bubble ${msg.role}`}>
                      <div>{msg.content}</div>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="citation-list">
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#38bdf8' }}>
                            一手出处溯源
                          </div>
                          {msg.citations.map((cit, i) => (
                            <div key={i} className="citation-chip">
                              <strong style={{ color: '#bae6fd', marginRight: 6 }}>[{cit.label}]</strong>
                              <span style={{ color: '#cbd5e1' }}>{cit.quote}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form
                className="command-capsule"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAsk();
                }}
              >
                <input
                  className="capsule-input"
                  style={{ paddingLeft: 6 }}
                  placeholder="针对本课（或整门课）教授原话与课件提问…"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="capsule-send"
                  disabled={isAsking || !questionInput.trim()}
                >
                  {isAsking ? <Loader2 size={14} className="spin" /> : <ArrowUp size={15} />}
                </button>
              </form>
            </>
          )}

          {subTab === 'flashcards' && (
            <div className="notebook-scroll">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, color: '#94a3b8' }}>
                  {activeNotebook.flashcards.length > 0
                    ? `进度：已掌握 ${masteredCount} / ${activeNotebook.flashcards.length} 张（点击卡片翻面）`
                    : '基于一手课堂原声与核准课件生成高频记忆闪卡'}
                </span>
                <button
                  type="button"
                  className="listen-btn"
                  disabled={isGeneratingCards}
                  onClick={handleBuildFlashcards}
                >
                  {isGeneratingCards ? <Loader2 size={13} className="spin" /> : <Layers size={13} />}
                  <span>
                    {isGeneratingCards
                      ? 'AI 提炼中…'
                      : activeNotebook.flashcards.length > 0
                        ? '重新生成闪卡'
                        : '一键生成 8 张高频闪卡'}
                  </span>
                </button>
              </div>

              {currentCard ? (
                <>
                  <div
                    className={`flashcard-stage ${cardFlipped ? 'flipped' : ''}`}
                    onClick={() => setCardFlipped((f) => !f)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="entry-slide-link">
                        {currentCard.tag} · {currentCard.sourceRef}
                      </span>
                      <span style={{ fontSize: 11.5, color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <RotateCw size={12} />
                        {cardFlipped ? '背面 · 精准解析' : '正面 · 点击翻转'}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: cardFlipped ? 15.5 : 21,
                        fontWeight: cardFlipped ? 500 : 600,
                        color: '#ffffff',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {cardFlipped ? currentCard.back : currentCard.front}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b' }}>
                      <span>
                        卡片 {safeCardIndex + 1} / {activeNotebook.flashcards.length}
                      </span>
                      {currentCard.mastered && (
                        <span style={{ color: '#34d399', fontWeight: 600 }}>✓ 已掌握</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      disabled={safeCardIndex === 0}
                      onClick={() => {
                        setCardIndex((i) => Math.max(0, i - 1));
                        setCardFlipped(false);
                      }}
                    >
                      <ChevronLeft size={14} />
                      <span>上一张</span>
                    </button>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="pill-btn"
                        onClick={() => handleToggleMastered(currentCard.id, false)}
                      >
                        还没熟
                      </button>
                      <button
                        type="button"
                        className="listen-btn"
                        onClick={() => handleToggleMastered(currentCard.id, true)}
                      >
                        <CheckCircle2 size={13} />
                        <span>已掌握，下一张</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      className="pill-btn"
                      disabled={safeCardIndex >= activeNotebook.flashcards.length - 1}
                      onClick={() => {
                        setCardIndex((i) => Math.min(activeNotebook.flashcards.length - 1, i + 1));
                        setCardFlipped(false);
                      }}
                    >
                      <span>下一张</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="subtle-card" style={{ padding: 36, textAlign: 'center', color: '#94a3b8' }}>
                  点击右上角「一键生成 8 张高频闪卡」，立即开始主动回忆高效背诵。
                </div>
              )}
            </div>
          )}

          {subTab === 'quiz' && (
            <div className="notebook-scroll">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, color: '#94a3b8' }}>
                  {activeNotebook.quiz.length > 0
                    ? `已作答 ${answeredCount}/${activeNotebook.quiz.length} · 当前答对 ${correctCount} 题`
                    : '基于教授口头重点与核准课件，一键命制 5 道模拟考题'}
                </span>
                <button
                  type="button"
                  className="listen-btn"
                  disabled={isGeneratingQuiz}
                  onClick={handleBuildQuiz}
                >
                  {isGeneratingQuiz ? <Loader2 size={13} className="spin" /> : <GraduationCap size={14} />}
                  <span>{isGeneratingQuiz ? 'AI 出题中…' : '生成 5 道押题模拟测验'}</span>
                </button>
              </div>

              {activeNotebook.quiz.length === 0 ? (
                <div className="subtle-card" style={{ padding: 36, textAlign: 'center', color: '#94a3b8' }}>
                  点击右上角按钮，针对本课（或整门课）教授划过的重点自动出 5 道预测考题并当场批改。
                </div>
              ) : (
                activeNotebook.quiz.map((q, qIdx) => {
                  const picked = quizAnswers[q.id];
                  const hasPicked = typeof picked === 'number';
                  return (
                    <div key={q.id} className="subtle-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 13.5, color: '#f8fafc' }}>
                          {qIdx + 1}. {q.question}
                        </strong>
                        <span className="term-category-pill">{q.sourceRef}</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {q.options.map((opt, oIdx) => {
                          let cls = 'quiz-option';
                          if (hasPicked) {
                            if (oIdx === q.correctIndex) cls += ' correct';
                            else if (oIdx === picked) cls += ' wrong';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              className={cls}
                              disabled={hasPicked}
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {hasPicked && (
                        <div style={{ fontSize: 12, color: '#cbd5e1', paddingTop: 6, borderTop: '1px solid var(--border-hairline)', lineHeight: 1.6 }}>
                          <strong style={{ color: picked === q.correctIndex ? '#34d399' : '#fb7185', marginRight: 6 }}>
                            {picked === q.correctIndex ? '✓ 回答正确！' : `✗ 正确答案：${String.fromCharCode(65 + q.correctIndex)}`}
                          </strong>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {subTab === 'notes' && (
            <div className="notebook-scroll">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, color: '#94a3b8' }}>
                  已捕获 {examAlerts.length} 条隐形考点 / 作业 DDL
                </span>
                <button
                  type="button"
                  className="listen-btn"
                  disabled={isGeneratingNotes}
                  onClick={handleBuildNotes}
                >
                  {isGeneratingNotes ? <Loader2 size={13} className="spin" /> : <FileCheck2 size={13} />}
                  <span>{isGeneratingNotes ? '提炼中…' : '一键生成康奈尔复盘笔记'}</span>
                </button>
              </div>

              {examAlerts.map((seg) => (
                <div
                  key={seg.id}
                  className="subtle-card"
                  style={{ borderColor: 'rgba(245, 158, 11, 0.36)', background: 'rgba(245, 158, 11, 0.07)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#fbbf24', marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                      <AlertTriangle size={12} />
                      {seg.examAlert!.tag}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>
                      {seg.timestamp}{seg.matchedSlidePage ? ` · P${seg.matchedSlidePage}` : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#fffbeb' }}>
                    {seg.examAlert!.summary}
                  </div>
                </div>
              ))}

              {activeNotebook.postNotes && (
                <>
                  <div className="subtle-card">
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#38bdf8', marginBottom: 5 }}>
                      核心脉络总结
                    </div>
                    <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.7 }}>
                      {activeNotebook.postNotes.executiveSummary}
                    </div>
                  </div>

                  {activeNotebook.postNotes.cornellSections.map((sec, idx) => (
                    <div key={idx} className="subtle-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <strong style={{ fontSize: 13.5 }}>{sec.cue}</strong>
                        {sec.slideRef && <span className="entry-slide-link">Slide P{sec.slideRef}</span>}
                      </div>
                      <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.65 }}>{sec.notes}</div>
                    </div>
                  ))}

                  <div className="subtle-card">
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399', marginBottom: 6 }}>
                      课后行动清单
                    </div>
                    {activeNotebook.postNotes.actionItems.map((item, i) => (
                      <div key={i} style={{ fontSize: 12.5, color: '#e2e8f0', marginBottom: 4 }}>
                        · {item}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
