import type {
  ApiConfig,
  CourseDeck,
  ExamAlert,
  GlossaryTerm,
  PostClassNotes,
  SeminarRescueResult,
  TranscriptSegment
} from '../types/academic';
import {
  chatJson,
  isLlmReady,
  resolveEffectiveLlm,
  streamChatCompletion
} from './llmRouter';

const LANGUAGE_META: Record<
  string,
  {
    name: string;
    short: string;
    academicHints: string;
    rescueRole: string;
    rescueFormalLabel: string;
    rescueCasualLabel: string;
  }
> = {
  'zh-CN': {
    name: '中文',
    short: '中',
    academicHints: '【中文学术规范】表达自然凝练、逻辑清晰，保留国际通用专业缩写括号标注，消除翻译腔。',
    rescueRole:
      '你是顶尖高校中文学术表达教练。academicEnglish 字段输出正式学术中文发言；naturalSpoken 字段输出讨论课自然中文口语。',
    rescueFormalLabel: '正式学术中文',
    rescueCasualLabel: '讨论课自然中文'
  },
  fr: {
    name: '法语',
    short: 'FR',
    academicHints:
      '【法语高校专精规则】CM=大课(Cours Magistral)、TD=习题讨论课(Travaux Dirigés)、TP=实验课、partiel=期中/阶段考试、rattrapage=补考、mémoire=论文；口语衔接词 du coup=so/所以、en fait=actually/其实、quand même=still/毕竟；严防假朋友（actuellement=currently/目前、éventuellement=possibly/可能、assister à=attend/听课）；严格核对星期（lundi/mardi/mercredi/jeudi/vendredi）、数字与否定词（ne...pas/sans），绝不可翻反！',
    rescueRole:
      '你是法国顶尖高校（索邦/巴政/高商/工程师学院）法语学术口语教练。请把用户的发言意图转化为地道法语：academicEnglish 字段输出对教授的正式敬称（vous）学术法语；naturalSpoken 字段输出小组 TD 讨论的自然（tu/on）法语；pronunciationCues 标注法语连诵(liaison)与重音停顿。',
    rescueFormalLabel: '正式学术法语 (vous)',
    rescueCasualLabel: 'TD 小组自然法语'
  },
  en: {
    name: '英语',
    short: 'EN',
    academicHints:
      '【英语高校专精规则】严格核对星期、数字、否定词与专业缩写；口语衔接词自然地道，学术表达精准无翻译腔。',
    rescueRole:
      '你是英美顶尖高校学术口语教练。请把用户的意图转化为地道、自信、符合西方课堂礼仪的英文发言稿。',
    rescueFormalLabel: '正式学术英语',
    rescueCasualLabel: '小组自然英语'
  },
  de: {
    name: '德语',
    short: 'DE',
    academicHints:
      '【德语高校专精规则】Vorlesung=大课、Übung/Seminar=研讨课、Klausur=闭卷考；注意框形结构与动词后置逻辑，严格核对时间、数字与否定词（nicht/kein）。',
    rescueRole:
      '你是德国顶尖高校德语学术口语教练。academicEnglish 字段输出正式敬称（Sie）学术德语；naturalSpoken 输出同学讨论版德语；pronunciationCues 标注德语重音与断句。',
    rescueFormalLabel: '正式学术德语 (Sie)',
    rescueCasualLabel: 'Seminar 自然德语'
  },
  ja: {
    name: '日语',
    short: 'JA',
    academicHints:
      '【日语高校专精规则】ゼミ=研讨课、レジュメ=讲义提纲、単位=学分、レポート=论文；注意主语省略与句尾否定反转，严格核对星期与数字。',
    rescueRole:
      '你是日本顶尖大学学术口语教练。academicEnglish 字段输出敬语（です/ます/謙譲語）发言；naturalSpoken 输出ゼミ讨论自然日语；pronunciationCues 标注读音与停顿。',
    rescueFormalLabel: '正式敬语学术日语',
    rescueCasualLabel: 'ゼミ自然日语'
  },
  es: {
    name: '西班牙语',
    short: 'ES',
    academicHints:
      '【西班牙语高校专精规则】注意主语省略、虚拟式语气与学术术语精准对译，严格核对星期、数字与否定词。',
    rescueRole:
      '你是西班牙/拉美高校学术口语教练。academicEnglish 字段输出正式学术西语；naturalSpoken 输出轻松讨论西语；pronunciationCues 标注西语重音节。',
    rescueFormalLabel: '正式学术西语',
    rescueCasualLabel: '课堂自然西语'
  },
  ko: {
    name: '韩语',
    short: 'KO',
    academicHints:
      '【韩语高校专精规则】注意敬语层级、句尾否定与专业术语精准映射，严格核对时间与数字。',
    rescueRole:
      '你是韩国顶尖高校学术口语教练。academicEnglish 输出正式敬语韩语发言；naturalSpoken 输出小组讨论自然韩语。',
    rescueFormalLabel: '正式学术韩语',
    rescueCasualLabel: '小组自然韩语'
  }
};

