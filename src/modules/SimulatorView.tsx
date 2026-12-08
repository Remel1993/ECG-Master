import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  Grid,
  HeartPulse,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Ruler,
  Sliders,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { Ecg6LeadView } from '../components/canvas/Ecg6LeadView';
import { EcgMonitorCanvas } from '../components/canvas/EcgMonitorCanvas';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { ClinicalRhythmSelector } from '../components/ui/ClinicalRhythmSelector';
import {
  EqualizerAlertPanel,
  EqualizerStatusStrip,
} from '../components/ui/EqualizerAlertPanel';
import { EcgContractPanel } from '../components/ui/EcgContractPanel';
import { SimulatorClinicalPanel } from '../components/ui/SimulatorClinicalPanel';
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
import { ALL_LEADS, RhythmId } from '../types/ecg';
import { savePngDataUrl, sharePngDataUrl } from '../utils/ecgCanvasTheme';
import { exportEcgPaperPng } from '../utils/ecgPaperExport';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { playCaptureShutterSound, unlockMonitorAudio } from '../utils/monitorAudio';
import {
  pointerXToSteppedValue,
  stepValueByDelta,
  valueToPercent,
} from '../utils/sliderMath';
import { LabView } from './LabView';

type MobileParamTab = 'rhythm' | 'waves' | 'noise' | 'all';

