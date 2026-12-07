import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton';
import { useAppStore } from '../store/useAppStore';
import { DisplayTheme } from '../types/ecg';
import {
  AppUpdateCheckResult,
  CURRENT_APP_VERSION,
  CURRENT_BUILD_NUMBER,
  checkForAppUpdate,
  formatBytes,
  openUpdateDownloadUrl,
} from '../utils/appUpdater';
import { saveTextFile } from '../utils/ecgCanvasTheme';
import { playCaptureShutterSound, unlockMonitorAudio } from '../utils/monitorAudio';

export const SettingsView: React.FC = () => {
  const persisted = useAppStore((s) => s.persisted);
  const storageMode = useAppStore((s) => s.storageMode);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);
  const importBackupData = useAppStore((s) => s.importBackupData);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);

  const [name, setName] = useState(persisted.profile.name);
  const [role, setRole] = useState(persisted.profile.role);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<AppUpdateCheckResult | null>(null);

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const res = await checkForAppUpdate();
      setUpdateResult(res);
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMsg('El nombre no puede quedar vacío.');
      return;
    }
    await updateProfile({ name: name.trim(), role: role.trim() || 'Estudiante Clínico' });
    setStatusMsg('Perfil guardado correctamente.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleExportJson = async () => {
    const filename = `ecg-professional-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    const res = await saveTextFile(JSON.stringify(persisted, null, 2), filename, 'application/json');
    setStatusMsg(res.message);
    window.setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupData(text);
    setStatusMsg(res.ok ? 'Respaldo importado correctamente.' : res.error ?? 'Error al importar.');
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
      {/* Native PWA Installation */}
      <section className="p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#8FA89F]">
          Instalación como App Nativa
        </h2>
        <PWAInstallButton variant="card" />
      </section>

      {/* In-App APK Updates (GitHub Releases) */}
      <section className="p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#8FA89F]">
              Actualizaciones de la App (APK)
            </h2>
            <p className="text-[#8FA89F] mt-1">
              Versión instalada:{' '}
              <span className="font-mono-tabular text-[#EAF3EF] font-semibold">
                v{CURRENT_APP_VERSION}
              </span>
              {CURRENT_BUILD_NUMBER > 0 && (
                <span className="font-mono-tabular text-[#8FA89F]">
                  {' '}
                  (compilación #{CURRENT_BUILD_NUMBER})
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={() => void handleCheckUpdate()}
            className="min-h-[38px] px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] disabled:opacity-60 border border-[#263B35] hover:border-[#20D69A] text-[#EAF3EF] font-medium inline-flex items-center gap-2 rounded-sm"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#20D69A] ${checkingUpdate ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{checkingUpdate ? 'Buscando...' : 'Buscar actualización'}</span>
          </button>
        </div>

        {updateResult && (
          <div
            role="status"
            className={`border p-3.5 space-y-2.5 rounded-sm ${
              updateResult.status === 'update-available'
                ? 'border-[#20D69A]/50 bg-[#101A18]'
                : updateResult.status === 'up-to-date'
                ? 'border-[#263B35] bg-[#13201D]'
                : 'border-[#E5B85C]/40 bg-[#13201D]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-semibold text-[#EAF3EF]">
                {updateResult.status === 'up-to-date' && (
                  <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                )}
                <span>{updateResult.message}</span>
              </div>
              {updateResult.publishedAt && (
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                  {new Date(updateResult.publishedAt).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
            </div>

            {updateResult.status === 'update-available' && (
              <p className="text-[#8FA89F] leading-relaxed">
                {updateResult.isSignedRelease
                  ? 'Al descargar este APK firmado podrás instalarlo encima sin desinstalar y conservando todas tus puntuaciones.'
                  : 'APK en modo debug: si Android no te deja instalar encima, configura el keystore fijo en los Secrets de GitHub.'}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {updateResult.apkDownloadUrl && updateResult.status === 'update-available' && (
                <button
                  type="button"
                  onClick={() => void openUpdateDownloadUrl(updateResult.apkDownloadUrl!)}
                  className="min-h-[38px] px-4 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] text-[#071611] font-semibold inline-flex items-center gap-2 rounded-sm"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Descargar APK
                    {updateResult.apkSizeBytes ? ` (${formatBytes(updateResult.apkSizeBytes)})` : ''}
                  </span>
                </button>
              )}
              {updateResult.releasePageUrl && (
                <button
                  type="button"
                  onClick={() => void openUpdateDownloadUrl(updateResult.releasePageUrl!)}
                  className="min-h-[38px] px-3 py-2 border border-[#263B35] bg-[#192824] hover:border-[#B8F3D9] text-[#B8F3D9] font-medium inline-flex items-center gap-1.5 rounded-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ver en GitHub Releases</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* User Profile */}
      <section className="p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#8FA89F]">
          Perfil del usuario
        </h2>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label htmlFor="profile-name" className="block text-[#8FA89F] mb-1">
              Nombre completo o alias
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#101A18] border border-[#263B35] px-3 py-2 text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-role" className="block text-[#8FA89F] mb-1">
              Rol / Área formativa
            </label>
            <input
              id="profile-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-[#101A18] border border-[#263B35] px-3 py-2 text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] font-semibold inline-flex items-center gap-1.5 rounded-sm"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Guardar perfil</span>
            </button>
            {statusMsg && <span className="text-[#B8F3D9]">{statusMsg}</span>}
          </div>
        </form>
      </section>

      {/* Default Simulator Calibration */}
      <section className="p-5 space-y-4 text-xs">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[#8FA89F]">
          Preferencias del Monitor ECG
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <span className="text-[#8FA89F] block">Velocidad predeterminada</span>
            <div className="grid grid-cols-2 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([25, 50] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => updateAppSettings({ defaultSpeed: spd })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultSpeed === spd
                      ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {spd} mm/s
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#8FA89F] block">Ganancia predeterminada</span>
            <div className="grid grid-cols-3 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([5, 10, 20] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateAppSettings({ defaultGain: g })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultGain === g
                      ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {g} mm/mV
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#8FA89F] block">Frecuencia de muestreo</span>
            <div className="grid grid-cols-3 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([500, 750, 1000] as const).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => updateAppSettings({ defaultSamplingHz: hz })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultSamplingHz === hz
                      ? 'bg-[#B8F3D9]/15 text-[#B8F3D9] font-semibold'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {hz} Hz
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#8FA89F] block">Estilo visual del trazado</span>
            <div className="grid grid-cols-2 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([
                { id: 'monitor', label: 'Monitor OLED' },
                { id: 'paper', label: 'Papel ECG' },
              ] as { id: DisplayTheme; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppSettings({ displayTheme: opt.id })}
                  className={`py-2 px-2 font-mono-tabular transition-colors ${
                    (persisted.settings.displayTheme ?? 'monitor') === opt.id
                      ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#8FA89F] block">Tema de la aplicación</span>
            <div className="grid grid-cols-2 border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
              {([
                { id: 'dark', label: 'Modo Oscuro' },
                { id: 'light', label: 'Modo Luz' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updateAppSettings({ uiTheme: opt.id })}
                  className={`py-2 px-2 transition-colors ${
                    (persisted.settings.uiTheme ?? 'dark') === opt.id
                      ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2">
          <label className="inline-flex items-center gap-2 text-[#EAF3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.showGridByDefault}
              onChange={(e) => updateAppSettings({ showGridByDefault: e.target.checked })}
              className="accent-[#20D69A]"
            />
            <span>Mostrar cuadrícula milimétrica por defecto</span>
          </label>

          <label className="inline-flex items-center gap-2 text-[#EAF3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.sweepEffect}
              onChange={(e) => updateAppSettings({ sweepEffect: e.target.checked })}
              className="accent-[#20D69A]"
            />
            <span>Modo barrido hospitalario en monitor en vivo</span>
          </label>

          <label className="inline-flex items-center gap-2 text-[#EAF3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.audioBeepEnabled}
              onChange={(e) => {
                if (e.target.checked) {
                  unlockMonitorAudio(true);
                }
                void updateAppSettings({ audioBeepEnabled: e.target.checked });
              }}
              className="accent-[#20D69A]"
            />
            <span>Audio QRS sincronizado (tono SpO₂ del monitor)</span>
          </label>

          <label className="inline-flex items-center gap-2 text-[#EAF3EF] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.uiSoundEnabled ?? true}
              onChange={(e) => {
                const next = e.target.checked;
                void updateAppSettings({ uiSoundEnabled: next });
                if (next) {
                  playCaptureShutterSound();
                }
              }}
              className="accent-[#20D69A]"
            />
            <span>Sonido clínico al capturar imagen del ECG</span>
          </label>
        </div>
      </section>

      {/* Persistence & Local vs External Sync Info */}
      <section className="p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#B8F3D9]" aria-hidden="true" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#8FA89F]">
            Almacenamiento y Sincronización
          </h3>
        </div>
        <p className="text-[#8FA89F] leading-relaxed">
          Modo activo:{' '}
          <strong className="text-[#20D69A]">
            {storageMode === 'indexeddb' ? 'Modo Local Persistente (IndexedDB)' : 'Modo Local'}
          </strong>
          . Tu progreso de Academia, estadísticas de ritmos, historial de evaluaciones y configuraciones del Laboratorio se guardan localmente en este dispositivo. No hay un servidor externo Supabase/PostgreSQL configurado en esta sesión, por lo que puedes exportar e importar tus datos en JSON cuando cambies de dispositivo.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-[#EAF3EF] font-medium inline-flex items-center gap-1.5 rounded-sm"
          >
            <Download className="w-3.5 h-3.5 text-[#B8F3D9]" aria-hidden="true" />
            <span>Exportar respaldo JSON</span>
          </button>

          <label className="px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-[#EAF3EF] font-medium inline-flex items-center gap-1.5 cursor-pointer rounded-sm">
            <Upload className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
            <span>Importar respaldo JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 bg-[#E34F55]/12 border border-[#E34F55]/40 text-[#E34F55] font-medium inline-flex items-center gap-1.5 rounded-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restablecer progreso</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetAllProgress();
                  setConfirmReset(false);
                  setStatusMsg('Progreso local restablecido.');
                }}
                className="px-3 py-2 bg-[#E34F55] text-white font-semibold rounded-sm"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 bg-[#1F322D] border border-[#263B35] text-[#EAF3EF] rounded-sm"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