export function getLangMeta(lang: string) {
  return (
    LANGUAGE_META[lang] || {
      name: lang === 'auto' ? '自动识别语种' : lang,
      short: lang.toUpperCase(),
      academicHints: '严格核对星期、数字、否定词与专业术语，忠实原意并消除翻译腔。',
      rescueRole:
        '你是顶尖高校多语种学术口语教练，请结合课堂授课语种将用户的意图转化为地道、得体的学术发言稿。',
      rescueFormalLabel: '正式学术发言',
      rescueCasualLabel: '小组自然讨论'
    }
  );
}

export function buildAsrHotwordPrompt(
  deck: CourseDeck | null,
  activeGlossary: GlossaryTerm[],
  disciplineNames: string[] = []
): string {
  const terms = activeGlossary.slice(0, 32).map((g) => g.term);
  const title = deck?.courseTitle || disciplineNames.join(' + ') || 'University Lecture';
  if (terms.length === 0 && !deck && disciplineNames.length === 0) return '';
  return `Academic lecture on ${title}. Key terms: ${terms.join(', ')}.`;
}

function formatGlossaryContext(glossary: GlossaryTerm[]): string {
  if (glossary.length === 0) return '（暂无特定术语表）';
  return glossary
    .slice(0, 36)
    .map((g) => `- ${g.term} => ${g.translation}（${g.definition}）`)
    .join('\n');
}

export async function generateInterdisciplinaryTerms(params: {
  disciplineNames: string[];
  sourceLang: string;
  existingTerms: string[];
  config: ApiConfig;
}): Promise<GlossaryTerm[]> {
  const { disciplineNames, sourceLang, existingTerms, config } = params;
  if (!isLlmReady(config) || disciplineNames.length === 0) {
    return [];
  }

  const langMeta = getLangMeta(sourceLang);
  const targetMeta = getLangMeta(config.targetLang);
  const eff = resolveEffectiveLlm(config);

  interface GenPayload {
    terms?: Array<{
      term: string;
      translation: string;
      definition: string;
      pronunciationHint?: string;
    }>;
  }

  const res = await chatJson<GenPayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.fastModel,
    maxTokens: 1200,
    messages: [
      {
        role: 'system',
        content: `你是顶尖高校跨学科研究助教。用户正在学习交叉学科组合【${disciplineNames.join(' × ')}】，当前翻译方向为【${langMeta.name} → ${targetMeta.name}】。请生成 10 个该交叉领域课堂上最高频、最容易听偏或翻错的${langMeta.name}专业术语（避免与已有词汇重复），并给出地道的${targetMeta.name}学术译名，返回严格 JSON：
{"terms":[{"term":"地道${langMeta.name}原词（保留重音符号）","translation":"精准${targetMeta.name}学术译名","definition":"15-30字核心解释","pronunciationHint":"发音或简称提示（可选）"}]}`
      },
      {
        role: 'user',
        content: `已有词汇（请勿重复）：${existingTerms.slice(0, 40).join(', ')}`
      }
    ]
  });

  const label = `交叉AI · ${disciplineNames.slice(0, 2).join('×')}`;
  return (res.terms ?? []).map((t, idx) => ({
    id: `ai-cross-${Date.now()}-${idx}`,
    term: t.term,
    translation: t.translation,
    definition: t.definition,
    pronunciationHint: t.pronunciationHint,
    category: label
  }));
}

