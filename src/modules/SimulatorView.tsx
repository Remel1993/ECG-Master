import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Grid,
  HeartPulse,
  Maximize2,
  Microscope,
  Minimize2,
  Monitor,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { Ecg6LeadView } from '../components/canvas/Ecg6LeadView';
import { EcgExtendedLeadsView } from '../components/canvas/EcgExtendedLeadsView';
import { EcgMonitorCanvas } from '../components/canvas/EcgMonitorCanvas';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { ClinicalRhythmSelector } from '../components/ui/ClinicalRhythmSelector';
import {
  EqualizerAlertPanel,
  EqualizerStatusStrip,
} from '../components/ui/EqualizerAlertPanel';
import { EcgContractPanel } from '../components/ui/EcgContractPanel';
import { SimulatorClinicalPanel } from '../components/ui/SimulatorClinicalPanel';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { RHYTHM_CATALOG, getRhythmById } from '../data/rhythms';
import {
  CLINICAL_CONSTITUTION_PROFILES,
  ClinicalConstitutionId,
  EqualizerSeverity,
  analyzeAndLabelGeneratedEcg,
  analyzeEqualizerParameters,
  applyClinicalConstitutionProfile,
  getConductionSummaryBadge,
  getDisplayedHeartRate,
  validateEcgCoherence,
} from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import {
  ALL_LEADS,
  POSTERIOR_EXTENDED_LEADS,
  RIGHT_EXTENDED_LEADS,
  RhythmId,
} from '../types/ecg';
import { savePngDataUrl, sharePngDataUrl } from '../utils/ecgCanvasTheme';
import { exportEcgPaperPng } from '../utils/ecgPaperExport';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { playCaptureShutterSound, unlockMonitorAudio } from '../utils/monitorAudio';
import {
  pointerXToSteppedValue,
  stepValueByDelta,
  valueToPercent,
} from '../utils/sliderMath';

type ParamTab = 'rhythm' | 'waves' | 'noise' | 'all';
type BottomDockTab = 'clinical' | 'contract';

