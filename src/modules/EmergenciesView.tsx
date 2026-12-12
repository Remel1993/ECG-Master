import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  Monitor,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { EMERGENCY_SCENARIOS } from '../data/emergencies';
import { getRhythmById } from '../data/rhythms';
import { DEFAULT_ECG_PARAMS, applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { EcgParameters, EmergencyDecision, EmergencyScenario } from '../types/ecg';
import { playShockSound, unlockMonitorAudio } from '../utils/monitorAudio';
import { resetScrollToTop } from '../utils/scrollUtils';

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

interface DeviceFeedback {
  type: 'optimal' | 'warning';
  message: string;
}

const PACING_RESPONSIVE_RHYTHMS = new Set([
  'avb_3',
  'avb_2_mobitz2',
  'idioventricular',
  'junctional_escape',
  'sinus_brady',
  'hyperkalemia',
]);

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
  const [decisionLog, setDecisionLog] = useState<
    Array<{ question: string; choice: string; optimal: boolean; feedback: string }>
  >([]);
  const [finished, setFinished] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Interactive Bedside Monitor & Device Controls
  const [show12Lead, setShow12Lead] = useState(false);
  const [shockEnergy, setShockEnergy] = useState<50 | 100 | 150 | 200>(200);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [pacingActive, setPacingActive] = useState(false);
  const [pacingRate, setPacingRate] = useState<60 | 70 | 80>(70);
  const [pacingMa, setPacingMa] = useState(70);
  const [deviceFeedback, setDeviceFeedback] = useState<DeviceFeedback | null>(null);

  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const audioBeepEnabled = useAppStore((s) => s.persisted.settings.audioBeepEnabled);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);
  const recordScenarioAttempt = useAppStore((s) => s.recordScenarioAttempt);
  const modeScores = useAppStore((s) => s.persisted.modeScores);

  const resolvedEcgParams = useMemo<EcgParameters>(() => {
    const baseRhythmId = ecgState.rhythmId ?? 'nsr';
    const base: EcgParameters = {
      ...DEFAULT_ECG_PARAMS,
      ...getRhythmById(baseRhythmId).defaultParams,
      ...ecgState,
    };

    if (pacingActive && pacingMa >= 60 && PACING_RESPONSIVE_RHYTHMS.has(baseRhythmId)) {
      const paced = getRhythmById('pacemaker').defaultParams;
      return applyNoisePreset(
        {
          ...paced,
          heartRate: pacingRate,
        },
        noisePreset
      );
    }

    return applyNoisePreset(base, noisePreset);
  }, [ecgState, noisePreset, pacingActive, pacingMa, pacingRate]);

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [selectedScenario.id, stepIndex, finished]);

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
    setShow12Lead(false);
    setSyncEnabled(false);
    setPacingActive(false);
    setDeviceFeedback(null);
  };

  const handleToggleAudio = () => {
    const next = !audioBeepEnabled;
    if (next) {
      unlockMonitorAudio(true);
    }
    void updateAppSettings({ audioBeepEnabled: next });
  };

  const handleToggleTheme = () => {
    const next = displayTheme === 'paper' ? 'monitor' : 'paper';
    updateMonitorSettings({ displayTheme: next });
    void updateAppSettings({ displayTheme: next });
  };

  const handleDeliverShock = () => {
    unlockMonitorAudio();
    playShockSound(syncEnabled);

    const curRhythm = ecgState.rhythmId ?? 'nsr';
    const pulseless = vitals.bpSys === 0;

    if (curRhythm === 'asystole' || curRhythm === 'pea') {
      setDeviceFeedback({
        type: 'warning',
        message: `Ritmo no desfibrilable (${
          curRhythm === 'asystole' ? 'Asistolia' : 'AESP'
        }): NO está indicada descarga. Prioriza RCP de alta calidad, adrenalina y causas reversibles (5H/5T).`,
      });
      return;
    }

    if (curRhythm === 'vfib' || (curRhythm === 'vt_mono' && pulseless)) {
      if (syncEnabled) {
        setDeviceFeedback({
          type: 'warning',
          message:
            'Modo SYNC activado sobre FV/TV sin pulso: desactiva SYNC para administrar desfibrilación no sincronizada de inmediato.',
        });
      } else if (shockEnergy < 150) {
        setDeviceFeedback({
          type: 'warning',
          message: `Energía subóptima (${shockEnergy} J): para desfibrilación bifásica de FV/TV sin pulso emplea 150–200 J.`,
        });
      } else {
        setDeviceFeedback({
          type: 'optimal',
          message: `Descarga bifásica no sincronizada de ${shockEnergy} J aplicada sobre ritmo desfibrilable. Reanuda RCP 2 min sin demora y confirma la conducta en el algoritmo.`,
        });
      }
      return;
    }

    if (
      curRhythm === 'svt' ||
      curRhythm === 'afib' ||
      curRhythm === 'aflutter' ||
      (curRhythm === 'vt_mono' && !pulseless)
    ) {
      if (!syncEnabled) {
        setDeviceFeedback({
          type: 'warning',
          message:
            'Riesgo de fenómeno R sobre T (FV iatrogénica): en taquicardia con pulso debes activar SYNC antes de cardiovertir.',
        });
      } else {
        setDeviceFeedback({
          type: 'optimal',
          message: `Cardioversión sincronizada (${shockEnergy} J, SYNC activo) aplicada sobre complejos QRS. Registra la intervención en los pasos clínicos.`,
        });
      }
      return;
    }

    setDeviceFeedback({
      type: 'warning',
      message: `Descarga eléctrica no indicada en ${getRhythmById(curRhythm).name}. Revisa indicaciones farmacológicas o de estimulación.`,
    });
  };

  const handleTogglePacing = () => {
    const next = !pacingActive;
    setPacingActive(next);
    if (!next) {
      setDeviceFeedback(null);
      return;
    }

    const curRhythm = ecgState.rhythmId ?? 'nsr';
    if (curRhythm === 'asystole' || curRhythm === 'pea') {
      setDeviceFeedback({
        type: 'warning',
        message:
          'El marcapasos transcutáneo no es efectivo ni recomendado en asistolia o AESP según guías ACLS.',
      });
    } else if (PACING_RESPONSIVE_RHYTHMS.has(curRhythm)) {
      setDeviceFeedback(
        pacingMa >= 60
          ? {
              type: 'optimal',
              message: `MCP activo a ${pacingRate} lpm (${pacingMa} mA): captura eléctrica visible en el monitor.`,
            }
          : {
              type: 'warning',
              message: `MCP activo a ${pacingMa} mA sin captura aún: aumenta la salida (≥ 60 mA) hasta capturar cada espiga.`,
            }
      );
    } else {
      setDeviceFeedback({
        type: 'warning',
        message: `Marcapasos transcutáneo activado (${pacingRate} lpm), aunque no es primera línea en ${getRhythmById(curRhythm).name}.`,
      });
    }
  };

  const handleDecision = async (decision: EmergencyDecision) => {
    const currentStep = selectedScenario.steps[stepIndex];
    setLastDecision(decision);
    setDeviceFeedback(null);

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
        if (vd.rhythmId === 'nsr') {
          setPacingActive(false);
        }
        const nextRhythmDef = getRhythmById(vd.rhythmId);
        setEcgState({
          ...nextRhythmDef.defaultParams,
          heartRate: vd.hr ?? nextRhythmDef.defaultParams.heartRate,
          stDeviationMv: vd.stDeviationMv ?? nextRhythmDef.defaultParams.stDeviationMv,
          qrsDurationMs:
            vd.qrsDurationMs ??
            (vd.rhythmId === 'nsr' ? 88 : nextRhythmDef.defaultParams.qrsDurationMs),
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

    if (
      decision.nextStepIndex === 'finish' ||
      decision.nextStepIndex >= selectedScenario.steps.length
    ) {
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
  const hasCapture =
    pacingActive &&
    pacingMa >= 60 &&
    PACING_RESPONSIVE_RHYTHMS.has(ecgState.rhythmId ?? 'nsr');

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Collapsible Scenario Selector Drawer */}
      <SlidingDrawerBox
        title="Escenarios de Emergencias Cardiovasculares"
        badge={`Activo: ${selectedScenario.title} · ${EMERGENCY_SCENARIOS.length} casos`}
        icon={<AlertTriangle className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />}
        defaultOpen={false}
        maxHeightClass="max-h-80"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#24344D]">
          {EMERGENCY_SCENARIOS.map((sc) => {
            const active = sc.id === selectedScenario.id;
            const saved = modeScores[`emergency:${sc.id}`];
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => startScenario(sc)}
                className={`w-full text-left px-3.5 py-2.5 transition-colors flex flex-col justify-between ${
                  active
                    ? 'bg-[#1B1722] text-[#EDF4FC] border-b-2 border-b-[#E34F55]'
                    : 'bg-[#0F172A] text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33]'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">{sc.title}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular opacity-85 mt-0.5">
                  <span>
                    {sc.category} · {sc.difficulty}
                  </span>
                  {saved && (
                    <span className="inline-flex items-center gap-0.5 text-[#38BDF8] font-semibold shrink-0">
                      <Trophy className="w-3 h-3" aria-hidden="true" />
                      {saved.bestPercent}%
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </SlidingDrawerBox>

      {/* Split Patient Telemetry + Clinical Decision Console */}
      <div className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[#24344D] items-stretch overflow-hidden">
        <section className="xl:col-span-5 divide-y divide-[#24344D]">
          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2.5 bg-[#0F172A]/60">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#E34F55]/15 border border-[#E34F55]/35 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-mono-tabular text-[#BAE6FD]">
                  {selectedScenario.patientName} · {selectedScenario.patientAge} años (ficticio)
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#EDF4FC] mt-0.5">
                  {selectedScenario.title}
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-[#889DBB] shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#E5B85C]" aria-hidden="true" />
              <span>{elapsedSec} s</span>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 text-xs space-y-2">
            <div>
              <span className="text-[#889DBB]">Motivo: </span>
              <span className="text-[#EDF4FC] font-medium">{selectedScenario.chiefComplaint}</span>
            </div>
            <p className="text-[#889DBB] leading-relaxed">{selectedScenario.fictionalHistory}</p>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-tabular text-[#BAE6FD]">
              {selectedScenario.symptoms.map((sym, i) => (
                <span key={sym}>
                  {i > 0 ? '· ' : ''}
                  {sym}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#24344D] bg-[#0B1220]">
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#889DBB]">FC</div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#38BDF8]">
                {hasCapture ? pacingRate : vitals.hr}{' '}
                <span className="text-[11px] font-normal text-[#889DBB]">lpm</span>
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#889DBB]">PA (mmHg)</div>
              <div
                className={`text-lg sm:text-xl font-bold font-mono-tabular ${
                  vitals.bpSys === 0 || vitals.bpSys < 90 ? 'text-[#E34F55]' : 'text-[#EDF4FC]'
                }`}
              >
                {vitals.bpSys}/{vitals.bpDia}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] font-mono-tabular text-[#889DBB]">SpO₂</div>
              <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#BAE6FD]">
                {vitals.spo2}%
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2 text-xs bg-[#0F172A]">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#E5B85C] shrink-0" aria-hidden="true" />
              <span className="text-[#EDF4FC] font-medium">
                Estado clínico: {hasCapture ? `Captura eléctrica MCP (${pacingRate} lpm)` : vitals.patientState}
              </span>
            </div>
            <div className="text-[11px] font-mono-tabular text-[#889DBB]">
              Referencia guía: {selectedScenario.guidelineSource}
            </div>
          </div>
        </section>

        <section className="xl:col-span-7 divide-y divide-[#24344D]">
          {/* Bedside Monitor Header + 12-Lead Request + Audio/Paper Toggles */}
          <div className="px-3 sm:px-4 py-2 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto border border-[#24344D] bg-[#24344D] gap-px">
              <button
                type="button"
                onClick={() => setShow12Lead(false)}
                className={`min-h-[34px] px-2.5 py-1.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 text-center leading-tight transition-colors ${
                  !show12Lead ? 'bg-[#1B2942] text-[#38BDF8]' : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Monitor Deriv. II</span>
              </button>
              <button
                type="button"
                onClick={() => setShow12Lead(true)}
                className={`min-h-[34px] px-2.5 py-1.5 text-xs font-medium inline-flex items-center justify-center gap-1.5 text-center leading-tight transition-colors ${
                  show12Lead ? 'bg-[#1B2942] text-[#BAE6FD]' : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                <span>Solicitar ECG 12 Derivaciones</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleTheme}
                className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium inline-flex items-center gap-1.5 rounded-sm ${
                  displayTheme === 'paper'
                    ? 'bg-[#FFF1EE] border-[#E34F55]/60 text-[#B91C1C]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC]'
                }`}
              >
                {displayTheme === 'paper' ? (
                  <>
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Papel</span>
                  </>
                ) : (
                  <>
                    <Monitor className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                    <span>OLED</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium inline-flex items-center gap-1.5 rounded-sm ${
                  audioBeepEnabled
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                }`}
              >
                {audioBeepEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{audioBeepEnabled ? 'Audio' : 'Silencio'}</span>
              </button>
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-[#0B1220]">
            {!show12Lead ? (
              <MiniEcgStrip
                params={resolvedEcgParams}
                animate
                audioEnabled={audioBeepEnabled}
                spo2={vitals.spo2}
                height={isMobile ? 125 : 165}
                durationSec={4.0}
                label={
                  hasCapture
                    ? `MONITOR PACIENTE · MCP ${pacingRate} LPM · DERIV. II`
                    : 'MONITOR PACIENTE · DERIVACIÓN II · 25 mm/s'
                }
              />
            ) : (
              <Ecg12LeadView
                params={resolvedEcgParams}
                settings={{
                  speedMmPerSec: 25,
                  gainMmPerMv: 10,
                  samplingRateHz: 500,
                  activeLead: 'II',
                  compareLead: null,
                  viewMode: 'twelve',
                  zoom: 1,
                  showGrid: true,
                  showCalibration: true,
                  caliperActive: false,
                  heightRulerActive: false,
                  displayTheme,
                }}
                running
                resetToken={0}
                sweepEffect={false}
                audioEnabled={audioBeepEnabled}
                spo2={vitals.spo2}
                hideSummaryCards
              />
            )}
          </div>

          {/* Collapsible Interactive Defibrillator / Cardioversion & Transcutaneous Pacer Console */}
          <div className="p-3 sm:p-3.5 bg-[#0F172A] space-y-2.5">
            <SlidingDrawerBox
              title="Desfibrilador / Cardioversor y Marcapasos Transcutáneo"
              badge={`${syncEnabled ? 'SYNC: ON' : 'SYNC: OFF'} · ${shockEnergy} J · ${
                pacingActive ? `MCP ${pacingRate} lpm (${pacingMa} mA)` : 'MCP: OFF'
              }`}
              icon={<Zap className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
              compact
              defaultOpen={false}
              maxHeightClass="max-h-96"
            >
              <div className="p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* Defibrillator / Cardioversion */}
                <div className="border border-[#24344D] bg-[#131E33] p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono-tabular">
                    <span className="font-semibold text-[#E5B85C] uppercase tracking-wider">
                      Desfibrilador / Cardioversor
                    </span>
                    <button
                      type="button"
                      onClick={() => setSyncEnabled((s) => !s)}
                      className={`px-2 py-0.5 border text-[11px] font-semibold rounded-sm transition-colors ${
                        syncEnabled
                          ? 'bg-[#BAE6FD]/20 border-[#BAE6FD] text-[#BAE6FD]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                      }`}
                    >
                      {syncEnabled ? 'SYNC: ON' : 'SYNC: OFF'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] max-w-full">
                      {([50, 100, 150, 200] as const).map((j) => (
                        <button
                          key={j}
                          type="button"
                          onClick={() => setShockEnergy(j)}
                          className={`px-2 py-1 text-[11px] font-mono-tabular transition-colors ${
                            shockEnergy === j
                              ? 'bg-[#E5B85C]/20 text-[#E5B85C] font-semibold'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          {j}J
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleDeliverShock}
                      className="min-h-[32px] px-2.5 py-1 bg-[#E34F55] hover:bg-[#CF4147] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 rounded-sm"
                    >
                      <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Descarga</span>
                    </button>
                  </div>
                </div>

                {/* Transcutaneous Pacemaker */}
                <div className="border border-[#24344D] bg-[#131E33] p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono-tabular">
                    <span className="font-semibold text-[#38BDF8] uppercase tracking-wider">
                      Marcapasos Transcutáneo
                    </span>
                    <button
                      type="button"
                      onClick={handleTogglePacing}
                      className={`px-2 py-0.5 border text-[11px] font-semibold rounded-sm transition-colors ${
                        pacingActive
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                      }`}
                    >
                      {pacingActive ? 'MCP: ON' : 'MCP: OFF'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                      {([60, 70, 80] as const).map((bpm) => (
                        <button
                          key={bpm}
                          type="button"
                          onClick={() => setPacingRate(bpm)}
                          className={`px-2 py-1 transition-colors ${
                            pacingRate === bpm
                              ? 'bg-[#38BDF8]/20 text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB]'
                          }`}
                        >
                          {bpm} lpm
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const nextMa = Math.max(20, pacingMa - 10);
                          setPacingMa(nextMa);
                          if (pacingActive && PACING_RESPONSIVE_RHYTHMS.has(ecgState.rhythmId ?? 'nsr')) {
                            setDeviceFeedback(
                              nextMa >= 60
                                ? {
                                    type: 'optimal',
                                    message: `MCP activo a ${pacingRate} lpm (${nextMa} mA): captura eléctrica visible en el monitor.`,
                                  }
                                : {
                                    type: 'warning',
                                    message: `MCP activo a ${nextMa} mA sin captura aún: aumenta la salida (≥ 60 mA) hasta capturar cada espiga.`,
                                  }
                            );
                          }
                        }}
                        className="px-2 py-1 border border-[#24344D] bg-[#0B1220] text-[#EDF4FC] hover:border-[#BAE6FD] rounded-sm"
                        aria-label="Reducir corriente del marcapasos"
                      >
                        −
                      </button>
                      <span className="px-1.5 text-[#EDF4FC] min-w-[46px] text-center">
                        {pacingMa} mA
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextMa = Math.min(120, pacingMa + 10);
                          setPacingMa(nextMa);
                          if (pacingActive && PACING_RESPONSIVE_RHYTHMS.has(ecgState.rhythmId ?? 'nsr')) {
                            setDeviceFeedback(
                              nextMa >= 60
                                ? {
                                    type: 'optimal',
                                    message: `MCP activo a ${pacingRate} lpm (${nextMa} mA): captura eléctrica visible en el monitor.`,
                                  }
                                : {
                                    type: 'warning',
                                    message: `MCP activo a ${nextMa} mA sin captura aún: aumenta la salida (≥ 60 mA) hasta capturar cada espiga.`,
                                  }
                            );
                          }
                        }}
                        className="px-2 py-1 border border-[#24344D] bg-[#0B1220] text-[#EDF4FC] hover:border-[#BAE6FD] rounded-sm"
                        aria-label="Aumentar corriente del marcapasos"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </SlidingDrawerBox>

            {deviceFeedback && (
              <div
                className={`px-3 py-2 border text-xs flex items-start gap-2 ${
                  deviceFeedback.type === 'optimal'
                    ? 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#EDF4FC]'
                    : 'border-[#E5B85C]/50 bg-[#E5B85C]/10 text-[#E5B85C]'
                }`}
              >
                {deviceFeedback.type === 'optimal' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#E5B85C] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="leading-snug">{deviceFeedback.message}</span>
              </div>
            )}
          </div>

          {lastDecision && (
            <div
              className={`p-3.5 sm:p-4 text-xs space-y-1 ${
                lastDecision.isOptimal
                  ? 'bg-[#20D69A]/10 text-[#EDF4FC]'
                  : 'bg-[#E34F55]/10 text-[#EDF4FC]'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {lastDecision.isOptimal ? (
                  <CheckCircle2 className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />
                )}
                <span className={lastDecision.isOptimal ? 'text-[#20D69A]' : 'text-[#E34F55]'}>
                  Retroalimentación de la decisión anterior
                </span>
              </div>
              <p className="text-[#CBD9EC] leading-relaxed">{lastDecision.feedback}</p>
              <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                {lastDecision.guidelineCitation}
              </div>
            </div>
          )}

          {!finished && activeStep ? (
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#889DBB]">
                <span>
                  Paso {stepIndex + 1} de {selectedScenario.steps.length}
                </span>
                <span>4 opciones clínicas</span>
              </div>

              <div className="border border-[#24344D] bg-[#0B1220] p-3 text-xs text-[#EDF4FC] leading-relaxed">
                <span className="text-[#BAE6FD] font-semibold">Evolución temporal: </span>
                {activeStep.clinicalUpdate}
              </div>

              <div className="text-sm font-semibold text-[#EDF4FC]">{activeStep.question}</div>

              <div className="border border-[#24344D] divide-y divide-[#24344D]">
                {activeStep.decisions.map((dec, idx) => (
                  <button
                    key={dec.id}
                    type="button"
                    onClick={() => handleDecision(dec)}
                    className="w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 bg-[#0F172A] hover:bg-[#1B2942] text-xs sm:text-sm text-[#EDF4FC] transition-colors flex items-start gap-2.5"
                  >
                    <span className="font-mono-tabular font-semibold text-[#BAE6FD] shrink-0 pt-0.5">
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
                <div>
                  <h4 className="text-base font-bold text-[#38BDF8]">Evaluación final del escenario</h4>
                  <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                    Puntuación guardada
                    {modeScores[`emergency:${selectedScenario.id}`]
                      ? ` · Mejor: ${modeScores[`emergency:${selectedScenario.id}`].bestPercent}% (${modeScores[`emergency:${selectedScenario.id}`].attempts} ${
                          modeScores[`emergency:${selectedScenario.id}`].attempts === 1 ? 'intento' : 'intentos'
                        })`
                      : ''}
                  </div>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-[#EDF4FC]">
                  {decisionLog.filter((l) => l.optimal).length} / {decisionLog.length} decisiones óptimas
                </span>
              </div>
              <p className="text-xs text-[#CBD9EC] leading-relaxed">
                {selectedScenario.finalSummary}
              </p>

              <div className="border border-[#24344D] divide-y divide-[#24344D]">
                {decisionLog.map((item, idx) => (
                  <div key={idx} className="bg-[#0B1220] p-3 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {item.optimal ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-[#E34F55] shrink-0" />
                      )}
                      <span className={item.optimal ? 'text-[#20D69A]' : 'text-[#E34F55]'}>
                        {item.choice}
                      </span>
                    </div>
                    <p className="text-[#889DBB]">{item.feedback}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => startScenario(selectedScenario)}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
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
