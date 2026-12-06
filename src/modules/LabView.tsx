import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpDown, CheckCircle2, FlaskConical, Pause, Play, Save, Trash2 } from 'lucide-react';
import { EcgMonitorCanvas } from '../components/canvas/EcgMonitorCanvas';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { ClinicalRhythmSelector } from '../components/ui/ClinicalRhythmSelector';
import { getRhythmById } from '../data/rhythms';
import { applyNoisePreset, validateEcgCoherence } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { NoisePreset, RhythmId } from '../types/ecg';
import { SliderControl } from './SimulatorView';

export const LabView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const labParamsA = useAppStore((s) => s.labParamsA);
  const labParamsB = useAppStore((s) => s.labParamsB);
  const labCompareEnabled = useAppStore((s) => s.labCompareEnabled);
  const labLead = useAppStore((s) => s.labLead);
  const presets = useAppStore((s) => s.persisted.labPresets);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);

  const updateLabParamsA = useAppStore((s) => s.updateLabParamsA);
  const updateLabParamsB = useAppStore((s) => s.updateLabParamsB);
  const setLabCompareEnabled = useAppStore((s) => s.setLabCompareEnabled);
  const setLabLead = useAppStore((s) => s.setLabLead);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);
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
  const updateActive = editingSignal === 'A' ? updateLabParamsA : updateLabParamsB;
  const coherenceA = useMemo(() => validateEcgCoherence(labParamsA), [labParamsA]);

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
      <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
        <div className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
                Laboratorio de Experimentación ECG
              </h2>
              <p className="text-[11px] sm:text-xs text-[#839BA8]">
                Modifica intervalos, inyecta ectopias y compara dos señales superpuestas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="min-h-[38px] px-3 py-1.5 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-medium text-[#E6EFF4] inline-flex items-center gap-1.5 rounded-sm"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Pausar' : 'Reanudar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLabCompareEnabled(!labCompareEnabled)}
              className={`min-h-[38px] px-3 py-1.5 border text-xs font-medium transition-colors rounded-sm ${
                labCompareEnabled
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#050A0E] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              {labCompareEnabled ? 'Comparando A + B' : 'Comparar B'}
            </button>

            <button
              type="button"
              onClick={() => setHeightRulerActive((v) => !v)}
              className={`min-h-[38px] px-3 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors rounded-sm ${
                heightRulerActive
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B]'
                  : 'bg-[#050A0E] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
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
          }}
          running={running}
          resetToken={0}
          sweepEffect={false}
          height={isMobile ? 210 : 290}
        />

        <div
          className={`px-3.5 sm:px-4 py-2.5 text-xs flex items-start gap-2 ${
            coherenceA.isPhysiological
              ? 'bg-[#00F068]/8 text-[#E6EFF4]'
              : 'bg-[#F59E0B]/12 text-[#F59E0B]'
          }`}
        >
          {coherenceA.isPhysiological ? (
            <CheckCircle2 className="w-4 h-4 text-[#00F068] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            <div className="font-semibold font-mono-tabular">
              {coherenceA.isPhysiological
                ? `Señal A coherente · QTc: ${coherenceA.qtcBazettMs} ms · R-R: ${coherenceA.rrIntervalMs} ms`
                : 'Experimentación matemática no fisiológica detectada en Señal A'}
            </div>
            {!coherenceA.isPhysiological &&
              coherenceA.warnings.map((w) => <div key={w}>{w}</div>)}
          </div>
        </div>
      </section>

      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <section className="lg:col-span-7 divide-y divide-[#192A37]">
          <div className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#070E14]">
            <div className="grid grid-cols-2 sm:flex items-center border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37] w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setEditingSignal('A')}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  editingSignal === 'A' ? 'bg-[#00F068]/15 text-[#00F068]' : 'text-[#839BA8]'
                }`}
              >
                Señal A (Verde)
              </button>
              <button
                type="button"
                onClick={() => setEditingSignal('B')}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  editingSignal === 'B' ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'text-[#839BA8]'
                }`}
              >
                Señal B (Azul)
              </button>
            </div>

            <div className="w-full sm:w-80">
              <ClinicalRhythmSelector
                label=""
                compact
                value={activeParams.rhythmId}
                onChange={(rId: RhythmId) => {
                  const def = getRhythmById(rId);
                  updateActive(applyNoisePreset(def.defaultParams, noisePreset));
                }}
              />
            </div>
          </div>

          <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <SliderControl
              label="Frecuencia (lpm)"
              value={activeParams.heartRate}
              min={20}
              max={280}
              step={1}
              unit="lpm"
              onChange={(v) => updateActive({ heartRate: v })}
            />
            <SliderControl
              label="Amplitud QRS"
              value={activeParams.amplitudeMv}
              min={0.2}
              max={2.4}
              step={0.05}
              unit="mV"
              onChange={(v) => updateActive({ amplitudeMv: v })}
            />
            <SliderControl
              label="Intervalo PR"
              value={activeParams.prIntervalMs}
              min={60}
              max={380}
              step={5}
              unit="ms"
              onChange={(v) => updateActive({ prIntervalMs: v })}
            />
            <SliderControl
              label="Duración QRS"
              value={activeParams.qrsDurationMs}
              min={40}
              max={240}
              step={2}
              unit="ms"
              onChange={(v) => updateActive({ qrsDurationMs: v })}
            />
            <SliderControl
              label="Intervalo QT"
              value={activeParams.qtIntervalMs}
              min={220}
              max={640}
              step={5}
              unit="ms"
              onChange={(v) => updateActive({ qtIntervalMs: v })}
            />
            <SliderControl
              label="Desviación ST"
              value={activeParams.stDeviationMv}
              min={-0.5}
              max={0.7}
              step={0.02}
              unit="mV"
              onChange={(v) => updateActive({ stDeviationMv: v })}
            />
            <SliderControl
              label="Irregularidad R-R"
              value={activeParams.rrRegularity}
              min={0}
              max={0.65}
              step={0.02}
              unit="idx"
              onChange={(v) => updateActive({ rrRegularity: v })}
            />
            <SliderControl
              label="Frecuencia ectópica"
              value={activeParams.ectopicRate}
              min={0}
              max={0.45}
              step={0.05}
              unit="prob"
              onChange={(v) => updateActive({ ectopicRate: v })}
            />
          </div>

          <div className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#070E14]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#839BA8]">Eventos ectópicos:</span>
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
                      ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                      : 'bg-[#050A0E] border-[#192A37] text-[#E6EFF4]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#839BA8]">Ruido:</span>
              <div className="flex items-center border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
                {([
                  { id: 'clean', label: 'Limpio' },
                  { id: 'hospital', label: 'Hospital' },
                  { id: 'intense', label: 'Intenso' },
                ] as { id: NoisePreset; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAppSettings({ noisePreset: opt.id })}
                    className={`min-h-[34px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      noisePreset === opt.id
                        ? 'bg-[#00F068]/15 text-[#00F068]'
                        : 'text-[#839BA8] hover:text-[#E6EFF4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 divide-y divide-[#192A37]">
          <div className="p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
              Guardar y recuperar configuraciones
            </h3>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label htmlFor="lab-preset-name" className="block text-xs text-[#839BA8] mb-1">
                  Nombre de la simulación
                </label>
                <input
                  id="lab-preset-name"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Ej. EV frecuentes sobre bradicardia"
                  className="w-full min-h-[40px] bg-[#050A0E] border border-[#192A37] px-3 py-2 text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>
              <div>
                <label htmlFor="lab-preset-notes" className="block text-xs text-[#839BA8] mb-1">
                  Notas docentes (opcional)
                </label>
                <input
                  id="lab-preset-notes"
                  type="text"
                  value={presetNotes}
                  onChange={(e) => setPresetNotes(e.target.value)}
                  placeholder="Observaciones sobre intervalos o morfología"
                  className="w-full min-h-[40px] bg-[#050A0E] border border-[#192A37] px-3 py-2 text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] px-4 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors rounded-sm"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guardar configuración</span>
              </button>
              {saveMessage && (
                <div className="text-xs text-[#38BDF8]">{saveMessage}</div>
              )}
            </form>
          </div>

          <div className="p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
              Configuraciones guardadas ({presets.length})
            </h4>
            {presets.length === 0 ? (
              <p className="text-xs text-[#839BA8]">
                No hay simulaciones guardadas todavía. Guarda tus parámetros actuales para compararlos más tarde.
              </p>
            ) : (
              <div className="border border-[#192A37] divide-y divide-[#192A37] max-h-64 overflow-y-auto">
                {presets.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#050A0E] px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#E6EFF4] leading-snug break-words">{p.name}</div>
                      <div className="text-[11px] font-mono-tabular text-[#839BA8] leading-snug break-words">
                        {p.paramsA.heartRate} lpm · QRS {p.paramsA.qrsDurationMs} ms
                        {p.notes ? ` · ${p.notes}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadLabPreset(p)}
                        className="min-h-[34px] px-2.5 py-1 bg-[#0F1B24] border border-[#192A37] text-[11px] text-[#00F068] hover:border-[#00F068] rounded-sm"
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLabPreset(p.id)}
                        aria-label={`Eliminar configuración ${p.name}`}
                        className="min-h-[34px] p-1.5 bg-[#0F1B24] border border-[#192A37] text-[#839BA8] hover:text-[#EF4444] rounded-sm"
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
