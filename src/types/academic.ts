export type WindowMode = 'studio' | 'hud';

export type AudioSourceMode = 'system' | 'mic' | 'dual' | 'demo';

export type TranslationTone = 'academic' | 'colloquial' | 'exam';

export type EngineMode = 'gateway' | 'hybrid' | 'cloud' | 'local';

export type LlmProviderPreset =
  | 'gemini'
  | 'ollama'
  | 'deepseek'
  | 'siliconflow'
  | 'openai'
  | 'openrouter'
  | 'custom';

export type AsrProviderPreset =
  | 'local_whisper'
  | 'groq'
  | 'openai'
  | 'siliconflow'
  | 'custom';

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

export interface ApiConfig {
  engineMode: EngineMode;
  gatewayUrl: string;
  inviteCode: string;
  llmPreset: LlmProviderPreset;
  llmBaseUrl: string;
  llmApiKey: string;
  fastModel: string;
  slowModel: string;
  asrPreset: AsrProviderPreset;
  asrBaseUrl: string;
  asrApiKey: string;
  asrModel: string;
  sourceLang: string;
  targetLang: string;
  tone: TranslationTone;
}

export interface SlidePage {
  pageNumber: number;
  title: string;
  content: string;
  keyPoints: string[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  translation: string;
  definition: string;
  pronunciationHint?: string;
  category?: string;
}

export interface CourseDeck {
  id: string;
  fileName: string;
  courseTitle: string;
  discipline: string;
  slides: SlidePage[];
  glossary: GlossaryTerm[];
  loadedAt: number;
}

export interface ExamAlert {
  level: 'high' | 'medium';
  tag: '隐形考点' | '作业/DDL' | '公式推导' | '教授强调';
  summary: string;
}

export interface TranscriptSegment {
  id: string;
  timestamp: string;
  speaker: 'Professor' | 'You' | 'Classmate';
  sourceText: string;
  fastTranslation: string;
  refinedTranslation?: string;
  stage: 'listening' | 'fast' | 'refined';
  latencyFastMs?: number;
  latencySlowMs?: number;
  matchedSlidePage?: number;
  matchedTerms: string[];
  examAlert?: ExamAlert;
  culturalNote?: string;
}

export interface SeminarRescueResult {
  id: string;
  chineseIntent: string;
  academicEnglish: string;
  naturalSpoken: string;
  pronunciationCues: string;
  academicNuance: string;
  createdAt: string;
}

export interface PostClassNotes {
  generatedAt: string;
  courseTitle: string;
  executiveSummary: string;
  cornellSections: Array<{
    cue: string;
    notes: string;
    slideRef?: number;
  }>;
  examAlerts: Array<{
    tag: string;
    detail: string;
    timestamp: string;
  }>;
  actionItems: string[];
  keyVocab: Array<{
    term: string;
    translation: string;
    contextExample: string;
  }>;
}

export interface NotebookCitation {
  sourceType: 'slide' | 'transcript';
  label: string;
  quote: string;
}

export interface NotebookQaMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: NotebookCitation[];
  createdAt: string;
}

export interface NotebookFlashcard {
  id: string;
  front: string;
  back: string;
  tag: '高频术语' | '隐形考点' | '核心概念' | '公式推导';
  sourceRef: string;
  mastered: boolean;
}

export interface NotebookQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceRef: string;
}

export interface StudyNotebook {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  sourceLang: string;
  disciplines: string[];
  segments: TranscriptSegment[];
  slides: SlidePage[];
  glossary: GlossaryTerm[];
  qaHistory: NotebookQaMessage[];
  flashcards: NotebookFlashcard[];
  quiz: NotebookQuizQuestion[];
  postNotes: PostClassNotes | null;
}

export interface ReconciliationCorrection {
  segmentId: string;
  beforeSource: string;
  afterSource: string;
  beforeTranslation: string;
  afterTranslation: string;
  reason: string;
  matchedSlidePage?: number;
}

export interface ReconciliationReport {
  reconciledAt: string;
  slideFileName: string;
  totalChecked: number;
  correctedCount: number;
  summary: string;
  corrections: ReconciliationCorrection[];
}

export interface LectureSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  segments: TranscriptSegment[];
  deck: CourseDeck | null;
  reconciliation: ReconciliationReport | null;
  qaHistory: NotebookQaMessage[];
  flashcards: NotebookFlashcard[];
  quiz: NotebookQuizQuestion[];
  postNotes: PostClassNotes | null;
}

export interface CourseProject {
  id: string;
  name: string;
  color: string;
  sourceLang: string;
  targetLang: string;
  disciplines: string[];
  customDisciplines: string[];
  customTerms: GlossaryTerm[];
  sessions: LectureSession[];
  activeSessionId: string;
  createdAt: string;
}

declare global {
  interface Window {
    scholarflow?: {
      setWindowMode: (mode: WindowMode) => Promise<void>;
      setWindowOpacity: (opacity: number) => Promise<void>;
      toggleAlwaysOnTop: (flag: boolean) => Promise<boolean>;
      getSystemInfo: () => Promise<{
        platform: string;
        arch: string;
        electron: string;
        micAccess: string;
      }>;
      requestMicPermission: () => Promise<boolean>;
      getLocalEngineStatus: () => Promise<LocalEngineStatus>;
      startLocalEngine: () => Promise<LocalEngineStatus>;
    };
  }
}
