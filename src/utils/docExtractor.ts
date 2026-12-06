import {
  BibliographySourceType,
  UploadedBibliographyDoc,
  UploadedDocPage,
} from '../types/ecg';

export interface DocSearchHit {
  docId: string;
  title: string;
  author: string;
  edition: string;
  sourceType: BibliographySourceType;
  chapter: string;
  pageNumber: number;
  score: number;
  snippet: string;
}

const TOPIC_KEYWORDS: Array<{ topic: string; terms: string[] }> = [
  { topic: 'Ritmos Sinusales', terms: ['sinusal', 'nodo sa', 'sinoauricular', 'bradicardia', 'taquicardia sinusal', 'pausa sinusal'] },
  { topic: 'Arritmias Supraventriculares', terms: ['fibrilación auricular', 'flutter', 'tsv', 'avnrt', 'avrt', 'supraventricular', 'onda p', 'ondas f'] },
  { topic: 'Arritmias Ventriculares', terms: ['taquicardia ventricular', 'torsades', 'extrasístole ventricular', 'bigeminismo', 'fibrilación ventricular', 'idioventricular'] },
  { topic: 'Bloqueos AV y Conducción', terms: ['bloqueo av', 'mobitz', 'wenckebach', 'rama derecha', 'rama izquierda', 'hemibloqueo', 'fascicular', 'wpw', 'delta'] },
  { topic: 'Síndromes Coronarios e Isquemia', terms: ['stemi', 'iamcest', 'scacest', 'scasest', 'isquemia', 'segmento st', 'wellens', 'de winter', 'onda q', 'infarto'] },
  { topic: 'Síndromes Especiales y Canalopatías', terms: ['brugada', 'qt largo', 'qt corto', 'takotsubo', 's1q3t3', 'epsilon', 'hipertrofia', 'repolarización precoz'] },
  { topic: 'Electrolitos y Fármacos', terms: ['hiperpotasemia', 'hipopotasemia', 'onda u', 'calcio', 'magnesio', 'hipotermia', 'osborn', 'digital', 'cubeta'] },
  { topic: 'Marcapasos', terms: ['marcapasos', 'espícula', 'aai', 'vvi', 'ddd', 'captura', 'sensado', 'infrasensado'] },
  { topic: 'Emergencias y ACLS', terms: ['acls', 'rcp', 'desfibrilación', 'cardioversión', 'asistolia', 'aesp', 'paro cardíaco'] },
  { topic: 'Artefactos y Técnica', terms: ['artefacto', 'electrodo', 'inversión', 'interferencia', '60 hz', 'calibración', 'derivación'] },
];

export function normalizeTextForSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function detectChapterHeading(text: string, pageNumber: number): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  for (const line of lines.slice(0, 14)) {
    if (
      /^(cap[ií]tulo|chapter|secci[oó]n|tema|unidad|m[oó]dulo|parte)\s+[0-9ivxlcdm]+/i.test(line) ||
      /^[0-9]{1,2}\.\s+[A-ZÁÉÍÓÚÑ][^\n]{4,80}$/.test(line)
    ) {
      return line.slice(0, 96);
    }
  }

  for (const line of lines.slice(0, 6)) {
    if (line.length >= 6 && line.length <= 72 && /^[A-ZÁÉÍÓÚÑ0-9\s\-:.,()]+$/.test(line)) {
      return line;
    }
  }

  return `Sección / Página ${pageNumber}`;
}

export function classifyEcgTopics(text: string): string[] {
  const norm = normalizeTextForSearch(text);
  const found: string[] = [];
  for (const entry of TOPIC_KEYWORDS) {
    const matched = entry.terms.some((term) => norm.includes(normalizeTextForSearch(term)));
    if (matched) found.push(entry.topic);
  }
  return found.length > 0 ? found : ['Electrocardiografía General'];
}

