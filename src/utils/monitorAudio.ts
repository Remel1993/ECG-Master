import { getQrsPeakTimesInRange } from '../engine/ecgMath';
import { EcgParameters } from '../types/ecg';

/**
 * Lightweight Web Audio API clinical monitor sound synthesizer.
 * Zero external assets; works 100% offline in browser/PWA.
 */

let sharedAudioCtx: AudioContext | null = null;
let unlockListenersAttached = false;

function getAudioConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function attachGlobalUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;

  const tryResume = () => {
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', tryResume, { passive: true });
  window.addEventListener('touchstart', tryResume, { passive: true });
  window.addEventListener('keydown', tryResume, { passive: true });
}

function ensureAudioContext(): AudioContext | null {
  const Ctx = getAudioConstructor();
  if (!Ctx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }

  attachGlobalUnlockListeners();

  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }

  return sharedAudioCtx;
}

function scheduleQrsTone(
  ctx: AudioContext,
  spo2 = 98,
  delaySec = 0,
  heartRate = 72
): void {
  if (ctx.state !== 'running') return;

  const clampedSpo2 = Math.max(60, Math.min(100, spo2));
  const freq = 520 + ((clampedSpo2 - 60) / 40) * 380; // 520 Hz .. 900 Hz

  const clampedHr = Math.max(30, Math.min(280, heartRate || 72));
  const rrSec = 60 / clampedHr;
  // Tight crisp 45 ms pulses on rapid tachycardias (>=200 bpm) up to 85 ms at normal rates
  const toneDur = Math.max(0.045, Math.min(0.085, rrSec * 0.22));
  const sustainEnd = Math.max(0.018, toneDur * 0.45);
  const harmonicEnd = Math.max(0.032, toneDur * 0.62);

  const startAt = ctx.currentTime + Math.max(0, delaySec);
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startAt);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, startAt);

  // Crisp, clearly audible hospital monitor pulse-oximeter tone
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(0.24, startAt + 0.004);
  gain.gain.setValueAtTime(0.22, startAt + sustainEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + toneDur);

  harmonicGain.gain.setValueAtTime(0.0001, startAt);
  harmonicGain.gain.linearRampToValueAtTime(0.035, startAt + 0.004);
  harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startAt + harmonicEnd);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  gain.connect(ctx.destination);
  harmonicGain.connect(ctx.destination);

  osc.start(startAt);
  harmonic.start(startAt);
  osc.stop(startAt + toneDur + 0.012);
  harmonic.stop(startAt + harmonicEnd + 0.012);
}

/**
 * Unlocks browser Web Audio inside a user gesture.
 * Pass playConfirmation=true when toggling audio ON so the user hears immediate confirmation.
 */
export function unlockMonitorAudio(playConfirmation = false): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'running') {
    if (playConfirmation) {
      scheduleQrsTone(ctx, 98);
    }
    return;
  }

  void ctx
    .resume()
    .then(() => {
      if (playConfirmation && ctx.state === 'running') {
        scheduleQrsTone(ctx, 98);
      }
    })
    .catch(() => {});
}

/**
 * Plays a short, crisp clinical QRS / SpO2 pulse-oximeter tone.
 * Normal SpO2 (98–100%) ~ 880 Hz; lower SpO2 drops pitch authentically.
 */
export function playQrsBeep(spo2 = 98, delaySec = 0, heartRate = 72): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'running') {
    scheduleQrsTone(ctx, spo2, delaySec, heartRate);
    return;
  }

  const requestedAt = performance.now();
  void ctx
    .resume()
    .then(() => {
      if (ctx.state === 'running' && performance.now() - requestedAt < 140) {
        scheduleQrsTone(ctx, spo2, delaySec, heartRate);
      }
    })
    .catch(() => {});
}

/**
 * Finds every exact conducted QRS peak within (prevT, nextT] using the analytical
 * electrophysiology engine and schedules Web Audio tones with sub-frame precision.
 * Eliminates T-wave double-beeps, threshold misses, and 60 Hz frame-quantization jitter
 * across rapid rhythms (up to 280+ bpm).
 */
export function processMonitorAudioSweep(
  prevT: number,
  nextT: number,
  lastBeepSimTime: number,
  params: EcgParameters,
  spo2 = 98
): number {
  if (nextT <= prevT) return lastBeepSimTime;

  const peaks = getQrsPeakTimesInRange(prevT, nextT, params);
  if (peaks.length === 0) return lastBeepSimTime;

  // Tiny 22 ms audio lookahead removes 60 fps visual-frame quantization jitter (~16.7 ms)
  // so rapid tachycardias sound metronome-exact while remaining perceptually locked to the R-wave.
  const lookaheadSec = 0.022;
  let latestPeak = lastBeepSimTime;

  for (const peakT of peaks) {
    const subFrameOffset = Math.max(0, lookaheadSec - (nextT - peakT));
    playQrsBeep(spo2, subFrameOffset, params.heartRate);
    latestPeak = peakT;
  }

  return latestPeak;
}

