import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  FlaskConical,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { EcgMonitorCanvas } from '../components/canvas/EcgMonitorCanvas';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { ClinicalRhythmSelector } from '../components/ui/ClinicalRhythmSelector';
import {
  EqualizerAlertPanel,
  EqualizerStatusStrip,
} from '../components/ui/EqualizerAlertPanel';
import { getRhythmById } from '../data/rhythms';
import { analyzeEqualizerParameters } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { EcgParameters, RhythmId } from '../types/ecg';
import { SliderControl } from './SimulatorView';

interface LabViewProps {
  embedded?: boolean;
}

export const LabView: React.FC<LabViewProps> = ({ embedded = false }) => {
  const isMobile = useIsMobile(768);
  const labParamsA = useAppStore((s) => s.labParamsA);
  const labParamsB = useAppStore((s) => s.labParamsB);
  const labBaselineParamsA = useAppStore((s) => s.labBaselineParamsA);
  const labBaselineParamsB = useAppStore((s) => s.labBaselineParamsB);
  const labCompareEnabled = useAppStore((s) => s.labCompareEnabled);
  const labLead = useAppStore((s) => s.labLead);
  const presets = useAppStore((s) => s.persisted.labPresets);
  const audioBeepEnabled = useAppStore((s) => s.persisted.settings.audioBeepEnabled);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');

  const updateLabParamsA = useAppStore((s) => s.updateLabParamsA);
  const updateLabParamsB = useAppStore((s) => s.updateLabParamsB);
  const setLabRhythm = useAppStore((s) => s.setLabRhythm);
  const restoreLabBaseline = useAppStore((s) => s.restoreLabBaseline);
  const resetLabToNormal = useAppStore((s) => s.resetLabToNormal);
  const setLabCompareEnabled = useAppStore((s) => s.setLabCompareEnabled);
  const setLabLead = useAppStore((s) => s.setLabLead);
  const saveLabPreset = useAppStore((s) => s.saveLabPreset);
  const loadLabPreset = useAppStore((s) => s.loadLabPreset);
  const deleteLabPreset = useAppStore((s) => s.deleteLabPreset);

  const [running, setRunning] = useState(true);
  const [heightRulerActive, setHeightRulerActive] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetNotes, setPresetNotes] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [editingSignal, setEditingSignal] = useState<'A' | 'B'>('A');

  const activeParams = editingSignal === 'A' ? labParamsA : labParamsB;
  const activeBaseline = editingSignal === 'A' ? labBaselineParamsA : labBaselineParamsB;
  const updateActive = editingSignal === 'A' ? updateLabParamsA : updateLabParamsB;
  const activeReport = useMemo(
    () => analyzeEqualizerParameters(activeParams, activeBaseline),
    [activeParams, activeBaseline]
  );
  const resetSingleLabParam = (key: keyof EcgParameters) => {
    updateActive({ [key]: activeBaseline[key] } as Partial<EcgParameters>);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) {
      setSaveMessage('Ingresa un nombre descriptivo para guardar la configuración.');
      return;
    }
    await saveLabPreset(presetName, presetNotes);
    setPresetName('');
    setPresetNotes('');
    setSaveMessage('Configuración guardada en IndexedDB.');
    setTimeout(() => setSaveMessage(null), 3000);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
        <div className="px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {!embedded ? (
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#B8F3D9] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
                  Laboratorio de Experimentación ECG
                </h2>
                <p className="text-[11px] sm:text-xs text-[#8FA89F]">
                  Modifica intervalos, inyecta ectopias y compara dos señales superpuestas.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#8FA89F]">
              Modifica intervalos, inyecta ectopias y superpone Señal A + Señal B en tiempo real.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="min-h-[38px] px-3 py-1.5 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Pausar' : 'Reanudar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLabCompareEnabled(!labCompareEnabled)}
              className={`min-h-[38px] px-3 py-1.5 border text-xs font-medium transition-colors rounded-sm ${
                labCompareEnabled
                  ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              {labCompareEnabled ? 'Comparando A + B' : 'Comparar B'}
            </button>

            <button
              type="button"
              onClick={() => setHeightRulerActive((v) => !v)}
              className={`min-h-[38px] px-3 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-sm ${
                heightRulerActive
                  ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Regla altura</span>
            </button>

            <ClinicalLeadSelector
              value={labLead}
              accentColor="green"
              onChange={(lead) => {
                if (lead) setLabLead(lead);
              }}
            />
          </div>
        </div>

        <EcgMonitorCanvas
          params={labParamsA}
          secondaryParams={labCompareEnabled ? labParamsB : null}
          secondaryLabel={`Señal B (${getRhythmById(labParamsB.rhythmId).name})`}
          settings={{
            speedMmPerSec: 25,
            gainMmPerMv: 10,
            samplingRateHz: 500,
            activeLead: labLead,
            compareLead: null,
            viewMode: 'single',
            zoom: 1,
            showGrid: true,
            showCalibration: true,
            caliperActive: false,
            heightRulerActive,
            displayTheme,
          }}
          running={running}
          resetToken={0}
          sweepEffect={false}
          audioEnabled={audioBeepEnabled}
          height={isMobile ? 210 : 290}
        />

        <div className="px-3.5 sm:px-4 py-2 bg-[#101A18]">
          <EqualizerStatusStrip
            signalLabel={`Señal ${editingSignal}`}
            report={activeReport}
          />
        </div>
      </section>

      <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35] [overflow-anchor:none]">
        <section className="lg:col-span-7 divide-y divide-[#263B35]">
          <div className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#13201D]">
            <div className="grid grid-cols-2 sm:flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setEditingSignal('A')}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  editingSignal === 'A' ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                }`}
              >
                Señal A (Verde)
              </button>
              <button
                type="button"
                onClick={() => setEditingSignal('B')}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  editingSignal === 'B' ? 'bg-[#B8F3D9]/15 text-[#B8F3D9]' : 'text-[#8FA89F]'
                }`}
              >
                Señal B (Azul)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-end">
              <div className="w-full sm:w-64">
                <ClinicalRhythmSelector
                  label=""
                  compact
                  value={activeParams.rhythmId}
                  onChange={(rId: RhythmId) => setLabRhythm(editingSignal, rId)}
                />
              </div>
              <button
                type="button"
                onClick={() => restoreLabBaseline(editingSignal)}
                disabled={!activeReport.hasAlterations}
                title="Regresar parámetros de la señal activa a como estaban antes"
                className={`min-h-[36px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-sm transition-colors ${
                  activeReport.hasAlterations
                    ? 'border-[#20D69A]/70 bg-[#20D69A]/15 text-[#B8F3D9] hover:bg-[#20D69A]/25'
                    : 'border-[#263B35] bg-[#101A18] text-[#8FA89F]/60 cursor-default'
                }`}
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Como estaba</span>
              </button>
              <button
                type="button"
                onClick={() => resetLabToNormal(editingSignal)}
                disabled={activeReport.isNormalSinusBaseline}
                title="Volver señal activa a Ritmo Sinusal Normal"
                className={`min-h-[36px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 rounded-sm transition-colors ${
                  !activeReport.isNormalSinusBaseline
                    ? 'border-[#38BDF8]/55 bg-[#0EA5E9]/12 text-[#7DD3FC] hover:bg-[#0EA5E9]/22'
                    : 'border-[#263B35] bg-[#101A18] text-[#8FA89F]/60 cursor-default'
                }`}
              >
                <HeartPulse className="w-3 h-3" aria-hidden="true" />
                <span>Normalidad</span>
              </button>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <SliderControl
              label="Frecuencia (lpm)"
              value={activeParams.heartRate}
              baselineValue={activeBaseline.heartRate}
              status={activeReport.parameterStatus.heartRate}
              onReset={() => resetSingleLabParam('heartRate')}
              min={20}
              max={280}
              step={1}
              unit="lpm"
              onChange={(v) => updateActive({ heartRate: v })}
            />
            <SliderControl
              label="Amplitud QRS"
              value={activeParams.amplitudeMv}
              baselineValue={activeBaseline.amplitudeMv}
              status={activeReport.parameterStatus.amplitudeMv}
              onReset={() => resetSingleLabParam('amplitudeMv')}
              min={0.2}
              max={2.4}
              step={0.05}
              unit="mV"
              onChange={(v) => updateActive({ amplitudeMv: v })}
            />
            <SliderControl
              label="Intervalo PR"
              value={activeParams.prIntervalMs}
              baselineValue={activeBaseline.prIntervalMs}
              status={activeReport.parameterStatus.prIntervalMs}
              onReset={() => resetSingleLabParam('prIntervalMs')}
              min={60}
              max={380}
              step={5}
              unit="ms"
              onChange={(v) => updateActive({ prIntervalMs: v })}
            />
            <SliderControl
              label="Duración QRS"
              value={activeParams.qrsDurationMs}
              baselineValue={activeBaseline.qrsDurationMs}
              status={activeReport.parameterStatus.qrsDurationMs}
              onReset={() => resetSingleLabParam('qrsDurationMs')}
              min={40}
              max={240}
              step={2}
              unit="ms"
              onChange={(v) => updateActive({ qrsDurationMs: v })}
            />
            <SliderControl
              label="Intervalo QT"
              value={activeParams.qtIntervalMs}
              baselineValue={activeBaseline.qtIntervalMs}
              status={activeReport.parameterStatus.qtIntervalMs}
              onReset={() => resetSingleLabParam('qtIntervalMs')}
              min={220}
              max={640}
              step={5}
              unit="ms"
              onChange={(v) => updateActive({ qtIntervalMs: v })}
            />
            <SliderControl
              label="Desviación ST"
              value={activeParams.stDeviationMv}
              baselineValue={activeBaseline.stDeviationMv}
              status={activeReport.parameterStatus.stDeviationMv}
              onReset={() => resetSingleLabParam('stDeviationMv')}
              min={-0.5}
              max={0.7}
              step={0.02}
              unit="mV"
              onChange={(v) => updateActive({ stDeviationMv: v })}
            />
            <SliderControl
              label="Irregularidad R-R"
              value={activeParams.rrRegularity}
              baselineValue={activeBaseline.rrRegularity}
              status={activeReport.parameterStatus.rrRegularity}
              onReset={() => resetSingleLabParam('rrRegularity')}
              min={0}
              max={0.65}
              step={0.02}
              unit="idx"
              onChange={(v) => updateActive({ rrRegularity: v })}
            />
            <SliderControl
              label="Frecuencia ectópica"
              value={activeParams.ectopicRate}
              baselineValue={activeBaseline.ectopicRate}
              status={activeReport.parameterStatus.ectopicType}
              onReset={() => resetSingleLabParam('ectopicRate')}
              min={0}
              max={0.45}
              step={0.05}
              unit="prob"
              onChange={(v) => updateActive({ ectopicRate: v })}
            />
          </div>

          <div className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#13201D]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#8FA89F]">Eventos ectópicos:</span>
              {([
                { id: 'none', label: 'Ninguno' },
                { id: 'pvc', label: 'Inyectar EV (QRS ancho)' },
                { id: 'pac', label: 'Inyectar EA (Auricular)' },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    updateActive({
                      ectopicType: item.id,
                      ectopicRate: item.id === 'none' ? 0 : Math.max(0.2, activeParams.ectopicRate),
                    })
                  }
                  className={`min-h-[38px] px-3 py-1.5 border transition-colors rounded-sm ${
                    activeParams.ectopicType === item.id
                      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                      : 'bg-[#101A18] border-[#263B35] text-[#EAF3EF]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 sm:p-3.5 bg-[#101A18]">
            <EqualizerAlertPanel
              signalLabel={`Señal ${editingSignal}`}
              report={activeReport}
              onRestoreBaseline={() => restoreLabBaseline(editingSignal)}
              onResetToNormal={() => resetLabToNormal(editingSignal)}
              onResetSingleParam={resetSingleLabParam}
              onApplyAlternative={(alt) => updateActive(alt)}
            />
          </div>
        </section>

        <section className="lg:col-span-5 divide-y divide-[#263B35]">
          <div className="p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
              Guardar y recuperar configuraciones
            </h3>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label htmlFor="lab-preset-name" className="block text-xs text-[#8FA89F] mb-1">
                  Nombre de la simulación
                </label>
                <input
                  id="lab-preset-name"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Ej. EV frecuentes sobre bradicardia"
                  className="w-full min-h-[40px] bg-[#101A18] border border-[#263B35] px-3 py-2 text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="lab-preset-notes" className="block text-xs text-[#8FA89F] mb-1">
                  Notas docentes (opcional)
                </label>
                <input
                  id="lab-preset-notes"
                  type="text"
                  value={presetNotes}
                  onChange={(e) => setPresetNotes(e.target.value)}
                  placeholder="Observaciones sobre intervalos o morfología"
                  className="w-full min-h-[40px] bg-[#101A18] border border-[#263B35] px-3 py-2 text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] px-4 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors rounded-sm"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guardar configuración</span>
              </button>
              {saveMessage && (
                <div className="text-xs text-[#B8F3D9]">{saveMessage}</div>
              )}
            </form>
          </div>

          <div className="p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
              Configuraciones guardadas ({presets.length})
            </h4>
            {presets.length === 0 ? (
              <p className="text-xs text-[#8FA89F]">
                No hay simulaciones guardadas todavía. Guarda tus parámetros actuales para compararlos más tarde.
              </p>
            ) : (
              <div className="border border-[#263B35] divide-y divide-[#263B35] max-h-64 overflow-y-auto">
                {presets.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#101A18] px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#EAF3EF] leading-snug break-words">{p.name}</div>
                      <div className="text-[11px] font-mono-tabular text-[#8FA89F] leading-snug break-words">
                        {p.paramsA.heartRate} lpm · QRS {p.paramsA.qrsDurationMs} ms
                        {p.notes ? ` · ${p.notes}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadLabPreset(p)}
                        className="min-h-[34px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-[11px] text-[#20D69A] hover:border-[#20D69A] rounded-sm"
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLabPreset(p.id)}
                        aria-label={`Eliminar configuración ${p.name}`}
                        className="min-h-[34px] p-1.5 bg-[#1F322D] border border-[#263B35] text-[#8FA89F] hover:text-[#E34F55] rounded-sm"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
