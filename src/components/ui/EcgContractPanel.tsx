import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Microscope,
  ShieldCheck,
  Wand2,
  XCircle,
} from 'lucide-react';
import { CoherentAlternativeSuggestion, EcgOutputContract } from '../../engine/ecgMath';
import { EcgParameters } from '../../types/ecg';

interface EcgContractPanelProps {
  contract: EcgOutputContract;
  blindMode: boolean;
  sex: 'male' | 'female';
  onChangeSex: (sex: 'male' | 'female') => void;
  suggestedAlternative?: CoherentAlternativeSuggestion | null;
  onApplyAlternative?: (params: EcgParameters) => void;
}

export const EcgContractPanel: React.FC<EcgContractPanelProps> = ({
  contract,
  blindMode,
  sex,
  onChangeSex,
  suggestedAlternative,
  onApplyAlternative,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (blindMode) {
    return null;
  }

  const m = contract.measurements;
  const passedCount = contract.autochequeo.items.filter((i) => i.passed).length;
  const totalChecks = contract.autochequeo.items.length;
  const allPassed = contract.autochequeo.passedAll;

  return (
    <section
      aria-label="Contrato electrofisiológico medición a rótulo"
      className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]"
    >
      {/* Compact Header & Live Summary (never bloats mobile scroll) */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#081017] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-tabular uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-[#20D69A] font-semibold">
              <Microscope className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Contrato de Medición → Rótulo</span>
            </span>
            <span className="text-[#6A827A]">·</span>
            <span className="text-[#8FA89F]">{m.calibrationLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="font-semibold text-[#EAF3EF] leading-snug">{contract.ritmo}</span>
            <span className="text-[#6A827A]">·</span>
            <span className="font-mono-tabular text-[#B8F3D9]">
              FC {m.measuredVentricularHr !== null ? `${m.measuredVentricularHr} lpm` : '—'}
            </span>
            <span className="text-[#6A827A]">·</span>
            <span className="font-mono-tabular text-[#CFE0D9]">{m.conductionLabel}</span>
            <span className="text-[#6A827A]">·</span>
            <span className="font-mono-tabular text-[#B8F3D9]">
              QTcF {m.qtcFridericiaMs !== null ? `${m.qtcFridericiaMs} ms` : '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`px-2 py-1 border text-[10px] font-mono-tabular font-semibold inline-flex items-center gap-1 ${
              allPassed
                ? 'border-[#20D69A]/40 bg-[#20D69A]/10 text-[#20D69A]'
                : 'border-[#E5B85C]/50 bg-[#E5B85C]/10 text-[#E5B85C]'
            }`}
          >
            {allPassed ? (
              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            )}
            <span>
              Autochequeo {passedCount}/{totalChecks}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="min-h-[32px] px-2.5 py-1 border border-[#263B35] bg-[#101A18] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm transition-colors"
          >
            <span>{expanded ? 'Ocultar contrato' : 'Ver contrato y chequeo'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Contradiction banner + closest coherent alternative (visible even when collapsed) */}
      {suggestedAlternative && onApplyAlternative && (
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#2B121B] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-semibold text-[#FDA4AF]">
              Contradicción detectada: {suggestedAlternative.conflictSummary}
            </div>
            <p className="text-[11px] text-[#EAF3EF]/85 leading-snug">
              {suggestedAlternative.explanation}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onApplyAlternative(suggestedAlternative.alternativeParams)}
            className="min-h-[34px] px-3 py-1.5 bg-[#F43F5E] hover:bg-[#E11D48] text-white text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0 self-start sm:self-center transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{suggestedAlternative.alternativeLabel}</span>
          </button>
        </div>
      )}

      {expanded && (
        <div className="p-3.5 sm:p-4 space-y-3.5 bg-[#13201D]">
          {/* Sex Cutoff Selector for QTc Fridericia + Axis Coordinates */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#263B35]">
            <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
              Eje medido en buffer I / aVF:{' '}
              <strong className="text-[#EAF3EF]">
                {m.measuredAxisDeg !== null ? `${m.measuredAxisDeg}°` : 'N/A'}
              </strong>{' '}
              ({m.axisClassification})
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="font-mono-tabular text-[#8FA89F]">Umbral QTcF:</span>
              <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
                <button
                  type="button"
                  onClick={() => onChangeSex('male')}
                  className={`px-2 py-1 font-mono-tabular transition-colors ${
                    sex === 'male' ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold' : 'text-[#8FA89F]'
                  }`}
                >
                  Varón (≤ 450 ms)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSex('female')}
                  className={`px-2 py-1 font-mono-tabular transition-colors ${
                    sex === 'female' ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold' : 'text-[#8FA89F]'
                  }`}
                >
                  Mujer (≤ 460 ms)
                </button>
              </div>
            </div>
          </div>

          {/* 10 Core Measured Contract Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#263B35] border border-[#263B35]">
            <ContractRow label="Ritmo (derivado de lo medido)" value={contract.ritmo} />
            <ContractRow label="Mecanismo electrofisiológico" value={contract.mecanismo} />
            <ContractRow label="FC medida" value={contract.fc} mono />
            <ContractRow label="Regularidad R-R" value={contract.regularidadRR} />
            <ContractRow label="Ondas P (presencia, morfología y relación)" value={contract.ondasP} />
            <ContractRow label="Conducción AV (PR o RP')" value={contract.conduccionAv} mono />
            <ContractRow label="QRS (duración y morfología)" value={contract.qrs} />
            <ContractRow label="Eje eléctrico frontal" value={contract.eje} />
            <ContractRow label="QT / QTc (Fridericia principal + Bazett)" value={contract.qtQtc} mono />
            <ContractRow label="Segmento ST y Onda T" value={contract.stT} />
          </div>

          {/* Criterios Cumplidos & NO Cumplidos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border border-[#263B35] bg-[#101A18] p-3 space-y-1.5">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                Criterios cumplidos
              </div>
              <ul className="space-y-1">
                {contract.criteriosCumplidos.map((c, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-xs text-[#EAF3EF] leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[#263B35] bg-[#101A18] p-3 space-y-1.5">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#E5B85C]">
                Criterios no cumplidos / contradicciones
              </div>
              <ul className="space-y-1">
                {contract.criteriosNoCumplidos.map((c, idx) => {
                  const isClean = c.startsWith('Ningún');
                  return (
                    <li key={idx} className="flex items-start gap-1.5 text-xs text-[#CFE0D9] leading-snug">
                      {isClean ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-[#FDA4AF] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span>{c}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Limitación de superficie & Diagnóstico Diferencial */}
          <div className="border border-[#263B35] bg-[#101A18] p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular uppercase tracking-wider text-[#B8F3D9]">
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Diagnóstico diferencial y dato faltante en ECG de superficie</span>
            </div>

            {contract.limitacionSuperficie && (
              <div className="border border-[#E5B85C]/40 bg-[#E5B85C]/10 px-2.5 py-2 text-xs text-[#FCD34D] leading-snug">
                <strong className="font-semibold">Limitación en superficie: </strong>
                {contract.limitacionSuperficie}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {contract.diagnosticoDiferencial.map((item, idx) => (
                <div key={idx} className="border border-[#263B35] bg-[#13201D] p-2.5 space-y-0.5">
                  <div className="text-xs font-semibold text-[#EAF3EF]">{item.entity}</div>
                  <div className="text-[11px] text-[#8FA89F] leading-snug">
                    {item.distinguishingOrMissingData}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6-Item Mandatory Self-Check */}
          <div className="border border-[#263B35] bg-[#0D1614] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                Autochequeo obligatorio antes de rotular ({passedCount}/{totalChecks})
              </span>
              <span className="text-[10px] font-mono-tabular text-[#8FA89F]">
                Einthoven Δ={m.einthovenMaxErrorMv.toExponential(1)} · Goldberger Δ={m.goldbergerMaxErrorMv.toExponential(1)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {contract.autochequeo.items.map((check) => (
                <div
                  key={check.id}
                  className="border border-[#263B35] bg-[#101A18] px-2.5 py-2 flex items-start gap-2"
                >
                  {check.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-[#FDA4AF] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-semibold text-[#EAF3EF] leading-snug">
                      {check.question}
                    </div>
                    <div className="text-[11px] text-[#8FA89F] leading-snug">{check.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const ContractRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono = false,
}) => (
  <div className="bg-[#101A18] px-3 py-2 space-y-0.5">
    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8FA89F]">
      {label}
    </div>
    <div
      className={`text-xs text-[#EAF3EF] leading-snug break-words ${
        mono ? 'font-mono-tabular' : ''
      }`}
    >
      {value}
    </div>
  </div>
);
