import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  Languages,
  Loader2,
  Sparkles,
  X
} from 'lucide-react';
import type {
  ApiConfig,
  AudioSourceMode,
  CourseProject,
  GlossaryTerm,
  LectureSession,
  LocalEngineStatus,
  SeminarRescueResult,
  TranscriptSegment,
  TranslationTone,
  WindowMode
} from './types/academic';
import {
  ASR_PRESETS,
  DEFAULT_API_CONFIG,
  isLlmReady,
  LLM_PRESETS,
  transcribeAudioChunk
} from './services/llmRouter';
import { parseCourseFile } from './services/pdfParser';
import { DualTrackAudioEngine } from './services/audioCapture';
import {
  buildAsrHotwordPrompt,
  enrichCourseGlossaryWithAI,
  generateInterdisciplinaryTerms,
  generatePostClassNotes,
  generateSeminarRescue,
  runDualStreamInterpretation
} from './services/interpretationEngine';
import { reconcileSessionWithSlides } from './services/reconcileEngine';
import {
  buildTermsFromDisciplines,
  DISCIPLINE_PACKS
} from './data/disciplinePacks';
import {
  createCourseProject,
  createLectureSession,
  loadCourseProjects,
  saveCourseProjects
} from './services/courseProjectStore';
import { DEMO_COURSE_DECK, DEMO_LECTURE_SCRIPT } from './services/demoSession';
import { TopBar } from './components/TopBar';
import { SlideContextPanel } from './components/SlideContextPanel';
import { DualStreamFeed } from './components/DualStreamFeed';
import { AgentCopilotPanel } from './components/AgentCopilotPanel';
import { ScholarNotebookView } from './components/ScholarNotebookView';
import { FloatingHudView } from './components/FloatingHudView';
import { SettingsModal } from './components/SettingsModal';

const STORAGE_KEY = 'scholarflow_api_config_v4';

function loadSavedConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_API_CONFIG;
    return { ...DEFAULT_API_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

function nowTimeString(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false });
}

