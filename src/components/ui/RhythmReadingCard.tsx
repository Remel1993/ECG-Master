import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  RotateCcw,
} from 'lucide-react';

interface RhythmReadingCardProps {
  compact?: boolean;
}

type RegularityChoice = 'regular' | 'reg_irregular' | 'irreg_irregular' | null;
type PWaveChoice = 'sinusal' | 'ectopica' | 'ausente' | null;
type PRelationChoice = '1_1' | 'bloqueada' | 'disociacion' | null;
type PrChoice = 'corto' | 'normal' | 'largo' | 'variable' | null;
type QrsChoice = 'estrecho' | 'ancho' | null;
type StChoice = 'isoelectrico' | 'supra' | 'infra' | null;
type TChoice = 'normal' | 'alterada' | null;
type QtcChoice = 'normal' | 'prolongado' | null;

const STEP_META = [
  { id: 0, short: '1. Calib', title: '1. Calidad y Calibración' },
  { id: 1, short: '2. FC', title: '2. Frecuencia Cardíaca' },
  { id: 2, short: '3. Ritmo', title: '3. Regularidad (R–R)' },
  { id: 3, short: '4. Onda P', title: '4. Onda P y Relación P : QRS' },
  { id: 4, short: '5. PR', title: '5. Intervalo PR (Conducción AV)' },
  { id: 5, short: '6. QRS', title: '6. Complejo QRS (Ventricular)' },
  { id: 6, short: '7. ST–T', title: '7. Segmento ST, Onda T y QTc' },
] as const;