function formatSlidesIndex(deck: CourseDeck | null): string {
  if (!deck || deck.slides.length === 0) return '（无课件页码信息）';
  return deck.slides
    .slice(0, 30)
    .map((s) => `P${s.pageNumber} [${s.title}]: ${s.keyPoints.join(' | ').slice(0, 160)}`)
    .join('\n');
}

export async function enrichCourseGlossaryWithAI(
  deck: CourseDeck,
  config: ApiConfig
): Promise<{ discipline: string; glossary: GlossaryTerm[] }> {
  if (!isLlmReady(config)) {
    return { discipline: deck.discipline, glossary: deck.glossary };
  }

  const condensed = deck.slides
    .slice(0, 20)
    .map((s) => `[P${s.pageNumber} ${s.title}]\n${s.content.slice(0, 400)}`)
    .join('\n\n')
    .slice(0, 9000);

  interface ExtractedPayload {
    discipline?: string;
    terms?: Array<{
      term: string;
      translation: string;
      definition: string;
      pronunciationHint?: string;
      category?: string;
    }>;
  }

  const eff = resolveEffectiveLlm(config);
  const targetMeta = getLangMeta(config.targetLang);
  const result = await chatJson<ExtractedPayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.fastModel,
    maxTokens: 1500,
    messages: [
      {
        role: 'system',
        content:
          `你是顶尖高校学科助教与多语种同声传译专家。请从用户上传的学术课件中，抽取最核心的 12~18 个专业术语（保留原语种拼写与重音符号），并翻译为地道【${targetMeta.name}】学术译名，返回严格 JSON：{"discipline":"学科方向","terms":[{"term":"原语种词","translation":"地道${targetMeta.name}学术译名","definition":"15-35字通俗学术解释","pronunciationHint":"口音/连读易错提示（可选）","category":"核心概念/公式/指标"}]}`
      },
      {
        role: 'user',
        content: `课程标题：${deck.courseTitle}\n\n课件内容：\n${condensed}`
      }
    ]
  });

  const terms: GlossaryTerm[] = (result.terms ?? []).map((t, i) => ({
    id: `ai-term-${i}-${Date.now()}`,
    term: t.term,
    translation: t.translation,
    definition: t.definition,
    pronunciationHint: t.pronunciationHint,
    category: t.category || '核心术语'
  }));

  return {
    discipline: result.discipline || deck.discipline,
    glossary: terms.length > 0 ? terms : deck.glossary
  };
}

export interface DualStreamRefineResult {
  refinedTranslation: string;
  matchedSlidePage?: number;
  matchedTerms: string[];
  examAlert?: ExamAlert;
  culturalNote?: string;
}