export const App: React.FC = () => {
  const initialStore = useMemo(() => loadCourseProjects(), []);

  const [windowMode, setWindowMode] = useState<WindowMode>('studio');
  const [workspaceView, setWorkspaceView] = useState<'live' | 'notebook'>('live');
  const [hudOpacity, setHudOpacity] = useState(0.92);
  const [audioSource, setAudioSource] = useState<AudioSourceMode>('demo');
  const [config, setConfig] = useState<ApiConfig>(loadSavedConfig);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [slidesDrawerOpen, setSlidesDrawerOpen] = useState(false);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [localStatus, setLocalStatus] = useState<LocalEngineStatus | null>(null);

  // 多课程“多线程”工作区状态：每个科目独立语言对、独立学科热词、独立多堂课次
  const [projects, setProjects] = useState<CourseProject[]>(initialStore.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialStore.activeProjectId);

  const [activeSlidePage, setActiveSlidePage] = useState<number | null>(null);
  const [isParsingDeck, setIsParsingDeck] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [isExpandingTerms, setIsExpandingTerms] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [capsuleMode, setCapsuleMode] = useState<'rescue' | 'translate'>('rescue');
  const [capsuleInput, setCapsuleInput] = useState('');
  const [activeRescue, setActiveRescue] = useState<SeminarRescueResult | null>(null);
  const [isRescuing, setIsRescuing] = useState(false);
  const [copiedRescue, setCopiedRescue] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const activeSession = useMemo(
    () =>
      activeProject.sessions.find((s) => s.id === activeProject.activeSessionId) ||
      activeProject.sessions[0],
    [activeProject]
  );

  // 当前有效配置：始终把当前课程项目专属的 sourceLang / targetLang 合并进 config
  const effectiveConfig: ApiConfig = useMemo(
    () => ({
      ...config,
      sourceLang: activeProject.sourceLang,
      targetLang: activeProject.targetLang
    }),
    [config, activeProject.sourceLang, activeProject.targetLang]
  );

  // 持久化所有课程项目到本地
  useEffect(() => {
    saveCourseProjects(projects, activeProjectId);
  }, [projects, activeProjectId]);

  const selectedDisciplineNames = useMemo(
    () => [
      ...DISCIPLINE_PACKS.filter((p) => activeProject.disciplines.includes(p.id)).map((p) => p.name),
      ...activeProject.customDisciplines
    ],
    [activeProject.disciplines, activeProject.customDisciplines]
  );

  // 合并当前课程项目的全部热词：个人热词 + 本项目历次课件累积热词 + 所选学科热词
  const activeGlossary = useMemo(() => {
    const merged: GlossaryTerm[] = [];
    const seen = new Set<string>();
    const courseDeckTerms = activeProject.sessions.flatMap((s) => s.deck?.glossary ?? []);
    const sources: GlossaryTerm[] = [
      ...activeProject.customTerms,
      ...courseDeckTerms,
      ...buildTermsFromDisciplines(
        activeProject.disciplines,
        activeProject.sourceLang,
        activeProject.targetLang
      )
    ];
    for (const item of sources) {
      const k = item.term.trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      merged.push(item);
    }
    return merged;
  }, [activeProject]);

  const customTermIds = useMemo(
    () => new Set(activeProject.customTerms.map((t) => t.id)),
    [activeProject.customTerms]
  );

  // Refs for async audio / stream callbacks
  const audioEngineRef = useRef<DualTrackAudioEngine | null>(null);
  const demoTimersRef = useRef<number[]>([]);
  const activeProjectRef = useRef(activeProject);
  const activeSessionRef = useRef(activeSession);
  const effectiveConfigRef = useRef(effectiveConfig);
  const localStatusRef = useRef<LocalEngineStatus | null>(localStatus);
  const activeGlossaryRef = useRef<GlossaryTerm[]>(activeGlossary);
  const disciplineNamesRef = useRef<string[]>(selectedDisciplineNames);

  useEffect(() => {
    activeProjectRef.current = activeProject;
    activeSessionRef.current = activeSession;
    effectiveConfigRef.current = effectiveConfig;
    localStatusRef.current = localStatus;
    activeGlossaryRef.current = activeGlossary;
    disciplineNamesRef.current = selectedDisciplineNames;
  }, [
    activeProject,
    activeSession,
    effectiveConfig,
    localStatus,
    activeGlossary,
    selectedDisciplineNames
  ]);

  const updateProject = useCallback(
    (projectId: string, updater: (p: CourseProject) => CourseProject) => {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updater(p) : p)));
    },
    []
  );

  const updateSession = useCallback(
    (
      projectId: string,
      sessionId: string,
      updater: (s: LectureSession) => LectureSession
    ) => {
      const nowFull = new Date().toLocaleString('zh-CN', { hour12: false });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                sessions: p.sessions.map((s) =>
                  s.id === sessionId ? { ...updater(s), updatedAt: nowFull } : s
                )
              }
            : p
        )
      );
    },
    []
  );

  const saveConfig = (next: ApiConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const stopAll = useCallback(async () => {
    for (const timer of demoTimersRef.current) {
      window.clearTimeout(timer);
    }
    demoTimersRef.current = [];
    if (audioEngineRef.current) {
      await audioEngineRef.current.stop();
      audioEngineRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const refreshLocalStatus = useCallback(async () => {
    if (!window.scholarflow) return;
    try {
      const st = await window.scholarflow.getLocalEngineStatus();
      setLocalStatus(st);
    } catch {
      // ignore
    }
  }, []);

  const startLocalEngine = useCallback(async () => {
    if (!window.scholarflow) return;
    try {
      const st = await window.scholarflow.startLocalEngine();
      setLocalStatus(st);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!window.scholarflow) return;
    window.scholarflow
      .getSystemInfo()
      .then((info) => {
        if (info.platform !== 'darwin') {
          document.body.classList.add('platform-non-mac');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const syncEngine = async () => {
      if (!window.scholarflow) return;
      if (
        config.engineMode === 'hybrid' ||
        config.engineMode === 'local' ||
        config.engineMode === 'gateway'
      ) {
        const st = await window.scholarflow.startLocalEngine().catch(() => null);
        if (st) {
          setLocalStatus(st);
          if (config.engineMode !== 'gateway' && (!st.whisperBinaryFound || !st.whisperModelReady)) {
            setConfig((prev) => {
              if (prev.engineMode === 'cloud' || prev.engineMode === 'gateway') return prev;
              const next: ApiConfig = prev.gatewayUrl
                ? { ...prev, engineMode: 'gateway' }
                : {
                    ...prev,
                    engineMode: 'cloud',
                    asrPreset: 'siliconflow',
                    asrBaseUrl: ASR_PRESETS.siliconflow.baseUrl,
                    asrModel: ASR_PRESETS.siliconflow.model,
                    llmPreset: prev.llmPreset === 'ollama' ? 'siliconflow' : prev.llmPreset,
                    llmBaseUrl:
                      prev.llmPreset === 'ollama'
                        ? LLM_PRESETS.siliconflow.baseUrl
                        : prev.llmBaseUrl
                  };
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
          }
        }
      } else {
        await refreshLocalStatus();
      }
    };
    syncEngine();
  }, [config.engineMode, refreshLocalStatus]);

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  const processSentenceWithDualStream = useCallback(
    async (sourceText: string, speaker: TranscriptSegment['speaker']) => {
      const projId = activeProjectRef.current.id;
      const sessId = activeSessionRef.current.id;
      const currentCfg = effectiveConfigRef.current;
      const segId = `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      updateSession(projId, sessId, (s) => ({
        ...s,
        segments: [
          ...s.segments,
          {
            id: segId,
            timestamp: nowTimeString(),
            speaker,
            sourceText,
            fastTranslation: '',
            stage: 'fast',
            matchedTerms: []
          }
        ]
      }));

      if (!isLlmReady(currentCfg)) {
        const matched = activeGlossaryRef.current
          .filter((g) => sourceText.toLowerCase().includes(g.term.toLowerCase()))
          .map((g) => g.term);

        setTimeout(() => {
          updateSession(projId, sessId, (s) => ({
            ...s,
            segments: s.segments.map((seg) =>
              seg.id === segId
                ? {
                    ...seg,
                    refinedTranslation: `（离线提示：尚未激活邀请码或填写 API Key；已命中「${activeProjectRef.current.name}」热词 ${matched.length > 0 ? matched.join('、') : '0 个'}）`,
                    stage: 'refined',
                    matchedTerms: matched
                  }
                : seg
            )
          }));
        }, 260);
        return;
      }

      try {
        await runDualStreamInterpretation({
          sourceText,
          speaker,
          deck: activeSessionRef.current.deck,
          activeGlossary: activeGlossaryRef.current,
          disciplineNames: disciplineNamesRef.current,
          recentSegments: activeSessionRef.current.segments,
          config: currentCfg,
          onFastToken: (draft) => {
            updateSession(projId, sessId, (s) => ({
              ...s,
              segments: s.segments.map((seg) =>
                seg.id === segId ? { ...seg, fastTranslation: draft } : seg
              )
            }));
          },
          onFastComplete: (draft, latencyMs) => {
            updateSession(projId, sessId, (s) => ({
              ...s,
              segments: s.segments.map((seg) =>
                seg.id === segId
                  ? { ...seg, fastTranslation: draft, latencyFastMs: latencyMs }
                  : seg
              )
            }));
          },
          onSlowComplete: (refined, latencyMs) => {
            if (refined.matchedSlidePage) {
              setActiveSlidePage(refined.matchedSlidePage);
            }
            updateSession(projId, sessId, (s) => ({
              ...s,
              segments: s.segments.map((seg) =>
                seg.id === segId
                  ? {
                      ...seg,
                      refinedTranslation: refined.refinedTranslation || seg.fastTranslation,
                      stage: 'refined',
                      latencySlowMs: latencyMs,
                      matchedSlidePage: refined.matchedSlidePage,
                      matchedTerms: refined.matchedTerms,
                      examAlert: refined.examAlert,
                      culturalNote: refined.culturalNote
                    }
                  : seg
              )
            }));
          }
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : '翻译请求失败');
      }
    },
    [updateSession]
  );

  const startDemoPlayback = useCallback(() => {
    setErrorMsg(null);
    const projId = activeProjectRef.current.id;
    const sessId = activeSessionRef.current.id;

    updateSession(projId, sessId, (s) => ({
      ...s,
      deck: DEMO_COURSE_DECK,
      segments: [],
      reconciliation: null
    }));
    setActiveSlidePage(1);
    setIsRunning(true);

    let cursorMs = 260;
    const timers: number[] = [];

    DEMO_LECTURE_SCRIPT.forEach((item, index) => {
      const segId = `demo-seg-${index}-${Date.now()}`;
      const slowDelay = 1200 + Math.floor(Math.random() * 320);

      timers.push(
        window.setTimeout(() => {
          setActiveSlidePage(item.matchedSlidePage);
          updateSession(projId, sessId, (s) => ({
            ...s,
            segments: [
              ...s.segments,
              {
                id: segId,
                timestamp: nowTimeString(),
                speaker: item.speaker,
                sourceText: item.sourceText,
                fastTranslation: item.fastDraft,
                stage: 'fast',
                matchedSlidePage: item.matchedSlidePage,
                matchedTerms: item.matchedTerms
              }
            ]
          }));
        }, cursorMs)
      );

      timers.push(
        window.setTimeout(() => {
          updateSession(projId, sessId, (s) => ({
            ...s,
            segments: s.segments.map((seg) =>
              seg.id === segId
                ? {
                    ...seg,
                    refinedTranslation: item.refinedTranslation,
                    stage: 'refined',
                    examAlert: item.examAlert,
                    culturalNote: item.culturalNote
                  }
                : seg
            )
          }));
        }, cursorMs + slowDelay)
      );

      cursorMs += 4500;
    });

    timers.push(
      window.setTimeout(() => {
        setIsRunning(false);
      }, cursorMs + 400)
    );

    demoTimersRef.current = timers;
  }, [updateSession]);

  const handleToggleRun = async () => {
    if (isRunning) {
      await stopAll();
      return;
    }
    setErrorMsg(null);

    if (audioSource === 'demo') {
      startDemoPlayback();
      return;
    }

    if (effectiveConfig.engineMode === 'gateway') {
      if (!effectiveConfig.gatewayUrl.trim() || !effectiveConfig.inviteCode.trim()) {
        setErrorMsg('请先点击右上角设置，输入「内测邀请码」激活即可免 Key 实时同传。');
        setSettingsOpen(true);
        return;
      }
    } else if (effectiveConfig.engineMode === 'hybrid') {
      if (window.scholarflow) {
        const st = await window.scholarflow.startLocalEngine();
        setLocalStatus(st);
        if (!st.whisperServerRunning) {
          setErrorMsg('本机 Whisper 语音引擎尚未就绪，请点击右上角设置启动。');
          setSettingsOpen(true);
          return;
        }
      }
      if (!effectiveConfig.llmApiKey.trim()) {
        setErrorMsg('请在右上角设置填入云端翻译 Key 或切回「内测邀请码」模式。');
        setSettingsOpen(true);
        return;
      }
    } else if (effectiveConfig.engineMode === 'local') {
      if (window.scholarflow) {
        const st = await window.scholarflow.startLocalEngine();
        setLocalStatus(st);
        if (!st.whisperServerRunning || !st.ollamaRunning) {
          setErrorMsg('纯本地离线模式需要本机 Whisper 与 Ollama 均已运行。');
          setSettingsOpen(true);
          return;
        }
      }
    } else {
      const effectiveAsrKey =
        effectiveConfig.asrApiKey.trim() || effectiveConfig.llmApiKey.trim();
      if (!effectiveAsrKey || !effectiveConfig.llmApiKey.trim()) {
        setErrorMsg('自带 Key 模式下请先在右上角设置填入 API Key。');
        setSettingsOpen(true);
        return;
      }
    }

    const engine = new DualTrackAudioEngine();
    audioEngineRef.current = engine;
    setIsRunning(true);

    try {
      await engine.start(audioSource, {
        onLevel: () => {},
        onSpeechState: () => {},
        onError: (msg) => {
          setErrorMsg(msg);
          setIsRunning(false);
        },
        onChunkReady: async ({ wavBlob, speaker }) => {
          try {
            const cfg = effectiveConfigRef.current;
            const asrCfg: ApiConfig = {
              ...cfg,
              asrApiKey: cfg.asrApiKey.trim() || cfg.llmApiKey.trim()
            };
            const text = await transcribeAudioChunk({
              config: asrCfg,
              wavBlob,
              hotwordPrompt: buildAsrHotwordPrompt(
                activeSessionRef.current.deck,
                activeGlossaryRef.current,
                disciplineNamesRef.current
              ),
              preferLocalWhisper:
                cfg.engineMode === 'gateway' &&
                Boolean(localStatusRef.current?.whisperServerRunning)
            });
            if (text && text.length >= 2) {
              await processSentenceWithDualStream(text, speaker);
            }
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : '语音识别失败');
          }
        }
      });
    } catch {
      setIsRunning(false);
    }
  };

  const handleUploadDeck = async (file: File) => {
    const projId = activeProject.id;
    const sessId = activeSession.id;
    setIsParsingDeck(true);
    setErrorMsg(null);
    try {
      const parsed = await parseCourseFile(file);
      updateSession(projId, sessId, (s) => ({ ...s, deck: parsed }));
      setActiveSlidePage(1);

      if (isLlmReady(effectiveConfigRef.current)) {
        const enriched = await enrichCourseGlossaryWithAI(parsed, effectiveConfigRef.current);
        updateSession(projId, sessId, (s) =>
          s.deck && s.deck.id === parsed.id
            ? {
                ...s,
                deck: {
                  ...s.deck,
                  discipline: enriched.discipline,
                  glossary: enriched.glossary
                }
              }
            : s
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? `课件解析失败：${err.message}` : '课件解析失败');
    } finally {
      setIsParsingDeck(false);
    }
  };

  const handleReconcileWithSlides = async () => {
    const projId = activeProject.id;
    const sess = activeSession;
    if (!sess.deck) {
      setErrorMsg('请先上传本节课的 PDF 课件，再执行一键核准纠偏。');
      return;
    }
    setIsReconciling(true);
    setErrorMsg(null);
    try {
      const result = await reconcileSessionWithSlides({
        segments: sess.segments,
        deck: sess.deck,
        disciplineNames: selectedDisciplineNames,
        config: effectiveConfigRef.current
      });
      updateSession(projId, sess.id, (s) => ({
        ...s,
        segments: result.updatedSegments,
        reconciliation: result.report
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '课件核准纠偏失败');
    } finally {
      setIsReconciling(false);
    }
  };

  // 课程项目与课次管理
  const handleCreateProject = (name: string) => {
    const created = createCourseProject({
      name,
      sourceLang: activeProject.sourceLang,
      targetLang: activeProject.targetLang
    });
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setActiveSlidePage(null);
  };

  const handleDeleteProject = (projId: string) => {
    setProjects((prev) => {
      if (prev.length <= 1) return prev;
      const remaining = prev.filter((p) => p.id !== projId);
      if (activeProjectId === projId && remaining.length > 0) {
        setActiveProjectId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleCreateSession = () => {
    const maxNum = activeProject.sessions.reduce((acc, s) => {
      const m = s.title.match(/第\s*(\d+)\s*讲/);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, activeProject.sessions.length);
    const created = createLectureSession(maxNum + 1);
    updateProject(activeProject.id, (p) => ({
      ...p,
      sessions: [created, ...p.sessions],
      activeSessionId: created.id
    }));
    setActiveSlidePage(null);
  };

  const handleDeleteSession = (sessId: string) => {
    updateProject(activeProject.id, (p) => {
      if (p.sessions.length <= 1) return p;
      const remaining = p.sessions.filter((s) => s.id !== sessId);
      return {
        ...p,
        sessions: remaining,
        activeSessionId: p.activeSessionId === sessId ? remaining[0].id : p.activeSessionId
      };
    });
  };

  const handleToggleDiscipline = (id: string) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      disciplines: p.disciplines.includes(id)
        ? p.disciplines.filter((x) => x !== id)
        : [...p.disciplines, id]
    }));
  };

  const handleAddCustomDiscipline = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    updateProject(activeProject.id, (p) =>
      p.customDisciplines.includes(cleaned)
        ? p
        : { ...p, customDisciplines: [...p.customDisciplines, cleaned] }
    );
  };

  const handleRemoveCustomDiscipline = (name: string) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      customDisciplines: p.customDisciplines.filter((x) => x !== name)
    }));
  };

  const handleAddGlossaryTerm = (term: GlossaryTerm) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      customTerms: [term, ...p.customTerms]
    }));
  };

  const handleRemoveCustomTerm = (id: string) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      customTerms: p.customTerms.filter((t) => t.id !== id)
    }));
  };

  const handleExpandInterdisciplinaryTerms = async () => {
    if (!isLlmReady(effectiveConfigRef.current)) {
      setErrorMsg('请先点击右上角设置，输入邀请码或 API Key 后即可一键 AI 扩充热词。');
      setSettingsOpen(true);
      return;
    }
    if (selectedDisciplineNames.length === 0) return;

    setIsExpandingTerms(true);
    setErrorMsg(null);
    try {
      const extra = await generateInterdisciplinaryTerms({
        disciplineNames: selectedDisciplineNames,
        sourceLang: effectiveConfigRef.current.sourceLang,
        existingTerms: activeGlossaryRef.current.map((g) => g.term),
        config: effectiveConfigRef.current
      });
      if (extra.length > 0) {
        updateProject(activeProject.id, (p) => ({
          ...p,
          customTerms: [...extra, ...p.customTerms]
        }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 扩充热词失败');
    } finally {
      setIsExpandingTerms(false);
    }
  };

  const handleSwitchMode = async (mode: WindowMode) => {
    setWindowMode(mode);
    if (window.scholarflow) {
      await window.scholarflow.setWindowMode(mode);
      if (mode === 'hud') {
        await window.scholarflow.setWindowOpacity(hudOpacity);
      }
    }
  };

  const handleCapsuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = capsuleInput.trim();
    if (!text) return;
    setCapsuleInput('');

    if (capsuleMode === 'translate') {
      await processSentenceWithDualStream(text, 'Professor');
      return;
    }

    setIsRescuing(true);
    setErrorMsg(null);
    try {
      const res = await generateSeminarRescue({
        chineseIntent: text,
        deck: activeSessionRef.current.deck,
        recentSegments: activeSessionRef.current.segments,
        config: effectiveConfigRef.current
      });
      setActiveRescue(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '发言生成失败');
    } finally {
      setIsRescuing(false);
    }
  };

  const handleGenerateNotes = async () => {
    setIsGeneratingNotes(true);
    setErrorMsg(null);
    try {
      const notes = await generatePostClassNotes({
        segments: activeSessionRef.current.segments,
        deck: activeSessionRef.current.deck,
        config: effectiveConfigRef.current
      });
      updateSession(activeProject.id, activeSession.id, (s) => ({ ...s, postNotes: notes }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '笔记生成失败');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const segments = activeSession.segments;

  if (windowMode === 'hud') {
    return (
      <FloatingHudView
        latestSegment={segments.length > 0 ? segments[segments.length - 1] : null}
        isRunning={isRunning}
        onToggleRun={handleToggleRun}
        opacity={hudOpacity}
        onChangeOpacity={async (v) => {
          setHudOpacity(v);
          if (window.scholarflow) await window.scholarflow.setWindowOpacity(v);
        }}
        onReturnToStudio={() => handleSwitchMode('studio')}
      />
    );
  }

  const examAlertCount = segments.filter((s) => Boolean(s.examAlert)).length;

  return (
    <div className="zen-shell">
      <TopBar
        workspaceView={workspaceView}
        onChangeWorkspaceView={setWorkspaceView}
        projectName={activeProject.name}
        projectColor={activeProject.color}
        sessionTitle={activeSession.title}
        sessionCount={activeProject.sessions.length}
        activeSlidePage={activeSlidePage}
        slidesDrawerOpen={slidesDrawerOpen}
        notesDrawerOpen={notesDrawerOpen}
        examAlertCount={examAlertCount}
        sourceLang={activeProject.sourceLang}
        targetLang={activeProject.targetLang}
        onChangeSourceLang={(lang) =>
          updateProject(activeProject.id, (p) => ({ ...p, sourceLang: lang }))
        }
        onChangeTargetLang={(lang) =>
          updateProject(activeProject.id, (p) => ({ ...p, targetLang: lang }))
        }
        onSwapLanguages={() => {
          const prevSource =
            activeProject.sourceLang === 'auto' ? 'en' : activeProject.sourceLang;
          const prevTarget = activeProject.targetLang;
          if (prevSource === prevTarget) return;
          updateProject(activeProject.id, (p) => ({
            ...p,
            sourceLang: prevTarget,
            targetLang: prevSource
          }));
        }}
        audioSource={audioSource}
        onChangeAudioSource={(m) => {
          if (isRunning) stopAll();
          setAudioSource(m);
        }}
        isRunning={isRunning}
        onToggleRun={handleToggleRun}
        hasApiKey={
          effectiveConfig.engineMode === 'gateway'
            ? Boolean(effectiveConfig.gatewayUrl.trim() && effectiveConfig.inviteCode.trim())
            : effectiveConfig.engineMode === 'hybrid'
              ? Boolean(localStatus?.whisperServerRunning && effectiveConfig.llmApiKey.trim())
              : effectiveConfig.engineMode === 'local'
                ? Boolean(localStatus?.whisperServerRunning && localStatus?.ollamaRunning)
                : Boolean(effectiveConfig.llmApiKey.trim())
        }
        onToggleSlidesDrawer={() => {
          setNotesDrawerOpen(false);
          setSlidesDrawerOpen((v) => !v);
        }}
        onToggleNotesDrawer={() => {
          setSlidesDrawerOpen(false);
          setNotesDrawerOpen((v) => !v);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onSwitchToHud={() => handleSwitchMode('hud')}
      />

      {errorMsg && (
        <div className="toast-error" role="alert">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X size={13} />
          </button>
        </div>
      )}

      {workspaceView === 'notebook' ? (
        <ScholarNotebookView
          projects={projects}
          activeProject={activeProject}
          activeSession={activeSession}
          activeGlossary={activeGlossary}
          disciplineNames={selectedDisciplineNames}
          config={effectiveConfig}
          isReconciling={isReconciling}
          onSelectProject={(id) => {
            if (isRunning) stopAll();
            setActiveProjectId(id);
            setActiveSlidePage(null);
          }}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          onSelectSession={(sessId) =>
            updateProject(activeProject.id, (p) => ({ ...p, activeSessionId: sessId }))
          }
          onCreateSession={handleCreateSession}
          onDeleteSession={handleDeleteSession}
          onUploadSlideToSession={handleUploadDeck}
          onReconcileSession={handleReconcileWithSlides}
          onUpdateSession={(sessId, updater) =>
            updateSession(activeProject.id, sessId, updater)
          }
          onError={(msg) => setErrorMsg(msg)}
        />
      ) : (
        <>
          <DualStreamFeed
            segments={segments}
            glossary={activeGlossary}
            onSelectSlide={(p) => {
              setActiveSlidePage(p);
              setSlidesDrawerOpen(true);
            }}
            onQuickStartDemo={() => {
              setAudioSource('demo');
              startDemoPlayback();
            }}
            onOpenSlidesDrawer={() => setSlidesDrawerOpen(true)}
          />

          <div className="bottom-dock">
            {activeRescue && (
              <div className="rescue-popover">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#38bdf8' }}>
                    可直接照读 · 地道学术发言（
                    {activeProject.sourceLang === 'fr'
                      ? '法语 vous'
                      : activeProject.sourceLang.toUpperCase()}
                    ）
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ height: 24, fontSize: 11, padding: '0 9px' }}
                      onClick={() => {
                        navigator.clipboard.writeText(activeRescue.academicEnglish).catch(() => {});
                        setCopiedRescue(true);
                        setTimeout(() => setCopiedRescue(false), 1500);
                      }}
                    >
                      {copiedRescue ? <Check size={11} /> : <Copy size={11} />}
                      <span>{copiedRescue ? '已复制' : '复制'}</span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 24, height: 24 }}
                      onClick={() => setActiveRescue(null)}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#ffffff', lineHeight: 1.55 }}>
                  {activeRescue.academicEnglish}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  自然口语：{activeRescue.naturalSpoken}
                </div>
                <div style={{ fontSize: 11.5, color: '#fde68a' }}>
                  {activeRescue.pronunciationCues}
                </div>
              </div>
            )}

            <form className="command-capsule" onSubmit={handleCapsuleSubmit}>
              <button
                type="button"
                className="capsule-mode-btn"
                onClick={() => setCapsuleMode((m) => (m === 'rescue' ? 'translate' : 'rescue'))}
                title="点击切换输入模式：发言救急 / 试译一句"
              >
                {capsuleMode === 'rescue' ? (
                  <>
                    <Sparkles size={12} />
                    <span>发言救急</span>
                  </>
                ) : (
                  <>
                    <Languages size={12} />
                    <span>试译一句</span>
                  </>
                )}
              </button>

              <input
                className="capsule-input"
                placeholder={
                  capsuleMode === 'rescue'
                    ? `在「${activeProject.name}」想提问？输入意图，1 秒生成地道发言稿…`
                    : `粘贴任意一句，即刻测试 ${activeProject.sourceLang.toUpperCase()} → ${activeProject.targetLang.toUpperCase()} 双流精译…`
                }
                value={capsuleInput}
                onChange={(e) => setCapsuleInput(e.target.value)}
              />

              <button
                type="submit"
                className="capsule-send"
                disabled={isRescuing || !capsuleInput.trim()}
                aria-label="发送"
              >
                {isRescuing ? <Loader2 size={14} className="spin" /> : <ArrowUp size={15} />}
              </button>
            </form>
          </div>
        </>
      )}

      <SlideContextPanel
        open={slidesDrawerOpen}
        projects={projects}
        activeProject={activeProject}
        activeSession={activeSession}
        activeGlossary={activeGlossary}
        customTermIds={customTermIds}
        activeSlidePage={activeSlidePage}
        isParsing={isParsingDeck}
        isReconciling={isReconciling}
        isExpandingTerms={isExpandingTerms}
        onClose={() => setSlidesDrawerOpen(false)}
        onSelectProject={(id) => {
          if (isRunning) stopAll();
          setActiveProjectId(id);
          setActiveSlidePage(null);
        }}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onSelectSession={(sessId) => {
          if (isRunning) stopAll();
          updateProject(activeProject.id, (p) => ({ ...p, activeSessionId: sessId }));
          setActiveSlidePage(null);
        }}
        onCreateSession={handleCreateSession}
        onDeleteSession={handleDeleteSession}
        onToggleDiscipline={handleToggleDiscipline}
        onAddCustomDiscipline={handleAddCustomDiscipline}
        onRemoveCustomDiscipline={handleRemoveCustomDiscipline}
        onSelectSlide={(p) => setActiveSlidePage(p)}
        onUploadFile={handleUploadDeck}
        onClearDeck={() => {
          updateSession(activeProject.id, activeSession.id, (s) => ({
            ...s,
            deck: null,
            reconciliation: null
          }));
          setActiveSlidePage(null);
        }}
        onReconcileWithSlides={handleReconcileWithSlides}
        onAddGlossaryTerm={handleAddGlossaryTerm}
        onRemoveCustomTerm={handleRemoveCustomTerm}
        onExpandInterdisciplinaryTerms={handleExpandInterdisciplinaryTerms}
      />

      <AgentCopilotPanel
        open={notesDrawerOpen}
        onClose={() => setNotesDrawerOpen(false)}
        segments={segments}
        tone={config.tone}
        onChangeTone={(tone: TranslationTone) => saveConfig({ ...config, tone })}
        postNotes={activeSession.postNotes}
        isGeneratingNotes={isGeneratingNotes}
        onGenerateNotes={handleGenerateNotes}
        onClearSegments={() =>
          updateSession(activeProject.id, activeSession.id, (s) => ({
            ...s,
            segments: [],
            reconciliation: null
          }))
        }
      />

      <SettingsModal
        open={settingsOpen}
        config={effectiveConfig}
        localStatus={localStatus}
        onRefreshLocalStatus={refreshLocalStatus}
        onStartLocalEngine={startLocalEngine}
        onSave={saveConfig}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
