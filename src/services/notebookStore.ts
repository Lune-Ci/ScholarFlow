import type {
  CourseDeck,
  GlossaryTerm,
  PostClassNotes,
  StudyNotebook,
  TranscriptSegment
} from '../types/academic';

const NOTEBOOKS_STORAGE_KEY = 'scholarflow_notebooks_v1';

export function loadAllNotebooks(): StudyNotebook[] {
  try {
    const raw = localStorage.getItem(NOTEBOOKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllNotebooks(list: StudyNotebook[]): void {
  try {
    localStorage.setItem(NOTEBOOKS_STORAGE_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}

export function createNotebookFromLiveSession(params: {
  deck: CourseDeck | null;
  segments: TranscriptSegment[];
  glossary: GlossaryTerm[];
  disciplines: string[];
  sourceLang: string;
  postNotes: PostClassNotes | null;
}): StudyNotebook {
  const now = new Date();
  const dateTag = `${now.getMonth() + 1}/${now.getDate()} ${now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })}`;

  const defaultTitle =
    params.deck?.courseTitle ||
    (params.disciplines.length > 0
      ? `${params.disciplines.slice(0, 2).join(' × ')} 课堂笔记 (${dateTag})`
      : `课堂复习笔记 (${dateTag})`);

  const iso = now.toLocaleString('zh-CN', { hour12: false });

  return {
    id: `nb-${Date.now()}`,
    title: defaultTitle,
    createdAt: iso,
    updatedAt: iso,
    sourceLang: params.sourceLang,
    disciplines: params.disciplines,
    segments: params.segments,
    slides: params.deck?.slides ?? [],
    glossary: params.glossary.slice(0, 40),
    qaHistory: [],
    flashcards: [],
    quiz: [],
    postNotes: params.postNotes
  };
}
