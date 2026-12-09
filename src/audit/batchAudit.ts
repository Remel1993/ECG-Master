import { ECG_500_CATALOG } from '../data/ecg500';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { EcgParameters, LeadName, RhythmId } from '../types/ecg';
import {
  DEFAULT_MORPHOLOGY_CONFIG,
  MorphologyThresholdsConfig,
} from './morphologyConfig';
import {
  MorphologyEvaluationResult,
  evaluateMorphology,
} from './morphologyEvaluator';
import { ExpectationSeverity, RhythmSpecStatus } from './morphologySpec';

export interface AuditableEcgEntry {
  id: string;
  source: 'ecg500' | 'rhythm_catalog';
  diagnosis: string;
  rhythmId: RhythmId;
  params: EcgParameters;
}

export interface AuditFailureItem {
  id: string;
  source: 'ecg500' | 'rhythm_catalog';
  diagnosis: string;
  rhythmId: RhythmId;
  specStatus: RhythmSpecStatus;
  expectationId: string;
  category: 'specific' | 'common';
  lead: string;
  leads: LeadName[];
  failedLeads: LeadName[];
  severity: ExpectationSeverity;
  expected: string;
  measured: string;
  confidence: number;
}

export interface FailedEcgRecordSummary {
  id: string;
  source: 'ecg500' | 'rhythm_catalog';
  diagnosis: string;
  rhythmId: RhythmId;
  specStatus: RhythmSpecStatus;
  errorCount: number;
  warningCount: number;
  failures: AuditFailureItem[];
  warnings: AuditFailureItem[];
}

export interface RhythmFailureGroup {
  rhythmId: RhythmId;
  specStatus: RhythmSpecStatus;
  totalAudited: number;
  failedEcgCount: number;
  failureItemCount: number;
  warningEcgCount: number;
  warningItemCount: number;
  failedEcgs: FailedEcgRecordSummary[];
  failures: AuditFailureItem[];
}

export interface MorphologyBatchAuditReport {
  generatedAt: string;
  durationSec: number;
  fs: number;
  total: number;
  aprobados: number;
  aprobadosConWarnings: number;
  fallidos: number;
  totalErrorItems: number;
  totalWarningItems: number;
  groupedByRhythmId: RhythmFailureGroup[];
  failures: AuditFailureItem[];
  warnings: AuditFailureItem[];
  rhythmCoverage: {
    specifiedRhythmCount: number;
    unspecifiedRhythmCount: number;
  };
}

export function collectAllAuditableEcgs(): AuditableEcgEntry[] {
  const ecg500Entries: AuditableEcgEntry[] = ECG_500_CATALOG.map((rec) => ({
    id: rec.id,
    source: 'ecg500',
    diagnosis: rec.diagnosisName,
    rhythmId: rec.params.rhythmId,
    params: rec.params,
  }));

  const baseRhythmEntries: AuditableEcgEntry[] = RHYTHM_CATALOG.map((def) => ({
    id: `RHYTHM-${def.id}`,
    source: 'rhythm_catalog',
    diagnosis: def.name,
    rhythmId: def.id,
    params: def.defaultParams,
  }));

  return [...ecg500Entries, ...baseRhythmEntries];
}

export interface BatchAuditOptions {
  entries?: AuditableEcgEntry[];
  durationSec?: number;
  fs?: number;
  config?: MorphologyThresholdsConfig;
  onProgress?: (index: number, total: number, entry: AuditableEcgEntry) => void;
  onEvaluated?: (entry: AuditableEcgEntry, result: MorphologyEvaluationResult) => void;
}

