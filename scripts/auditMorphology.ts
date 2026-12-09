import fs from 'fs';
import path from 'path';
import { formatAuditMarkdown, runMorphologyBatchAudit } from '../src/audit/batchAudit';

function main() {
  const start = Date.now();
  console.log('Iniciando auditoría de morfología ECG-Master (10 s × 12 derivaciones @ 500 Hz)...');

  const report = runMorphologyBatchAudit({
    onProgress: (index, total, entry) => {
      if (index % 100 === 0 || index === total) {
        console.log(`  Procesado ${index}/${total} (${entry.id}: ${entry.rhythmId})`);
      }
    },
  });

  const rootDir = process.cwd();
  const jsonPath = path.join(rootDir, 'audit-morphology.json');
  const mdPath = path.join(rootDir, 'audit-morphology.md');

  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf-8');
  fs.writeFileSync(mdPath, formatAuditMarkdown(report), 'utf-8');

  const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
  console.log('');
  console.log(`Auditoría completada en ${elapsedSec} s.`);
  console.log(`Total: ${report.total} | Aprobados: ${report.aprobados} (con warnings: ${report.aprobadosConWarnings}) | Fallidos: ${report.fallidos}`);
  console.log(`Archivos generados:`);
  console.log(`  - ${jsonPath}`);
  console.log(`  - ${mdPath}`);
  console.log('Top RhythmId con fallos:');
  for (const g of report.groupedByRhythmId.slice(0, 10)) {
    if (g.failedEcgCount === 0) continue;
    console.log(
      `  - ${g.rhythmId}: ${g.failedEcgCount}/${g.totalAudited} fallidos (${g.failureItemCount} errores) [${g.specStatus}]`
    );
  }
}

main();
