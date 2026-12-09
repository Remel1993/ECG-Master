import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  GitCompare,
  Lock,
  Stethoscope,
} from 'lucide-react';
import { getBibliographySourceById } from '../../data/bibliography';
import { RHYTHM_CATALOG, getRhythmById } from '../../data/rhythms';
import { useAppStore } from '../../store/useAppStore';
import { LeadName, RhythmDefinition, RhythmId } from '../../types/ecg';

type ClinicalPanelTab = 'all' | 'criteria' | 'commentary';

interface SimulatorClinicalPanelProps {
  rhythm: RhythmDefinition;
  activeLead: LeadName;
  blindMode: boolean;
  onRevealBlindMode: () => void;
  onSelectLead: (lead: LeadName) => void;
  onSelectRhythm: (rhythmId: RhythmId) => void;
  onOpenInLibrary: (rhythmId: RhythmId) => void;
}

export const SimulatorClinicalPanel: React.FC<SimulatorClinicalPanelProps> = ({
  rhythm,
  activeLead,
  blindMode,
  onRevealBlindMode,
  onSelectLead,
  onSelectRhythm,
  onOpenInLibrary,
}) => {
  const [activeTab, setActiveTab] = useState<ClinicalPanelTab>('all');
  const openBibliographySource = useAppStore((s) => s.openBibliographySource);

  const sheet = rhythm.clinicalSheet;

  const relatedRhythms = useMemo(() => {
    const ids = sheet?.relatedRhythmIds ?? [];
    return ids
      .map((id) => getRhythmById(id))
      .filter((item): item is RhythmDefinition => Boolean(item) && item.id !== rhythm.id);
  }, [sheet?.relatedRhythmIds, rhythm.id]);

  const resolvedCitations = useMemo(() => {
    const list = rhythm.citations ?? [];
    return list.map((cite) => ({
      ...cite,
      source: getBibliographySourceById(cite.sourceId),
    }));
  }, [rhythm.citations]);

  if (blindMode) {
    return (
      <section className="rounded-lg border border-[#E5B85C]/40 bg-[#131E33] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#E5B85C] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C]">
              Criterios ECG y comentarios ocultos (Modo ciego)
            </h3>
            <p className="text-xs text-[#889DBB] leading-relaxed">
              Evalúa primero la frecuencia, regularidad, onda P, PR, QRS y segmento ST sobre el trazado. Cuando termines, revela el diagnóstico para revisar los criterios y comentarios clínicos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRevealBlindMode}
          className="px-3 min-h-[36px] bg-[#E5B85C] text-[#0B1220] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 rounded-md self-start sm:self-center"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Revelar criterios</span>
        </button>
      </section>
    );
  }

  const showCriteria = activeTab === 'all' || activeTab === 'criteria';
  const showCommentary = activeTab === 'all' || activeTab === 'commentary';

  const bestLeads = sheet?.bestLeads ?? ['II', 'V1'];
  const diagnosticCriteria =
    sheet?.diagnosticCriteria && sheet.diagnosticCriteria.length > 0
      ? sheet.diagnosticCriteria
      : rhythm.characteristics;

  return (
    <section
      aria-label="Criterios electrocardiográficos y comentarios clínicos"
      className="rounded-lg border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden"
    >
      {/* Header & Section Switcher */}
      <div className="px-3.5 sm:px-4 py-3 bg-[#080E1A] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
            <span className="text-[#38BDF8] font-semibold uppercase tracking-wider">
              {rhythm.subcategory ?? rhythm.category}
            </span>
            <span className="text-[#647A99]">·</span>
            <span className="text-[#BAE6FD]">{rhythm.level}</span>
            <span className="text-[#647A99]">·</span>
            <span className="text-[#889DBB] leading-snug break-words">{rhythm.guidelineReference}</span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#EDF4FC] leading-snug break-words">
            {rhythm.name}
          </h3>
          {sheet?.classification && (
            <p className="text-xs text-[#889DBB] leading-snug">{sheet.classification}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
            {([
              { id: 'all', label: 'Todo' },
              { id: 'criteria', label: 'Criterios ECG' },
              { id: 'commentary', label: 'Comentarios' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 min-h-[34px] text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#1B2942] text-[#38BDF8]'
                    : 'text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenInLibrary(rhythm.id)}
            className="px-2.5 min-h-[34px] border border-[#24344D] bg-[#0B1220] hover:border-[#BAE6FD] text-xs font-medium text-[#BAE6FD] inline-flex items-center gap-1.5 transition-colors rounded-md whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ficha completa</span>
          </button>
        </div>
      </div>

      {/* Section 1: Electrocardiographic Criteria */}
      {showCriteria && (
        <div className="p-3.5 sm:p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EDF4FC]">
                Criterios Electrocardiográficos
              </h4>
            </div>

            {/* Interactive Best Leads Selector */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-mono-tabular text-[#889DBB] uppercase mr-1">
                Derivaciones clave:
              </span>
              {bestLeads.map((lead) => {
                const isSelected = activeLead === lead;
                return (
                  <button
                    key={lead}
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    title={`Enfocar derivación ${lead} en el monitor`}
                    className={`px-2 py-0.5 border text-[11px] font-mono-tabular font-semibold transition-colors rounded-sm ${
                      isSelected
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#BAE6FD] hover:border-[#BAE6FD]'
                    }`}
                  >
                    {lead}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 8-Parameter ECG Waveform Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#24344D] border border-[#24344D]">
            <CriteriaCell label="Frecuencia" value={rhythm.rateRange} />
            <CriteriaCell label="Regularidad" value={rhythm.regularity} />
            <CriteriaCell label="Onda P" value={rhythm.pWaves} />
            <CriteriaCell label="Intervalo PR" value={rhythm.prInterval} />
            <CriteriaCell label="Complejo QRS" value={rhythm.qrsComplex} />
            <CriteriaCell label="Segmento ST" value={sheet?.stSegment ?? 'Isoeléctrico / basal'} />
            <CriteriaCell label="Onda T" value={sheet?.tWave ?? 'Concordante con el QRS'} />
            <CriteriaCell label="Intervalo QT" value={sheet?.qtInterval ?? 'Según frecuencia'} />
          </div>

          {/* Diagnostic Checklist + Characteristic Morphology */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 border border-[#24344D] bg-[#0F172A] p-3 space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
                Criterios diagnósticos clave
              </div>
              <ul className="space-y-1.5">
                {diagnosticCriteria.map((criterion, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-[#EDF4FC] leading-relaxed">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 border border-[#24344D] bg-[#0F172A] p-3 space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#BAE6FD]">
                Morfología y rasgos distintivos
              </div>
              {sheet?.characteristicMorphology && (
                <p className="text-xs text-[#EDF4FC] leading-relaxed">
                  {sheet.characteristicMorphology}
                </p>
              )}
              {rhythm.characteristics.length > 0 && (
                <ul className="space-y-1 pt-1 border-t border-[#24344D]">
                  {rhythm.characteristics.map((item, idx) => (
                    <li key={idx} className="text-[11px] text-[#9EB2CE] leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Pathology Clinical Commentary */}
      {showCommentary && (
        <div className="p-3.5 sm:p-4 space-y-3.5 bg-[#0F172A]/60">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EDF4FC]">
              Comentarios sobre la Patología y Correlación Clínica
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Definition & Mechanism */}
            <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#BAE6FD]">
                Definición y mecanismo electrofisiológico
              </div>
              {sheet?.definition && (
                <p className="text-xs text-[#EDF4FC] leading-relaxed">{sheet.definition}</p>
              )}
              <p className="text-xs text-[#9EB2CE] leading-relaxed">
                {sheet?.electrophysiologicalMechanism || rhythm.physiologicalExplanation}
              </p>
            </div>

            {/* Clinical Relevance & Management */}
            <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
                Relevancia clínica y enfoque educativo
              </div>
              <p className="text-xs text-[#EDF4FC] leading-relaxed">{rhythm.clinicalRelevance}</p>
              {sheet?.educationalManagement && (
                <p className="text-xs text-[#9EB2CE] leading-relaxed border-t border-[#24344D] pt-2">
                  <strong className="text-[#EDF4FC] font-semibold">Conducta: </strong>
                  {sheet.educationalManagement}
                </p>
              )}
            </div>
          </div>

          {/* Causes, Clinical Manifestations & Warnings/Pitfalls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2.5">
              <div>
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#889DBB] mb-1">
                  Causas frecuentes
                </div>
                <ul className="space-y-1">
                  {(sheet?.commonCauses ?? []).map((cause, idx) => (
                    <li key={idx} className="text-xs text-[#EDF4FC]/90 leading-relaxed">
                      • {cause}
                    </li>
                  ))}
                </ul>
              </div>
              {sheet?.clinicalManifestations && sheet.clinicalManifestations.length > 0 && (
                <div className="border-t border-[#24344D] pt-2">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#889DBB] mb-1">
                    Presentación clínica habitual
                  </div>
                  <ul className="space-y-1">
                    {sheet.clinicalManifestations.map((manifest, idx) => (
                      <li key={idx} className="text-xs text-[#9EB2CE] leading-relaxed">
                        • {manifest}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="border border-[#E5B85C]/35 bg-[#E5B85C]/[0.04] p-3 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#E5B85C]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Alertas clínicas y errores frecuentes</span>
              </div>
              {sheet?.severitySigns && sheet.severitySigns.length > 0 && (
                <ul className="space-y-1">
                  {sheet.severitySigns.map((sign, idx) => (
                    <li key={idx} className="text-xs text-[#EDF4FC] leading-relaxed">
                      <span className="text-[#E87176] font-semibold">Gravedad: </span>
                      {sign}
                    </li>
                  ))}
                </ul>
              )}
              {sheet?.commonPitfalls && sheet.commonPitfalls.length > 0 && (
                <ul className="space-y-1 border-t border-[#E5B85C]/20 pt-2">
                  {sheet.commonPitfalls.map((pitfall, idx) => (
                    <li key={idx} className="text-xs text-[#FCD34D]/90 leading-relaxed">
                      <span className="font-semibold text-[#E5B85C]">Trampa ECG: </span>
                      {pitfall}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Differential Diagnosis & Direct Pattern Comparison */}
          <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#BAE6FD]">
                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Diagnóstico diferencial y comparación rápida en monitor</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rhythm.differentialDiagnosis.map((dx, idx) => {
                const dxNorm = dx.toLowerCase().trim();
                const matched = RHYTHM_CATALOG.find(
                  (cand) =>
                    cand.id !== rhythm.id &&
                    (cand.name.toLowerCase() === dxNorm ||
                      cand.name.toLowerCase().includes(dxNorm) ||
                      (dxNorm.length >= 6 && dxNorm.includes(cand.name.toLowerCase())))
                );
                if (matched) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectRhythm(matched.id)}
                      title={`Simular diagnóstico diferencial: ${matched.name}`}
                      className="px-2 py-1 border border-[#24344D] hover:border-[#38BDF8] bg-[#0B1220] hover:bg-[#131E33] text-[11px] text-[#CBD9EC] hover:text-[#38BDF8] transition-colors rounded-sm cursor-pointer"
                    >
                      {dx} ↗
                    </button>
                  );
                }
                return (
                  <span
                    key={idx}
                    className="px-2 py-1 border border-[#24344D] bg-[#0B1220] text-[11px] text-[#9EB2CE]"
                  >
                    {dx}
                  </span>
                );
              })}
            </div>

            {relatedRhythms.length > 0 && (
              <div className="pt-2 border-t border-[#24344D] flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular uppercase text-[#889DBB] mr-1">
                  Cargar diferencial:
                </span>
                {relatedRhythms.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectRhythm(rel.id)}
                    className="px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] hover:text-[#38BDF8] text-[11px] font-medium text-[#EDF4FC] transition-colors rounded-sm cursor-pointer"
                  >
                    {rel.name}
                  </button>
                ))}
              </div>
            )}

            {resolvedCitations.length > 0 && (
              <div className="pt-2 border-t border-[#24344D] flex flex-wrap items-center gap-1.5 text-[11px] text-[#889DBB]">
                <span className="font-mono-tabular uppercase text-[10px] text-[#647A99] mr-1">
                  Referencias:
                </span>
                {resolvedCitations.map((cite, idx) => (
                  <button
                    key={`${cite.sourceId}-${idx}`}
                    type="button"
                    onClick={() => openBibliographySource(cite.sourceId)}
                    className="px-2 py-0.5 bg-[#0B1220] border border-[#24344D] hover:border-[#38BDF8] text-left text-[11px] text-[#BAE6FD] hover:text-[#38BDF8] rounded-sm transition-colors cursor-pointer"
                  >
                    {cite.source?.author ? `${cite.source.author} — ` : ''}
                    <span className="text-[#9EB2CE]">{cite.chapter}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

interface CriteriaCellProps {
  label: string;
  value: string;
}

const CriteriaCell: React.FC<CriteriaCellProps> = ({ label, value }) => (
  <div className="bg-[#0F172A] px-3 py-2 space-y-0.5">
    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
      {label}
    </div>
    <div className="text-xs text-[#EDF4FC] leading-snug">{value}</div>
  </div>
);
