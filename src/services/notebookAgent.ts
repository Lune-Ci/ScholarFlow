import type {
  ApiConfig,
  NotebookCitation,
  NotebookFlashcard,
  NotebookQaMessage,
  NotebookQuizQuestion,
  StudyNotebook
} from '../types/academic';
import { chatJson, isLlmReady, resolveEffectiveLlm } from './llmRouter';

function buildGroundedKnowledgeContext(nb: StudyNotebook): string {
  const slidesBlock =
    nb.slides.length > 0
      ? nb.slides
          .slice(0, 25)
          .map(
            (s) =>
              `[Slide P${s.pageNumber} | ${s.title}]\n${s.content.slice(0, 380)}`
          )
          .join('\n\n')
      : '（本笔记本未上传 PPT 讲义）';

  const transcriptBlock =
    nb.segments.length > 0
      ? nb.segments
          .slice(0, 80)
          .map(
            (seg) =>
              `[${seg.timestamp}${seg.matchedSlidePage ? ` | Slide P${seg.matchedSlidePage}` : ''}] ${seg.speaker}: ${seg.sourceText}\n中文精译: ${seg.refinedTranslation || seg.fastTranslation}${seg.examAlert ? `\n⚡教授考点提示(${seg.examAlert.tag}): ${seg.examAlert.summary}` : ''}`
          )
          .join('\n\n')
      : '（本笔记本暂无课堂语音记录）';

  const vocabBlock =
    nb.glossary.length > 0
      ? nb.glossary
          .slice(0, 24)
          .map((g) => `- ${g.term} = ${g.translation}: ${g.definition}`)
          .join('\n')
      : '';

  return `=== 课程标题 ===
${nb.title}（学科：${nb.disciplines.join(' + ') || '综合'} | 原语种：${nb.sourceLang}）

=== 课件原文（Slides） ===
${slidesBlock.slice(0, 6000)}

=== 课堂一手原声与同传记录（Transcript） ===
${transcriptBlock.slice(0, 8000)}

=== 专业术语表 ===
${vocabBlock.slice(0, 2000)}`;
}

export async function askNotebookGroundedQuestion(params: {
  notebook: StudyNotebook;
  question: string;
  config: ApiConfig;
}): Promise<NotebookQaMessage> {
  const { notebook, question, config } = params;
  const nowStr = new Date().toLocaleTimeString('zh-CN', { hour12: false });

  if (!isLlmReady(config)) {
    return {
      id: `qa-${Date.now()}`,
      role: 'assistant',
      content:
        '请先在右上角设置中激活内测邀请码或填写 API Key，即可基于本课 PPT 与教授原声进行 Notebook 级严格溯源问答。',
      citations: [],
      createdAt: nowStr
    };
  }

  const context = buildGroundedKnowledgeContext(notebook);
  const eff = resolveEffectiveLlm(config);

  interface QaPayload {
    answer: string;
    citations?: NotebookCitation[];
  }

  const recentQa = notebook.qaHistory
    .slice(-4)
    .map((m) => `${m.role === 'user' ? '学生' : '助教'}: ${m.content.slice(0, 260)}`)
    .join('\n');

  const data = await chatJson<QaPayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    maxTokens: 1400,
    messages: [
      {
        role: 'system',
        content: `你是类似 NotebookLM 的高校随堂精准复习智能体（Scholar Notebook）。
核心铁律：
1. **严格基于一手材料作答**：优先依据下方的「教授课堂原声记录」与「PPT 课件原文」精准提炼重点，绝不空泛废话；如果教授原话和 PPT 未提及，请坦诚说明并标注补充知识。
2. **高密度考前友好排版**：用清晰的分点直击核心概念、因果逻辑、公式结论与考试得分点。
3. **提供精确溯源引用（citations）**：从材料中摘出 1~4 条最关键的一手证据，标明页码或时间戳。

请返回严格 JSON：
{
  "answer": "清晰结构化的中文高密度复习解答（关键外语术语保留原词括号标注）",
  "citations": [
    {"sourceType": "transcript 或 slide", "label": "如 10:06 教授原声 或 Slide P3", "quote": "摘录关键原话或讲义句（不超过 90 字）"}
  ]
}`
      },
      {
        role: 'user',
        content: `${context}\n\n=== 近期对话 ===\n${recentQa || '（首轮提问）'}\n\n=== 学生复习提问 ===\n${question}`
      }
    ]
  });

  return {
    id: `qa-${Date.now()}`,
    role: 'assistant',
    content: data.answer || '未能提炼出有效回答，请尝试补充更多课堂记录或上传课件。',
    citations: Array.isArray(data.citations) ? data.citations : [],
    createdAt: nowStr
  };
}

