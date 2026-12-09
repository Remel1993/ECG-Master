import fs from 'fs';
import path from 'path';
import {
  AuditableEcgEntry,
  MorphologyBatchAuditReport,
  collectAllAuditableEcgs,
  formatAuditMarkdown,
  runMorphologyBatchAudit,
} from './batchAudit';
import {
  DEFAULT_MORPHOLOGY_CONFIG,
  MorphologyThresholdsConfig,
} from './morphologyConfig';
import { evaluateMorphologyWithSignals } from './morphologyEvaluator';
import { renderFailedEcgPng } from './pngRenderer';

export interface ReviewSheetResult {
  report: MorphologyBatchAuditReport;
  imagesDir: string;
  reviewHtmlPath: string;
  renderedCount: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFilename(id: string): string {
  return id.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function buildReviewHtml(
  report: MorphologyBatchAuditReport,
  imageRelPathById: Map<string, string>
): string {
  const failedGroups = report.groupedByRhythmId.filter((g) => g.failedEcgCount > 0);

  const tocLinks = failedGroups
    .map(
      (g) =>
        `<a class="toc-chip" href="#rhythm-${escapeHtml(g.rhythmId)}">
          <span class="toc-id">${escapeHtml(g.rhythmId)}</span>
          <span class="toc-badge">${g.failedEcgCount}/${g.totalAudited}</span>
        </a>`
    )
    .join('\n');

  const groupSections = failedGroups
    .map((group) => {
      const cards = group.failedEcgs
        .map((ecg) => {
          const imgRel = imageRelPathById.get(ecg.id) ?? '';
          const rows = [...ecg.failures, ...ecg.warnings]
            .map((item) => {
              const sevClass = item.severity === 'error' ? 'sev-error' : 'sev-warn';
              const sevLabel = item.severity === 'error' ? 'ERROR' : 'WARNING';
              return `<tr>
                <td><span class="sev ${sevClass}">${sevLabel}</span></td>
                <td class="mono">${escapeHtml(item.lead)}</td>
                <td>${escapeHtml(item.expected)}</td>
                <td class="mono">${escapeHtml(item.measured)}</td>
                <td class="mono right">${item.confidence.toFixed(2)}</td>
              </tr>`;
            })
            .join('\n');

          return `<article class="ecg-card" data-id="${escapeHtml(ecg.id)}" data-rhythm="${escapeHtml(ecg.rhythmId)}" data-spec="${escapeHtml(ecg.specStatus)}" data-search="${escapeHtml((ecg.id + ' ' + ecg.diagnosis + ' ' + ecg.rhythmId).toLowerCase())}">
            <header class="ecg-head">
              <div>
                <span class="ecg-id mono">${escapeHtml(ecg.id)}</span>
                <strong class="ecg-diag">${escapeHtml(ecg.diagnosis)}</strong>
                <span class="spec-pill ${ecg.specStatus === 'especificada' ? 'spec-yes' : 'spec-no'}">${escapeHtml(ecg.specStatus)}</span>
              </div>
              <div class="verdict-controls" data-ecg-id="${escapeHtml(ecg.id)}">
                <label class="verdict-btn"><input type="radio" name="verdict-${escapeHtml(ecg.id)}" value="pending" checked> Pendiente</label>
                <label class="verdict-btn verdict-real"><input type="radio" name="verdict-${escapeHtml(ecg.id)}" value="confirmed_defect"> Fallo real del ECG</label>
                <label class="verdict-btn verdict-fp"><input type="radio" name="verdict-${escapeHtml(ecg.id)}" value="false_positive"> Falso positivo del detector</label>
              </div>
            </header>
            <table class="findings-table">
              <thead>
                <tr>
                  <th>Sev.</th>
                  <th>Derivación</th>
                  <th>Qué se esperaba</th>
                  <th>Qué se midió</th>
                  <th class="right">Confianza</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            ${
              imgRel
                ? `<div class="strip-wrap"><img class="strip-img" src="${escapeHtml(imgRel)}" alt="${escapeHtml(ecg.id)} — ${escapeHtml(ecg.diagnosis)}" loading="lazy" onclick="openLightbox(this.src, '${escapeHtml(ecg.id)} — ${escapeHtml(ecg.diagnosis)}')" /></div>`
                : '<p class="missing-img">PNG no generado</p>'
            }
            <div class="note-row">
              <input type="text" class="note-input" data-note-id="${escapeHtml(ecg.id)}" placeholder="Nota clínica de revisión (opcional)..." />
            </div>
          </article>`;
        })
        .join('\n');

      return `<section class="rhythm-group" id="rhythm-${escapeHtml(group.rhythmId)}" data-rhythm="${escapeHtml(group.rhythmId)}" data-spec="${escapeHtml(group.specStatus)}">
        <div class="group-header">
          <h2><code>${escapeHtml(group.rhythmId)}</code></h2>
          <span class="group-meta">${group.failedEcgCount} fallidos de ${group.totalAudited} auditados (${group.failureItemCount} errores, ${group.warningItemCount} warnings) · <em>${escapeHtml(group.specStatus)}</em></span>
        </div>
        ${cards}
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hoja de Revisión Visual — Auditoría de Morfología ECG-Master</title>
  <style>
    :root {
      --bg: #0f1715;
      --panel: #16221f;
      --panel2: #1c2c28;
      --border: #2a403a;
      --text: #eaf3ef;
      --muted: #93aba2;
      --accent: #20d69a;
      --err: #e34f55;
      --warn: #e5b85c;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'IBM Plex Sans', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.45;
    }
    .mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 12px; }
    .right { text-align: right; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(15, 23, 21, 0.96);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
      padding: 14px 20px;
    }
    .topbar-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
    }
    h1 { margin: 0; font-size: 18px; letter-spacing: 0.01em; }
    .stats { display: flex; flex-wrap: wrap; gap: 10px; font-size: 13px; color: var(--muted); }
    .stat-pill {
      background: var(--panel);
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 4px;
    }
    .stat-pill strong { color: var(--text); }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 10px;
      align-items: center;
    }
    input[type="search"], select {
      background: var(--panel);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 6px 10px;
      font-size: 13px;
    }
    input[type="search"] { min-width: 260px; flex: 1; max-width: 420px; }
    button.btn {
      background: var(--panel2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    button.btn:hover { border-color: var(--accent); color: var(--accent); }
    .container { max-width: 1260px; margin: 0 auto; padding: 18px 20px 60px; }
    .toc {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 20px;
    }
    .toc-title { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin-bottom: 8px; }
    .toc-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .toc-chip {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      text-decoration: none;
      color: var(--text);
      background: var(--panel2);
      border: 1px solid var(--border);
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 12px;
    }
    .toc-chip:hover { border-color: var(--accent); }
    .toc-badge { color: var(--err); font-weight: 600; font-family: monospace; }
    .rhythm-group { margin-bottom: 30px; }
    .group-header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 12px;
      padding: 10px 14px;
      background: var(--panel2);
      border-left: 4px solid var(--err);
      border-radius: 4px;
      margin-bottom: 12px;
    }
    .group-header h2 { margin: 0; font-size: 17px; }
    .group-meta { color: var(--muted); font-size: 13px; }
    .ecg-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }
    .ecg-head {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .ecg-id {
      background: #233832;
      color: var(--accent);
      padding: 2px 7px;
      border-radius: 3px;
      margin-right: 8px;
      font-weight: 600;
    }
    .ecg-diag { font-size: 15px; margin-right: 8px; }
    .spec-pill {
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 3px;
      border: 1px solid var(--border);
    }
    .spec-yes { color: var(--accent); border-color: rgba(32, 214, 154, 0.35); }
    .spec-no { color: var(--muted); }
    .verdict-controls { display: flex; flex-wrap: wrap; gap: 6px; font-size: 12px; }
    .verdict-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border: 1px solid var(--border);
      border-radius: 4px;
      cursor: pointer;
      background: var(--panel2);
    }
    .verdict-real:has(input:checked) { border-color: var(--err); color: #ffb3b6; }
    .verdict-fp:has(input:checked) { border-color: var(--accent); color: var(--accent); }
    .findings-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 13px;
    }
    .findings-table th, .findings-table td {
      padding: 6px 8px;
      border-bottom: 1px solid var(--border);
      text-align: left;
      vertical-align: top;
    }
    .findings-table th { color: var(--muted); font-weight: 600; font-size: 12px; }
    .sev {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 11px;
      font-weight: 600;
    }
    .sev-error { background: rgba(227, 79, 85, 0.18); color: #ff8b90; }
    .sev-warn { background: rgba(229, 184, 92, 0.18); color: var(--warn); }
    .strip-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 4px;
      background: #fffbf8;
    }
    .strip-img {
      display: block;
      width: 100%;
      height: auto;
      cursor: zoom-in;
    }
    .note-row { margin-top: 8px; }
    .note-input {
      width: 100%;
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 6px 10px;
      font-size: 12px;
    }
    .lightbox {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 100;
      background: rgba(0, 0, 0, 0.9);
      padding: 20px;
      overflow: auto;
    }
    .lightbox.open { display: flex; flex-direction: column; align-items: center; }
    .lightbox-bar {
      width: 100%;
      max-width: 1300px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .lightbox img { max-width: none; background: #fffbf8; border-radius: 4px; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-row">
      <h1>Hoja de Revisión Visual — Auditoría de Morfología ECG-Master</h1>
      <div class="stats">
        <span class="stat-pill">Total: <strong>${report.total}</strong></span>
        <span class="stat-pill">Aprobados: <strong style="color:#20d69a">${report.aprobados}</strong></span>
        <span class="stat-pill">Fallidos: <strong style="color:#ff8b90">${report.fallidos}</strong></span>
        <span class="stat-pill">Errores: <strong>${report.totalErrorItems}</strong></span>
        <span class="stat-pill" id="review-summary">Revisión local: 0 marcados</span>
      </div>
    </div>
    <div class="controls">
      <input id="searchInput" type="search" placeholder="Buscar por ID (ECG-216), diagnóstico o RhythmId..." />
      <select id="specFilter">
        <option value="all">Todas las especificaciones</option>
        <option value="especificada">Solo especificadas (${report.rhythmCoverage.specifiedRhythmCount} ritmos)</option>
        <option value="sin especificación morfológica">Solo sin especificación morfológica</option>
      </select>
      <select id="verdictFilter">
        <option value="all">Todos los veredictos</option>
        <option value="pending">Solo pendientes</option>
        <option value="confirmed_defect">Solo fallos reales</option>
        <option value="false_positive">Solo falsos positivos</option>
      </select>
      <button class="btn" onclick="exportReviewJson()">Exportar revisión JSON</button>
    </div>
  </header>

  <main class="container">
    <section class="toc">
      <div class="toc-title">Grupos por RhythmId ordenados por cantidad de fallos (${failedGroups.length} grupos)</div>
      <div class="toc-grid">${tocLinks}</div>
    </section>

    ${groupSections}
  </main>

  <div class="lightbox" id="lightbox" onclick="if(event.target===this) closeLightbox()">
    <div class="lightbox-bar">
      <strong id="lightboxCaption"></strong>
      <button class="btn" onclick="closeLightbox()">Cerrar (Esc)</button>
    </div>
    <img id="lightboxImg" src="" alt="" />
  </div>

  <script>
    const STORAGE_KEY = 'ecg_master_morphology_review_v1';
    let state = {};
    try {
      state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch { state = {}; }

    function saveState() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
      updateSummary();
    }

    function updateSummary() {
      const vals = Object.values(state);
      const realCount = vals.filter(v => v && v.verdict === 'confirmed_defect').length;
      const fpCount = vals.filter(v => v && v.verdict === 'false_positive').length;
      document.getElementById('review-summary').textContent =
        'Revisión local: ' + realCount + ' fallos reales · ' + fpCount + ' falsos positivos';
    }

    document.querySelectorAll('.verdict-controls').forEach(box => {
      const id = box.dataset.ecgId;
      const saved = state[id]?.verdict || 'pending';
      const radio = box.querySelector('input[value="' + saved + '"]');
      if (radio) radio.checked = true;
      box.addEventListener('change', (e) => {
        if (!state[id]) state[id] = {};
        state[id].verdict = e.target.value;
        saveState();
        applyFilters();
      });
    });

    document.querySelectorAll('.note-input').forEach(inp => {
      const id = inp.dataset.noteId;
      if (state[id]?.note) inp.value = state[id].note;
      inp.addEventListener('input', () => {
        if (!state[id]) state[id] = {};
        state[id].note = inp.value;
        saveState();
      });
    });

    function applyFilters() {
      const q = document.getElementById('searchInput').value.trim().toLowerCase();
      const spec = document.getElementById('specFilter').value;
      const verdictF = document.getElementById('verdictFilter').value;

      document.querySelectorAll('.rhythm-group').forEach(group => {
        let visibleInGroup = 0;
        group.querySelectorAll('.ecg-card').forEach(card => {
          const id = card.dataset.id;
          const v = state[id]?.verdict || 'pending';
          const okSearch = !q || (card.dataset.search || '').includes(q);
          const okSpec = spec === 'all' || card.dataset.spec === spec;
          const okVerdict = verdictF === 'all' || v === verdictF;
          const show = okSearch && okSpec && okVerdict;
          card.classList.toggle('hidden', !show);
          if (show) visibleInGroup++;
        });
        group.classList.toggle('hidden', visibleInGroup === 0);
      });
    }

    document.getElementById('searchInput').addEventListener('input', applyFilters);
    document.getElementById('specFilter').addEventListener('change', applyFilters);
    document.getElementById('verdictFilter').addEventListener('change', applyFilters);

    function openLightbox(src, caption) {
      document.getElementById('lightboxImg').src = src;
      document.getElementById('lightboxCaption').textContent = caption;
      document.getElementById('lightbox').classList.add('open');
    }
    function closeLightbox() {
      document.getElementById('lightbox').classList.remove('open');
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

    function exportReviewJson() {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'morphology-clinical-review.json';
      a.click();
    }

    updateSummary();
  </script>
</body>
</html>`;
}

export interface GenerateReviewSheetOptions {
  rootDir?: string;
  imagesDirName?: string;
  useExistingReport?: boolean;
  config?: MorphologyThresholdsConfig;
  onProgress?: (rendered: number, totalToRender: number, id: string) => void;
}

export function generateVisualReviewSheet(
  options: GenerateReviewSheetOptions = {}
): ReviewSheetResult {
  const rootDir = options.rootDir ?? process.cwd();
  const imagesDirName = options.imagesDirName ?? 'review-images';
  const imagesDir = path.join(rootDir, imagesDirName);
  const reviewHtmlPath = path.join(rootDir, 'review.html');
  const jsonReportPath = path.join(rootDir, 'audit-morphology.json');
  const mdReportPath = path.join(rootDir, 'audit-morphology.md');
  const config = options.config ?? DEFAULT_MORPHOLOGY_CONFIG;

  fs.mkdirSync(imagesDir, { recursive: true });

  const entriesById = new Map<string, AuditableEcgEntry>(
    collectAllAuditableEcgs().map((e) => [e.id, e])
  );

  let report: MorphologyBatchAuditReport | null = null;
  if (options.useExistingReport && fs.existsSync(jsonReportPath)) {
    try {
      report = JSON.parse(fs.readFileSync(jsonReportPath, 'utf-8')) as MorphologyBatchAuditReport;
    } catch {
      report = null;
    }
  }

  const imageRelPathById = new Map<string, string>();
  let renderedCount = 0;

  if (report) {
    const failedSummaries = report.groupedByRhythmId.flatMap((g) => g.failedEcgs);
    const totalToRender = failedSummaries.length;
    for (const summary of failedSummaries) {
      const entry = entriesById.get(summary.id);
      if (!entry) continue;
      const { evaluation, signals } = evaluateMorphologyWithSignals(entry.params, {
        durationSec: report.durationSec,
        fs: report.fs,
        config,
      });
      const pngBuffer = renderFailedEcgPng({
        id: entry.id,
        diagnosis: entry.diagnosis,
        evaluation,
        signals,
      });
      const fileName = `${sanitizeFilename(entry.id)}.png`;
      fs.writeFileSync(path.join(imagesDir, fileName), pngBuffer);
      imageRelPathById.set(entry.id, `${imagesDirName}/${fileName}`);
      renderedCount++;
      options.onProgress?.(renderedCount, totalToRender, entry.id);
    }
  } else {
    report = runMorphologyBatchAudit({
      config,
      onEvaluated: (entry, evaluation) => {
        if (evaluation.passed) return;
        const { signals } = evaluateMorphologyWithSignals(entry.params, {
          durationSec: evaluation.durationSec,
          fs: evaluation.fs,
          config,
        });
        const pngBuffer = renderFailedEcgPng({
          id: entry.id,
          diagnosis: entry.diagnosis,
          evaluation,
          signals,
        });
        const fileName = `${sanitizeFilename(entry.id)}.png`;
        fs.writeFileSync(path.join(imagesDir, fileName), pngBuffer);
        imageRelPathById.set(entry.id, `${imagesDirName}/${fileName}`);
        renderedCount++;
        options.onProgress?.(renderedCount, renderedCount, entry.id);
      },
    });
    fs.writeFileSync(jsonReportPath, JSON.stringify(report, null, 2), 'utf-8');
    fs.writeFileSync(mdReportPath, formatAuditMarkdown(report), 'utf-8');
  }

  const html = buildReviewHtml(report, imageRelPathById);
  fs.writeFileSync(reviewHtmlPath, html, 'utf-8');

  return {
    report,
    imagesDir,
    reviewHtmlPath,
    renderedCount,
  };
}
