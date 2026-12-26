import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { CourseDeck, GlossaryTerm, SlidePage } from '../types/academic';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function extractCandidateTermsLocally(slides: SlidePage[]): GlossaryTerm[] {
  const fullText = slides.map((s) => `${s.title}\n${s.content}`).join('\n');
  const seen = new Map<string, number>();

  // 全语种 Unicode 学术术语抓取（支持法语 é/è/ê/ç/œ、德语 ü/ö/ä/ß、英语及学术缩写）
  const patterns = [
    /\b[A-Z]{2,6}(?:-[A-Z0-9]{1,4})?\b/g,
    /\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+){1,2}/gu,
    /[\p{L}-]{7,}(?:tion|ment|ité|isme|sie|gie|tique|cité|logie|aire|ique)\b/giu
  ];

  const stopWords = new Set([
    'The', 'This', 'That', 'With', 'From', 'Introduction', 'Summary', 'Conclusion',
    'Overview', 'Agenda', 'Lecture', 'Slide', 'Page', 'Figure', 'Table', 'Example',
    'Question', 'Answer', 'University', 'Course', 'Section', 'Chapter', 'Notes',
    'Les', 'Des', 'Une', 'Dans', 'Pour', 'Avec', 'Sans', 'Cours', 'Chapitre',
    'Exemple', 'Remarque', 'Définition', 'Université', 'Sommaire', 'Plan'
  ]);

  for (const regex of patterns) {
    const matches = fullText.match(regex) ?? [];
    for (const raw of matches) {
      const term = raw.trim();
      if (term.length < 3 || stopWords.has(term)) continue;
      seen.set(term, (seen.get(term) ?? 0) + 1);
    }
  }

  return Array.from(seen.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([term], index) => ({
      id: `local-term-${index}-${Date.now()}`,
      term,
      translation: '待 AI 精译（可双击编辑）',
      definition: '从上传课件中自动提取的高频学术候选词，已注入语音识别热词表。',
      category: '课件提取'
    }));
}

function buildKeyPoints(text: string): string[] {
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*\d.)\s]+/, '').trim())
    .filter((l) => l.length > 8 && l.length < 180);

  if (lines.length <= 1) {
    return text
      .split(/(?<=[.!?。！？])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10)
      .slice(0, 4);
  }
  return lines.slice(0, 4);
}

export async function parseCourseFile(file: File): Promise<CourseDeck> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let slides: SlidePage[] = [];

  if (ext === 'pdf') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const maxPages = Math.min(pdf.numPages, 60);

    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      const rawLines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const str = item.str;
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) rawLines.push(currentLine.trim());
          currentLine = str;
        } else {
          currentLine += (currentLine && str && !currentLine.endsWith(' ') ? ' ' : '') + str;
        }
        lastY = y;
      }
      if (currentLine.trim()) rawLines.push(currentLine.trim());

      const cleaned = rawLines.join('\n').trim();
      const title = rawLines[0]?.slice(0, 90) || `Slide ${p}`;
      const body = rawLines.slice(1).join('\n').trim() || cleaned;

      slides.push({
        pageNumber: p,
        title,
        content: cleaned || '(空白页或纯图片页)',
        keyPoints: buildKeyPoints(body)
      });
    }
  } else {
    const text = await file.text();
    const chunks = text
      .split(/\n-{3,}\n|\n(?=#+\s)/g)
      .map((c) => c.trim())
      .filter(Boolean);

    const effectiveChunks = chunks.length > 0 ? chunks : [text];
    slides = effectiveChunks.slice(0, 50).map((chunk, idx) => {
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
      const title = (lines[0] || `Section ${idx + 1}`).replace(/^#+\s*/, '').slice(0, 90);
      return {
        pageNumber: idx + 1,
        title,
        content: chunk,
        keyPoints: buildKeyPoints(lines.slice(1).join('\n') || chunk)
      };
    });
  }

  const courseTitle =
    slides[0]?.title && slides[0].title !== 'Slide 1'
      ? slides[0].title
      : file.name.replace(/\.[^.]+$/, '');

  return {
    id: `deck-${Date.now()}`,
    fileName: file.name,
    courseTitle,
    discipline: '学术课程讲义',
    slides,
    glossary: extractCandidateTermsLocally(slides),
    loadedAt: Date.now()
  };
}
