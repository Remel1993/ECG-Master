import { BIBLIOGRAPHY_SOURCES } from '../data/bibliography';
import {
  ECG_500_CATALOG,
  ECG_500_CATEGORIES,
  ECG_TEMPORAL_SEQUENCES,
  getEcg500ById,
} from '../data/ecg500';
import { generateTwelveLeadChunk } from '../engine/ecgMath';
import { ALL_19_LEADS, ALL_LEADS, Ecg500CategoryId, EcgParameters } from '../types/ecg';

export interface Ecg500AuditReport {
  valid: boolean;
  totalCount: number;
  categoryCounts: Record<Ecg500CategoryId, number>;
  uniqueParamSignatures: number;
  errors: string[];
  warnings: string[];
}

function buildParamSignature(p: EcgParameters): string {
  return [
    p.rhythmId,
    p.variantMod ?? '',
    p.heartRate,
    p.rrRegularity.toFixed(3),
    p.amplitudeMv.toFixed(3),
    p.pWaveMv.toFixed(3),
    p.prIntervalMs,
    p.qrsDurationMs,
    p.stDeviationMv.toFixed(3),
    p.tWaveMv.toFixed(3),
    p.qtIntervalMs,
    p.variability.toFixed(3),
    p.noiseLevel.toFixed(3),
    p.baselineWander.toFixed(3),
    p.ectopicRate.toFixed(3),
    p.ectopicType,
    p.axisDegrees,
  ].join('|');
}

