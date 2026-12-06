import React, { useMemo, useState } from 'react';
import { Activity, ArrowLeft, CheckCircle2, ChevronRight, Search } from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { RhythmCategory, RhythmDefinition } from '../types/ecg';

const CATEGORIES: Array<'Todas' | RhythmCategory> = [
  'Todas',
  'Sinusales',
  'Auriculares',
  'Supraventriculares',
  'Ventriculares',
  'Bloqueos',
  'Otros',
];

export const LibraryView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | RhythmCategory>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRhythm, setSelectedRhythm] = useState<RhythmDefinition>(RHYTHM_CATALOG[0]);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [exerciseChoice, setExerciseChoice] = useState<number | null>(null);
  const [exerciseStartTime, setExerciseStartTime] = useState<number>(() => Date.now());

  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);
  const rhythmPractice = useAppStore((s) => s.persisted.rhythmPractice);

  const filteredRhythms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RHYTHM_CATALOG.filter((r) => {
      const catOk = selectedCategory === 'Todas' || r.category === selectedCategory;
      const searchOk =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.characteristics.some((c) => c.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [selectedCategory, searchQuery]);

  const handleSelectRhythm = (r: RhythmDefinition) => {
    setSelectedRhythm(r);
    setExerciseChoice(null);
    setExerciseStartTime(Date.now());
    setMobileShowDetail(true);
  };

  const handleAnswerExercise = async (idx: number) => {
    if (exerciseChoice !== null) return;
    setExerciseChoice(idx);
    const elapsedSec = Math.max(1, Math.round((Date.now() - exerciseStartTime) / 1000));
    const isCorrect = idx === selectedRhythm.exercise.correctIndex;
    await recordRhythmPractice(selectedRhythm.id, isCorrect, elapsedSec);
  };

  const practiceStats = rhythmPractice[selectedRhythm.id];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Horizontal Swipeable Category Strip */}
      <section className={`border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37] ${mobileShowDetail ? 'hidden lg:block' : 'block'}`}>
        <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
              Biblioteca Clínica de Arritmias y Conducción
            </h2>
            <p className="text-xs text-[#839BA8]">
              {RHYTHM_CATALOG.length} patrones documentados con trazado sintético y ejercicio de reconocimiento.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#839BA8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar arritmia"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ritmo o criterio..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#050A0E] border border-[#192A37] text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
            />
          </div>
        </div>

        <div className="px-3 sm:px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap bg-[#070E14]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[36px] px-3 py-1.5 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                selectedCategory === cat
                  ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                  : 'bg-[#050A0E] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Responsive Master-Detail Workstation */}
      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37] items-stretch">
        {/* Rhythm Directory */}
        <div
          className={`lg:col-span-5 divide-y divide-[#192A37] lg:max-h-[760px] lg:overflow-y-auto bg-[#070E14] ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          {filteredRhythms.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#839BA8]">
              No se encontraron ritmos que coincidan con tu búsqueda.
            </div>
          ) : (
            filteredRhythms.map((r) => {
              const isSelected = selectedRhythm.id === r.id;
              const rec = rhythmPractice[r.id];
              const mastered = rec && rec.attempts > 0 && rec.correct / rec.attempts >= 0.75;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRhythm(r)}
                  className={`w-full min-h-[54px] text-left px-3.5 sm:px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#0F1B24] lg:border-l-2 lg:border-l-[#00F068]'
                      : 'hover:bg-[#0A131A]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className={`text-sm font-semibold ${
                        isSelected ? 'text-[#00F068]' : 'text-[#E6EFF4]'
                      }`}
                    >
                      {r.name}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#839BA8]">
                      {r.category} · {r.level} · {r.rateRange.split('·')[0].trim()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {mastered && (
                      <CheckCircle2 className="w-4 h-4 text-[#00F068]" aria-label="Dominado" />
                    )}
                    <ChevronRight className="w-4 h-4 text-[#839BA8] lg:hidden" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Rhythm Diagnostic Sheet */}
        <section
          className={`lg:col-span-7 divide-y divide-[#192A37] ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Mobile Back Header */}
          <div className="lg:hidden px-3 py-2.5 bg-[#070E14] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#E6EFF4] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Lista de ritmos</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#839BA8]">
              {selectedRhythm.category}
            </span>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-mono-tabular text-[#38BDF8]">
                {selectedRhythm.category} · Nivel {selectedRhythm.level}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#E6EFF4] mt-0.5">{selectedRhythm.name}</h3>
              {practiceStats && (
                <div className="text-[11px] font-mono-tabular text-[#839BA8] mt-1">
                  Práctica registrada: {practiceStats.correct}/{practiceStats.attempts} aciertos
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => loadRhythmInSimulator(selectedRhythm.id, true)}
              className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap rounded-sm"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir en Simulador</span>
            </button>
          </div>

          <div className="p-3 sm:p-4 bg-[#050A0E]">
            <MiniEcgStrip
              params={selectedRhythm.defaultParams}
              animate
              height={isMobile ? 120 : 145}
              durationSec={4.2}
              label={`DERIV. II · ${selectedRhythm.name.toUpperCase()}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#192A37] text-xs">
            <div className="divide-y divide-[#192A37]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#839BA8]">FRECUENCIA</div>
                <div className="text-[#E6EFF4] font-medium mt-0.5">{selectedRhythm.rateRange}</div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#839BA8]">ONDAS P</div>
                <div className="text-[#E6EFF4] font-medium mt-0.5">{selectedRhythm.pWaves}</div>
              </div>
            </div>
            <div className="divide-y divide-[#192A37]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#839BA8]">REGULARIDAD</div>
                <div className="text-[#E6EFF4] font-medium mt-0.5">{selectedRhythm.regularity}</div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#839BA8]">INTERVALO PR / QRS</div>
                <div className="text-[#E6EFF4] font-medium mt-0.5">
                  {selectedRhythm.prInterval} · {selectedRhythm.qrsComplex}
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5 text-xs leading-relaxed">
            <div>
              <h4 className="font-semibold text-[#E6EFF4] mb-1">Características electrocardiográficas</h4>
              <ul className="list-disc pl-4 space-y-1 text-[#839BA8]">
                {selectedRhythm.characteristics.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-[#E6EFF4] mb-1">Explicación fisiológica</h4>
              <p className="text-[#839BA8]">{selectedRhythm.physiologicalExplanation}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <h4 className="font-semibold text-[#E6EFF4] mb-1">Diagnóstico diferencial</h4>
                <ul className="list-disc pl-4 space-y-0.5 text-[#839BA8]">
                  {selectedRhythm.differentialDiagnosis.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-[#E6EFF4] mb-1">Relevancia clínica educativa</h4>
                <p className="text-[#839BA8]">{selectedRhythm.clinicalRelevance}</p>
              </div>
            </div>

            <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
              Referencia documental: {selectedRhythm.guidelineReference}
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#070E14] space-y-3">
            <div className="text-xs font-semibold text-[#E6EFF4]">
              Ejercicio de reconocimiento: {selectedRhythm.exercise.question}
            </div>
            <div className="border border-[#192A37] divide-y divide-[#192A37]">
              {selectedRhythm.exercise.options.map((opt, idx) => {
                const isSelected = exerciseChoice === idx;
                const isCorrect = idx === selectedRhythm.exercise.correctIndex;
                let style = 'bg-[#050A0E] text-[#E6EFF4] hover:bg-[#0F1B24]';
                if (exerciseChoice !== null) {
                  if (isCorrect) style = 'bg-[#00F068]/12 text-[#00F068]';
                  else if (isSelected) style = 'bg-[#EF4444]/12 text-[#EF4444]';
                  else style = 'bg-[#050A0E] text-[#839BA8]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={exerciseChoice !== null}
                    onClick={() => handleAnswerExercise(idx)}
                    className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {exerciseChoice !== null && (
              <p className="text-xs text-[#839BA8] pt-1">
                {selectedRhythm.exercise.explanation}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