export async function generateNotebookFlashcards(params: {
  notebook: StudyNotebook;
  config: ApiConfig;
}): Promise<NotebookFlashcard[]> {
  const { notebook, config } = params;

  if (!isLlmReady(config)) {
    // 离线演示回退：直接从当前术语表和考点生成闪卡
    const fromAlerts: NotebookFlashcard[] = notebook.segments
      .filter((s) => s.examAlert)
      .map((s, idx) => ({
        id: `fc-alert-${Date.now()}-${idx}`,
        front: `⚡ ${s.examAlert!.tag}：教授重点强调了什么？`,
        back: `${s.examAlert!.summary}\n\n原话：${s.sourceText}`,
        tag: '隐形考点',
        sourceRef: `${s.timestamp}${s.matchedSlidePage ? ` · Slide P${s.matchedSlidePage}` : ''}`,
        mastered: false
      }));

    const fromVocab: NotebookFlashcard[] = notebook.glossary.slice(0, 6).map((g, idx) => ({
      id: `fc-vocab-${Date.now()}-${idx}`,
      front: g.term,
      back: `${g.translation} — ${g.definition}`,
      tag: '高频术语',
      sourceRef: g.category || '学科词库',
      mastered: false
    }));

    return [...fromAlerts, ...fromVocab];
  }

  const context = buildGroundedKnowledgeContext(notebook);
  const eff = resolveEffectiveLlm(config);

  interface CardsPayload {
    flashcards?: Array<{
      front: string;
      back: string;
      tag: '高频术语' | '隐形考点' | '核心概念' | '公式推导';
      sourceRef: string;
    }>;
  }

  const data = await chatJson<CardsPayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    maxTokens: 1600,
    messages: [
      {
        role: 'system',
        content: `你是高校主动回忆（Active Recall）考前闪卡教练。请基于本课一手课堂记录、PPT 讲义与术语表，提炼 8 张最值得考前背诵的高频记忆闪卡（优先覆盖教授口头强调的隐形考点、核心外语术语、关键因果机制与公式）。
返回严格 JSON：
{
  "flashcards": [
    {
      "front": "正面问题或外语核心概念（简明犀利，激发回忆）",
      "back": "背面精准中文答案 + 关键外语得分词 + 1句记忆要点",
      "tag": "高频术语|隐形考点|核心概念|公式推导",
      "sourceRef": "来源标注，如 Slide P3 或 10:06 教授原声"
    }
  ]
}`
      },
      {
        role: 'user',
        content: context
      }
    ]
  });

  return (data.flashcards ?? []).map((c, idx) => ({
    id: `fc-${Date.now()}-${idx}`,
    front: c.front,
    back: c.back,
    tag: c.tag || '核心概念',
    sourceRef: c.sourceRef || '课堂一手重点',
    mastered: false
  }));
}

export async function generateNotebookQuiz(params: {
  notebook: StudyNotebook;
  config: ApiConfig;
}): Promise<NotebookQuizQuestion[]> {
  const { notebook, config } = params;

  if (!isLlmReady(config)) {
    return [
      {
        id: `q-demo-${Date.now()}`,
        question: '请先激活邀请码或配置模型 Key，即可基于本节课教授原话与课件一键生成 5 道期中/期末预测考题！',
        options: ['去右上角设置激活邀请码', '回到课堂录制或导入课件 PDF'],
        correctIndex: 0,
        explanation: '激活后 Scholar Notebook 会严格基于本节课的一手原声与 PPT 讲义生成精准押题测验。',
        sourceRef: '系统提示'
      }
    ];
  }

  const context = buildGroundedKnowledgeContext(notebook);
  const eff = resolveEffectiveLlm(config);

  interface QuizPayload {
    questions?: Array<{
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      sourceRef: string;
    }>;
  }

  const data = await chatJson<QuizPayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    maxTokens: 1800,
    messages: [
      {
        role: 'system',
        content: `你是高校教授出题助手。请严格基于下方「教授课堂原声与课件原文」，命制 5 道高质量期中/期末预测单选题（重点押注教授口头提醒的隐形考点、易混淆学术概念与实证方法）。每题 4 个选项（A/B/C/D 含义清晰，干扰项有学术迷惑性）。
返回严格 JSON：
{
  "questions": [
    {
      "question": "中文题干（关键外语术语保留原词）",
      "options": ["选项1文本", "选项2文本", "选项3文本", "选项4文本"],
      "correctIndex": 0,
      "explanation": "为什么选这一项 + 考试得分点提醒",
      "sourceRef": "如 Slide P3 · 教授强调"
    }
  ]
}`
      },
      {
        role: 'user',
        content: context
      }
    ]
  });

  return (data.questions ?? []).map((q, idx) => ({
    id: `quiz-${Date.now()}-${idx}`,
    question: q.question,
    options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ['A', 'B'],
    correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
    explanation: q.explanation || '',
    sourceRef: q.sourceRef || '课堂原声/课件'
  }));
}