/**
 * Plays a brief low clinical alert chime when entering shock/pacing actions.
 */
export function playShockSound(isSynced = false): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isSynced ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(isSynced ? 620 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.19);
  };

  if (ctx.state === 'running') {
    fire();
  } else {
    void ctx.resume().then(fire).catch(() => {});
  }
}

let cachedShutterWavUrl: string | null = null;

function buildShutterWavDataUrl(): string | null {
  if (cachedShutterWavUrl) return cachedShutterWavUrl;
  if (typeof btoa === 'undefined') return null;
  try {
    const sampleRate = 22050;
    const durationSec = 0.14;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i += 1) view.setUint8(offset + i, s.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647) * 2 - 1;
    };

    for (let i = 0; i < numSamples; i += 1) {
      const t = i / sampleRate;
      let sample = 0;
      // Crisp shutter transient 0..24ms
      if (t < 0.024) {
        const env = Math.exp(-t / 0.0055);
        sample += rand() * env * 0.42 + Math.sin(2 * Math.PI * 1950 * t) * env * 0.25;
      }
      // Second soft clinical confirmation pip 36..125ms
      if (t >= 0.036 && t < 0.128) {
        const dt = t - 0.036;
        const attack = Math.min(1, dt / 0.004);
        const decay = Math.exp(-dt / 0.028);
        const freq = 1180 + Math.min(1, dt / 0.045) * 320;
        sample += Math.sin(2 * Math.PI * freq * dt) * attack * decay * 0.55;
      }
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    cachedShutterWavUrl = `data:audio/wav;base64,${btoa(binary)}`;
    return cachedShutterWavUrl;
  } catch {
    return null;
  }
}

function playShutterHtmlAudioFallback(): void {
  if (typeof Audio === 'undefined') return;
  const wavUrl = buildShutterWavDataUrl();
  if (!wavUrl) return;
  try {
    const audio = new Audio(wavUrl);
    audio.volume = 0.85;
    void audio.play().catch(() => {});
  } catch {
    // ignore
  }
}

/**
 * Plays a crisp, clearly audible clinical capture shutter + confirmation pip when exporting an ECG PNG.
 * Uses Web Audio with WebView-safe scheduling lead time and an offline PCM WAV Audio fallback for Android APK.
 */
export function playCaptureShutterSound(): void {
  if (typeof window === 'undefined') return;
  const ctx = ensureAudioContext();
  if (!ctx) {
    playShutterHtmlAudioFallback();
    return;
  }

  const schedule = () => {
    if (ctx.state !== 'running') {
      playShutterHtmlAudioFallback();
      return;
    }
    // Small 15ms lead avoids Android WebView clipping the first frame after resuming AudioContext
    const t = ctx.currentTime + 0.015;

    // 1. Crisp camera shutter micro-burst (filtered noise)
    const sampleCount = Math.floor(ctx.sampleRate * 0.026);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.exp(-i / (sampleCount * 0.28));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, t);
    filter.Q.setValueAtTime(1.2, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);

    // 2. Clean clinical confirmation chime (audible on phone speakers)
    const pip = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const pipGain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    pip.type = 'sine';
    pip.frequency.setValueAtTime(1180, t + 0.036);
    pip.frequency.exponentialRampToValueAtTime(1520, t + 0.092);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(2360, t + 0.036);
    harmonic.frequency.exponentialRampToValueAtTime(3040, t + 0.092);

    pipGain.gain.setValueAtTime(0.0001, t + 0.036);
    pipGain.gain.linearRampToValueAtTime(0.26, t + 0.042);
    pipGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);

    harmonicGain.gain.setValueAtTime(0.0001, t + 0.036);
    harmonicGain.gain.linearRampToValueAtTime(0.05, t + 0.042);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

    pip.connect(pipGain);
    harmonic.connect(harmonicGain);
    pipGain.connect(ctx.destination);
    harmonicGain.connect(ctx.destination);

    pip.start(t + 0.036);
    harmonic.start(t + 0.036);
    pip.stop(t + 0.135);
    harmonic.stop(t + 0.11);
  };

  if (ctx.state === 'running') {
    schedule();
  } else {
    void ctx
      .resume()
      .then(schedule)
      .catch(() => {
        playShutterHtmlAudioFallback();
      });
  }
}

