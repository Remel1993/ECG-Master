import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { auditRhythmCatalog } from './rhythmQualityAudit';
import { searchRhythmsSmart } from './rhythmSearch';
import {
  classifyEcgTopics,
  extractTextPagesFromPlainText,
  searchBibliographyDocuments,
} from './docExtractor';
import { UploadedBibliographyDoc } from '../types/ecg';

test('Automated rhythm catalog quality audit passes with zero errors across all 103 patterns', () => {
  const report = auditRhythmCatalog(RHYTHM_CATALOG);
  assert.equal(report.totalCount, 103, `Expected 103 rhythms, got ${report.totalCount}`);
  assert.deepEqual(report.errors, [], `Quality audit found errors: ${report.errors.join(' | ')}`);
  assert.equal(report.valid, true);
});

test('Smart clinical search resolves natural-language morphology queries accurately', () => {
  const wideIrregular = searchRhythmsSmart('QRS ancho y ritmo irregular', RHYTHM_CATALOG);
  assert.ok(wideIrregular.length > 0, 'Expected matches for "QRS ancho y ritmo irregular"');
  const topIds = wideIrregular.slice(0, 12).map((h) => h.rhythm.id);
  assert.ok(
    topIds.includes('vt_poly') || topIds.includes('torsades') || topIds.includes('pvc') || topIds.includes('wpw_afib'),
    `Expected polymorphic VT, Torsades, WPW AFib, or PVC among top hits, got ${topIds.join(', ')}`
  );

  const wpwHits = searchRhythmsSmart('PR corto onda delta', RHYTHM_CATALOG);
  assert.equal(wpwHits[0]?.rhythm.id, 'wpw');

  const pmHits = searchRhythmsSmart('espículas marcapasos DDD', RHYTHM_CATALOG);
  assert.ok(pmHits.some((h) => h.rhythm.id === 'pacemaker_ddd'));

  const dextroHits = searchRhythmsSmart('dextrocardia', RHYTHM_CATALOG);
  assert.equal(dextroHits[0]?.rhythm.id, 'dextrocardia');

  const sgarbossaHits = searchRhythmsSmart('sgarbossa', RHYTHM_CATALOG);
  assert.equal(sgarbossaHits[0]?.rhythm.id, 'sgarbossa_lbbb');
});

test('Document extractor parses chapters, classifies ECG topics, and returns cited page snippets', () => {
  const sampleText = [
    '# Capítulo 1. Síndromes Coronarios Agudos',
    'El patrón de De Winter muestra depresión ascendente del segmento ST en precordiales con ondas T altas y simétricas.',
    '',
    '# Capítulo 2. Marcapasos y Conducción',
    'En modo DDD se observan dos espículas: una auricular y una ventricular separadas por el intervalo AV.',
  ].join('\n');

  const pages = extractTextPagesFromPlainText(sampleText, 'md');
  assert.equal(pages.length, 2);
  assert.ok(pages[0].chapter.includes('Síndromes Coronarios Agudos'));
  assert.ok(pages[1].chapter.includes('Marcapasos'));

  const topics = classifyEcgTopics(sampleText);
  assert.ok(topics.includes('Síndromes Coronarios e Isquemia'));
  assert.ok(topics.includes('Marcapasos'));

  const doc: UploadedBibliographyDoc = {
    id: 'test_doc_1',
    title: 'Manual de Prueba ECG',
    author: 'Equipo Docente',
    edition: '1.ª Ed.',
    sourceType: 'Manual de Cardiología',
    fileName: 'manual.md',
    fileFormat: 'md',
    uploadedAt: 1700000000000,
    totalPages: pages.length,
    detectedTopics: topics,
    detectedChapters: pages.map((p) => p.chapter),
    pages,
  };

  const hits = searchBibliographyDocuments([doc], 'De Winter');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].pageNumber, 1);
  assert.equal(hits[0].title, 'Manual de Prueba ECG');
  assert.ok(hits[0].snippet.includes('De Winter'));
});
