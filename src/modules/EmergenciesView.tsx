import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, HeartPulse, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { EMERGENCY_SCENARIOS } from '../data/emergencies';
import { getRhythmById } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { EcgParameters, EmergencyDecision, EmergencyScenario } from '../types/ecg';

function shuffleDecisions(sc: EmergencyScenario): EmergencyScenario {
  return {
    ...sc,
    steps: sc.steps.map((step) => {
      const decisions = [...step.decisions];
      for (let i = decisions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [decisions[i], decisions[j]] = [decisions[j], decisions[i]];
      }
      return { ...step, decisions };
    }),
  };
}

export const EmergenciesView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const [selectedScenario, setSelectedScenario] = useState<EmergencyScenario>(() =>
    shuffleDecisions(EMERGENCY_SCENARIOS[0])
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [vitals, setVitals] = useState(EMERGENCY_SCENARIOS[0].initialVitals);
  const [ecgState, setEcgState] = useState<Partial<EcgParameters>>(() => ({
    ...getRhythmById(EMERGENCY_SCENARIOS[0].initialEcg.rhythmId ?? 'nsr').defaultParams,
    ...EMERGENCY_SCENARIOS[0].initialEcg,
  }));
  const [lastDecision, setLastDecision] = useState<EmergencyDecision | null>(null);
  const [decisionLog, setDecisionLog] = useState<Array<{ question: string; choice: string; optimal: boolean; feedback: string }>>([]);
  const [finished, setFinished] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recordScenarioAttempt = useAppStore((s) => s.recordScenarioAttempt);

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [finished, selectedScenario.id]);

  const startScenario = (sc: EmergencyScenario) => {
    const randomized = shuffleDecisions(sc);
    setSelectedScenario(randomized);
    setStepIndex(0);
    setVitals(randomized.initialVitals);
    setEcgState({
      ...getRhythmById(randomized.initialEcg.rhythmId ?? 'nsr').defaultParams,
      ...randomized.initialEcg,
    });
    setLastDecision(null);
    setDecisionLog([]);
    setFinished(false);
    setElapsedSec(0);
  };

  const handleDecision = async (decision: EmergencyDecision) => {
    const currentStep = selectedScenario.steps[stepIndex];
    setLastDecision(decision);

    const updatedLog = [
      ...decisionLog,
      {
        question: currentStep.question,
        choice: decision.label,
        optimal: decision.isOptimal,
        feedback: decision.feedback,
      },
    ];
    setDecisionLog(updatedLog);

    if (decision.vitalDelta) {
      const vd = decision.vitalDelta;
      setVitals((prev) => ({
        ...prev,
        hr: vd.hr ?? prev.hr,
        bpSys: vd.bpSys ?? prev.bpSys,
        bpDia: vd.bpDia ?? prev.bpDia,
        spo2: vd.spo2 ?? prev.spo2,
        rr: vd.rr ?? prev.rr,
        patientState: vd.patientState ?? prev.patientState,
      }));
      if (vd.rhythmId) {
        const nextRhythmDef = getRhythmById(vd.rhythmId);
        setEcgState({
          ...nextRhythmDef.defaultParams,
          heartRate: vd.hr ?? nextRhythmDef.defaultParams.heartRate,
          stDeviationMv: vd.stDeviationMv ?? nextRhythmDef.defaultParams.stDeviationMv,
          qrsDurationMs: vd.qrsDurationMs ?? (vd.rhythmId === 'nsr' ? 88 : nextRhythmDef.defaultParams.qrsDurationMs),
          tWaveMv: vd.tWaveMv ?? nextRhythmDef.defaultParams.tWaveMv,
          qtIntervalMs: vd.qtIntervalMs ?? nextRhythmDef.defaultParams.qtIntervalMs,
        });
      } else if (
        vd.hr !== undefined ||
        vd.stDeviationMv !== undefined ||
        vd.qrsDurationMs !== undefined ||
        vd.tWaveMv !== undefined ||
        vd.qtIntervalMs !== undefined
      ) {
        setEcgState((prev) => ({
          ...prev,
          heartRate: vd.hr ?? prev.heartRate,
          stDeviationMv: vd.stDeviationMv ?? prev.stDeviationMv,
          qrsDurationMs: vd.qrsDurationMs ?? prev.qrsDurationMs,
          tWaveMv: vd.tWaveMv ?? prev.tWaveMv,
          qtIntervalMs: vd.qtIntervalMs ?? prev.qtIntervalMs,
        }));
      }
    }

    if (decision.nextStepIndex === 'finish' || decision.nextStepIndex >= selectedScenario.steps.length) {
      setFinished(true);
      const optimalCount = updatedLog.filter((l) => l.optimal).length;
      const scorePercent = Math.round((optimalCount / updatedLog.length) * 100);
      await recordScenarioAttempt({
        id: `sc_${Date.now()}`,
        scenarioId: selectedScenario.id,
        scenarioTitle: selectedScenario.title,
        timestamp: Date.now(),
        optimalDecisions: optimalCount,
        totalDecisions: updatedLog.length,
        scorePercent,
      });
    } else {
      setStepIndex(decision.nextStepIndex);
    }
  };

  const activeStep = selectedScenario.steps[stepIndex];

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/40 px-3.5 sm:px-4 py-2 text-[11px] sm:text-xs text-[#F59E0B] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Simulación clínica exclusivamente educativa con pacientes ficticios. No sustituye entrenamiento presencial ni supervisión médica.
        </span>
      </div>

      {/* Horizontal Swipeable Scenario Rail on Mobile, 4-Col Grid on Desktop */}
      <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
        <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
            Escenarios de Emergencias Cardiovasculares
          </h2>
          <span className="text-[11px] sm:text-xs font-mono-tabular text-[#839BA8] shrink-0">
            {EMERGENCY_SCENARIOS.length} casos
          </span>
        </div>
        <div className="flex overflow-x-auto no-scrollbar lg:grid lg:grid-cols-4 divide-x divide-[#192A37] bg-[#070E14]">
          {EMERGENCY_SCENARIOS.map((sc) => {
            const active = sc.id === selectedScenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => startScenario(sc)}
                className={`min-w-[205px] lg:min-w-0 text-left px-3.5 py-2.5 transition-colors border-b border-[#192A37] shrink-0 ${
                  active
                    ? 'bg-[#EF4444]/12 text-[#E6EFF4] border-b-2 border-b-[#EF4444]'
                    : 'text-[#839BA8] hover:text-[#E6EFF4] hover:bg-[#0A131A]'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">{sc.title}</div>
                <div className="text-[11px] font-mono-tabular opacity-80">
                  {sc.category} · {sc.difficulty}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Patient Telemetry + Clinical Decision Console */}
      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[#192A37] items-stretch">
        <section className="xl:col-span-5 divide-y divide-[#192A37]">
          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-mono-tabular text-[#38BDF8]">
                {selectedScenario.patientName} · {selectedScenario.patientAge} años (ficticio)
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#E6EFF4] mt-0.5">
                {selectedScenario.title}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-[#839BA8]">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{elapsedSec} s</span>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 text-xs space-y-2">
            <div>
              <span className="text-[#839BA8]">Motivo: </span>
              <span className="text-[#E6EFF4] font-medium">{selectedScenario.chiefComplaint}</span>
            </div>
            <p className="text-[#839BA8] leading-relaxed">{selectedScenario.fictionalHistory}</p>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-tabular text-[#38BDF8]">
              {selectedScenario.symptoms.map((sym, i) => (
                <span key={sym}>
                  {i > 0 ? '· ' : ''}
                  {sym}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#192A37] bg-[#050A0E]">
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#839BA8]">FC</div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#00F068]">
                {vitals.hr} <span className="text-[11px] font-normal text-[#839BA8]">lpm</span>
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#839BA8]">PA (mmHg)</div>
              <div
                className={`text-lg sm:text-xl font-bold font-mono-tabular ${
                  vitals.bpSys === 0 || vitals.bpSys < 90 ? 'text-[#EF4444]' : 'text-[#E6EFF4]'
                }`}
              >
                {vitals.bpSys}/{vitals.bpDia}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#839BA8]">SpO₂</div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#38BDF8]">
                {vitals.spo2}%
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2 text-xs bg-[#070E14]">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <span className="text-[#E6EFF4] font-medium">Estado clínico: {vitals.patientState}</span>
            </div>
            <div className="text-[11px] font-mono-tabular text-[#839BA8]">
              Referencia guía: {selectedScenario.guidelineSource}
            </div>
          </div>
        </section>

        <section className="xl:col-span-7 divide-y divide-[#192A37]">
          <div className="p-3 sm:p-4 bg-[#050A0E]">
            <MiniEcgStrip
              params={ecgState}
              animate
              height={isMobile ? 125 : 165}
              durationSec={4.0}
              label="MONITOR PACIENTE · DERIVACIÓN II · 25 mm/s"
            />
          </div>

          {lastDecision && (
            <div
              className={`p-3.5 sm:p-4 text-xs space-y-1 ${
                lastDecision.isOptimal
                  ? 'bg-[#00F068]/8 text-[#E6EFF4]'
                  : 'bg-[#EF4444]/10 text-[#E6EFF4]'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {lastDecision.isOptimal ? (
                  <CheckCircle2 className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#EF4444]" aria-hidden="true" />
                )}
                <span>Retroalimentación de la decisión anterior</span>
              </div>
              <p className="text-[#D4E2EA] leading-relaxed">{lastDecision.feedback}</p>
              <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
                {lastDecision.guidelineCitation}
              </div>
            </div>
          )}

          {!finished && activeStep ? (
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#839BA8]">
                <span>
                  Paso {stepIndex + 1} de {selectedScenario.steps.length}
                </span>
                <span>4 opciones clínicas</span>
              </div>

              <div className="border border-[#192A37] bg-[#050A0E] p-3 text-xs text-[#E6EFF4] leading-relaxed">
                <span className="text-[#38BDF8] font-semibold">Evolución temporal: </span>
                {activeStep.clinicalUpdate}
              </div>

              <div className="text-sm font-semibold text-[#E6EFF4]">{activeStep.question}</div>

              <div className="border border-[#192A37] divide-y divide-[#192A37]">
                {activeStep.decisions.map((dec, idx) => (
                  <button
                    key={dec.id}
                    type="button"
                    onClick={() => handleDecision(dec)}
                    className="w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 bg-[#070E14] hover:bg-[#0F1B24] text-xs sm:text-sm text-[#E6EFF4] transition-colors flex items-start gap-2.5"
                  >
                    <span className="font-mono-tabular font-semibold text-[#38BDF8] shrink-0 pt-0.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="leading-snug">{dec.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-bold text-[#00F068]">Evaluación final del escenario</h4>
                <span className="font-mono-tabular text-sm font-semibold text-[#E6EFF4]">
                  {decisionLog.filter((l) => l.optimal).length} / {decisionLog.length} decisiones óptimas
                </span>
              </div>
              <p className="text-xs text-[#D4E2EA] leading-relaxed">
                {selectedScenario.finalSummary}
              </p>

              <div className="border border-[#192A37] divide-y divide-[#192A37]">
                {decisionLog.map((item, idx) => (
                  <div key={idx} className="bg-[#050A0E] p-3 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {item.optimal ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00F068]" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-[#EF4444]" />
                      )}
                      <span className="text-[#E6EFF4]">{item.choice}</span>
                    </div>
                    <p className="text-[#839BA8]">{item.feedback}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => startScenario(selectedScenario)}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Repetir escenario</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
