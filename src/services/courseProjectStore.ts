import type { CourseProject, LectureSession } from '../types/academic';

const PROJECTS_STORAGE_KEY = 'scholarflow_course_projects_v1';
const ACTIVE_PROJECT_KEY = 'scholarflow_active_project_v1';

export const PROJECT_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#f472b6',
  '#fb923c'
];

export function createLectureSession(index: number, title?: string): LectureSession {
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}/${now.getDate()}`;
  const full = now.toLocaleString('zh-CN', { hour12: false });
  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || `第 ${index} 讲 (${dateStr})`,
    createdAt: full,
    updatedAt: full,
    segments: [],
    deck: null,
    reconciliation: null,
    qaHistory: [],
    flashcards: [],
    quiz: [],
    postNotes: null
  };
}

export function createCourseProject(params: {
  name: string;
  sourceLang?: string;
  targetLang?: string;
  disciplines?: string[];
  color?: string;
}): CourseProject {
  const firstSession = createLectureSession(1);
  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || '未命名课程',
    color: params.color || PROJECT_COLORS[Math.floor(Math.random() * PROJECT_COLORS.length)],
    sourceLang: params.sourceLang || 'fr',
    targetLang: params.targetLang || 'zh-CN',
    disciplines: params.disciplines || [],
    customDisciplines: [],
    customTerms: [],
    sessions: [firstSession],
    activeSessionId: firstSession.id,
    createdAt: new Date().toLocaleString('zh-CN', { hour12: false })
  };
}

function buildStarterProjects(): CourseProject[] {
  return [
    createCourseProject({
      name: '环境经济学与公共政策',
      sourceLang: 'fr',
      targetLang: 'zh-CN',
      disciplines: ['environment', 'economics', 'public_policy'],
      color: '#34d399'
    }),
    createCourseProject({
      name: '微积分与数学分析',
      sourceLang: 'fr',
      targetLang: 'zh-CN',
      disciplines: ['math_stats'],
      color: '#38bdf8'
    }),
    createCourseProject({
      name: '大学物理与工程',
      sourceLang: 'fr',
      targetLang: 'zh-CN',
      disciplines: ['physics', 'ee_telecom'],
      color: '#a78bfa'
    })
  ];
}

export function loadCourseProjects(): {
  projects: CourseProject[];
  activeProjectId: string;
} {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CourseProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const savedActive = localStorage.getItem(ACTIVE_PROJECT_KEY);
        const activeId =
          savedActive && parsed.some((p) => p.id === savedActive)
            ? savedActive
            : parsed[0].id;
        return { projects: parsed, activeProjectId: activeId };
      }
    }
  } catch {
    // fallback to defaults
  }

  const starters = buildStarterProjects();
  saveCourseProjects(starters, starters[0].id);
  return { projects: starters, activeProjectId: starters[0].id };
}

export function saveCourseProjects(projects: CourseProject[], activeProjectId: string): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId);
  } catch {
    // ignore quota errors
  }
}
