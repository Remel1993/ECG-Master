import fs from 'fs';
import path from 'path';
import { generateVisualReviewSheet } from '../src/audit/reviewSheetGenerator';

function main() {
  const start = Date.now();
  const fresh = process.argv.includes('--fresh');
  const rootDir = process.cwd();
  const hasExisting = !fresh && fs.existsSync(path.join(rootDir, 'audit-morphology.json'));

  console.log(
    hasExisting
      ? 'Generando hoja de revisión visual desde audit-morphology.json (usa --fresh para re-auditar los 644 ECG)...'
      : 'Ejecutando auditoría completa + generación de hoja de revisión visual...'
  );

  const res = generateVisualReviewSheet({
    rootDir,
    useExistingReport: hasExisting,
    onProgress: (rendered, total, id) => {
      if (rendered % 25 === 0 || rendered === total) {
        console.log(`  Renderizados ${rendered}/${total} PNGs (${id})`);
      }
    },
  });

  const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
  console.log('');
  console.log(`Hoja de revisión visual generada en ${elapsedSec} s.`);
  console.log(`  - PNGs generados (12 derivaciones @ 25 mm/s): ${res.renderedCount} en ${res.imagesDir}`);
  console.log(`  - Hoja HTML agrupada por RhythmId: ${res.reviewHtmlPath}`);
}

main();