export async function runDualStreamInterpretation(params: {
  sourceText: string;
  speaker: TranscriptSegment['speaker'];
  deck: CourseDeck | null;
  activeGlossary?: GlossaryTerm[];
  disciplineNames?: string[];
  recentSegments: TranscriptSegment[];
  config: ApiConfig;
  onFastToken: (draftText: string) => void;
  onFastComplete: (draftText: string, latencyMs: number) => void;
  onSlowComplete: (refined: DualStreamRefineResult, latencyMs: number) => void;
}): Promise<void> {
  const {
    sourceText,
    speaker,
    deck,
    activeGlossary,
    disciplineNames = [],
    recentSegments,
    config,
    onFastToken,
    onFastComplete,
    onSlowComplete
  } = params;

  const glossaryBlock = formatGlossaryContext(activeGlossary ?? deck?.glossary ?? []);
  const slidesBlock = formatSlidesIndex(deck);
  const disciplineLine =
    disciplineNames.length > 0 ? `当前学科背景：${disciplineNames.join(' + ')}\n` : '';
  const langMeta = getLangMeta(config.sourceLang);
  const targetMeta = getLangMeta(config.targetLang);
  const toneGuide =
    config.tone === 'academic'
      ? `严谨流畅的【${targetMeta.name}】学术口译风格，必要时保留关键缩写`
      : config.tone === 'exam'
        ? `极简提炼直击考点的【${targetMeta.name}】风格，突出核心结论与因果关系`
        : `自然地道的【${targetMeta.name}】口语风格，消除机械翻译腔`;

  const recentContext = recentSegments
    .slice(-5)
    .map((s) => `[${s.speaker}] ${s.sourceText} -> ${s.refinedTranslation || s.fastTranslation}`)
    .join('\n');

  const eff = resolveEffectiveLlm(config);
  const fastStart = performance.now();
  const slowStart = performance.now();

  // 1) 快轨流式首包（Fast Stream）：极低延迟稳态出字
  const fastPromise = streamChatCompletion({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.fastModel,
    temperature: 0.1,
    maxTokens: 280,
    messages: [
      {
        role: 'system',
        content: `你是超低延迟实时【${langMeta.name} → ${targetMeta.name}】同声传译引擎（快轨）。只直接输出【${targetMeta.name}】译文，不要解释，不要引号。\n${disciplineLine}${langMeta.academicHints}\n${targetMeta.academicHints}\n风格要求：${toneGuide}\n优先采用以下专业术语译名：\n${glossaryBlock}`
      },
      {
        role: 'user',
        content: sourceText
      }
    ],
    onToken: onFastToken
  }).then((draft) => {
    onFastComplete(draft, Math.round(performance.now() - fastStart));
    return draft;
  });

  // 2) 慢轨上下文学术精译 + PPT页码对齐 + 隐形考点预警（Slow Academic Refiner）
  const slowPromise = chatJson<DualStreamRefineResult>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    temperature: 0.1,
    maxTokens: 560,
    messages: [
      {
        role: 'system',
        content: `你是顶级高校随行【${langMeta.name} → ${targetMeta.name}】学术同传智能体（慢轨精修引擎）。请结合学科背景、课件大纲、术语表和前文语境，将当前发言精准译为【${targetMeta.name}】并返回严格 JSON：
${disciplineLine}${langMeta.academicHints}
${targetMeta.academicHints}
返回 JSON 字段：
1. refinedTranslation：必须严格使用【${targetMeta.name}】输出！比机器直译更地道、无翻译腔、严格忠实于时间/星期/数字/否定词、严格对齐术语表的高精度译文（风格：${toneGuide}）。
2. matchedSlidePage：如果与某页课件高度对应，返回页码数字（否则 null）。
3. matchedTerms：本句中命中的原语种专业术语字符串数组。
4. examAlert：如果教授明确提到考试重点、期中/期末/partiel/Klausur、公式必考、作业截止日期、或“PPT上没写但很重要”的隐形考点，返回 {"level":"high","tag":"隐形考点|作业/DDL|公式推导|教授强调","summary":"25字以内精炼提醒"}；否则 null。
5. culturalNote：如果句子包含当地高校课堂潜台词/学术委婉表达/口语典故，用一句话点破；否则 null。

课件索引：
${slidesBlock}

专业术语表：
${glossaryBlock}`
      },
      {
        role: 'user',
        content: `前文语境：\n${recentContext || '（开场第一句）'}\n\n当前发言 [${speaker}]：\n${sourceText}`
      }
    ]
  }).then((refined) => {
    onSlowComplete(
      {
        refinedTranslation: refined.refinedTranslation || '',
        matchedSlidePage: refined.matchedSlidePage ?? undefined,
        matchedTerms: Array.isArray(refined.matchedTerms) ? refined.matchedTerms : [],
        examAlert: refined.examAlert ?? undefined,
        culturalNote: refined.culturalNote ?? undefined
      },
      Math.round(performance.now() - slowStart)
    );
  });

  await Promise.all([fastPromise, slowPromise]);
}

