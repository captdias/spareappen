export function isIosSafariNotStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !isStandalone;
}

function encodeMonoWavDataUrl(
  samples: Float32Array,
  sampleRate: number
): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

let cachedChimeWavUrl: string | null = null;
let cachedSilentWavUrl: string | null = null;

function getSilentWavDataUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  const silentSamples = new Float32Array(512);
  cachedSilentWavUrl = encodeMonoWavDataUrl(silentSamples, 22050);
  return cachedSilentWavUrl;
}

function getChimeWavDataUrl(): string {
  if (cachedChimeWavUrl) return cachedChimeWavUrl;

  const sampleRate = 22050;
  const durationSec = 0.48;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);

  const addTone = (
    freq: number,
    startSec: number,
    noteDurationSec: number,
    peakGain: number
  ) => {
    const startIdx = Math.floor(startSec * sampleRate);
    const lenIdx = Math.floor(noteDurationSec * sampleRate);
    const attackSec = 0.008;

    for (let i = 0; i < lenIdx && startIdx + i < totalSamples; i += 1) {
      const t = i / sampleRate;
      const envAttack = Math.min(1, t / attackSec);
      const envDecay = Math.exp((-4.5 * t) / noteDurationSec);
      const envelope = envAttack * envDecay;
      const fundamental = Math.sin(2 * Math.PI * freq * t);
      const harmonic = 0.25 * Math.sin(2 * Math.PI * freq * 2 * t);
      samples[startIdx + i] += peakGain * envelope * (fundamental + harmonic);
    }
  };

  // Crisp two-tone notification chime (A5 -> D6)
  addTone(880, 0, 0.22, 0.55);
  addTone(1174.66, 0.11, 0.36, 0.6);

  cachedChimeWavUrl = encodeMonoWavDataUrl(samples, sampleRate);
  return cachedChimeWavUrl;
}

let sharedAudioCtx: AudioContext | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let audioElUnlocked = false;
let unlockListenersInstalled = false;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  sharedAudioCtx = new AudioCtx();
  return sharedAudioCtx;
}

export function unlockNotificationAudio(): void {
  if (typeof window === 'undefined') return;

  try {
    const ctx = getOrCreateAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    }
  } catch {
    // Ignore Web Audio unlock errors
  }

  try {
    if (!sharedAudioEl) {
      sharedAudioEl = new Audio();
      sharedAudioEl.preload = 'auto';
      sharedAudioEl.setAttribute('playsinline', 'true');
    }
    if (!audioElUnlocked) {
      sharedAudioEl.src = getSilentWavDataUrl();
      sharedAudioEl.volume = 1;
      const playPromise = sharedAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        void playPromise
          .then(() => {
            audioElUnlocked = true;
          })
          .catch(() => {});
      } else {
        audioElUnlocked = true;
      }
    }
  } catch {
    // Ignore HTMLAudioElement unlock errors
  }
}

export function installAudioUnlockListeners(): () => void {
  if (typeof window === 'undefined' || unlockListenersInstalled) {
    return () => {};
  }
  unlockListenersInstalled = true;

  const handleFirstGesture = () => {
    unlockNotificationAudio();
    if (audioElUnlocked) {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      unlockListenersInstalled = false;
    }
  };

  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('touchstart', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });

  return () => {
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('touchstart', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
    unlockListenersInstalled = false;
  };
}

async function playWebAudioFallback(): Promise<boolean> {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') return false;

    const now = ctx.currentTime + 0.01;
    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.32, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playNote(880, 0, 0.16);
    playNote(1174.66, 0.11, 0.28);
    return true;
  } catch {
    return false;
  }
}

export async function playNotificationChime(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // Keep Web Audio context unlocked synchronously in case HTMLAudioElement falls back
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore
  }

  // Prefer HTMLAudioElement with WAV data URI: works even when iPhone side mute switch is ON
  try {
    if (!sharedAudioEl) {
      sharedAudioEl = new Audio();
      sharedAudioEl.preload = 'auto';
      sharedAudioEl.setAttribute('playsinline', 'true');
    }
    sharedAudioEl.pause();
    sharedAudioEl.src = getChimeWavDataUrl();
    sharedAudioEl.currentTime = 0;
    sharedAudioEl.volume = 1;
    await sharedAudioEl.play();
    audioElUnlocked = true;
    return true;
  } catch {
    // Fallback to unlocked Web Audio context
    return playWebAudioFallback();
  }
}

export async function showSystemNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (window.Notification.permission !== 'granted') {
    return false;
  }

  const iconUrl = `${import.meta.env.BASE_URL}pwa-192x192.png`;
  const options: NotificationOptions = {
    body,
    icon: iconUrl,
    badge: iconUrl,
    tag: tag || `mobilmalet-${Date.now()}`,
    silent: false,
  };

  // Prefer ServiceWorkerRegistration.showNotification (required on iOS PWA & Android Chrome)
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          ...options,
          vibrate: [180, 70, 180],
        } as NotificationOptions);
        return true;
      }
    } catch {
      // Fallback to Window Notification constructor below
    }
  }

  try {
    new window.Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