export function extractTextPagesFromPlainText(
  rawText: string,
  format: 'txt' | 'md' | 'json'
): UploadedDocPage[] {
  let content = rawText;
  if (format === 'json') {
    try {
      const parsed = JSON.parse(rawText);
      content = typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2);
    } catch {
      content = rawText;
    }
  }

  // Split by explicit form-feed or markdown H1/H2 headings or ~2200-char chunks
  const rawSections = content.includes('\f')
    ? content.split('\f')
    : content.split(/(?=^#{1,2}\s+.+$)/m).filter((s) => s.trim().length > 0);

  const pages: UploadedDocPage[] = [];
  let pageNum = 1;

  for (const sec of rawSections) {
    const trimmed = sec.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 2800) {
      pages.push({
        pageNumber: pageNum,
        chapter: detectChapterHeading(trimmed.replace(/^#+\s*/, ''), pageNum),
        text: trimmed,
      });
      pageNum++;
    } else {
      for (let i = 0; i < trimmed.length; i += 2400) {
        const slice = trimmed.slice(i, i + 2400);
        pages.push({
          pageNumber: pageNum,
          chapter: detectChapterHeading(slice, pageNum),
          text: slice,
        });
        pageNum++;
      }
    }
  }

  if (pages.length === 0 && rawText.trim()) {
    pages.push({
      pageNumber: 1,
      chapter: detectChapterHeading(rawText, 1),
      text: rawText.trim(),
    });
  }

  return pages;
}

export async function extractPagesFromPdfFile(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<UploadedDocPage[]> {
  const [pdfjsLib, workerUrlModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlModule.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const pages: UploadedDocPage[] = [];
  let lastChapter = 'Inicio del documento';

  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const strings: string[] = [];
    let lastY: number | null = null;

    for (const item of textContent.items) {
      if ('str' in item) {
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          strings.push('\n');
        }
        strings.push(item.str);
        if (y !== null) lastY = y;
      }
    }

    const pageText = strings
      .join(' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (pageText.length > 0) {
      const detected = detectChapterHeading(pageText, p);
      const chapter = detected.startsWith('Sección / Página') ? lastChapter : detected;
      lastChapter = chapter;
      pages.push({
        pageNumber: p,
        chapter,
        text: pageText,
      });
    }

    onProgress?.(p, total);
  }

  return pages;
}

export async function ingestBibliographyFile(
  file: File,
  meta: {
    title: string;
    author: string;
    edition: string;
    sourceType: BibliographySourceType;
  },
  onProgress?: (current: number, total: number) => void
): Promise<UploadedBibliographyDoc> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'txt';
  const format: 'pdf' | 'txt' | 'md' | 'json' =
    ext === 'pdf' ? 'pdf' : ext === 'md' ? 'md' : ext === 'json' ? 'json' : 'txt';

  const pages =
    format === 'pdf'
      ? await extractPagesFromPdfFile(file, onProgress)
      : extractTextPagesFromPlainText(await file.text(), format);

  const combinedText = pages.map((p) => p.text).join('\n');
  const detectedTopics = classifyEcgTopics(combinedText);
  const detectedChapters = Array.from(new Set(pages.map((p) => p.chapter))).slice(0, 60);

  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: meta.title.trim() || file.name.replace(/\.[^.]+$/, ''),
    author: meta.author.trim() || 'Autor no especificado',
    edition: meta.edition.trim() || 'Edición del documento cargado',
    sourceType: meta.sourceType,
    fileName: file.name,
    fileFormat: format,
    uploadedAt: Date.now(),
    totalPages: pages.length,
    detectedTopics,
    detectedChapters,
    pages,
  };
}

export function searchBibliographyDocuments(
  docs: UploadedBibliographyDoc[],
  query: string,
  maxHits = 24
): DocSearchHit[] {
  const normQuery = normalizeTextForSearch(query.trim());
  if (!normQuery) return [];

  const tokens = normQuery
    .split(/\s+/)
    .map((t) => t.replace(/[^\w]/g, ''))
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const hits: DocSearchHit[] = [];

  for (const doc of docs) {
    for (const page of doc.pages) {
      const normPage = normalizeTextForSearch(page.text);
      const normChapter = normalizeTextForSearch(page.chapter);

      let score = 0;
      let firstPos = -1;

      if (normPage.includes(normQuery)) {
        score += 12;
        firstPos = normPage.indexOf(normQuery);
      }

      let matchedTokens = 0;
      for (const tok of tokens) {
        const idx = normPage.indexOf(tok);
        if (idx !== -1) {
          matchedTokens++;
          score += 3;
          if (firstPos === -1) firstPos = idx;
        }
        if (normChapter.includes(tok)) {
          score += 4;
        }
      }

      if (matchedTokens === 0 && score === 0) continue;
      if (matchedTokens === tokens.length) score += 5;

      const start = Math.max(0, firstPos - 90);
      const end = Math.min(page.text.length, firstPos + 210);
      const rawSnippet = page.text.slice(start, end).replace(/\s+/g, ' ').trim();
      const snippet = `${start > 0 ? '…' : ''}${rawSnippet}${end < page.text.length ? '…' : ''}`;

      hits.push({
        docId: doc.id,
        title: doc.title,
        author: doc.author,
        edition: doc.edition,
        sourceType: doc.sourceType,
        chapter: page.chapter,
        pageNumber: page.pageNumber,
        score,
        snippet,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, maxHits);
}