export async function generateSeminarRescue(params: {
  chineseIntent: string;
  deck: CourseDeck | null;
  recentSegments: TranscriptSegment[];
  config: ApiConfig;
}): Promise<SeminarRescueResult> {
  const { chineseIntent, deck, recentSegments, config } = params;
  const nowStr = new Date().toLocaleTimeString('zh-CN', { hour12: false });

  if (!isLlmReady(config)) {
    // 演示模式离线智能回退，让用户在无 API Key 时也能直观体验 Seminar 救急效果
    return {
      id: `rescue-${Date.now()}`,
      chineseIntent,
      academicEnglish:
        "Building on your point about gradient variance, I was wondering whether adaptive step-size methods like Adam might still generalize worse than SGD with L2 regularization on noisy financial datasets?",
      naturalSpoken:
        "Actually, following up on that—since financial returns are pretty noisy, do you think Adam could end up overfitting compared to plain SGD with weight decay?",
      pronunciationCues:
        "重音提示：BUILD-ing on your point / ADAP-tive step-size / GEN-eralize worse（语速放慢 15%，先说 Building on your point 立刻显得非常专业）",
      academicNuance:
        "西方 Seminar 极度看重「先承接对方观点再提疑问」(Building on your point...)，直接说 'I disagree' 会显得生硬。",
      createdAt: nowStr
    };
  }

  const recent = recentSegments
    .slice(-6)
    .map((s) => `${s.speaker}: ${s.sourceText}`)
    .join('\n');

  const langMeta = getLangMeta(config.sourceLang);

  interface RescuePayload {
    academicEnglish: string;
    naturalSpoken: string;
    pronunciationCues: string;
    academicNuance: string;
  }

  const eff = resolveEffectiveLlm(config);
  const data = await chatJson<RescuePayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    messages: [
      {
        role: 'system',
        content: `${langMeta.rescueRole}
当前课堂授课语言：${langMeta.name}（务必使用${langMeta.name}生成发言稿！）。返回严格 JSON：
{
  "academicEnglish": "${langMeta.rescueFormalLabel}（1-2句，可直接照读）",
  "naturalSpoken": "${langMeta.rescueCasualLabel}（1-2句）",
  "pronunciationCues": "关键重音、连读/连诵与停顿节奏提示（中文简明标注）",
  "academicNuance": "为什么这样说更符合当地高校课堂礼仪（一句话）"
}`
      },
      {
        role: 'user',
        content: `课程：${deck?.courseTitle || `${langMeta.name}学术课程`}\n最近课堂上下文：\n${recent || '（无）'}\n\n我想表达的中文意思：\n${chineseIntent}`
      }
    ]
  });

  return {
    id: `rescue-${Date.now()}`,
    chineseIntent,
    academicEnglish: data.academicEnglish,
    naturalSpoken: data.naturalSpoken,
    pronunciationCues: data.pronunciationCues,
    academicNuance: data.academicNuance,
    createdAt: nowStr
  };
}

