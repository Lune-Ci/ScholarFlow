import type {
  ApiConfig,
  CourseDeck,
  ReconciliationCorrection,
  ReconciliationReport,
  TranscriptSegment
} from '../types/academic';
import { chatJson, isLlmReady, resolveEffectiveLlm } from './llmRouter';
import { getLangMeta } from './interpretationEngine';

export interface ReconcileOutput {
  updatedSegments: TranscriptSegment[];
  report: ReconciliationReport;
}

/**
 * 课后拿到教授补发的 PDF 课件后，用课件原文对刚才“无课件盲听”的课堂翻译进行逐句核准、术语纠偏与 PPT 页码精准对齐。
 */
export async function reconcileSessionWithSlides(params: {
  segments: TranscriptSegment[];
  deck: CourseDeck;
  disciplineNames: string[];
  config: ApiConfig;
}): Promise<ReconcileOutput> {
  const { segments, deck, disciplineNames, config } = params;
  const nowStr = new Date().toLocaleTimeString('zh-CN', { hour12: false });

  if (segments.length === 0) {
    return {
      updatedSegments: segments,
      report: {
        reconciledAt: nowStr,
        slideFileName: deck.fileName,
        totalChecked: 0,
        correctedCount: 0,
        summary: '当前课次暂无语音翻译记录，课件已保存供复习问答与闪卡使用。',
        corrections: []
      }
    };
  }

  if (!isLlmReady(config)) {
    return {
      updatedSegments: segments,
      report: {
        reconciledAt: nowStr,
        slideFileName: deck.fileName,
        totalChecked: segments.length,
        correctedCount: 0,
        summary: '请先激活邀请码或配置模型 Key，即可启用 AI 课后课件核准与术语纠偏。',
        corrections: []
      }
    };
  }

  const eff = resolveEffectiveLlm(config);
  const srcMeta = getLangMeta(config.sourceLang);
  const tgtMeta = getLangMeta(config.targetLang);

  const slidesContext = deck.slides
    .slice(0, 30)
    .map((s) => `[P${s.pageNumber} | ${s.title}]\n${s.content.slice(0, 420)}`)
    .join('\n\n')
    .slice(0, 9000);

  const glossaryContext = deck.glossary
    .slice(0, 30)
    .map((g) => `- ${g.term} => ${g.translation}`)
    .join('\n');

  const segmentPayload = segments.slice(0, 50).map((s) => ({
    id: s.id,
    sourceText: s.sourceText,
    currentTranslation: s.refinedTranslation || s.fastTranslation
  }));

  interface LlmReconcilePayload {
    summary?: string;
    updates?: Array<{
      id: string;
      needsCorrection?: boolean;
      correctedSource?: string;
      correctedTranslation?: string;
      matchedSlidePage?: number | null;
      reason?: string;
    }>;
  }

  const res = await chatJson<LlmReconcilePayload>({
    baseUrl: eff.baseUrl,
    apiKey: eff.apiKey,
    model: eff.slowModel,
    maxTokens: 2200,
    messages: [
      {
        role: 'system',
        content: `你是顶尖高校学术同传校对专家。学生刚才上课前没有课件，靠盲听完成了实时【${srcMeta.name} → ${tgtMeta.name}】同传；现在下课收到了教授官方 PDF 课件。
你的任务是拿「教授官方课件原文」逐条核准学生刚才的盲听记录：
1. 纠偏盲听错词：重点检查人名、定理名、公式变量、专有缩写、专业术语是否被语音识别听偏或翻译不准确（例如把高斯定理/海森矩阵/特定法案号听错）。
2. 对齐课件页码：为每一条记录匹配对应的 PPT 页码（matchedSlidePage）。
3. 严格保持目标语言为【${tgtMeta.name}】，没问题的句子只需补齐 matchedSlidePage 即可，不要无故大改原意。

当前学科：${disciplineNames.join(' + ') || deck.discipline}
返回严格 JSON：
{
  "summary": "一句话总结本次用课件核准了多少处术语/听写偏差与对齐情况",
  "updates": [
    {
      "id": "原句id",
      "needsCorrection": true或false,
      "correctedSource": "若原语音听偏则给修正后的原语种句子，否则留空",
      "correctedTranslation": "若需纠偏则给修正后的高精度${tgtMeta.name}译文，否则留空",
      "matchedSlidePage": 页码数字或null,
      "reason": "若 needsCorrection=true，用15字内说明修正了什么术语/听写错误"
    }
  ]
}`
      },
      {
        role: 'user',
        content: `=== 教授课后补发课件 (${deck.fileName}) ===\n${slidesContext}\n\n=== 课件提取术语 ===\n${glossaryContext}\n\n=== 待核准的课堂盲听翻译记录 ===\n${JSON.stringify(segmentPayload)}`
      }
    ]
  });

  const updateMap = new Map((res.updates ?? []).map((u) => [u.id, u]));
  const corrections: ReconciliationCorrection[] = [];

  const updatedSegments = segments.map((seg) => {
    const upd = updateMap.get(seg.id);
    if (!upd) return seg;

    const nextSlide =
      typeof upd.matchedSlidePage === 'number'
        ? upd.matchedSlidePage
        : seg.matchedSlidePage;

    if (upd.needsCorrection && (upd.correctedTranslation || upd.correctedSource)) {
      const beforeTranslation = seg.refinedTranslation || seg.fastTranslation;
      const afterSource = upd.correctedSource?.trim() || seg.sourceText;
      const afterTranslation = upd.correctedTranslation?.trim() || beforeTranslation;

      corrections.push({
        segmentId: seg.id,
        beforeSource: seg.sourceText,
        afterSource,
        beforeTranslation,
        afterTranslation,
        reason: upd.reason || '按课件专业术语核准修正',
        matchedSlidePage: nextSlide
      });

      return {
        ...seg,
        sourceText: afterSource,
        refinedTranslation: afterTranslation,
        stage: 'refined' as const,
        matchedSlidePage: nextSlide
      };
    }

    return {
      ...seg,
      matchedSlidePage: nextSlide
    };
  });

  return {
    updatedSegments,
    report: {
      reconciledAt: nowStr,
      slideFileName: deck.fileName,
      totalChecked: segments.length,
      correctedCount: corrections.length,
      summary:
        res.summary ||
        `已完成 ${segments.length} 条记录核准：修正 ${corrections.length} 处术语/听写偏差，并完成课件页码对齐。`,
      corrections
    }
  };
}