export function runMorphologyBatchAudit(
  options: BatchAuditOptions = {}
): MorphologyBatchAuditReport {
  const config = options.config ?? DEFAULT_MORPHOLOGY_CONFIG;
  const durationSec = options.durationSec ?? config.spec.defaultDurationSec;
  const fs = options.fs ?? config.spec.defaultFs;
  const entries = options.entries ?? collectAllAuditableEcgs();

  let aprobados = 0;
  let aprobadosConWarnings = 0;
  let fallidos = 0;

  const allFailures: AuditFailureItem[] = [];
  const allWarnings: AuditFailureItem[] = [];

  const groupMap = new Map<RhythmId, RhythmFailureGroup>();
  const specifiedSet = new Set<RhythmId>();
  const unspecifiedSet = new Set<RhythmId>();

  const ensureGroup = (rhythmId: RhythmId, specStatus: RhythmSpecStatus): RhythmFailureGroup => {
    let g = groupMap.get(rhythmId);
    if (!g) {
      g = {
        rhythmId,
        specStatus,
        totalAudited: 0,
        failedEcgCount: 0,
        failureItemCount: 0,
        warningEcgCount: 0,
        warningItemCount: 0,
        failedEcgs: [],
        failures: [],
      };
      groupMap.set(rhythmId, g);
    }
    return g;
  };

  for (let idx = 0; idx < entries.length; idx++) {
    const entry = entries[idx];
    options.onProgress?.(idx + 1, entries.length, entry);

    const evalRes = evaluateMorphology(entry.params, { durationSec, fs, config });
    options.onEvaluated?.(entry, evalRes);

    if (evalRes.specStatus === 'especificada') specifiedSet.add(entry.rhythmId);
    else unspecifiedSet.add(entry.rhythmId);

    const group = ensureGroup(entry.rhythmId, evalRes.specStatus);
    group.totalAudited += 1;

    const ecgErrors: AuditFailureItem[] = [];
    const ecgWarnings: AuditFailureItem[] = [];

    for (const exp of evalRes.expectations) {
      if (!exp.applicable || exp.passed) continue;

      const effectiveLeads = exp.failedLeads.length > 0 ? exp.failedLeads : exp.leads;
      const item: AuditFailureItem = {
        id: entry.id,
        source: entry.source,
        diagnosis: entry.diagnosis,
        rhythmId: entry.rhythmId,
        specStatus: evalRes.specStatus,
        expectationId: exp.expectationId,
        category: exp.category,
        lead: effectiveLeads.join(', '),
        leads: exp.leads,
        failedLeads: effectiveLeads,
        severity: exp.severity,
        expected: exp.expectedSummary,
        measured: exp.measuredSummary,
        confidence: exp.confidence,
      };

      if (exp.severity === 'error') {
        ecgErrors.push(item);
        allFailures.push(item);
      } else {
        ecgWarnings.push(item);
        allWarnings.push(item);
      }
    }

    if (ecgErrors.length === 0) {
      aprobados += 1;
      if (ecgWarnings.length > 0) {
        aprobadosConWarnings += 1;
        group.warningEcgCount += 1;
        group.warningItemCount += ecgWarnings.length;
      }
    } else {
      fallidos += 1;
      group.failedEcgCount += 1;
      group.failureItemCount += ecgErrors.length;
      if (ecgWarnings.length > 0) {
        group.warningEcgCount += 1;
        group.warningItemCount += ecgWarnings.length;
      }
      group.failures.push(...ecgErrors);
      group.failedEcgs.push({
        id: entry.id,
        source: entry.source,
        diagnosis: entry.diagnosis,
        rhythmId: entry.rhythmId,
        specStatus: evalRes.specStatus,
        errorCount: ecgErrors.length,
        warningCount: ecgWarnings.length,
        failures: ecgErrors,
        warnings: ecgWarnings,
      });
    }
  }

  const groupedByRhythmId = Array.from(groupMap.values())
    .filter((g) => g.failedEcgCount > 0 || g.warningEcgCount > 0)
    .sort((a, b) => {
      if (b.failedEcgCount !== a.failedEcgCount) return b.failedEcgCount - a.failedEcgCount;
      if (b.failureItemCount !== a.failureItemCount) return b.failureItemCount - a.failureItemCount;
      return b.warningEcgCount - a.warningEcgCount;
    });

  return {
    generatedAt: new Date().toISOString(),
    durationSec,
    fs,
    total: entries.length,
    aprobados,
    aprobadosConWarnings,
    fallidos,
    totalErrorItems: allFailures.length,
    totalWarningItems: allWarnings.length,
    groupedByRhythmId,
    failures: allFailures,
    warnings: allWarnings,
    rhythmCoverage: {
      specifiedRhythmCount: specifiedSet.size,
      unspecifiedRhythmCount: unspecifiedSet.size,
    },
  };
}