export async function generatePostClassNotes(params: {
  segments: TranscriptSegment[];
  deck: CourseDeck | null;
  config: ApiConfig;
}): Promise<PostClassNotes> {
  const { segments, deck, config } = params;
  const generatedAt = new Date().toLocaleString('zh-CN', { hour12: false });

  if (!isLlmReady(config)) {
    const alerts = segments
      .filter((s) => s.examAlert)
      .map((s) => ({
        tag: s.examAlert!.tag,
        detail: s.examAlert!.summary,
        timestamp: s.timestamp
      }));

    return {
      generatedAt,
      courseTitle: deck?.courseTitle || 'FINA3042 · 随机梯度下降与量化因子模型',
      executiveSummary:
        '本节课围绕高维噪声金融数据中的优化稳定性展开：教授重点对比了全批量梯度下降与 SGD 的方差权衡，推演了 L2 正则化（Ridge）在共线性因子下的闭式解，并在课中额外口头强调了期中必考推导题与周五前提交的实证作业。',
      cornellSections: [
        {
          cue: 'SGD 噪声为何反而有助于泛化？',
          notes:
            'Mini-batch 引入的随机梯度噪声能帮助参数跳出尖锐局部极小值（Sharp Minima），收敛到更平坦的盆地（Flat Minima），从而在样本外金融收益预测中降低过拟合风险。',
          slideRef: 2
        },
        {
          cue: '多重共线性与 L2 正则化闭式解',
          notes:
            '当量化因子矩阵 X^T X 接近奇异（存在高度相关因子）时，普通最小二乘估计方差爆炸；加入 λI 惩罚项后矩阵可逆，且权重收缩幅度由 λ 控制。',
          slideRef: 3
        },
        {
          cue: '异方差（Heteroskedasticity）与回测陷阱',
          notes:
            '金融时间序列存在波动率聚集，直接用经典 t 统计量会高估因子显著性，实证作业必须使用 Newey-West 稳健标准误。',
          slideRef: 5
        }
      ],
      examAlerts:
        alerts.length > 0
          ? alerts
          : [
              {
                tag: '隐形考点',
                detail: '期中考试必考：从矩阵求导完整写出 Ridge Regression 闭式解推导过程（PPT 未完整展示）。',
                timestamp: '10:06:18'
              },
              {
                tag: '作业/DDL',
                detail: 'Problem Set 3 本周五 23:59 截止，实证检验部分必须启用 Newey-West 标准误否则扣 30%。',
                timestamp: '10:08:42'
              }
            ],
      actionItems: [
        '手推一遍 L2 正则化目标函数对 β 求偏导的矩阵闭式解（期中大题重点）',
        '本周五 23:59 前在 Canvas 提交 Problem Set 3，检查代码是否启用 Newey-West HAC 标准误',
        '精读 Syllabus 指定论文第 4 节关于 Out-of-Sample Sharpe Ratio 衰减的实证表格'
      ],
      keyVocab: (deck?.glossary ?? []).slice(0, 6).map((g) => ({
        term: g.term,
        translation: g.translation,
        contextExample: g.definition
      }))
    };
  }

  const transcript = segments
    .map(
      (s) =>
        `[${s.timestamp}] ${s.speaker}: ${s.sourceText}\n译: ${s.refinedTranslation || s.fastTranslation}${s.examAlert ? `\n(考点:${s.examAlert.summary})` : ''}`
    )
    .join('\n\n')
    .slice(0, 14000);

  const eff = resolveEffectiveLlm(config);
  const payload = await chatJson<Omit<PostClassNotes, 'generatedAt' | 'courseTitle'>>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    maxTokens: 1800,
    messages: [
      {
        role: 'system',
        content: `你是顶尖高校学霸笔记整理智能体。请将这堂英文课的双语同传记录浓缩为高质量的「康奈尔双语复盘笔记」，返回严格 JSON：
{
  "executiveSummary": "80-140字本节课核心脉络总结",
  "cornellSections": [{"cue":"左侧核心问题/概念","notes":"右侧高密度中文深度要点","slideRef":页码数字或null}],
  "examAlerts": [{"tag":"隐形考点/作业DDL/教授强调","detail":"具体要求","timestamp":"时间"}],
  "actionItems": ["课后立刻要做的具体待办事项1", "事项2"],
  "keyVocab": [{"term":"英文术语","translation":"精准中文","contextExample":"本节课语境用法"}]
}`
      },
      {
        role: 'user',
        content: `课程：${deck?.courseTitle || '学术课程'}\n\n课堂同传记录：\n${transcript}`
      }
    ]
  });

  return {
    generatedAt,
    courseTitle: deck?.courseTitle || '学术课程复盘笔记',
    executiveSummary: payload.executiveSummary || '',
    cornellSections: payload.cornellSections || [],
    examAlerts: payload.examAlerts || [],
    actionItems: payload.actionItems || [],
    keyVocab: payload.keyVocab || []
  };
}

export function exportNotesAsMarkdown(notes: PostClassNotes): string {
  const lines: string[] = [
    `# ${notes.courseTitle} — 学霸复盘笔记`,
    `> 生成时间：${notes.generatedAt} · 由 ScholarFlow 学术同传智能体自动提炼`,
    '',
    '## 一、 课堂核心脉络',
    notes.executiveSummary,
    '',
    '## 二、 隐形考点与作业预警',
    ...notes.examAlerts.map((a) => `- **[${a.tag}]** (${a.timestamp}) ${a.detail}`),
    '',
    '## 三、 康奈尔结构化笔记',
    ...notes.cornellSections.map(
      (s) => `### ${s.cue}${s.slideRef ? ` (Slide P${s.slideRef})` : ''}\n${s.notes}\n`
    ),
    '## 四、 课后行动清单',
    ...notes.actionItems.map((item) => `- [ ] ${item}`),
    '',
    '## 五、 本节高频学术术语卡片',
    '| 英文术语 | 中文学术译名 | 课堂释义 |',
    '| :--- | :--- | :--- |',
    ...notes.keyVocab.map((v) => `| **${v.term}** | ${v.translation} | ${v.contextExample} |`)
  ];

  return lines.join('\n');
}