export const SimulatorView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileParamTab, setMobileParamTab] = useState<MobileParamTab>('rhythm');
  const simulatorMode = useAppStore((s) => s.simulatorMode);
  const setSimulatorMode = useAppStore((s) => s.setSimulatorMode);
  const simRunning = useAppStore((s) => s.simRunning);
  const simResetToken = useAppStore((s) => s.simResetToken);
  const ecgParams = useAppStore((s) => s.ecgParams);
  const simBaselineParams = useAppStore((s) => s.simBaselineParams);
  const labParamsA = useAppStore((s) => s.labParamsA);
  const labParamsB = useAppStore((s) => s.labParamsB);
  const labCompareEnabled = useAppStore((s) => s.labCompareEnabled);
  const labLead = useAppStore((s) => s.labLead);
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
  const stepPattern = (delta: -1 | 1) => {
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
    const isLab = simulatorMode === 'lab';
    const tag = isLab ? 'laboratorio' : blindMode ? 'patron-oculto' : ecgParams.rhythmId;
    const viewSuffix = isLab ? 'single' : monitorSettings.viewMode;
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    const filename = `ecg-professional-${tag}-${viewSuffix}-${stamp}.png`;
    try {
      const res = await exportEcgPaperPng({
        params: isLab ? labParamsA : ecgParams,
        secondaryParams: isLab && labCompareEnabled ? labParamsB : null,
        secondaryLabel:
          isLab && labCompareEnabled
            ? `Señal B (${getRhythmById(labParamsB.rhythmId).name})`
            : undefined,
        settings: isLab
          ? {
              ...monitorSettings,
              viewMode: 'single',
              activeLead: labLead,
              compareLead: null,
              speedMmPerSec: 25,
              gainMmPerMv: 10,
              displayTheme: 'paper',
            }
          : {
              ...monitorSettings,
              displayTheme: 'paper',
            },
        blindMode: !isLab && blindMode,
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

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Unified Simulator / Lab Header & Global Display Controls */}
      <div className="border border-[#263B35] bg-[#192824] px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
          <button
            type="button"
            onClick={() => setSimulatorMode('monitor')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              simulatorMode === 'monitor'
                ? 'bg-[#1F322D] text-[#20D69A]'
                : 'text-[#8FA89F] hover:text-[#EAF3EF]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Monitor Clínico</span>
          </button>
          <button
            type="button"
            onClick={() => setSimulatorMode('lab')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              simulatorMode === 'lab'
                ? 'bg-[#1F322D] text-[#B8F3D9]'
                : 'text-[#8FA89F] hover:text-[#EAF3EF]'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Laboratorio A + B</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleDisplayTheme}
            className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-sm ${
              displayTheme === 'paper'
                ? 'bg-[#FFF1EE] border-[#E34F55]/60 text-[#B91C1C]'
                : 'bg-[#101A18] border-[#263B35] text-[#EAF3EF] hover:border-[#B8F3D9]'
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
            className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-sm ${
              audioBeepEnabled
                ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
            }`}
          >
            {audioBeepEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{audioBeepEnabled ? 'Audio QRS' : 'Silencio'}</span>
          </button>

          {simulatorMode === 'monitor' && (
            <button
              type="button"
              onClick={() => updateMonitorSettings({ blindMode: !blindMode })}
              aria-pressed={blindMode}
              className={`min-h-[36px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-sm ${
                blindMode
                  ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              {blindMode ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Modo ciego</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveModule('pizarra')}
            aria-label="Abrir este trazo en Pizarra Clínica"
            className="min-h-[36px] px-2.5 py-1.5 border border-[#263B35] bg-[#101A18] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 transition-colors rounded-sm"
          >
            <PenTool className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
            <span className="hidden sm:inline">Pizarra</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportPng()}
            disabled={exportingPng}
            aria-label="Exportar trazo ECG en PNG"
            className="min-h-[36px] px-2.5 py-1.5 border border-[#263B35] bg-[#101A18] hover:border-[#20D69A] disabled:opacity-60 text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 transition-colors rounded-sm"
          >
            <Camera className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
            <span className="hidden sm:inline">{exportingPng ? 'Generando...' : 'Exportar PNG'}</span>
          </button>
        </div>
      </div>

      {exportStatus && (
        <div
          role="status"
          className="border border-[#20D69A]/40 bg-[#192824] px-3.5 py-2 text-xs text-[#B8F3D9] flex flex-wrap items-center justify-between gap-2"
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
                  className="px-2 py-1 border border-[#263B35] bg-[#101A18] hover:border-[#20D69A] text-[#EAF3EF] font-medium rounded-sm"
                >
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => void sharePngDataUrl(lastCapture.url, lastCapture.filename)}
                  className="px-2 py-1 border border-[#263B35] bg-[#101A18] hover:border-[#B8F3D9] text-[#B8F3D9] font-medium rounded-sm"
                >
                  Compartir
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setExportStatus(null)}
              className="text-[#8FA89F] hover:text-[#EAF3EF] font-medium"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
        >
          <button
            type="button"
            aria-label="Cerrar vista previa"
            onClick={() => setExportPreview(null)}
            className="absolute inset-0 bg-[#080E0C]/85"
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] flex flex-col border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#EAF3EF]">Captura ECG generada</div>
                <div className="text-[11px] font-mono-tabular text-[#8FA89F] break-all">
                  {exportPreview.filename}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportPreview(null)}
                className="min-h-[36px] px-3 py-1.5 border border-[#263B35] bg-[#101A18] text-xs font-medium text-[#EAF3EF] rounded-sm shrink-0"
              >
                Cerrar
              </button>
            </div>
            <div className="p-3 bg-[#101A18] overflow-auto flex-1">
              <img
                src={exportPreview.url}
                alt="Captura de trazado electrocardiográfico en papel milimetrado"
                className="w-full h-auto border border-[#263B35] select-auto"
              />
            </div>
            <div className="px-4 py-3 bg-[#13201D] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={modalSaveStatus ? 'text-[#B8F3D9]' : 'text-[#8FA89F]'}>
                {modalSaveStatus ??
                  'Guarda la imagen directamente en tu galería o compártela con otra app.'}
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void sharePngDataUrl(exportPreview.url, exportPreview.filename)}
                  className="min-h-[38px] px-3.5 py-2 border border-[#263B35] bg-[#101A18] hover:border-[#B8F3D9] text-[#B8F3D9] font-medium rounded-sm inline-flex items-center justify-center"
                >
                  Compartir
                </button>
                <button
                  type="button"
                  disabled={modalSavingPng}
                  onClick={() => void handleModalDownloadPng()}
                  className="min-h-[38px] px-4 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] disabled:opacity-60 text-[#071611] font-semibold rounded-sm inline-flex items-center justify-center"
                >
                  {modalSavingPng ? 'Guardando...' : 'Descargar PNG'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {simulatorMode === 'lab' ? (
        <LabView embedded />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 sm:gap-4 items-start">
          {/* Bedside / Handheld Monitor Console + ECG Criteria & Pathology Commentary */}
          <div className="xl:col-span-8 space-y-3 sm:space-y-4">
          <div className="border border-[#263B35] bg-[#13201D]">
            {/* Mobile Compact Vital Telemetry Strip (above trace for instant scan) */}
            <div className="md:hidden px-3 py-2 border-b border-[#263B35] bg-[#0D1614] space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono-tabular text-[#20D69A] leading-none">
                    {displayedHr}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#8FA89F] leading-none">
                    {blindMode ? 'MODO CIEGO' : 'FC (lpm)'}
                  </span>
                </div>

                {!blindMode ? (
                  <div className="text-right font-mono-tabular text-[11px] shrink-0 space-y-0.5">
                    <div className="text-[#EAF3EF]">
                      {conductionBadge.label} {conductionBadge.value} · QRS {ecgParams.qrsDurationMs}
                    </div>
                    <div className="text-[#B8F3D9]">
                      QTcF {coherence.qtcFridericiaMs || '—'} · ST{' '}
                      {ecgParams.stDeviationMv >= 0
                        ? `+${ecgParams.stDeviationMv.toFixed(2)}`
                        : ecgParams.stDeviationMv.toFixed(2)}
                    </div>
                  </div>
                ) : (
                  <div className="text-right font-mono-tabular text-[11px] text-[#E5B85C]">
                    Usa calibrador para medir
                  </div>
                )}
              </div>
            </div>

            {/* Primary Instrument Control Bar (single clean row on mobile, full bar on desktop) */}
            <div className="px-2.5 sm:px-3 py-2 border-b border-[#263B35] bg-[#192824] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSimRunning(!simRunning)}
                  className={`px-2.5 sm:px-3 min-h-[36px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap rounded-sm border ${
                    simRunning
                      ? 'bg-[#E5B85C]/12 border-[#E5B85C]/50 text-[#E5B85C]'
                      : 'bg-[#20D69A] border-[#20D69A] text-[#071611]'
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
                  className="px-2.5 min-h-[36px] bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap rounded-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Reiniciar</span>
                </button>

                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] min-h-[36px]">
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ viewMode: 'single' })}
                    className={`px-2 sm:px-2.5 h-9 text-xs font-medium transition-colors whitespace-nowrap ${
                      monitorSettings.viewMode === 'single'
                        ? 'bg-[#1F322D] text-[#20D69A]'
                        : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                    }`}
                  >
                    1 Deriv.
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ viewMode: 'six' })}
                    className={`px-2 sm:px-2.5 h-9 text-xs font-medium transition-colors whitespace-nowrap ${
                      monitorSettings.viewMode === 'six'
                        ? 'bg-[#1F322D] text-[#20D69A]'
                        : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                    }`}
                  >
                    6 Deriv.
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ viewMode: 'twelve' })}
                    className={`px-2 sm:px-2.5 h-9 text-xs font-medium transition-colors whitespace-nowrap ${
                      monitorSettings.viewMode === 'twelve'
                        ? 'bg-[#1F322D] text-[#20D69A]'
                        : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                    }`}
                  >
                    12 Deriv.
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
                      className={`px-2.5 min-h-[36px] border text-xs font-medium inline-flex items-center gap-1 rounded-sm ${
                        monitorSettings.caliperActive
                          ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                          : 'bg-[#101A18] border-[#263B35] text-[#8FA89F]'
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
                      className={`px-2.5 min-h-[36px] border text-xs font-medium inline-flex items-center gap-1 rounded-sm ${
                        monitorSettings.heightRulerActive
                          ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                          : 'bg-[#101A18] border-[#263B35] text-[#8FA89F]'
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
                  className={`px-2.5 min-h-[36px] border text-xs font-mono-tabular inline-flex items-center gap-1.5 rounded-sm ${
                    mobileToolsOpen
                      ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                      : 'bg-[#101A18] border-[#263B35] text-[#EAF3EF]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{monitorSettings.speedMmPerSec}·{monitorSettings.gainMmPerMv}</span>
                </button>
              </div>

              {/* Desktop inline calibration controls */}
              <div className="hidden md:flex flex-wrap items-center gap-1.5">
                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] text-xs">
                  {([25, 50] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => updateMonitorSettings({ speedMmPerSec: spd })}
                      className={`px-2 py-1.5 font-mono-tabular transition-colors whitespace-nowrap ${
                        monitorSettings.speedMmPerSec === spd
                          ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                          : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                      }`}
                    >
                      {spd} mm/s
                    </button>
                  ))}
                </div>

                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] text-xs">
                  {([5, 10, 20] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateMonitorSettings({ gainMmPerMv: g })}
                      className={`px-2 py-1.5 font-mono-tabular transition-colors whitespace-nowrap ${
                        monitorSettings.gainMmPerMv === g
                          ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                          : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                      }`}
                    >
                      {g} mm/mV
                    </button>
                  ))}
                </div>

                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      updateMonitorSettings({ zoom: Math.max(0.75, Number((monitorSettings.zoom - 0.15).toFixed(2))) })
                    }
                    aria-label="Reducir zoom del trazado"
                    className="p-1.5 text-[#EAF3EF] hover:text-[#B8F3D9]"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ zoom: 1.0 })}
                    title="Restablecer zoom a 100%"
                    className="px-1.5 py-1 text-[11px] font-mono-tabular text-[#CFE0D9] hover:text-[#20D69A] whitespace-nowrap"
                  >
                    {Math.round(monitorSettings.zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMonitorSettings({ zoom: Math.min(1.8, Number((monitorSettings.zoom + 0.15).toFixed(2))) })
                    }
                    aria-label="Ampliar zoom del trazado"
                    className="p-1.5 text-[#EAF3EF] hover:text-[#B8F3D9]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => updateMonitorSettings({ showGrid: !monitorSettings.showGrid })}
                  aria-label="Alternar cuadrícula milimétrica"
                  className={`p-1.5 border text-xs transition-colors ${
                    monitorSettings.showGrid
                      ? 'bg-[#B8F3D9]/15 border-[#B8F3D9]/60 text-[#B8F3D9]'
                      : 'bg-[#101A18] border-[#263B35] text-[#8FA89F]'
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
                      className={`px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                        monitorSettings.caliperActive
                          ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                          : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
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
                      className={`px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                        monitorSettings.heightRulerActive
                          ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                          : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                      }`}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Regla altura</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Mobile Expanded Paper / Gain / Sampling Drawer */}
            {mobileToolsOpen && (
              <div className="md:hidden pt-2 border-t border-[#263B35] flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
                  {([25, 50] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => updateMonitorSettings({ speedMmPerSec: spd })}
                      className={`px-2.5 py-1.5 font-mono-tabular ${
                        monitorSettings.speedMmPerSec === spd
                          ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                          : 'text-[#8FA89F]'
                      }`}
                    >
                      {spd} mm/s
                    </button>
                  ))}
                </div>

                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
                  {([5, 10, 20] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateMonitorSettings({ gainMmPerMv: g })}
                      className={`px-2.5 py-1.5 font-mono-tabular ${
                        monitorSettings.gainMmPerMv === g
                          ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                          : 'text-[#8FA89F]'
                      }`}
                    >
                      {g} mm/mV
                    </button>
                  ))}
                </div>

                <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
                  <button
                    type="button"
                    onClick={() =>
                      updateMonitorSettings({ zoom: Math.max(0.75, Number((monitorSettings.zoom - 0.15).toFixed(2))) })
                    }
                    aria-label="Reducir zoom"
                    className="px-2 py-1.5 text-[#EAF3EF]"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateMonitorSettings({ zoom: 1.0 })}
                    className="px-2 py-1.5 font-mono-tabular text-[#CFE0D9]"
                  >
                    {Math.round(monitorSettings.zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMonitorSettings({ zoom: Math.min(1.8, Number((monitorSettings.zoom + 0.15).toFixed(2))) })
                    }
                    aria-label="Ampliar zoom"
                    className="px-2 py-1.5 text-[#EAF3EF]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => updateMonitorSettings({ showGrid: !monitorSettings.showGrid })}
                  className={`px-2.5 py-1.5 border ${
                    monitorSettings.showGrid
                      ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                      : 'bg-[#101A18] border-[#263B35] text-[#8FA89F]'
                  }`}
                >
                  Cuadrícula
                </button>
              </div>
            )}

            {/* Active Simulator Pattern Quick Switcher (Anterior / Siguiente patrón) */}
            <div className="pt-2 border-t border-[#263B35] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2 text-xs">
                <span className="text-[11px] font-mono-tabular text-[#B8F3D9] shrink-0">
                  Patrón {activeRhythmIdx + 1}/{RHYTHM_CATALOG.length}
                </span>
                {blindMode ? (
                  <span className="font-semibold text-[#E5B85C] leading-snug">
                    Diagnóstico oculto · Modo ciego
                  </span>
                ) : (
                  <span className="font-semibold text-[#20D69A] leading-snug break-words">
                    {activeRhythm.name}
                  </span>
                )}
              </div>
              <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] shrink-0">
                <button
                  type="button"
                  onClick={() => stepPattern(-1)}
                  aria-label="Anterior patrón"
                  className="px-2.5 min-h-[34px] text-xs font-medium text-[#EAF3EF] hover:text-[#20D69A] hover:bg-[#1F322D] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Anterior patrón</span>
                </button>
                <button
                  type="button"
                  onClick={() => stepPattern(1)}
                  aria-label="Siguiente patrón"
                  className="px-2.5 min-h-[34px] text-xs font-medium text-[#EAF3EF] hover:text-[#20D69A] hover:bg-[#1F322D] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <span>Siguiente patrón</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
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

                {/* Desktop Integrated Multiparameter Telemetry Column */}
                <div className="hidden md:grid md:col-span-3 md:border-l border-[#263B35] bg-[#0D1614] divide-y divide-[#263B35] grid-cols-1">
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

              {/* Single-Row Scrollable Lead Strip on Mobile, Wrapped on Desktop */}
              <div className="px-2.5 sm:px-3 py-2 border-t border-[#263B35] bg-[#192824] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap">
                  <span className="text-[10px] font-mono-tabular text-[#8FA89F] mr-1 shrink-0">
                    DERIV.
                  </span>
                  {ALL_LEADS.map((lead) => (
                    <button
                      key={lead}
                      type="button"
                      onClick={() => updateMonitorSettings({ activeLead: lead })}
                      className={`min-w-[38px] h-9 sm:h-auto sm:px-2 sm:py-1 text-xs font-mono-tabular font-medium border transition-colors shrink-0 rounded-sm ${
                        monitorSettings.activeLead === lead
                          ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                          : 'bg-[#101A18] border-[#263B35] text-[#EAF3EF] hover:border-[#B8F3D9]'
                      }`}
                    >
                      {lead}
                    </button>
                  ))}
                </div>

                <div className="shrink-0">
                  <ClinicalLeadSelector
                    label="Comparar:"
                    value={monitorSettings.compareLead}
                    allowNone
                    excludedLead={monitorSettings.activeLead}
                    onChange={(lead) => updateMonitorSettings({ compareLead: lead })}
                  />
                </div>
              </div>
            </>
          ) : monitorSettings.viewMode === 'six' ? (
            <div className="p-2.5 sm:p-3 space-y-2.5 bg-[#101A18]">
              {!blindMode && (
                <div className="hidden md:flex flex-wrap items-center justify-end gap-3 px-1 text-xs font-mono-tabular text-[#8FA89F]">
                  <span>{conductionBadge.label}: <strong className="text-[#EAF3EF]">{conductionBadge.value}</strong></span>
                  <span>QRS: <strong className="text-[#EAF3EF]">{ecgParams.qrsDurationMs} ms</strong></span>
                  <span>QTcF: <strong className="text-[#B8F3D9]">{coherence.qtcFridericiaMs || '—'} ms</strong></span>
                  <span>QTcB: <strong className="text-[#8FA89F]">{coherence.qtcBazettMs || '—'} ms</strong></span>
                  <span>Eje: <strong className="text-[#EAF3EF]">{contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°</strong></span>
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
          ) : (
            <div className="p-2.5 sm:p-3 space-y-2.5 bg-[#101A18]">
              {!blindMode && (
                <div className="hidden md:flex flex-wrap items-center justify-end gap-3 px-1 text-xs font-mono-tabular text-[#8FA89F]">
                  <span>{conductionBadge.label}: <strong className="text-[#EAF3EF]">{conductionBadge.value}</strong></span>
                  <span>QRS: <strong className="text-[#EAF3EF]">{ecgParams.qrsDurationMs} ms</strong></span>
                  <span>QTcF: <strong className="text-[#B8F3D9]">{coherence.qtcFridericiaMs || '—'} ms</strong></span>
                  <span>QTcB: <strong className="text-[#8FA89F]">{coherence.qtcBazettMs || '—'} ms</strong></span>
                  <span>Eje: <strong className="text-[#EAF3EF]">{contract.measurements.measuredAxisDeg ?? ecgParams.axisDegrees}°</strong></span>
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

          <EcgContractPanel
            contract={contract}
            blindMode={blindMode}
            sex={patientSex}
            onChangeSex={setPatientSex}
            suggestedAlternative={equalizerReport.suggestedAlternative}
            onApplyAlternative={(alt) => updateEcgParams(alt)}
          />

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
          </div>

        {/* Clinical Instrument Parameter Rack (Tabbed on Mobile, Full Stack on Desktop) */}
        <aside className="xl:col-span-4 border border-[#263B35] bg-[#192824] divide-y divide-[#263B35] [overflow-anchor:none]">
          <div className="px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                Parámetros Eléctricos
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={restoreSimulatorBaseline}
                disabled={!equalizerReport.hasAlterations}
                title="Regresar parámetros modificados a como estaban antes"
                className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-sm transition-colors ${
                  equalizerReport.hasAlterations
                    ? 'border-[#20D69A]/70 bg-[#20D69A]/15 text-[#B8F3D9] hover:bg-[#20D69A]/25'
                    : 'border-[#263B35] bg-[#101A18] text-[#8FA89F]/60 cursor-default'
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
                className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-sm transition-colors ${
                  !equalizerReport.isNormalSinusBaseline
                    ? 'border-[#38BDF8]/55 bg-[#0EA5E9]/12 text-[#7DD3FC] hover:bg-[#0EA5E9]/22'
                    : 'border-[#263B35] bg-[#101A18] text-[#8FA89F]/60 cursor-default'
                }`}
              >
                <HeartPulse className="w-3 h-3" aria-hidden="true" />
                <span>Normalidad</span>
              </button>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3">
            {blindMode ? (
              <div className="border border-[#E5B85C]/40 bg-[#E5B85C]/10 p-3 space-y-2">
                <div className="text-xs font-semibold text-[#E5B85C]">
                  Modo de evaluación ciega activo
                </div>
                <p className="text-[11px] text-[#EAF3EF]/85 leading-snug">
                  El nombre del ritmo, las guías y las mediciones automáticas están ocultos. Interpreta el trazo con el calibrador o la regla de altura.
                </p>
                <button
                  type="button"
                  onClick={() => updateMonitorSettings({ blindMode: false })}
                  className="px-2.5 py-1 bg-[#E5B85C] text-[#101A18] text-[11px] font-semibold rounded-sm"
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

                <div className="border border-[#263B35] bg-[#13201D] px-2.5 py-2 space-y-1">
                  <div className="text-[11px] font-mono-tabular text-[#B8F3D9]">
                    {activeRhythm.guidelineReference}
                  </div>
                  <p className="text-[11px] text-[#8FA89F] leading-snug">
                    {activeRhythm.characteristics[0]}
                  </p>
                </div>

                {/* Constitutional Patient Variability Presets (real clinical dispersion without losing diagnosis) */}
                {ecgParams.rhythmId !== 'asystole' && ecgParams.rhythmId !== 'vfib' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#8FA89F]">
                      <span>Variación clínica normal (Biotipo / Edad)</span>
                      <span className="font-mono-tabular text-[#B8F3D9]">
                        {CLINICAL_CONSTITUTION_PROFILES.find((p) =>
                          isConstitutionMatched(p.id)
                        )?.shortLabel ?? 'Personalizado'}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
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
                            className={`py-1.5 px-1 text-[10px] font-medium transition-colors truncate ${
                              selected
                                ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                                : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                            }`}
                          >
                            {prof.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fixed-height status strip (never shifts sliders when altering values) */}
                <EqualizerStatusStrip report={equalizerReport} />
              </>
            )}

            {/* Mobile Categorized Parameter Switcher */}
            <div className="xl:hidden grid grid-cols-4 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([
                { id: 'rhythm', label: 'Ritmo' },
                { id: 'waves', label: 'Ondas' },
                { id: 'noise', label: 'Ruido' },
                { id: 'all', label: 'Todo' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileParamTab(tab.id)}
                  className={`py-2 text-xs font-medium transition-colors ${
                    mobileParamTab === tab.id
                      ? 'bg-[#1F322D] text-[#20D69A]'
                      : 'text-[#8FA89F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3.5 text-xs">
            {(mobileParamTab === 'rhythm' || mobileParamTab === 'all' || !isMobile) && (
              <div className={`space-y-3.5 ${!isMobile ? 'xl:block' : ''} ${isMobile && mobileParamTab !== 'rhythm' && mobileParamTab !== 'all' ? 'hidden' : ''}`}>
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
                  max={2.2}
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8FA89F]">Inyección de extrasístoles</span>
                    <span className="font-mono-tabular text-[#B8F3D9]">
                      {ecgParams.ectopicType === 'none'
                        ? 'Desactivado'
                        : `${ecgParams.ectopicType.toUpperCase()} (${Math.round(ecgParams.ectopicRate * 100)}%)`}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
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
                        className={`py-1.5 text-[11px] font-medium transition-colors ${
                          ecgParams.ectopicType === opt.id
                            ? 'bg-[#20D69A]/15 text-[#20D69A]'
                            : 'text-[#8FA89F] hover:text-[#EAF3EF]'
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

            <div className={`space-y-3.5 ${mobileParamTab === 'waves' || mobileParamTab === 'all' ? 'block' : 'hidden xl:block'}`}>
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

            <div className={`space-y-3.5 ${mobileParamTab === 'noise' || mobileParamTab === 'all' ? 'block' : 'hidden xl:block'}`}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#8FA89F]">Perfil de artefacto clínico</span>
                <span className="font-mono-tabular text-[#20D69A]">Trazado clínico realista</span>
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
          </div>

          {/* Didactic Medical Alerts & Commentary placed strictly BELOW sliders so screen never jumps */}
          {!blindMode && (
            <div className="p-3.5 sm:p-4 bg-[#101A18]">
              <EqualizerAlertPanel
                report={equalizerReport}
                onRestoreBaseline={restoreSimulatorBaseline}
                onResetToNormal={resetSimulatorToNormal}
                onResetSingleParam={(key) => resetSimulatorParam(key)}
                onApplyAlternative={(alt) => updateEcgParams(alt)}
              />
            </div>
          )}
        </aside>
        </div>
      )}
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
        valueText: 'text-[#7DD3FC]',
        fill: 'bg-[#38BDF8]/65',
        thumb: 'bg-[#38BDF8]',
        badge: 'bg-[#0EA5E9]/15 border-[#38BDF8]/45 text-[#7DD3FC]',
        badgeLabel: 'Mod.',
      };
    }
    return {
      valueText: 'text-[#EAF3EF]',
      fill: 'bg-[#20D69A]/55',
      thumb: 'bg-[#20D69A]',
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
      <div className="flex items-center justify-between gap-2 h-6 overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[#8FA89F] truncate">{label}</span>
          {accent.badgeLabel && (
            <span
              className={`px-1 border text-[9px] font-semibold uppercase tracking-wide shrink-0 leading-4 ${accent.badge}`}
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
              className="w-5 h-5 inline-flex items-center justify-center border border-[#263B35] bg-[#101A18] hover:border-[#20D69A] text-[#B8F3D9] rounded-sm shrink-0"
            >
              <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Track container intentionally has NO pointer/click value-jump handler:
          only dragging the circular thumb dot moves the parameter. */}
      <div className="relative h-8 flex items-center px-2.5">
        <div
          ref={trackRef}
          aria-hidden="true"
          className="relative w-full h-1.5 rounded-full bg-[#1C2E3C]"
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
              className={`w-5 h-5 rounded-full ${accent.thumb} border-2 border-[#101A18] flex items-center justify-center transition-transform ${
                isDragging
                  ? 'scale-125 shadow-[0_0_12px_rgba(0,240,104,0.65)]'
                  : 'shadow-[0_0_0_1px_rgba(0,240,104,0.45)] group-focus-visible:ring-2 group-focus-visible:ring-[#B8F3D9]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#071611]" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