export const RhythmReadingCard: React.FC<RhythmReadingCardProps> = ({ compact = false }) => {
  const [viewMode, setViewMode] = useState<'step' | 'all'>('step');
  const [activeStep, setActiveStep] = useState<number>(0);

  // Step 1: Calibration & quality
  const [calStandard, setCalStandard] = useState<boolean | null>(true);
  const [cleanTrace, setCleanTrace] = useState<boolean | null>(true);

  // Step 2: Heart rate calculator
  const [hrMethod, setHrMethod] = useState<'300' | '6s'>('300');
  const [rrBigBoxes, setRrBigBoxes] = useState<number>(4);
  const [beatsIn6s, setBeatsIn6s] = useState<number>(8);
  const [hrTouched, setHrTouched] = useState<boolean>(false);

  // Step 3: Regularity
  const [regularity, setRegularity] = useState<RegularityChoice>(null);

  // Step 4: P wave & P:QRS relation
  const [pWave, setPWave] = useState<PWaveChoice>(null);
  const [pRelation, setPRelation] = useState<PRelationChoice>(null);

  // Step 5: PR interval
  const [prChoice, setPrChoice] = useState<PrChoice>(null);

  // Step 6: QRS width
  const [qrsChoice, setQrsChoice] = useState<QrsChoice>(null);

  // Step 7: ST, T, QTc
  const [stChoice, setStChoice] = useState<StChoice>(null);
  const [tChoice, setTChoice] = useState<TChoice>(null);
  const [qtcChoice, setQtcChoice] = useState<QtcChoice>(null);

  const computedBpm = useMemo(() => {
    if (hrMethod === '300') {
      return Math.round(300 / Math.max(0.5, rrBigBoxes));
    }
    return beatsIn6s * 10;
  }, [hrMethod, rrBigBoxes, beatsIn6s]);

  const bpmZone = useMemo(() => {
    if (computedBpm < 60) return { label: 'Bradicardia (< 60)', color: 'text-[#38BDF8] border-[#38BDF8]/60 bg-[#38BDF8]/12' };
    if (computedBpm > 100) return { label: 'Taquicardia (> 100)', color: 'text-[#E34F55] border-[#E34F55]/60 bg-[#E34F55]/12' };
    return { label: 'Normal (60–100)', color: 'text-[#38BDF8] border-[#38BDF8]/60 bg-[#38BDF8]/12' };
  }, [computedBpm]);

  const completedSteps = useMemo(() => {
    return [
      calStandard !== null && cleanTrace !== null,
      hrTouched,
      regularity !== null,
      pWave !== null || pRelation !== null,
      prChoice !== null,
      qrsChoice !== null,
      stChoice !== null || tChoice !== null || qtcChoice !== null,
    ];
  }, [
    calStandard,
    cleanTrace,
    hrTouched,
    regularity,
    pWave,
    pRelation,
    prChoice,
    qrsChoice,
    stChoice,
    tChoice,
    qtcChoice,
  ]);

  const completedCount = completedSteps.filter(Boolean).length;

  const summaryParts = useMemo(() => {
    const parts: string[] = [];
    if (hrTouched) parts.push(`FC ${computedBpm} lpm`);
    if (regularity === 'regular') parts.push('R–R regular');
    else if (regularity === 'reg_irregular') parts.push('R–R reg. irregular');
    else if (regularity === 'irreg_irregular') parts.push('R–R irred. irregular');

    if (pWave === 'sinusal') parts.push('P sinusal');
    else if (pWave === 'ectopica') parts.push('P ectópica');
    else if (pWave === 'ausente') parts.push('Sin onda P');

    if (pRelation === '1_1') parts.push('P:QRS 1:1');
    else if (pRelation === 'bloqueada') parts.push('P bloqueadas');
    else if (pRelation === 'disociacion') parts.push('Disociación AV');

    if (prChoice === 'corto') parts.push('PR corto');
    else if (prChoice === 'normal') parts.push('PR normal');
    else if (prChoice === 'largo') parts.push('PR > 200 ms');
    else if (prChoice === 'variable') parts.push('PR variable');

    if (qrsChoice === 'estrecho') parts.push('QRS estrecho');
    else if (qrsChoice === 'ancho') parts.push('QRS ≥ 120 ms');

    if (stChoice === 'supra') parts.push('Supra-ST');
    else if (stChoice === 'infra') parts.push('Infra-ST');
    else if (stChoice === 'isoelectrico') parts.push('ST isoeléctrico');

    if (qtcChoice === 'prolongado') parts.push('QTc largo');
    return parts;
  }, [hrTouched, computedBpm, regularity, pWave, pRelation, prChoice, qrsChoice, stChoice, qtcChoice]);

  const handleReset = () => {
    setActiveStep(0);
    setCalStandard(true);
    setCleanTrace(true);
    setHrMethod('300');
    setRrBigBoxes(4);
    setBeatsIn6s(8);
    setHrTouched(false);
    setRegularity(null);
    setPWave(null);
    setPRelation(null);
    setPrChoice(null);
    setQrsChoice(null);
    setStChoice(null);
    setTChoice(null);
    setQtcChoice(null);
  };

  const renderStepBody = (stepIdx: number) => {
    if (stepIdx === 0) {
      return (
        <div className="space-y-2" data-no-board-pan="true">
          <div className="border border-[#24344D] bg-[#0B1220] p-2 text-[10.5px] text-[#CBD9EC] space-y-1">
            <div className="font-semibold text-[#38BDF8] font-mono-tabular">
              Estándar: 25 mm/s · 10 mm/mV
            </div>
            <div className="text-[#CBD9EC] leading-snug">
              1 cuadro pequeño = <span className="text-[#EDF4FC] font-semibold font-mono-tabular">40 ms</span> ×{' '}
              <span className="text-[#EDF4FC] font-semibold font-mono-tabular">0.1 mV</span> · 1 cuadro grande ={' '}
              <span className="text-[#EDF4FC] font-semibold font-mono-tabular">200 ms</span> ×{' '}
              <span className="text-[#EDF4FC] font-semibold font-mono-tabular">0.5 mV</span>.
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setCalStandard((v) => (v === true ? false : true))}
              className={`min-h-[30px] px-2 border text-[10.5px] font-medium text-left transition-colors ${
                calStandard === true
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#E5B85C] text-[#E5B85C]'
              }`}
            >
              {calStandard ? '✓ Calibración 25/10 OK' : '⚠ Calibración atípica'}
            </button>
            <button
              type="button"
              onClick={() => setCleanTrace((v) => (v === true ? false : true))}
              className={`min-h-[30px] px-2 border text-[10.5px] font-medium text-left transition-colors ${
                cleanTrace === true
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#E5B85C] text-[#E5B85C]'
              }`}
            >
              {cleanTrace ? '✓ Sin artefactos graves' : '⚠ Con artefactos / ruido'}
            </button>
          </div>
        </div>
      );
    }

    if (stepIdx === 1) {
      return (
        <div className="space-y-2" data-no-board-pan="true">
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setHrMethod('300');
                setHrTouched(true);
              }}
              className={`min-h-[28px] px-2 border text-[10.5px] font-semibold transition-colors ${
                hrMethod === '300'
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
              }`}
            >
              Regla 300 (Regular)
            </button>
            <button
              type="button"
              onClick={() => {
                setHrMethod('6s');
                setHrTouched(true);
              }}
              className={`min-h-[28px] px-2 border text-[10.5px] font-semibold transition-colors ${
                hrMethod === '6s'
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
              }`}
            >
              6 seg × 10 (Irregular)
            </button>
          </div>

          {hrMethod === '300' ? (
            <div className="border border-[#24344D] bg-[#0B1220] p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="text-[#CBD9EC]">Cuadros grandes entre R–R:</span>
                <span className="font-mono-tabular font-bold text-[#EDF4FC]">
                  {rrBigBoxes.toFixed(1).replace(/\.0$/, '')} ({Math.round(rrBigBoxes * 200)} ms)
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={9}
                step={0.2}
                value={rrBigBoxes}
                onChange={(e) => {
                  setRrBigBoxes(Number(e.target.value));
                  setHrTouched(true);
                }}
                aria-label="Cuadros grandes entre R y R"
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
              <div className="grid grid-cols-6 gap-1">
                {[1, 2, 3, 4, 5, 6].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setRrBigBoxes(b);
                      setHrTouched(true);
                    }}
                    className={`min-h-[26px] border text-[10px] font-mono-tabular transition-colors ${
                      Math.abs(rrBigBoxes - b) < 0.15
                        ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-bold'
                        : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC]'
                    }`}
                  >
                    {b}c·{Math.round(300 / b)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="border border-[#24344D] bg-[#0B1220] p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-[#CBD9EC]">Complejos QRS en tira de 6 s:</span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBeatsIn6s((v) => Math.max(2, v - 1));
                      setHrTouched(true);
                    }}
                    className="w-7 h-7 border border-[#24344D] bg-[#131E33] text-[#EDF4FC] font-mono-tabular"
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-mono-tabular text-xs font-bold text-[#EDF4FC]">
                    {beatsIn6s}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBeatsIn6s((v) => Math.min(30, v + 1));
                      setHrTouched(true);
                    }}
                    className="w-7 h-7 border border-[#24344D] bg-[#131E33] text-[#EDF4FC] font-mono-tabular"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-[10px] text-[#889DBB]">
                Cuenta los QRS en 30 cuadros grandes (6 s) y multiplica por 10.
              </div>
            </div>
          )}

          <div className={`px-2.5 py-1.5 border flex items-center justify-between gap-2 ${bpmZone.color}`}>
            <span className="text-xs font-mono-tabular font-bold">FC ≈ {computedBpm} lpm</span>
            <span className="text-[10.5px] font-semibold">{bpmZone.label}</span>
          </div>
        </div>
      );
    }

    if (stepIdx === 2) {
      const regHint =
        regularity === 'regular'
          ? 'R–R constante (variación < 120 ms): sinusal, flúter conducción fija, TPSV o TV.'
          : regularity === 'reg_irregular'
            ? 'Pausas o latidos agrupados con patrón: sospechar BAV 2.° grado Mobitz I (Wenckebach) o extrasístoles bigeminadas.'
            : regularity === 'irreg_irregular'
              ? 'R–R caótico sin patrón: clásico de Fibrilación Auricular (FA), flúter con bloqueo variable o TAM.'
              : 'Usa el Compás (R–R) sobre 3–4 latidos consecutivos para comprobar si la distancia se mantiene.';
      return (
        <div className="space-y-1.5" data-no-board-pan="true">
          <div className="grid grid-cols-1 gap-1">
            {(
              [
                { id: 'regular', label: 'Regular (R–R constante)' },
                { id: 'reg_irregular', label: 'Regularmente irregular (patrón / pausas)' },
                { id: 'irreg_irregular', label: 'Irregularmente irregular (caótico)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRegularity(opt.id)}
                className={`min-h-[28px] px-2.5 border text-left text-[10.5px] font-medium transition-colors ${
                  regularity === opt.id
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                    : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#334A6D]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="border-l-2 border-[#38BDF8] pl-2 py-1 text-[10.5px] text-[#EDF4FC] bg-[#0B1220] leading-snug">
            {regHint}
          </div>
        </div>
      );
    }

    if (stepIdx === 3) {
      return (
        <div className="space-y-2" data-no-board-pan="true">
          <div>
            <div className="text-[10px] font-medium text-[#CBD9EC] mb-1">Morfología y eje de onda P:</div>
            <div className="grid grid-cols-1 gap-1">
              {(
                [
                  { id: 'sinusal', label: 'P sinusal: (+) en I, II, aVF y (−) en aVR' },
                  { id: 'ectopica', label: 'P ectópica / invertida (foco auricular o unión)' },
                  { id: 'ausente', label: 'Ausente / reemplazada por ondas f (FA) o F (Flúter)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPWave(opt.id)}
                  className={`min-h-[27px] px-2 border text-left text-[10.5px] transition-colors ${
                    pWave === opt.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                      : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium text-[#CBD9EC] mb-1">Relación aurículo-ventricular (P : QRS):</div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: '1_1', label: '1 : 1' },
                  { id: 'bloqueada', label: 'P bloqueadas' },
                  { id: 'disociacion', label: 'Disociación AV' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPRelation(opt.id)}
                  className={`min-h-[27px] px-1.5 border text-center text-[10px] font-medium transition-colors ${
                    pRelation === opt.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                      : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (stepIdx === 4) {
      const prHint =
        prChoice === 'corto'
          ? 'PR < 120 ms: pensar en preexcitación (WPW con onda delta) o ritmo de la unión AV.'
          : prChoice === 'normal'
            ? 'PR normal (120–200 ms = 3 a 5 cuadros pequeños): conducción AV conservada.'
            : prChoice === 'largo'
              ? 'PR > 200 ms constante = BAV 1.er grado; si se alarga progresivamente = Mobitz I.'
              : prChoice === 'variable'
                ? 'PR variable: buscar Wenckebach (alargamiento progresivo) o Disociación AV (BAV 3.er grado).'
                : 'Mide desde el inicio de la onda P hasta el inicio del complejo QRS (normal: 3–5 cuadros pequeños).';
      return (
        <div className="space-y-1.5" data-no-board-pan="true">
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'corto', label: 'Corto (< 120 ms · <3 mm)' },
                { id: 'normal', label: 'Normal (120–200 ms)' },
                { id: 'largo', label: 'Largo (> 200 ms · >5 mm)' },
                { id: 'variable', label: 'Variable / Disociado' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPrChoice(opt.id)}
                className={`min-h-[28px] px-2 border text-left text-[10px] font-medium transition-colors ${
                  prChoice === opt.id
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                    : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="border-l-2 border-[#E5B85C] pl-2 py-1 text-[10.5px] text-[#EDF4FC] bg-[#0B1220] leading-snug">
            {prHint}
          </div>
        </div>
      );
    }

    if (stepIdx === 5) {
      const qrsHint =
        qrsChoice === 'estrecho'
          ? 'QRS < 120 ms (< 3 cuadritos): despolarización rápida por sistema His–Purkinje → origen supraventricular.'
          : qrsChoice === 'ancho'
            ? 'QRS ≥ 120 ms (≥ 3 cuadritos): retraso intraventricular → evaluar BRDHH/BRIHH, ritmo ventricular (TV), hiperpotasemia o WPW.'
            : 'Mide en la derivación donde el QRS sea más ancho (normal: 80–110 ms, < 3 cuadros pequeños).';
      return (
        <div className="space-y-1.5" data-no-board-pan="true">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setQrsChoice('estrecho')}
              className={`min-h-[34px] px-2 border text-left transition-colors ${
                qrsChoice === 'estrecho'
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
              }`}
            >
              <div className="text-[10.5px] font-semibold">Estrecho (&lt; 120 ms)</div>
              <div className="text-[9.5px] opacity-90">Supraventricular</div>
            </button>
            <button
              type="button"
              onClick={() => setQrsChoice('ancho')}
              className={`min-h-[34px] px-2 border text-left transition-colors ${
                qrsChoice === 'ancho'
                  ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
              }`}
            >
              <div className="text-[10.5px] font-semibold">Ancho (≥ 120 ms)</div>
              <div className="text-[9.5px] opacity-90">Rama / Ventricular</div>
            </button>
          </div>
          <div className="border-l-2 border-[#38BDF8] pl-2 py-1 text-[10.5px] text-[#EDF4FC] bg-[#0B1220] leading-snug">
            {qrsHint}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-1.5" data-no-board-pan="true">
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'isoelectrico', label: 'ST isoeléctr.' },
              { id: 'supra', label: 'Supra-ST' },
              { id: 'infra', label: 'Infra-ST' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStChoice(opt.id)}
              className={`min-h-[27px] px-1.5 border text-[10px] font-medium transition-colors ${
                stChoice === opt.id
                  ? opt.id === 'isoelectrico'
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                    : 'bg-[#E34F55]/15 border-[#E34F55] text-[#E34F55] font-semibold'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setTChoice((v) => (v === 'normal' ? 'alterada' : 'normal'))}
            className={`min-h-[27px] px-2 border text-[10px] font-medium transition-colors ${
              tChoice === 'normal'
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                : tChoice === 'alterada'
                  ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C] font-semibold'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
            }`}
          >
            {tChoice === 'alterada' ? 'Onda T: Picuda / Invertida' : 'Onda T: Normal (Asim.)'}
          </button>
          <button
            type="button"
            onClick={() => setQtcChoice((v) => (v === 'normal' ? 'prolongado' : 'normal'))}
            className={`min-h-[27px] px-2 border text-[10px] font-medium transition-colors ${
              qtcChoice === 'normal'
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                : qtcChoice === 'prolongado'
                  ? 'bg-[#E34F55]/15 border-[#E34F55] text-[#E34F55] font-semibold'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC]'
            }`}
          >
            {qtcChoice === 'prolongado' ? 'QTc Prolongado (>460 ms)' : 'QTc Normal (<450/460 ms)'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`border border-[#24344D] bg-[#0F172A] text-[#EDF4FC] ${
        compact ? 'p-2 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      {/* Top Title & Mode Switch */}
      <div className="flex items-center justify-between gap-2 border-b border-[#24344D] pb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <ListChecks className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#EDF4FC] leading-snug">
              Lectura Sistemática del Ritmo
            </div>
            <div className="text-[9.5px] font-mono-tabular text-[#889DBB]">
              {completedCount}/7 pasos evaluados
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0" data-no-board-pan="true">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'step' ? 'all' : 'step'))}
            className={`min-h-[24px] px-2 border text-[10px] font-semibold transition-colors ${
              viewMode === 'all'
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
            }`}
          >
            {viewMode === 'step' ? 'Ver los 7' : 'Paso a paso'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reiniciar laminilla para otro trazado"
            aria-label="Reiniciar laminilla"
            className="min-h-[24px] px-1.5 border border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:text-[#38BDF8] inline-flex items-center"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {viewMode === 'step' ? (
        <>
          {/* Stepper Tabs 1..7 */}
          <div className="grid grid-cols-7 gap-1" data-no-board-pan="true">
            {STEP_META.map((s, idx) => {
              const active = activeStep === idx;
              const done = completedSteps[idx];
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  title={s.title}
                  className={`min-h-[26px] px-1 border text-[9.5px] font-mono-tabular font-semibold flex flex-col items-center justify-center transition-colors ${
                    active
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
                      : done
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:text-[#EDF4FC]'
                  }`}
                >
                  <span>{idx + 1}</span>
                </button>
              );
            })}
          </div>

          {/* Active Step Card */}
          <div className="border border-[#24344D] bg-[#131E33] p-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#BAE6FD]">
                {STEP_META[activeStep].title}
              </span>
              {completedSteps[activeStep] && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              )}
            </div>
            {renderStepBody(activeStep)}
          </div>

          {/* Step Prev / Next Navigation */}
          <div className="flex items-center justify-between gap-2" data-no-board-pan="true">
            <button
              type="button"
              disabled={activeStep === 0}
              onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
              className="min-h-[26px] px-2 border border-[#24344D] bg-[#0B1220] text-[10px] font-semibold text-[#CBD9EC] disabled:opacity-35 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3 h-3" aria-hidden="true" />
              <span>Anterior</span>
            </button>
            <span className="text-[10px] font-mono-tabular text-[#889DBB]">
              Paso {activeStep + 1} de 7
            </span>
            <button
              type="button"
              disabled={activeStep === STEP_META.length - 1}
              onClick={() => setActiveStep((s) => Math.min(STEP_META.length - 1, s + 1))}
              className="min-h-[26px] px-2 border border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[10px] font-semibold text-[#38BDF8] disabled:opacity-35 inline-flex items-center gap-1"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </>
      ) : (
        <div className="max-h-[300px] overflow-y-auto space-y-2 pr-0.5" data-no-board-pan="true">
          {STEP_META.map((s) => (
            <div key={s.id} className="border border-[#24344D] bg-[#131E33] p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold text-[#BAE6FD]">{s.title}</span>
                {completedSteps[s.id] && (
                  <CheckCircle2 className="w-3 h-3 text-[#38BDF8] shrink-0" aria-hidden="true" />
                )}
              </div>
              {renderStepBody(s.id)}
            </div>
          ))}
        </div>
      )}

      {/* Live Didactic Synthesis Footer */}
      <div className="border border-[#24344D] bg-[#0B1220] px-2 py-1.5 flex items-start gap-1.5">
        <Activity className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 text-[10px] leading-snug">
          <span className="text-[#889DBB] font-semibold mr-1">Síntesis:</span>
          <span className="text-[#EDF4FC] font-mono-tabular">
            {summaryParts.length > 0
              ? summaryParts.join(' · ')
              : 'Marca cada paso con tu clase para construir la lectura del trazo.'}
          </span>
        </div>
      </div>
    </div>
  );
};