function escapeMd(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function formatAuditMarkdown(report: MorphologyBatchAuditReport): string {
  const lines: string[] = [];
  lines.push('# Auditoría de Morfología ECG-Master');
  lines.push('');
  lines.push(`- **Fecha**: ${report.generatedAt}`);
  lines.push(`- **Ventana analizada**: ${report.durationSec} s × 12 derivaciones @ ${report.fs} Hz`);
  lines.push(`- **Total ECG auditados**: ${report.total}`);
  lines.push(`- **Aprobados**: ${report.aprobados} (con warnings: ${report.aprobadosConWarnings})`);
  lines.push(`- **Fallidos**: ${report.fallidos} (${report.totalErrorItems} hallazgos de error, ${report.totalWarningItems} warnings)`);
  lines.push(
    `- **Cobertura de especificación**: ${report.rhythmCoverage.specifiedRhythmCount} ritmos con especificación morfológica / ${report.rhythmCoverage.unspecifiedRhythmCount} ritmos marcados "sin especificación morfológica" (solo reglas comunes)`
  );
  lines.push('');

  lines.push('## Resumen de fallos agrupados por `RhythmId` (ordenados de mayor a menor)');
  lines.push('');
  if (report.groupedByRhythmId.length === 0) {
    lines.push('No se detectaron fallos ni advertencias.');
    lines.push('');
    return lines.join('\n');
  }

  lines.push('| RhythmId | Estado Spec | Auditados | ECG Fallidos | Errores | Warnings |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: |');
  for (const g of report.groupedByRhythmId) {
    lines.push(
      `| \`${g.rhythmId}\` | ${g.specStatus} | ${g.totalAudited} | ${g.failedEcgCount} | ${g.failureItemCount} | ${g.warningItemCount} |`
    );
  }
  lines.push('');

  lines.push('## Detalle de fallos por `RhythmId`');
  lines.push('');
  for (const g of report.groupedByRhythmId) {
    if (g.failedEcgCount === 0) continue;
    lines.push(
      `### \`${g.rhythmId}\` — ${g.failedEcgCount}/${g.totalAudited} fallidos (${g.failureItemCount} errores) · _${g.specStatus}_`
    );
    lines.push('');
    lines.push('| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |');
    lines.push('| --- | --- | --- | --- | --- | ---: |');
    for (const f of g.failures) {
      lines.push(
        `| \`${f.id}\` | ${escapeMd(f.diagnosis)} | ${escapeMd(f.lead)} | ${escapeMd(f.expected)} | ${escapeMd(f.measured)} | ${f.confidence.toFixed(2)} |`
      );
    }
    lines.push('');
  }

  if (report.warnings.length > 0) {
    lines.push('## Advertencias (Warnings)');
    lines.push('');
    lines.push('| ID | RhythmId | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |');
    lines.push('| --- | --- | --- | --- | --- | --- | ---: |');
    for (const w of report.warnings) {
      lines.push(
        `| \`${w.id}\` | \`${w.rhythmId}\` | ${escapeMd(w.diagnosis)} | ${escapeMd(w.lead)} | ${escapeMd(w.expected)} | ${escapeMd(w.measured)} | ${w.confidence.toFixed(2)} |`
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