export function auditEcg500Catalog(): Ecg500AuditReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const validSourceIds = new Set(BIBLIOGRAPHY_SOURCES.map((s) => s.id));
  const validLeads = new Set<string>(ALL_19_LEADS);

  const categoryCounts: Record<Ecg500CategoryId, number> = {
    sinusales: 0,
    supraventriculares: 0,
    ventriculares: 0,
    conduccion: 0,
    isquemia: 0,
    electrolitos: 0,
    sindromes: 0,
    emergencias: 0,
  };

  if (ECG_500_CATALOG.length !== 1100) {
    errors.push(`Se esperaban 1100 trazados ECG y se encontraron ${ECG_500_CATALOG.length}.`);
  }

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const paramSignatures = new Map<string, string>();

  ECG_500_CATALOG.forEach((rec, idx) => {
    const expectedId = `ECG-${String(idx + 1).padStart(3, '0')}`;
    if (rec.id !== expectedId) {
      errors.push(`ID secuencial esperado ${expectedId}, encontrado ${rec.id}`);
    }
    if (seenIds.has(rec.id)) {
      errors.push(`ID duplicado: ${rec.id}`);
    }
    seenIds.add(rec.id);

    const normName = rec.diagnosisName.trim().toLowerCase();
    if (seenNames.has(normName)) {
      errors.push(`Nombre de diagnóstico duplicado (${rec.id}): ${rec.diagnosisName}`);
    }
    seenNames.add(normName);

    categoryCounts[rec.categoryId] += 1;

    // Validate all required 22 clinical fields
    if (!rec.categoryLabel.trim()) errors.push(`${rec.id}: falta categoryLabel`);
    if (!rec.subcategory.trim()) errors.push(`${rec.id}: falta subcategory`);
    if (!rec.measurements.rateDisplay.trim()) errors.push(`${rec.id}: falta rateDisplay`);
    if (!rec.measurements.regularity.trim()) errors.push(`${rec.id}: falta regularity`);
    if (!rec.measurements.pWaveStatus.trim()) errors.push(`${rec.id}: falta pWaveStatus`);
    if (!rec.measurements.pToQrsRatio.trim()) errors.push(`${rec.id}: falta pToQrsRatio`);
    if (!rec.measurements.prDisplay.trim()) errors.push(`${rec.id}: falta prDisplay`);
    if (!rec.measurements.qrsDisplay.trim()) errors.push(`${rec.id}: falta qrsDisplay`);
    if (!rec.measurements.qtDisplay.trim()) errors.push(`${rec.id}: falta qtDisplay`);
    if (!rec.measurements.axisQuadrant.trim()) errors.push(`${rec.id}: falta axisQuadrant`);
    if (!rec.morphology.pWave.trim()) errors.push(`${rec.id}: falta morphology.pWave`);
    if (!rec.morphology.qrsComplex.trim()) errors.push(`${rec.id}: falta morphology.qrsComplex`);
    if (!rec.morphology.tWave.trim()) errors.push(`${rec.id}: falta morphology.tWave`);
    if (!rec.stSegment.trim()) errors.push(`${rec.id}: falta stSegment`);
    if (!rec.primaryDiagnosis.trim()) errors.push(`${rec.id}: falta primaryDiagnosis`);
    if (rec.differentialDiagnoses.length === 0) errors.push(`${rec.id}: faltan differentialDiagnoses`);
    if (!rec.interpretationExplanation.trim()) errors.push(`${rec.id}: falta interpretationExplanation`);
    if (rec.characteristicFindings.length === 0) errors.push(`${rec.id}: faltan characteristicFindings`);
    if (!rec.clinicalRelevance.clinicalSummary.trim()) errors.push(`${rec.id}: falta clinicalSummary`);
    if (!rec.clinicalRelevance.clinicalVignette.trim()) errors.push(`${rec.id}: falta clinicalVignette`);
    if (rec.clinicalRelevance.commonPitfalls.length === 0) errors.push(`${rec.id}: faltan commonPitfalls`);
    if (rec.affectedLeads.length === 0) {
      errors.push(`${rec.id}: faltan affectedLeads`);
    } else {
      for (const l of rec.affectedLeads) {
        if (!validLeads.has(l)) {
          errors.push(`${rec.id}: derivación inválida ${l}`);
        }
      }
    }

    if (rec.bibliography.length === 0) {
      errors.push(`${rec.id}: falta bibliography`);
    } else {
      for (const cite of rec.bibliography) {
        if (!validSourceIds.has(cite.sourceId)) {
          errors.push(`${rec.id}: sourceId bibliográfico inválido (${cite.sourceId})`);
        }
      }
    }

    const sig = buildParamSignature(rec.params);
    if (paramSignatures.has(sig)) {
      errors.push(
        `Firma de parámetros idéntica entre ${paramSignatures.get(sig)} y ${rec.id} (${rec.diagnosisName})`
      );
    } else {
      paramSignatures.set(sig, rec.id);
    }

    // Verify 12-lead waveform generation produces finite samples without NaN/Infinity
    const chunk = generateTwelveLeadChunk(rec.params, 0, 120, 250);
    for (const lead of ALL_LEADS) {
      const arr = chunk[lead];
      for (let i = 0; i < arr.length; i++) {
        if (!Number.isFinite(arr[i])) {
          errors.push(`${rec.id}: muestra no finita en derivación ${lead} índice ${i}`);
          break;
        }
      }
    }
  });

  // Verify exact category targets
  for (const cat of ECG_500_CATEGORIES) {
    const actual = categoryCounts[cat.id];
    if (actual !== cat.targetCount) {
      errors.push(
        `Cuota de categoría ${cat.id}: esperados ${cat.targetCount}, encontrados ${actual}`
      );
    }
  }

  // Verify temporal sequences reference valid records
  for (const seq of ECG_TEMPORAL_SEQUENCES) {
    if (seq.stages.length < 3) {
      errors.push(`Secuencia temporal ${seq.id} tiene menos de 3 estadios`);
    }
    for (const stage of seq.stages) {
      if (!getEcg500ById(stage.ecgId)) {
        errors.push(`Secuencia temporal ${seq.id} apunta a ecgId inexistente: ${stage.ecgId}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    totalCount: ECG_500_CATALOG.length,
    categoryCounts,
    uniqueParamSignatures: paramSignatures.size,
    errors,
    warnings,
  };
}