export const SimulatorView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [paramTab, setParamTab] = useState<ParamTab>('rhythm');
  const [bottomDockTab, setBottomDockTab] = useState<BottomDockTab>('clinical');
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const simRunning = useAppStore((s) => s.simRunning);
  const simResetToken = useAppStore((s) => s.simResetToken);
  const ecgParams = useAppStore((s) => s.ecgParams);
  const simBaselineParams = useAppStore((s) => s.simBaselineParams);
  const monitorSettings = useAppStore((s) => s.monitorSettings);
  const sweepEffect = useAppStore((s) => s.persisted.settings.sweepEffect);
  const audioBeepEnabled = useAppStore((s) => s.persisted.settings.audioBeepEnabled);
  const uiSoundEnabled = useAppStore((s) => s.persisted.settings.uiSoundEnabled ?? true);

  const setSimRunning = useAppStore((s) => s.setSimRunning);
  const triggerSimReset = useAppStore((s) => s.triggerSimReset);
  const updateEcgParams = useAppStore((s) => s.updateEcgParams);
  const restoreSimulatorBaseline = useAppStore((s) => s.restoreSimulatorBaseline);
  const resetSimulatorToNormal = useAppStore((s) => s.resetSimulatorToNormal);
  const resetSimulatorParam = useAppStore((s) => s.resetSimulatorParam);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);

  const displayTheme = monitorSettings.displayTheme ?? 'monitor';
  const blindMode = Boolean(monitorSettings.blindMode);

  const activeRhythm = useMemo(() => getRhythmById(ecgParams.rhythmId), [ecgParams.rhythmId]);
  const activeRhythmIdx = useMemo(
    () => Math.max(0, RHYTHM_CATALOG.findIndex((r) => r.id === ecgParams.rhythmId)),
    [ecgParams.rhythmId]
  );
  const topHeaderRef = useRef<HTMLDivElement>(null);
  const pendingTopHeaderYRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const prevTop = pendingTopHeaderYRef.current;
    if (prevTop === null) return;
    pendingTopHeaderYRef.current = null;
    if (typeof window === 'undefined' || !topHeaderRef.current) return;
    const nextTop = topHeaderRef.current.getBoundingClientRect().top;
    const deltaY = nextTop - prevTop;
    if (Math.abs(deltaY) > 0.5) {
      window.scrollBy(0, deltaY);
    }
  }, [ecgParams.rhythmId]);

  const stepPattern = (delta: -1 | 1) => {
    if (topHeaderRef.current) {
      pendingTopHeaderYRef.current = topHeaderRef.current.getBoundingClientRect().top;
    }
    const nextIdx = (activeRhythmIdx + delta + RHYTHM_CATALOG.length) % RHYTHM_CATALOG.length;
    loadRhythmInSimulator(RHYTHM_CATALOG[nextIdx].id, false);
  };
  const [patientSex, setPatientSex] = useState<'male' | 'female'>('male');
  const coherence = useMemo(() => validateEcgCoherence(ecgParams), [ecgParams]);
  const equalizerReport = useMemo(
    () => analyzeEqualizerParameters(ecgParams, simBaselineParams),
    [ecgParams, simBaselineParams]
  );
  const conductionBadge = useMemo(() => getConductionSummaryBadge(ecgParams), [ecgParams]);
  const contract = useMemo(
    () => analyzeAndLabelGeneratedEcg(ecgParams, { sex: patientSex }),
    [ecgParams, patientSex]
  );

  const activeConstitution: ClinicalConstitutionId | 'custom' = useMemo(() => {
    if (!equalizerReport.hasAlterations) return 'standard';
    for (const prof of CLINICAL_CONSTITUTION_PROFILES) {
      if (prof.id === 'standard') continue;
      const candidate = applyClinicalConstitutionProfile(simBaselineParams, prof.id);
      if (
        Math.abs(candidate.amplitudeMv - ecgParams.amplitudeMv) < 1e-4 &&
        Math.abs(candidate.axisDegrees - ecgParams.axisDegrees) < 1e-4 &&
        Math.abs(candidate.pWaveMv - ecgParams.pWaveMv) < 1e-4 &&
        Math.abs(candidate.tWaveMv - ecgParams.tWaveMv) < 1e-4 &&
        Math.abs(candidate.heartRate - ecgParams.heartRate) < 1e-4 &&
        Math.abs(candidate.prIntervalMs - ecgParams.prIntervalMs) < 1e-4 &&
        Math.abs(candidate.qrsDurationMs - ecgParams.qrsDurationMs) < 1e-4
      ) {
        return prof.id;
      }
    }
    return 'custom';
  }, [ecgParams, simBaselineParams, equalizerReport.hasAlterations]);

  const isConstitutionMatched = (id: ClinicalConstitutionId) => activeConstitution === id;

  const effectiveHr = getDisplayedHeartRate(ecgParams);
  const displayedHr = blindMode || effectiveHr === null ? '—' : String(effectiveHr);

  const toggleDisplayTheme = () => {
    const next = displayTheme === 'paper' ? 'monitor' : 'paper';
    updateMonitorSettings({ displayTheme: next });
    void updateAppSettings({ displayTheme: next });
  };

  const toggleAudio = () => {
    const next = !audioBeepEnabled;
    if (next) {
      unlockMonitorAudio(true);
    }
    void updateAppSettings({ audioBeepEnabled: next });
  };

  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [lastCapture, setLastCapture] = useState<{ url: string; filename: string } | null>(null);
  const [exportPreview, setExportPreview] = useState<{ url: string; filename: string } | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [modalSavingPng, setModalSavingPng] = useState(false);
  const [modalSaveStatus, setModalSaveStatus] = useState<string | null>(null);

  useBackInterceptor(() => {
    if (exportPreview) {
      setExportPreview(null);
      return true;
    }
    if (mobileToolsOpen) {
      setMobileToolsOpen(false);
      return true;
    }
    return false;
  });

  const handleModalDownloadPng = async () => {
    if (!exportPreview || modalSavingPng) return;
    if (uiSoundEnabled) {
      playCaptureShutterSound();
    }
    setModalSavingPng(true);
    setModalSaveStatus(null);
    try {
      const res = await savePngDataUrl(exportPreview.url, exportPreview.filename);
      setModalSaveStatus(res.message);
      setExportStatus(res.message);
    } catch {
      setModalSaveStatus('No se pudo guardar la imagen.');
    } finally {
      setModalSavingPng(false);
    }
  };

  const handleExportPng = async () => {
    if (exportingPng) return;
    if (uiSoundEnabled) {
      playCaptureShutterSound();
    }
    setExportingPng(true);
    setExportStatus(null);
    setModalSaveStatus(null);
    const tag = blindMode ? 'patron-oculto' : ecgParams.rhythmId;
    const viewSuffix = monitorSettings.viewMode;
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    const filename = `ecg-professional-${tag}-${viewSuffix}-${stamp}.png`;
    try {
      const res = await exportEcgPaperPng({
        params: ecgParams,
        settings: {
          ...monitorSettings,
          displayTheme: 'paper',
        },
        patientSex,
        blindMode,
        filename,
      });
      setExportStatus(res.message);
      if (res.previewDataUrl) {
        setLastCapture({ url: res.previewDataUrl, filename });
      }
      if (res.method === 'preview' && res.previewDataUrl) {
        setExportPreview({ url: res.previewDataUrl, filename });
      }
      window.setTimeout(() => setExportStatus(null), 6500);
    } catch {
      setExportStatus('No se pudo exportar la imagen del trazado.');
      window.setTimeout(() => setExportStatus(null), 4000);
    } finally {
      setExportingPng(false);
    }
  };

  const passedCount = contract.autochequeo.items.filter((i) => i.passed).length;
  const totalChecks = contract.autochequeo.items.length;
  const allChecksPassed = contract.autochequeo.passedAll;

  return (
    <div className="space-y-3.5 sm:space-y-4 [overflow-anchor:none]">
      {/* Consolidated Session Header: Pattern Quick Nav + Global Tools */}
      <div
        ref={topHeaderRef}
        className="w-full max-w-full overflow-hidden rounded-lg border border-[#24344D] bg-[#131E33] px-3 sm:px-4 py-2.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2.5"
      >
        <div className="w-full xl:flex-1 min-w-0 max-w-full flex items-center gap-2">
          <div className="flex items-center gap-1.5 min-w-0 max-w-full flex-1">
            <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] shrink-0 overflow-hidden">
              <button
                type="button"
                onClick={() => stepPattern(-1)}
                aria-label="Anterior patrón"
                title="Anterior patrón"
                className="w-8 h-9 text-[#EDF4FC] hover:text-[#38BDF8] hover:bg-[#1B2942] inline-flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="px-2.5 text-[11px] font-mono-tabular text-[#BAE6FD] whitespace-nowrap">
                {activeRhythmIdx + 1}/{RHYTHM_CATALOG.length}
              </span>
              <button
                type="button"
                onClick={() => stepPattern(1)}
                aria-label="Siguiente patrón"
                title="Siguiente patrón"
                className="w-8 h-9 text-[#EDF4FC] hover:text-[#38BDF8] hover:bg-[#1B2942] inline-flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {blindMode ? (
              <span className="text-xs font-semibold text-[#E5B85C] min-w-0 flex-1 leading-snug whitespace-normal break-words">
                Diagnóstico oculto
              </span>
            ) : (
              <span
                title={activeRhythm.name}
                className="text-xs font-semibold text-[#38BDF8] min-w-0 flex-1 leading-snug whitespace-normal break-words"
              >
                {activeRhythm.name}
              </span>
            )}
          </div>
        </div>

        <div className="w-full xl:w-auto min-w-0 max-w-full flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleDisplayTheme}
            className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-md ${
              displayTheme === 'paper'
                ? 'bg-[#FFF1EE] border-[#E34F55]/60 text-[#B91C1C]'
                : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC] hover:border-[#BAE6FD]'
            }`}
          >
            {displayTheme === 'paper' ? (
              <>
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Papel ECG</span>
              </>
            ) : (
              <>
                <Monitor className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
                <span>Monitor OLED</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={audioBeepEnabled}
            className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-md ${
              audioBeepEnabled
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
            }`}
          >
            {audioBeepEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{audioBeepEnabled ? 'Audio QRS' : 'Silencio'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateMonitorSettings({ blindMode: !blindMode })}
            aria-pressed={blindMode}
            className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-md ${
              blindMode
                ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
            }`}
          >
            {blindMode ? (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Modo ciego</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('pizarra')}
            aria-label="Abrir este trazo en Pizarra Clínica"
            className="min-h-[36px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-1.5 transition-colors rounded-md"
          >
            <PenTool className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span className="hidden sm:inline">Pizarra</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exportingPng}
            aria-label="Exportar foto del trazo ECG en PNG"
            title="Capturar foto del trazo ECG en PNG"
            className="min-h-[36px] px-2.5 py-1.5 border border-[#38BDF8]/55 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 hover:border-[#38BDF8] disabled:opacity-60 text-xs font-semibold text-[#BAE6FD] inline-flex items-center gap-1.5 transition-colors rounded-md"
          >
            <Camera className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>
              {exportingPng ? (
                'Generando...'
              ) : (
                <>
                  <span className="sm:hidden">Foto</span>
                  <span className="hidden sm:inline">Foto PNG</span>
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {exportStatus && (
        <div
          role="status"
          className="rounded-md border border-[#38BDF8]/40 bg-[#131E33] px-3.5 py-2 text-xs text-[#BAE6FD] flex flex-wrap items-center justify-between gap-2"
        >
          <span>{exportStatus}</span>
          <div className="flex items-center gap-2 shrink-0">
            {lastCapture && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setModalSaveStatus(null);
                    setExportPreview(lastCapture);
                    notifySubViewPushed();
                  }}
                  className="px-2 py-1 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#EDF4FC] font-medium rounded-md"
                >
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => void sharePngDataUrl(lastCapture.url, lastCapture.filename)}
                  className="px-2 py-1 border border-[#24344D] bg-[#0B1220] hover:border-[#BAE6FD] text-[#BAE6FD] font-medium rounded-md"
                >
                  Compartir
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setExportStatus(null)}
              className="text-[#889DBB] hover:text-[#EDF4FC] font-medium"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {exportPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa de captura ECG"
          className="fixed inset-0 z-50 bg-[#131E33] w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] flex flex-col divide-y divide-[#24344D] overflow-hidden"
        >
          <div className="w-full h-full flex flex-col divide-y divide-[#24344D] overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#EDF4FC]">Captura ECG generada</div>
                <div className="text-[11px] font-mono-tabular text-[#889DBB] break-all">
                  {exportPreview.filename}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportPreview(null)}
                className="min-h-[36px] px-3 py-1.5 border border-[#24344D] bg-[#0B1220] text-xs font-medium text-[#EDF4FC] rounded-md shrink-0"
              >
                Cerrar
              </button>
            </div>
            <div className="p-3 bg-[#0B1220] overflow-auto flex-1 min-h-0">
              <img
                src={exportPreview.url}
                alt="Captura de trazado electrocardiográfico en papel milimetrado"
                className="w-auto max-w-full max-h-[55dvh] mx-auto h-auto object-contain border border-[#24344D] select-auto"
              />
            </div>
            <div className="px-4 py-3 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={modalSaveStatus ? 'text-[#BAE6FD]' : 'text-[#889DBB]'}>
                {modalSaveStatus ??
                  'Guarda la imagen directamente en tu galería o compártela con otra app.'}
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void sharePngDataUrl(exportPreview.url, exportPreview.filename)}
                  className="min-h-[38px] px-3.5 py-2 border border-[#24344D] bg-[#0B1220] hover:border-[#BAE6FD] text-[#BAE6FD] font-medium rounded-md inline-flex items-center justify-center"
                >
                  Compartir
                </button>
                <button
                  type="button"
                  disabled={modalSavingPng}
                  onClick={() => void handleModalDownloadPng()}
                  className="min-h-[38px] px-4 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] disabled:opacity-60 text-[#061221] font-semibold rounded-md inline-flex items-center justify-center"
                >
                  {modalSavingPng ? 'Guardando...' : 'Descargar PNG'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Main Monitor Stage + Unified Clinical Analysis Tabs */}
          <div className="xl:col-span-8 space-y-4">
            <div className="rounded-lg border border-[#24344D] bg-[#0F172A] overflow-hidden">
              {/* Mobile Compact Vital Telemetry Strip */}
              <div className="md:hidden px-3 py-2 border-b border-[#1E332B] bg-[#060C0A] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <div className="flex items-baseline gap-2 shrink-0">
                    <span className="text-3xl font-bold font-mono-tabular text-[#20D69A] leading-none">
                      {displayedHr}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#8FA89F] leading-none">
                      {blindMode ? 'MODO CIEGO' : 'FC (lpm)'}
                    </span>
                  </div>

                  {!blindMode ? (
                    <div className="text-right font-mono-tabular text-[11px] min-w-0 flex-1 space-y-0.5 leading-snug">
                      <div className="text-[#EAF3EF] whitespace-normal break-words">
                        {conductionBadge.label} {conductionBadge.value} · QRS {ecgParams.qrsDurationMs} ms
                      </div>
                      <div className="text-[#B8F3D9] whitespace-normal break-words">
                        QTcF {coherence.qtcFridericiaMs || '—'} · ST{' '}
                        {ecgParams.stDeviationMv >= 0
                          ? `+${ecgParams.stDeviationMv.toFixed(2)}`
                          : ecgParams.stDeviationMv.toFixed(2)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-right font-mono-tabular text-[11px] text-[#E5B85C] whitespace-normal">
                      Usa calibrador para medir
                    </div>
                  )}
                </div>
              </div>

              {/* Monitor Instrument Bezel Bar */}
              <div className="px-3 py-2 border-b border-[#24344D] bg-[#131E33] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                    <button
                      type="button"
                      onClick={() => setSimRunning(!simRunning)}
                      className={`px-2.5 sm:px-3 min-h-[36px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap rounded-md border ${
                        simRunning
                          ? 'bg-[#E5B85C]/12 border-[#E5B85C]/50 text-[#E5B85C]'
                          : 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
                      }`}
                    >
                      {simRunning ? (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pausar</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reanudar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={triggerSimReset}
                      aria-label="Reiniciar trazado"
                      className="px-2.5 min-h-[36px] bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap rounded-md"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Reiniciar</span>
                    </button>

                    <div className="flex flex-wrap items-center rounded-md border border-[#24344D] bg-[#24344D] gap-px min-h-[36px] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ viewMode: 'single' })}
                        className={`px-2.5 min-h-[36px] py-1.5 text-xs font-medium leading-tight transition-colors ${
                          monitorSettings.viewMode === 'single'
                            ? 'bg-[#1B2942] text-[#38BDF8]'
                            : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        1 Derivación
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ viewMode: 'six' })}
                        className={`px-2.5 min-h-[36px] py-1.5 text-xs font-medium leading-tight transition-colors ${
                          monitorSettings.viewMode === 'six'
                            ? 'bg-[#1B2942] text-[#38BDF8]'
                            : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        6 Derivaciones
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ viewMode: 'twelve' })}
                        className={`px-2.5 min-h-[36px] py-1.5 text-xs font-medium leading-tight transition-colors ${
                          monitorSettings.viewMode === 'twelve'
                            ? 'bg-[#1B2942] text-[#38BDF8]'
                            : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        12 Derivaciones
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ viewMode: 'extended' })}
                        className={`px-2.5 min-h-[36px] py-1.5 text-xs font-medium leading-tight transition-colors ${
                          monitorSettings.viewMode === 'extended'
                            ? 'bg-[#1B2942] text-[#20D69A]'
                            : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        V3R–V6R · V7–V9
                      </button>
                    </div>
                  </div>

                  {/* Mobile collapsible settings toggle */}
                  <div className="flex items-center gap-1.5 md:hidden">
                    {monitorSettings.viewMode === 'single' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateMonitorSettings({
                              caliperActive: !monitorSettings.caliperActive,
                              heightRulerActive: false,
                            })
                          }
                          aria-label="Calibrador de tiempo"
                          className={`px-2.5 min-h-[36px] border text-xs font-medium inline-flex items-center gap-1 rounded-md ${
                            monitorSettings.caliperActive
                              ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                          }`}
                        >
                          <Ruler className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateMonitorSettings({
                              heightRulerActive: !monitorSettings.heightRulerActive,
                              caliperActive: false,
                            })
                          }
                          aria-label="Regla de altura desde línea basal"
                          className={`px-2.5 min-h-[36px] border text-xs font-medium inline-flex items-center gap-1 rounded-md ${
                            monitorSettings.heightRulerActive
                              ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                          }`}
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setMobileToolsOpen((v) => !v)}
                      aria-expanded={mobileToolsOpen}
                      className={`px-2.5 min-h-[36px] border text-xs font-mono-tabular inline-flex items-center gap-1.5 rounded-md ${
                        mobileToolsOpen
                          ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{monitorSettings.speedMmPerSec}·{monitorSettings.gainMmPerMv}</span>
                    </button>
                  </div>

                  {/* Desktop inline calibration controls */}
                  <div className="hidden md:flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] text-xs overflow-hidden">
                      {([25, 50] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => updateMonitorSettings({ speedMmPerSec: spd })}
                          className={`px-2 py-1.5 font-mono-tabular transition-colors whitespace-nowrap ${
                            monitorSettings.speedMmPerSec === spd
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          {spd} mm/s
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] text-xs overflow-hidden">
                      {([5, 10, 20] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateMonitorSettings({ gainMmPerMv: g })}
                          className={`px-2 py-1.5 font-mono-tabular transition-colors whitespace-nowrap ${
                            monitorSettings.gainMmPerMv === g
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          {g} mm/mV
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] text-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateMonitorSettings({ zoom: Math.max(0.75, Number((monitorSettings.zoom - 0.15).toFixed(2))) })
                        }
                        aria-label="Reducir zoom del trazado"
                        className="p-1.5 text-[#EDF4FC] hover:text-[#BAE6FD]"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ zoom: 1.0 })}
                        title="Restablecer zoom a 100%"
                        className="px-1.5 py-1 text-[11px] font-mono-tabular text-[#CBD9EC] hover:text-[#38BDF8] whitespace-nowrap"
                      >
                        {Math.round(monitorSettings.zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateMonitorSettings({ zoom: Math.min(1.8, Number((monitorSettings.zoom + 0.15).toFixed(2))) })
                        }
                        aria-label="Ampliar zoom del trazado"
                        className="p-1.5 text-[#EDF4FC] hover:text-[#BAE6FD]"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateMonitorSettings({ showGrid: !monitorSettings.showGrid })}
                      aria-label="Alternar cuadrícula milimétrica"
                      className={`p-1.5 rounded-md border text-xs transition-colors ${
                        monitorSettings.showGrid
                          ? 'bg-[#BAE6FD]/15 border-[#BAE6FD]/60 text-[#BAE6FD]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>

                    {monitorSettings.viewMode === 'single' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateMonitorSettings({
                              caliperActive: !monitorSettings.caliperActive,
                              heightRulerActive: false,
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                            monitorSettings.caliperActive
                              ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Calibrador</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateMonitorSettings({
                              heightRulerActive: !monitorSettings.heightRulerActive,
                              caliperActive: false,
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                            monitorSettings.heightRulerActive
                              ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Regla</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile Expanded Paper / Gain / Sampling Drawer */}
                {mobileToolsOpen && (
                  <div className="md:hidden pt-2 border-t border-[#24344D] flex flex-wrap items-center gap-2 text-xs">
                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
                      {([25, 50] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => updateMonitorSettings({ speedMmPerSec: spd })}
                          className={`px-2.5 py-1.5 font-mono-tabular ${
                            monitorSettings.speedMmPerSec === spd
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB]'
                          }`}
                        >
                          {spd} mm/s
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
                      {([5, 10, 20] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateMonitorSettings({ gainMmPerMv: g })}
                          className={`px-2.5 py-1.5 font-mono-tabular ${
                            monitorSettings.gainMmPerMv === g
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB]'
                          }`}
                        >
                          {g} mm/mV
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateMonitorSettings({ zoom: Math.max(0.75, Number((monitorSettings.zoom - 0.15).toFixed(2))) })
                        }
                        aria-label="Reducir zoom"
                        className="px-2 py-1.5 text-[#EDF4FC]"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMonitorSettings({ zoom: 1.0 })}
                        className="px-2 py-1.5 font-mono-tabular text-[#CBD9EC]"
                      >
                        {Math.round(monitorSettings.zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateMonitorSettings({ zoom: Math.min(1.8, Number((monitorSettings.zoom + 0.15).toFixed(2))) })
                        }
                        aria-label="Ampliar zoom"
                        className="px-2 py-1.5 text-[#EDF4FC]"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => updateMonitorSettings({ showGrid: !monitorSettings.showGrid })}
                      className={`px-2.5 py-1.5 rounded-md border ${
                        monitorSettings.showGrid
                          ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                      }`}
                    >
                      Cuadrícula
                    </button>
                  </div>
                )}
              </div>

              {monitorSettings.viewMode === 'single' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-12">
                    <div className="md:col-span-9">
                      <EcgMonitorCanvas
                        params={ecgParams}
                        settings={monitorSettings}
                        running={simRunning}
                        resetToken={simResetToken}
                        sweepEffect={sweepEffect}
                        audioEnabled={audioBeepEnabled}
                        height={isMobile ? 225 : 390}
                      />
                    </div>

                    {/* Desktop Integrated Multiparameter Telemetry Column (True OLED Black & Green) */}
                    <div className="hidden md:grid md:col-span-3 md:border-l border-[#1E332B] bg-[#060C0A] divide-y divide-[#1E332B] grid-cols-1">
                      <div className="p-3.5 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#8FA89F]">
                          <span>FC</span>
                          <span>lpm</span>
                        </div>
                        <div className="text-4xl font-bold font-mono-tabular text-[#20D69A] tracking-tight my-1">
                          {displayedHr}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
                          {blindMode ? 'Lectura oculta' : `R-R ${coherence.rrIntervalMs} ms`}
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2">
                        <div>
                          <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
                            {conductionBadge.label} / QRS
                          </div>
                          <div className="text-sm font-semibold font-mono-tabular text-[#EAF3EF] leading-snug">
                            {blindMode
                              ? '— / — ms'
                              : `${conductionBadge.value} · QRS ${ecgParams.qrsDurationMs} ms`}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-mono-tabular text-[#8FA89F]">QT / QTcF (Fridericia)</div>
                          <div className="text-base font-semibold font-mono-tabular text-[#B8F3D9]">
                            {blindMode
                              ? '— / —'
                              : `${ecgParams.qtIntervalMs} / ${coherence.qtcFridericiaMs || '—'}`}{' '}
                            <span className="text-[11px] text-[#8FA89F] font-normal">ms</span>
                          </div>
                          {!blindMode && coherence.qtcBazettMs > 0 && (
                            <div className="text-[10px] font-mono-tabular text-[#8FA89F]">
                              Bazett (QTcB): {coherence.qtcBazettMs} ms
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 flex flex-col justify-between gap-2 text-xs">
                        <div>
                          <span className="text-[11px] font-mono-tabular text-[#8FA89F] block">Segmento ST</span>
                          <span className="font-mono-tabular font-semibold text-[#EAF3EF]">
                            {blindMode
                              ? '— mV'
                              : `${
                                  ecgParams.stDeviationMv >= 0
                                    ? `+${ecgParams.stDeviationMv.toFixed(2)}`
                                    : ecgParams.stDeviationMv.toFixed(2)
                                } mV`}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] font-mono-tabular text-[#8FA89F] block">Eje medido (I/aVF)</span>
                          <span className="font-mono-tabular font-semibold text-[#EAF3EF]">
                            {blindMode
                              ? '—'
                              : `${contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Lead Strip Bar */}
                  <div className="px-3 py-2 border-t border-[#24344D] bg-[#131E33] flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-1 min-w-0">
                        <span className="text-[10px] font-mono-tabular text-[#889DBB] sm:mr-1 shrink-0">
                          DERIV.
                        </span>
                        <div className="grid grid-cols-6 sm:flex sm:flex-wrap items-center gap-1 w-full sm:w-auto">
                          {ALL_LEADS.map((lead) => (
                            <button
                              key={lead}
                              type="button"
                              onClick={() => updateMonitorSettings({ activeLead: lead })}
                              className={`w-full sm:w-auto sm:min-w-[38px] h-9 sm:h-auto sm:px-2 sm:py-1 text-xs font-mono-tabular font-medium border transition-colors rounded-md ${
                                monitorSettings.activeLead === lead
                                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                                  : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC] hover:border-[#BAE6FD]'
                              }`}
                            >
                              {lead}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="w-full sm:w-auto">
                        <ClinicalLeadSelector
                          label="Comparar:"
                          value={monitorSettings.compareLead}
                          allowNone
                          excludedLead={monitorSettings.activeLead}
                          onChange={(lead) => updateMonitorSettings({ compareLead: lead })}
                        />
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-[#24344D]/70 flex flex-wrap items-center gap-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-mono-tabular text-[#889DBB] mr-0.5">
                          DERECHAS (VD):
                        </span>
                        {RIGHT_EXTENDED_LEADS.map((lead) => (
                          <button
                            key={lead}
                            type="button"
                            onClick={() => updateMonitorSettings({ activeLead: lead })}
                            className={`px-2 py-1 text-[11px] font-mono-tabular font-medium border transition-colors rounded-md ${
                              monitorSettings.activeLead === lead
                                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                                : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#BAE6FD]'
                            }`}
                          >
                            {lead}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-mono-tabular text-[#889DBB] mr-0.5">
                          POSTERIORES:
                        </span>
                        {POSTERIOR_EXTENDED_LEADS.map((lead) => (
                          <button
                            key={lead}
                            type="button"
                            onClick={() => updateMonitorSettings({ activeLead: lead })}
                            className={`px-2 py-1 text-[11px] font-mono-tabular font-medium border transition-colors rounded-md ${
                              monitorSettings.activeLead === lead
                                ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                                : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#20D69A]'
                            }`}
                          >
                            {lead}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : monitorSettings.viewMode === 'six' ? (
                <div className="p-2.5 sm:p-3 space-y-2.5 bg-[#0B1220]">
                  {!blindMode && (
                    <div className="hidden md:flex flex-wrap items-center justify-end gap-3 px-1 text-xs font-mono-tabular text-[#889DBB]">
                      <span>{conductionBadge.label}: <strong className="text-[#EDF4FC]">{conductionBadge.value}</strong></span>
                      <span>QRS: <strong className="text-[#EDF4FC]">{ecgParams.qrsDurationMs} ms</strong></span>
                      <span>QTcF: <strong className="text-[#BAE6FD]">{coherence.qtcFridericiaMs || '—'} ms</strong></span>
                      <span>QTcB: <strong className="text-[#889DBB]">{coherence.qtcBazettMs || '—'} ms</strong></span>
                      <span>Eje: <strong className="text-[#EDF4FC]">{contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°</strong></span>
                    </div>
                  )}
                  <Ecg6LeadView
                    params={ecgParams}
                    settings={monitorSettings}
                    running={simRunning}
                    resetToken={simResetToken}
                    sweepEffect={sweepEffect}
                    audioEnabled={audioBeepEnabled}
                    onSelectLead={(lead) =>
                      updateMonitorSettings({ activeLead: lead, viewMode: 'single' })
                    }
                  />
                </div>
              ) : monitorSettings.viewMode === 'extended' ? (
                <div className="p-2.5 sm:p-3 space-y-2.5 bg-[#0B1220]">
                  {!blindMode && (
                    <div className="hidden md:flex flex-wrap items-center justify-end gap-3 px-1 text-xs font-mono-tabular text-[#889DBB]">
                      <span>{conductionBadge.label}: <strong className="text-[#EDF4FC]">{conductionBadge.value}</strong></span>
                      <span>QRS: <strong className="text-[#EDF4FC]">{ecgParams.qrsDurationMs} ms</strong></span>
                      <span>QTcF: <strong className="text-[#BAE6FD]">{coherence.qtcFridericiaMs || '—'} ms</strong></span>
                      <span>QTcB: <strong className="text-[#889DBB]">{coherence.qtcBazettMs || '—'} ms</strong></span>
                      <span>Eje: <strong className="text-[#EDF4FC]">{contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°</strong></span>
                    </div>
                  )}
                  <EcgExtendedLeadsView
                    params={ecgParams}
                    settings={monitorSettings}
                    running={simRunning}
                    resetToken={simResetToken}
                    sweepEffect={sweepEffect}
                    audioEnabled={audioBeepEnabled}
                    onSelectLead={(lead) =>
                      updateMonitorSettings({ activeLead: lead, viewMode: 'single' })
                    }
                  />
                </div>
              ) : (
                <div className="p-2.5 sm:p-3 space-y-2.5 bg-[#0B1220]">
                  {!blindMode && (
                    <div className="hidden md:flex flex-wrap items-center justify-end gap-3 px-1 text-xs font-mono-tabular text-[#889DBB]">
                      <span>{conductionBadge.label}: <strong className="text-[#EDF4FC]">{conductionBadge.value}</strong></span>
                      <span>QRS: <strong className="text-[#EDF4FC]">{ecgParams.qrsDurationMs} ms</strong></span>
                      <span>QTcF: <strong className="text-[#BAE6FD]">{coherence.qtcFridericiaMs || '—'} ms</strong></span>
                      <span>QTcB: <strong className="text-[#889DBB]">{coherence.qtcBazettMs || '—'} ms</strong></span>
                      <span>Eje: <strong className="text-[#EDF4FC]">{contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°</strong></span>
                    </div>
                  )}
                  <Ecg12LeadView
                    params={ecgParams}
                    settings={monitorSettings}
                    running={simRunning}
                    resetToken={simResetToken}
                    sweepEffect={sweepEffect}
                    audioEnabled={audioBeepEnabled}
                    hideSummaryCards
                    onSelectLead={(lead) =>
                      updateMonitorSettings({ activeLead: lead, viewMode: 'single' })
                    }
                  />
                </div>
              )}
            </div>

            {/* Unified Collapsible Bottom Clinical & Contract Tabbed Dock */}
            <div className="space-y-2.5">
              {!blindMode && (
                <div className="rounded-lg border border-[#24344D] bg-[#131E33] p-1.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (bottomDockTab === 'clinical' && bottomDockOpen) {
                          setBottomDockOpen(false);
                        } else {
                          setBottomDockTab('clinical');
                          setBottomDockOpen(true);
                        }
                      }}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                        bottomDockTab === 'clinical' && bottomDockOpen
                          ? 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/40'
                          : 'text-[#889DBB] hover:text-[#EDF4FC] border border-transparent'
                      }`}
                    >
                      <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Criterios ECG y Patología</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (bottomDockTab === 'contract' && bottomDockOpen) {
                          setBottomDockOpen(false);
                        } else {
                          setBottomDockTab('contract');
                          setBottomDockOpen(true);
                        }
                      }}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                        bottomDockTab === 'contract' && bottomDockOpen
                          ? 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/40'
                          : 'text-[#889DBB] hover:text-[#EDF4FC] border border-transparent'
                      }`}
                    >
                      <Microscope className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Medición → Rótulo</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pr-1 text-[11px] font-mono-tabular">
                    {equalizerReport.suggestedAlternative && (
                      <button
                        type="button"
                        onClick={() => {
                          setBottomDockTab('contract');
                          setBottomDockOpen(true);
                        }}
                        className="text-[#FDA4AF] hover:underline inline-flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        <span>Contradicción</span>
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 ${
                        allChecksPassed ? 'text-[#38BDF8]' : 'text-[#E5B85C]'
                      }`}
                    >
                      {allChecksPassed ? (
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        Autochequeo {passedCount}/{totalChecks}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setBottomDockOpen((v) => !v)}
                      aria-expanded={bottomDockOpen}
                      className="min-h-[30px] px-2 py-1 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#38BDF8] text-[11px] font-sans font-medium inline-flex items-center gap-1 rounded-md transition-colors"
                    >
                      <span>{bottomDockOpen ? 'Plegar' : 'Abrir'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          bottomDockOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              )}

              {(blindMode || (bottomDockOpen && bottomDockTab === 'clinical')) && (
                <SimulatorClinicalPanel
                  rhythm={activeRhythm}
                  activeLead={monitorSettings.activeLead}
                  blindMode={blindMode}
                  onRevealBlindMode={() => updateMonitorSettings({ blindMode: false })}
                  onSelectLead={(lead) =>
                    updateMonitorSettings({ activeLead: lead, viewMode: 'single' })
                  }
                  onSelectRhythm={(rId) => loadRhythmInSimulator(rId, false)}
                  onOpenInLibrary={(rId) => openRhythmInLibrary(rId)}
                />
              )}

              {!blindMode && bottomDockOpen && bottomDockTab === 'contract' && (
                <EcgContractPanel
                  contract={contract}
                  blindMode={blindMode}
                  sex={patientSex}
                  onChangeSex={setPatientSex}
                  suggestedAlternative={equalizerReport.suggestedAlternative}
                  onApplyAlternative={(alt) => updateEcgParams(alt)}
                  defaultExpanded
                />
              )}
            </div>
          </div>

          {/* Balanced Right Instrument Parameter Rack (Categorized Tabs on Both Desktop & Mobile) */}
          <aside className="xl:col-span-4 rounded-lg border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden [overflow-anchor:none]">
            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#EDF4FC]">
                  Parámetros Eléctricos
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={restoreSimulatorBaseline}
                  disabled={!equalizerReport.hasAlterations}
                  title="Regresar parámetros modificados a como estaban antes"
                  className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-md transition-colors ${
                    equalizerReport.hasAlterations
                      ? 'border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[#BAE6FD] hover:bg-[#38BDF8]/25'
                      : 'border-[#24344D] bg-[#0B1220] text-[#889DBB]/60 cursor-default'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Como estaba</span>
                </button>
                <button
                  type="button"
                  onClick={resetSimulatorToNormal}
                  disabled={equalizerReport.isNormalSinusBaseline}
                  title="Regresar todos los parámetros a la normalidad fisiológica (Ritmo Sinusal Normal)"
                  className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-md transition-colors ${
                    !equalizerReport.isNormalSinusBaseline
                      ? 'border-[#818CF8]/55 bg-[#6366F1]/12 text-[#A5B4FC] hover:bg-[#6366F1]/22'
                      : 'border-[#24344D] bg-[#0B1220] text-[#889DBB]/60 cursor-default'
                  }`}
                >
                  <HeartPulse className="w-3 h-3" aria-hidden="true" />
                  <span>Normalidad</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 space-y-3">
              {blindMode ? (
                <div className="rounded-md border border-[#E5B85C]/40 bg-[#E5B85C]/10 p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#E5B85C]">
                    Modo de evaluación ciega activo
                  </div>
                  <p className="text-[11px] text-[#EDF4FC]/85 leading-snug">
                    El nombre del ritmo, las guías y las mediciones automáticas están ocultos. Interpreta el trazo con el calibrador o la regla de altura.
                  </p>
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ blindMode: false })}
                    className="px-2.5 py-1 bg-[#E5B85C] text-[#0B1220] text-[11px] font-semibold rounded-md"
                  >
                    Revelar diagnóstico
                  </button>
                </div>
              ) : (
                <>
                  <ClinicalRhythmSelector
                    id="sim-rhythm-select"
                    label="Modelo de Ritmo / Trazo ECG"
                    value={ecgParams.rhythmId}
                    onChange={(rId: RhythmId) => loadRhythmInSimulator(rId, false)}
                  />

                  <div className="rounded-md border border-[#24344D] bg-[#0F172A] px-2.5 py-2 space-y-1">
                    <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                      {activeRhythm.guidelineReference}
                    </div>
                    <p className="text-[11px] text-[#889DBB] leading-snug">
                      {activeRhythm.characteristics[0]}
                    </p>
                  </div>

                  {/* Constitutional Patient Variability Presets in Collapsible Drawer */}
                  {ecgParams.rhythmId !== 'asystole' && ecgParams.rhythmId !== 'vfib' && (
                    <SlidingDrawerBox
                      title="Variación clínica normal (Biotipo / Edad)"
                      badge={
                        CLINICAL_CONSTITUTION_PROFILES.find((p) => isConstitutionMatched(p.id))
                          ?.shortLabel ?? 'Personalizado'
                      }
                      compact
                      defaultOpen={false}
                      maxHeightClass="max-h-52"
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 p-1.5 bg-[#0B1220]">
                        {CLINICAL_CONSTITUTION_PROFILES.map((prof) => {
                          const selected = isConstitutionMatched(prof.id);
                          return (
                            <button
                              key={prof.id}
                              type="button"
                              title={prof.description}
                              onClick={() => {
                                if (prof.id === 'standard') {
                                  restoreSimulatorBaseline();
                                } else {
                                  updateEcgParams(
                                    applyClinicalConstitutionProfile(simBaselineParams, prof.id)
                                  );
                                }
                              }}
                              className={`py-1.5 px-2 rounded-sm text-[11px] font-medium leading-tight text-center transition-colors ${
                                selected
                                  ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                                  : 'text-[#889DBB] hover:text-[#EDF4FC]'
                              }`}
                            >
                              {prof.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </SlidingDrawerBox>
                  )}

                  {/* Acute STEMI ST Morphology Switcher in Collapsible Drawer */}
                  {(ecgParams.rhythmId.startsWith('stemi_') ||
                    ecgParams.rhythmId === 'prinzmetal_vasospasm' ||
                    ecgParams.rhythmId === 'kounis_syndrome') &&
                    ecgParams.rhythmId !== 'stemi_posterior' && (
                      <SlidingDrawerBox
                        title="Morfología ST (SCACEST / IAMCEST)"
                        badge={
                          ecgParams.variantMod === 'stemi_concave'
                            ? 'Cóncavo'
                            : ecgParams.variantMod === 'stemi_straight'
                            ? 'Recto / Plano'
                            : ecgParams.variantMod === 'stemi_high_j_straight'
                            ? 'Punto J alto + Recto'
                            : ecgParams.variantMod === 'stemi_high_j_plateau'
                            ? 'Punto J alto + Meseta'
                            : ecgParams.variantMod === 'stemi_high_j_concave'
                            ? 'Punto J alto + Cóncavo'
                            : ecgParams.variantMod === 'stemi_high_j_convex'
                            ? 'Punto J alto + Convexo'
                            : ecgParams.variantMod === 'stemi_minimal'
                            ? 'Elevación mínima'
                            : 'Convexo clásico'
                        }
                        compact
                        defaultOpen={false}
                        maxHeightClass="max-h-56"
                      >
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1.5 bg-[#0B1220]">
                          {(
                            [
                              { id: undefined, label: 'Convexo clásico' },
                              { id: 'stemi_concave', label: 'ST Cóncavo' },
                              { id: 'stemi_straight', label: 'ST Recto' },
                              { id: 'stemi_high_j_straight', label: 'J Alto + Recto' },
                              { id: 'stemi_high_j_plateau', label: 'J Alto + Meseta' },
                              { id: 'stemi_high_j_concave', label: 'J Alto + Cóncavo' },
                              { id: 'stemi_high_j_convex', label: 'J Alto + Convexo' },
                              { id: 'stemi_minimal', label: 'Elevación Mínima' },
                            ] as const
                          ).map((opt) => {
                            const active =
                              opt.id === undefined
                                ? !ecgParams.variantMod ||
                                  (ecgParams.variantMod !== 'stemi_concave' &&
                                    ecgParams.variantMod !== 'stemi_straight' &&
                                    ecgParams.variantMod !== 'stemi_high_j_straight' &&
                                    ecgParams.variantMod !== 'stemi_high_j_plateau' &&
                                    ecgParams.variantMod !== 'stemi_high_j_concave' &&
                                    ecgParams.variantMod !== 'stemi_high_j_convex' &&
                                    ecgParams.variantMod !== 'stemi_minimal')
                                : ecgParams.variantMod === opt.id;
                            return (
                              <button
                                key={opt.label}
                                type="button"
                                onClick={() => updateEcgParams({ variantMod: opt.id })}
                                className={`py-1.5 px-2 rounded-sm text-[11px] font-medium leading-tight text-center transition-colors ${
                                  active
                                    ? 'bg-[#E5B85C]/20 text-[#E5B85C] font-semibold'
                                    : 'text-[#889DBB] hover:text-[#EDF4FC]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </SlidingDrawerBox>
                    )}

                  {/* Fixed-height status strip */}
                  <EqualizerStatusStrip report={equalizerReport} />
                </>
              )}

              {/* Categorized Parameter Tabs (Desktop & Mobile) */}
              <div className="grid grid-cols-4 rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                {([
                  { id: 'rhythm', label: 'Ritmo' },
                  { id: 'waves', label: 'Ondas' },
                  { id: 'noise', label: 'Ruido' },
                  { id: 'all', label: 'Todo' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setParamTab(tab.id)}
                    className={`py-2 px-1 text-xs font-medium leading-tight transition-colors ${
                      paramTab === tab.id
                        ? 'bg-[#1B2942] text-[#38BDF8] font-semibold'
                        : 'text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 sm:p-4 space-y-3.5 text-xs">
              {(paramTab === 'rhythm' || paramTab === 'all') && (
                <div className="space-y-3.5">
                  <SliderControl
                    label="Frecuencia cardíaca"
                    value={ecgParams.heartRate}
                    baselineValue={simBaselineParams.heartRate}
                    status={equalizerReport.parameterStatus.heartRate}
                    onReset={() => resetSimulatorParam('heartRate')}
                    min={20}
                    max={240}
                    step={1}
                    unit="lpm"
                    onChange={(v) => updateEcgParams({ heartRate: v })}
                  />
                  <SliderControl
                    label="Amplitud global QRS"
                    value={ecgParams.amplitudeMv}
                    baselineValue={simBaselineParams.amplitudeMv}
                    status={equalizerReport.parameterStatus.amplitudeMv}
                    onReset={() => resetSimulatorParam('amplitudeMv')}
                    min={0.2}
                    max={3.0}
                    step={0.05}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ amplitudeMv: v })}
                  />
                  <SliderControl
                    label="Irregularidad R-R"
                    value={ecgParams.rrRegularity}
                    baselineValue={simBaselineParams.rrRegularity}
                    status={equalizerReport.parameterStatus.rrRegularity}
                    onReset={() => resetSimulatorParam('rrRegularity')}
                    min={0}
                    max={0.6}
                    step={0.02}
                    unit="idx"
                    onChange={(v) => updateEcgParams({ rrRegularity: v })}
                  />
                  <SliderControl
                    label="Variabilidad autonómica"
                    value={ecgParams.variability}
                    baselineValue={simBaselineParams.variability}
                    status={equalizerReport.parameterStatus.variability}
                    onReset={() => resetSimulatorParam('variability')}
                    min={0}
                    max={0.5}
                    step={0.02}
                    unit="idx"
                    onChange={(v) => updateEcgParams({ variability: v })}
                  />
                  <SliderControl
                    label="Eje eléctrico frontal"
                    value={ecgParams.axisDegrees}
                    baselineValue={simBaselineParams.axisDegrees}
                    status={equalizerReport.parameterStatus.axisDegrees}
                    onReset={() => resetSimulatorParam('axisDegrees')}
                    min={-90}
                    max={180}
                    step={5}
                    unit="°"
                    onChange={(v) => updateEcgParams({ axisDegrees: v })}
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#889DBB]">Inyección de extrasístoles</span>
                      <span className="font-mono-tabular text-[#BAE6FD]">
                        {ecgParams.ectopicType === 'none'
                          ? 'Desactivado'
                          : `${ecgParams.ectopicType.toUpperCase()} (${Math.round(ecgParams.ectopicRate * 100)}%)`}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                      {([
                        { id: 'none', label: 'Sin ectopia' },
                        { id: 'pac', label: 'EA (PAC)' },
                        { id: 'pvc', label: 'EV (PVC)' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateEcgParams({
                              ectopicType: opt.id,
                              ectopicRate: opt.id === 'none' ? 0 : Math.max(0.2, ecgParams.ectopicRate),
                            })
                          }
                          className={`py-1.5 px-1 text-[11px] font-medium leading-tight transition-colors ${
                            ecgParams.ectopicType === opt.id
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {ecgParams.ectopicType !== 'none' && (
                      <SliderControl
                        label="Frecuencia ectópica"
                        value={ecgParams.ectopicRate}
                        baselineValue={simBaselineParams.ectopicRate}
                        status={equalizerReport.parameterStatus.ectopicType}
                        onReset={() => resetSimulatorParam('ectopicRate')}
                        min={0.05}
                        max={0.5}
                        step={0.05}
                        unit="prob"
                        onChange={(v) => updateEcgParams({ ectopicRate: v })}
                      />
                    )}
                  </div>
                </div>
              )}

              {(paramTab === 'waves' || paramTab === 'all') && (
                <div className="space-y-3.5">
                  <SliderControl
                    label="Amplitud Onda P"
                    value={ecgParams.pWaveMv}
                    baselineValue={simBaselineParams.pWaveMv}
                    status={equalizerReport.parameterStatus.pWaveMv}
                    onReset={() => resetSimulatorParam('pWaveMv')}
                    min={0}
                    max={0.35}
                    step={0.01}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ pWaveMv: v })}
                  />
                  <SliderControl
                    label="Intervalo PR"
                    value={ecgParams.prIntervalMs}
                    baselineValue={simBaselineParams.prIntervalMs}
                    status={equalizerReport.parameterStatus.prIntervalMs}
                    onReset={() => resetSimulatorParam('prIntervalMs')}
                    min={80}
                    max={360}
                    step={5}
                    unit="ms"
                    onChange={(v) => updateEcgParams({ prIntervalMs: v })}
                  />
                  <SliderControl
                    label="Duración QRS"
                    value={ecgParams.qrsDurationMs}
                    baselineValue={simBaselineParams.qrsDurationMs}
                    status={equalizerReport.parameterStatus.qrsDurationMs}
                    onReset={() => resetSimulatorParam('qrsDurationMs')}
                    min={60}
                    max={220}
                    step={2}
                    unit="ms"
                    onChange={(v) => updateEcgParams({ qrsDurationMs: v })}
                  />
                  <SliderControl
                    label="Desviación Segmento ST"
                    value={ecgParams.stDeviationMv}
                    baselineValue={simBaselineParams.stDeviationMv}
                    status={equalizerReport.parameterStatus.stDeviationMv}
                    onReset={() => resetSimulatorParam('stDeviationMv')}
                    min={-0.4}
                    max={0.6}
                    step={0.02}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ stDeviationMv: v })}
                  />
                  <SliderControl
                    label="Amplitud Onda T"
                    value={ecgParams.tWaveMv}
                    baselineValue={simBaselineParams.tWaveMv}
                    status={equalizerReport.parameterStatus.tWaveMv}
                    onReset={() => resetSimulatorParam('tWaveMv')}
                    min={-0.5}
                    max={1.0}
                    step={0.02}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ tWaveMv: v })}
                  />
                  <SliderControl
                    label="Intervalo QT"
                    value={ecgParams.qtIntervalMs}
                    baselineValue={simBaselineParams.qtIntervalMs}
                    status={equalizerReport.parameterStatus.qtIntervalMs}
                    onReset={() => resetSimulatorParam('qtIntervalMs')}
                    min={260}
                    max={600}
                    step={5}
                    unit="ms"
                    onChange={(v) => updateEcgParams({ qtIntervalMs: v })}
                  />
                </div>
              )}

              {(paramTab === 'noise' || paramTab === 'all') && (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#889DBB]">Perfil de artefacto clínico</span>
                    <span className="font-mono-tabular text-[#38BDF8]">Trazado clínico realista</span>
                  </div>
                  <SliderControl
                    label="Ruido muscular / 60 Hz"
                    value={ecgParams.noiseLevel}
                    baselineValue={simBaselineParams.noiseLevel}
                    status={equalizerReport.parameterStatus.noiseLevel}
                    onReset={() => resetSimulatorParam('noiseLevel')}
                    min={0}
                    max={0.18}
                    step={0.005}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ noiseLevel: v })}
                  />
                  <SliderControl
                    label="Oscilación línea base"
                    value={ecgParams.baselineWander}
                    baselineValue={simBaselineParams.baselineWander}
                    status={equalizerReport.parameterStatus.baselineWander}
                    onReset={() => resetSimulatorParam('baselineWander')}
                    min={0}
                    max={0.25}
                    step={0.01}
                    unit="mV"
                    onChange={(v) => updateEcgParams({ baselineWander: v })}
                  />
                </div>
              )}
            </div>

            {!blindMode && (
              <div className="p-3 bg-[#0B1220]">
                <SlidingDrawerBox
                  title="Alertas y coherencia del ecualizador"
                  badge={
                    equalizerReport.hasAlterations
                      ? `${equalizerReport.alteredKeys.length} parámetros modificados`
                      : 'Sin alteraciones respecto a la base'
                  }
                  icon={<AlertTriangle className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
                  compact
                  defaultOpen={false}
                  maxHeightClass="max-h-80"
                >
                  <div className="p-2.5">
                    <EqualizerAlertPanel
                      report={equalizerReport}
                      onRestoreBaseline={restoreSimulatorBaseline}
                      onResetToNormal={resetSimulatorToNormal}
                      onResetSingleParam={(key) => resetSimulatorParam(key)}
                      onApplyAlternative={(alt) => updateEcgParams(alt)}
                    />
                  </div>
                </SlidingDrawerBox>
              </div>
            )}
          </aside>
      </div>
    </div>
  );
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
  baselineValue?: number;
  status?: EqualizerSeverity;
  onReset?: () => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  baselineValue,
  status = 'normal',
  onReset,
}) => {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  const percent = valueToPercent(value, min, max);
  const formattedValue = Number.isInteger(step) ? String(value) : value.toFixed(2);
  const isAltered = baselineValue !== undefined && Math.abs(value - baselineValue) > 1e-4;

  const accent = (() => {
    if (status === 'incompatible' || status === 'critical') {
      return {
        valueText: 'text-[#FF858A]',
        fill: 'bg-[#E34F55]/75',
        thumb: 'bg-[#E34F55]',
        badge: 'bg-[#E34F55]/20 border-[#E34F55]/60 text-[#FF858A]',
        badgeLabel: status === 'incompatible' ? 'Incomp.' : 'Crítico',
      };
    }
    if (status === 'pathological') {
      return {
        valueText: 'text-[#E5B85C]',
        fill: 'bg-[#E5B85C]/75',
        thumb: 'bg-[#E5B85C]',
        badge: 'bg-[#E5B85C]/15 border-[#E5B85C]/50 text-[#E5B85C]',
        badgeLabel: 'Patol.',
      };
    }
    if (status === 'altered' || isAltered) {
      return {
        valueText: 'text-[#A5B4FC]',
        fill: 'bg-[#818CF8]/70',
        thumb: 'bg-[#818CF8]',
        badge: 'bg-[#6366F1]/15 border-[#818CF8]/45 text-[#A5B4FC]',
        badgeLabel: 'Mod.',
      };
    }
    return {
      valueText: 'text-[#EDF4FC]',
      fill: 'bg-[#38BDF8]/65',
      thumb: 'bg-[#38BDF8]',
      badge: '',
      badgeLabel: '',
    };
  })();

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handleThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !trackRef.current) return;
    e.preventDefault();
    const rect = trackRef.current.getBoundingClientRect();
    const nextValue = pointerXToSteppedValue(e.clientX, rect, min, max, step);
    if (nextValue !== value) {
      onChange(nextValue);
    }
  };

  const handleThumbPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = stepValueByDelta(value, 1, min, max, step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = stepValueByDelta(value, -1, min, max, step);
    } else if (e.key === 'PageUp') {
      next = stepValueByDelta(value, 5, min, max, step);
    } else if (e.key === 'PageDown') {
      next = stepValueByDelta(value, -5, min, max, step);
    } else if (e.key === 'Home') {
      next = min;
    } else if (e.key === 'End') {
      next = max;
    }
    if (next !== null) {
      e.preventDefault();
      if (next !== value) onChange(next);
    }
  };

  return (
    <div className="space-y-1.5 select-none" data-slider-control={label}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-h-[24px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[#889DBB] leading-snug">{label}</span>
          {accent.badgeLabel && (
            <span
              className={`px-1 border text-[9px] font-semibold uppercase tracking-wide shrink-0 leading-4 rounded-sm ${accent.badge}`}
            >
              {accent.badgeLabel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`font-mono-tabular font-semibold whitespace-nowrap ${accent.valueText}`}>
            {formattedValue} {unit}
          </span>
          {isAltered && onReset && (
            <button
              type="button"
              onClick={onReset}
              aria-label={`Restaurar ${label}`}
              title={`Regresar ${label} a como estaba`}
              className="w-5 h-5 inline-flex items-center justify-center border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#BAE6FD] rounded-sm shrink-0"
            >
              <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="relative h-8 flex items-center px-2.5">
        <div
          ref={trackRef}
          aria-hidden="true"
          className="relative w-full h-1.5 rounded-full bg-[#24344D]"
        >
          <div
            className={`absolute inset-y-0 left-0 rounded-full ${accent.fill} pointer-events-none`}
            style={{ width: `${percent}%` }}
          />
          <div
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={`${formattedValue} ${unit}`}
            data-slider-thumb={label}
            onPointerDown={handleThumbPointerDown}
            onPointerMove={handleThumbPointerMove}
            onPointerUp={handleThumbPointerEnd}
            onPointerCancel={handleThumbPointerEnd}
            onKeyDown={handleKeyDown}
            style={{ left: `${percent}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing focus:outline-none group"
          >
            <span
              className={`w-5 h-5 rounded-full ${accent.thumb} border-2 border-[#0B1220] flex items-center justify-center transition-transform ${
                isDragging
                  ? 'scale-125 shadow-[0_0_12px_rgba(56,189,248,0.65)]'
                  : 'shadow-[0_0_0_1px_rgba(56,189,248,0.45)] group-focus-visible:ring-2 group-focus-visible:ring-[#BAE6FD]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#061221]" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
