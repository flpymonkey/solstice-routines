/**
 * Solstice Audio Engine
 * ---------------------
 * Cross-platform acoustic SFX & ambient soundscape engine for Expo (iOS, Android, Web).
 *
 * - Web (`Platform.OS === 'web'`): 100% zero-network, zero-latency pure Web Audio API
 *   acoustic synthesizer with procedural warm wooden-room reverb, gentle soft-limiter,
 *   six organic acoustic instruments, and continuous lush breathing ambient soundscapes
 *   with smooth 1.2s GainNode fades. Never issues `fetch()` requests for `.wav` URLs.
 * - Native (`Platform.OS !== 'web'`): Uses `expo-av` with bundled `assets/sounds/*.wav`
 *   assets, safe audio-mode setup, smooth ambient volume fades, and full error isolation.
 */

import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type SfxName =
  | 'tap_wood'
  | 'habit_complete'
  | 'ritual_start'
  | 'step_transition'
  | 'ritual_complete'
  | 'gentle_undo';

export type AmbientPeriod = 'morning' | 'afternoon' | 'evening';

export interface SoundEngineState {
  sfxEnabled: boolean;
  ambientActive: boolean;
  ambientPeriod: AmbientPeriod;
  ambientVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  isAmbientPlaying: boolean;
  isUnlocked: boolean;
}

export interface PlaySfxOptions {
  forcePreview?: boolean;
}

export type SoundStateListener = (state: SoundEngineState) => void;

export const SFX_ORDER: readonly SfxName[] = [
  'tap_wood',
  'habit_complete',
  'ritual_start',
  'step_transition',
  'ritual_complete',
  'gentle_undo',
] as const;

export const AMBIENT_PERIODS: readonly AmbientPeriod[] = [
  'morning',
  'afternoon',
  'evening',
] as const;

// ---------------------------------------------------------------------------
// Native-only asset & expo-av resolvers (never invoked on Web)
// ---------------------------------------------------------------------------

type NativeAssetModule = number | { uri?: string };

interface ExpoAVSoundLike {
  playAsync(): Promise<unknown>;
  replayAsync(): Promise<unknown>;
  pauseAsync(): Promise<unknown>;
  stopAsync(): Promise<unknown>;
  unloadAsync(): Promise<unknown>;
  setVolumeAsync(volume: number): Promise<unknown>;
  setIsLoopingAsync(isLooping: boolean): Promise<unknown>;
  setPositionAsync(positionMillis: number): Promise<unknown>;
}

interface ExpoAVAudioModule {
  setAudioModeAsync?: (mode: Record<string, unknown>) => Promise<void>;
  Sound?: {
    createAsync: (
      source: NativeAssetModule,
      initialStatus?: Record<string, unknown>,
    ) => Promise<{ sound: ExpoAVSoundLike }>;
  };
}

let cachedExpoAudio: ExpoAVAudioModule | null | undefined;
let cachedNativeSfxAssets: Record<SfxName, NativeAssetModule> | null = null;
let cachedNativeAmbientAssets: Record<AmbientPeriod, NativeAssetModule> | null = null;

function getExpoAudio(): ExpoAVAudioModule | null {
  if (Platform.OS === 'web') return null;
  if (cachedExpoAudio !== undefined) return cachedExpoAudio;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('expo-av');
    cachedExpoAudio = (mod?.Audio as ExpoAVAudioModule) ?? null;
  } catch {
    cachedExpoAudio = null;
  }
  return cachedExpoAudio;
}

function getNativeSfxAsset(name: SfxName): NativeAssetModule | null {
  if (Platform.OS === 'web') return null;
  if (!cachedNativeSfxAssets) {
    try {
      // Lazy-resolved exclusively on native platforms so Web never touches .wav asset URLs.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const tapWood = require('../../assets/sounds/tap_wood.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const habitComplete = require('../../assets/sounds/habit_complete.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ritualStart = require('../../assets/sounds/ritual_start.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const stepTransition = require('../../assets/sounds/step_transition.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ritualComplete = require('../../assets/sounds/ritual_complete.wav');
      cachedNativeSfxAssets = {
        tap_wood: tapWood,
        habit_complete: habitComplete,
        ritual_start: ritualStart,
        step_transition: stepTransition,
        ritual_complete: ritualComplete,
        gentle_undo: tapWood,
      };
    } catch {
      return null;
    }
  }
  return cachedNativeSfxAssets[name] ?? null;
}

function getNativeAmbientAsset(period: AmbientPeriod): NativeAssetModule | null {
  if (Platform.OS === 'web') return null;
  if (!cachedNativeAmbientAssets) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const morning = require('../../assets/sounds/ambient_morning.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const afternoon = require('../../assets/sounds/ambient_afternoon.wav');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const evening = require('../../assets/sounds/ambient_evening.wav');
      cachedNativeAmbientAssets = {
        morning,
        afternoon,
        evening,
      };
    } catch {
      return null;
    }
  }
  return cachedNativeAmbientAssets[period] ?? null;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

// ---------------------------------------------------------------------------
// Web Audio API handles & deterministic acoustic buffers
// ---------------------------------------------------------------------------

interface WebAmbientSession {
  period: AmbientPeriod;
  masterGain: GainNode;
  stop: (fadeSeconds?: number) => void;
}

interface WebAudioMasterBus {
  limiter: DynamicsCompressorNode;
  reverbInput: GainNode;
}

function getWebAudioContextCtor(): (new () => AudioContext) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function anchorGainForRamp(gain: AudioParam, now: number): number {
  const currentGain = Math.max(0.0001, gain.value);
  if (
    typeof (gain as { cancelAndHoldAtTime?: (t: number) => void }).cancelAndHoldAtTime ===
    'function'
  ) {
    (gain as { cancelAndHoldAtTime: (t: number) => void }).cancelAndHoldAtTime(now);
  } else {
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(currentGain, now);
  }
  return currentGain;
}

const AMBIENT_FADE_SECONDS = 1.2;

// ---------------------------------------------------------------------------
// SolsticeSoundEngine Singleton
// ---------------------------------------------------------------------------

class SolsticeSoundEngine {
  private sfxEnabled = true;
  private ambientActive = false;
  private ambientPeriod: AmbientPeriod = 'morning';
  private ambientVolume = 0.45;
  private sfxVolume = 0.8;
  private masterMuted = false;
  private isUnlocked = Platform.OS !== 'web';

  private listeners = new Set<SoundStateListener>();

  // Web Audio state (100% procedural, zero network calls)
  private audioCtx: AudioContext | null = null;
  private webMasterBus: WebAudioMasterBus | null = null;
  private webPinkNoiseBuffer: AudioBuffer | null = null;
  private webBrownNoiseBuffer: AudioBuffer | null = null;
  private webMalletBuffer: AudioBuffer | null = null;
  private webAmbient: WebAmbientSession | null = null;
  private gestureListenerAttached = false;

  // Native expo-av state
  private nativeAudioConfigured = false;
  private nativeSfxCache = new Map<SfxName, ExpoAVSoundLike>();
  private nativeSfxPending = new Map<SfxName, Promise<ExpoAVSoundLike | null>>();
  private nativeAmbientSound: ExpoAVSoundLike | null = null;
  private nativeAmbientPeriod: AmbientPeriod | null = null;
  private nativeFadeToken = 0;

  // Preview timers
  private previewTimers: Array<ReturnType<typeof setTimeout>> = [];

  constructor() {
    this.attachWebUnlockListeners();
  }

  // -------------------------------------------------------------------------
  // State & subscriptions
  // -------------------------------------------------------------------------

  public getState(): SoundEngineState {
    const effectivelyMuted = this.masterMuted || (!this.sfxEnabled && !this.ambientActive);
    return {
      sfxEnabled: this.sfxEnabled && !this.masterMuted,
      ambientActive: this.ambientActive && !this.masterMuted,
      ambientPeriod: this.ambientPeriod,
      ambientVolume: this.ambientVolume,
      sfxVolume: this.sfxVolume,
      isMuted: effectivelyMuted,
      isAmbientPlaying: this.ambientActive && !this.masterMuted,
      isUnlocked: this.isUnlocked,
    };
  }

  public subscribe(listener: SoundStateListener): () => void {
    this.listeners.add(listener);
    try {
      listener(this.getState());
    } catch {
      // Never propagate subscriber errors into the audio engine
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch {
        // Isolate subscriber failures
      }
    });
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  public async unlock(): Promise<boolean> {
    if (Platform.OS !== 'web') {
      await this.ensureNativeAudioMode();
      this.isUnlocked = true;
      return true;
    }

    const ctx = this.ensureWebContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const unlockedNow = ctx.state === 'running';
      if (unlockedNow !== this.isUnlocked) {
        this.isUnlocked = unlockedNow;
        this.emit();
      }
      // If ambient was requested before user gesture unlocked AudioContext, gently fade it in now.
      if (unlockedNow && this.ambientActive && !this.masterMuted && !this.webAmbient) {
        void this.startWebAmbient(this.ambientPeriod);
      }
      return unlockedNow;
    } catch {
      return false;
    }
  }

  public async playSfx(name: SfxName, options?: PlaySfxOptions): Promise<void> {
    if (!options?.forcePreview && (this.masterMuted || !this.sfxEnabled)) return;

    if (Platform.OS === 'web') {
      await this.playWebSfx(name);
      return;
    }
    await this.playNativeSfx(name);
  }

  public async setAmbient(period: AmbientPeriod, active: boolean): Promise<void> {
    const periodChanged = this.ambientPeriod !== period;
    const activeChanged = this.ambientActive !== active;

    this.ambientPeriod = period;
    this.ambientActive = active;

    if (active && this.masterMuted) {
      this.masterMuted = false;
    }

    if (periodChanged || activeChanged) {
      this.emit();
    }

    if (!active || this.masterMuted) {
      await this.stopAmbientInternal();
      return;
    }

    if (Platform.OS === 'web') {
      await this.startWebAmbient(period);
    } else {
      await this.startNativeAmbient(period);
    }
  }

  public async setAmbientPeriod(period: AmbientPeriod): Promise<void> {
    await this.setAmbient(period, this.ambientActive);
  }

  public async toggleAmbient(period?: AmbientPeriod): Promise<boolean> {
    const targetPeriod = period ?? this.ambientPeriod;
    const nextActive = period && period !== this.ambientPeriod ? true : !this.ambientActive;
    await this.setAmbient(targetPeriod, nextActive);
    return this.getState().ambientActive;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = Boolean(enabled);
    if (this.sfxEnabled && this.masterMuted) {
      this.masterMuted = false;
    }
    this.emit();
  }

  public toggleSfx(): boolean {
    this.setSfxEnabled(!this.sfxEnabled);
    return this.getState().sfxEnabled;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = clamp01(volume);
    this.emit();
  }

  public setAmbientVolume(volume: number): void {
    this.ambientVolume = clamp01(volume);
    this.applyAmbientVolume();
    this.emit();
  }

  public async setMuted(muted: boolean): Promise<void> {
    this.masterMuted = Boolean(muted);
    this.emit();

    if (this.masterMuted) {
      await this.stopAmbientInternal();
    } else if (this.ambientActive) {
      if (Platform.OS === 'web') {
        await this.startWebAmbient(this.ambientPeriod);
      } else {
        await this.startNativeAmbient(this.ambientPeriod);
      }
    }
  }

  public async toggleMute(): Promise<boolean> {
    await this.setMuted(!this.masterMuted);
    return this.getState().isMuted;
  }

  public isMuted(): boolean {
    return this.getState().isMuted;
  }

  public isAmbientPlaying(): boolean {
    return this.getState().isAmbientPlaying;
  }

  public async previewAll(): Promise<void> {
    this.clearPreviewTimers();

    const schedule: Array<{ name: SfxName; delayMs: number }> = [
      { name: 'tap_wood', delayMs: 0 },
      { name: 'gentle_undo', delayMs: 420 },
      { name: 'habit_complete', delayMs: 1100 },
      { name: 'step_transition', delayMs: 2050 },
      { name: 'ritual_start', delayMs: 2950 },
      { name: 'ritual_complete', delayMs: 4650 },
    ];

    return new Promise<void>((resolve) => {
      schedule.forEach(({ name, delayMs }) => {
        const timer = setTimeout(() => {
          void this.playSfx(name, { forcePreview: true });
        }, delayMs);
        this.previewTimers.push(timer);
      });
      const finishTimer = setTimeout(() => {
        this.clearPreviewTimers();
        resolve();
      }, 6900);
      this.previewTimers.push(finishTimer);
    });
  }

  public async stopAll(): Promise<void> {
    this.clearPreviewTimers();
    this.ambientActive = false;
    this.emit();
    await this.stopAmbientInternal();

    if (Platform.OS !== 'web') {
      const stopOps: Array<Promise<unknown>> = [];
      this.nativeSfxCache.forEach((sound) => {
        stopOps.push(sound.stopAsync().catch(() => undefined));
      });
      await Promise.all(stopOps);
    }
  }

  // -------------------------------------------------------------------------
  // Web Audio API implementation (100% procedural, zero network requests)
  // -------------------------------------------------------------------------

  private attachWebUnlockListeners(): void {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || this.gestureListenerAttached) {
      return;
    }
    this.gestureListenerAttached = true;

    const unlockEvents = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'] as const;

    const onGesture = () => {
      void this.unlock().then((unlocked) => {
        if (unlocked && typeof window !== 'undefined') {
          unlockEvents.forEach((evt) => {
            window.removeEventListener(evt, onGesture);
          });
        }
      });
    };

    try {
      unlockEvents.forEach((evt) => {
        window.addEventListener(evt, onGesture, { passive: true });
      });
    } catch {
      // Non-standard DOM environment
    }
  }

  private ensureWebContext(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;
    const Ctor = getWebAudioContextCtor();
    if (!Ctor) return null;
    try {
      this.audioCtx = new Ctor();
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  /**
   * Builds a shared soft-limiter + warm wooden-room stereo ConvolverNode once per AudioContext.
   */
  private ensureWebMasterBus(ctx: AudioContext): WebAudioMasterBus {
    if (this.webMasterBus) return this.webMasterBus;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-7, ctx.currentTime);
    limiter.knee.setValueAtTime(18, ctx.currentTime);
    limiter.ratio.setValueAtTime(3.2, ctx.currentTime);
    limiter.attack.setValueAtTime(0.006, ctx.currentTime);
    limiter.release.setValueAtTime(0.18, ctx.currentTime);
    limiter.connect(ctx.destination);

    const reverbInput = ctx.createGain();
    reverbInput.gain.setValueAtTime(1.0, ctx.currentTime);

    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createWarmRoomIR(ctx);

      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.setValueAtTime(2900, ctx.currentTime);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.42, ctx.currentTime);

      reverbInput.connect(convolver);
      convolver.connect(reverbTone);
      reverbTone.connect(reverbReturn);
      reverbReturn.connect(limiter);
    } catch {
      // Fallback if ConvolverNode is unavailable: route silently with zero errors
      const fallbackGain = ctx.createGain();
      fallbackGain.gain.setValueAtTime(0.0, ctx.currentTime);
      reverbInput.connect(fallbackGain);
      fallbackGain.connect(limiter);
    }

    this.webMasterBus = { limiter, reverbInput };
    return this.webMasterBus;
  }

  /**
   * Generates a silky 1.35s stereo warm cedar/plaster acoustic room impulse response.
   */
  private createWarmRoomIR(ctx: AudioContext): AudioBuffer {
    const duration = 1.35;
    const length = Math.floor(ctx.sampleRate * duration);
    const ir = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let seed = ch === 0 ? 482711 : 918273;
      let lp = 0;
      const preDelaySamples = Math.floor(ctx.sampleRate * 0.011);

      for (let i = 0; i < length; i++) {
        if (i < preDelaySamples) {
          data[i] = 0;
          continue;
        }
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        // Progressive warm damping as the room tail decays
        const t = (i - preDelaySamples) / (length - preDelaySamples);
        const alpha = 0.28 * (1 - 0.65 * t);
        lp += alpha * (white - lp);
        const attack = Math.min(1, (i - preDelaySamples) / (ctx.sampleRate * 0.025));
        const decay = Math.pow(1 - t, 2.8) * Math.exp(-t * 2.1);
        data[i] = lp * attack * decay * 0.72;
      }
    }
    return ir;
  }

  private getWebPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.webPinkNoiseBuffer && this.webPinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.webPinkNoiseBuffer;
    }
    const loopLength = Math.floor(ctx.sampleRate * 4.0);
    const xf = Math.floor(ctx.sampleRate * 0.55);
    const totalLength = loopLength + xf;
    const buffer = ctx.createBuffer(2, loopLength, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(totalLength);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      let seed = ch === 0 ? 133791 : 774219;

      for (let i = 0; i < totalLength; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
        b6 = white * 0.115926;
      }

      // Equal-power cosine crossfade of tail [loopLength, loopLength + xf) into [0, xf),
      // then copy only [0, loopLength) so the loop seam is mathematically continuous with zero tail replay.
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < xf; i++) {
        const theta = (Math.PI * 0.5 * i) / xf;
        data[i] = raw[i] * Math.sin(theta) + raw[loopLength + i] * Math.cos(theta);
      }
      data.set(raw.subarray(xf, loopLength), xf);
    }

    this.webPinkNoiseBuffer = buffer;
    return buffer;
  }

  private getWebBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.webBrownNoiseBuffer && this.webBrownNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.webBrownNoiseBuffer;
    }
    const loopLength = Math.floor(ctx.sampleRate * 4.0);
    const xf = Math.floor(ctx.sampleRate * 0.55);
    const totalLength = loopLength + xf;
    const buffer = ctx.createBuffer(2, loopLength, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(totalLength);
      let acc = 0;
      let seed = ch === 0 ? 551923 : 982341;

      for (let i = 0; i < totalLength; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        acc = (acc + 0.042 * white) * 0.991;
        raw[i] = acc * 1.9;
      }

      // Crossfade extended tail into head and emit trimmed loopLength buffer for seamless looping.
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < xf; i++) {
        const theta = (Math.PI * 0.5 * i) / xf;
        data[i] = raw[i] * Math.sin(theta) + raw[loopLength + i] * Math.cos(theta);
      }
      data.set(raw.subarray(xf, loopLength), xf);
    }

    this.webBrownNoiseBuffer = buffer;
    return buffer;
  }

  private getWebMalletBuffer(ctx: AudioContext): AudioBuffer {
    if (this.webMalletBuffer && this.webMalletBuffer.sampleRate === ctx.sampleRate) {
      return this.webMalletBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.04);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 246813;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const t = i / ctx.sampleRate;
      const env = (1 - Math.exp(-t / 0.0012)) * Math.exp(-t / 0.0055);
      data[i] = white * env;
    }
    this.webMalletBuffer = buffer;
    return buffer;
  }

  private async playWebSfx(name: SfxName): Promise<void> {
    const ctx = this.ensureWebContext();
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state !== 'running') {
        // Browser hasn't unlocked audio via user gesture yet — fail silently with zero console noise.
        return;
      }
      if (!this.isUnlocked) {
        this.isUnlocked = true;
        this.emit();
      }

      this.synthWebSfx(ctx, name, this.sfxVolume);
    } catch {
      // Never throw audio errors into UI handlers
    }
  }

  /**
   * Museum-grade pure Web Audio API acoustic synthesizer for all 6 Solstice SFX.
   */
  private synthWebSfx(ctx: AudioContext, name: SfxName, volume: number): void {
    const bus = this.ensureWebMasterBus(ctx);
    const now = ctx.currentTime + 0.003;

    const voiceDry = ctx.createGain();
    voiceDry.gain.setValueAtTime(clamp01(volume) * 0.62, now);

    const voiceWet = ctx.createGain();
    const wetAmount: Record<SfxName, number> = {
      tap_wood: 0.14,
      habit_complete: 0.52,
      ritual_start: 0.58,
      step_transition: 0.48,
      ritual_complete: 0.68,
      gentle_undo: 0.36,
    };
    voiceWet.gain.setValueAtTime(clamp01(volume) * wetAmount[name], now);

    // Gentle acoustic warmth low-pass tailored per instrument
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    const filterCutoff: Record<SfxName, number> = {
      tap_wood: 3800,
      habit_complete: 5200,
      ritual_start: 4200,
      step_transition: 5400,
      ritual_complete: 5400,
      gentle_undo: 1750,
    };
    warmFilter.frequency.setValueAtTime(filterCutoff[name], now);

    warmFilter.connect(voiceDry);
    warmFilter.connect(voiceWet);
    voiceDry.connect(bus.limiter);
    voiceWet.connect(bus.reverbInput);

    const scheduleTone = (
      freq: number,
      startOffset: number,
      attack: number,
      decay: number,
      peak: number,
      type: OscillatorType = 'sine',
      endFreq?: number,
      glideSeconds?: number,
      target: AudioNode = warmFilter,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const t0 = now + startOffset;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== undefined) {
        const glide = glideSeconds ?? Math.min(decay, 0.06);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + glide);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
      osc.connect(gain);
      gain.connect(target);
      osc.start(t0);
      osc.stop(t0 + attack + decay + 0.04);
    };

    const scheduleMalletTransient = (
      startOffset: number,
      centerHz: number,
      q: number,
      gainLevel: number,
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.getWebMalletBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(centerHz, now + startOffset);
      bp.Q.setValueAtTime(q, now + startOffset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gainLevel, now + startOffset);
      src.connect(bp);
      bp.connect(g);
      g.connect(warmFilter);
      src.start(now + startOffset);
    };

    switch (name) {
      case 'tap_wood': {
        // Hollow rosewood marimba knock: damped 392 Hz fundamental + 784 Hz warm overtone + woody click
        scheduleMalletTransient(0, 1120, 1.9, 0.24);
        scheduleTone(418, 0, 0.0018, 0.082, 0.72, 'sine', 392, 0.014);
        scheduleTone(196, 0, 0.0022, 0.062, 0.22, 'sine'); // hollow rosewood resonator tube
        scheduleTone(784, 0, 0.0018, 0.044, 0.24, 'sine'); // warm octave overtone
        scheduleTone(1552, 0, 0.0012, 0.022, 0.11, 'sine'); // marimba 4th-harmonic wood ping
        break;
      }

      case 'habit_complete': {
        // Lush warm kalimba / felt-piano rising C-major-9 chime (C5 -> E5 -> G5 -> D6) + echo halo
        const notes: Array<[number, number, number, number]> = [
          [523.25, 0.0, 0.44, 0.42],   // C5
          [659.25, 0.068, 0.42, 0.44], // E5
          [783.99, 0.138, 0.46, 0.48], // G5
          [1174.66, 0.215, 0.30, 0.56], // D6 luminous shimmer
        ];

        // Delicate acoustic slapback reflection tap (+150ms, warmly filtered)
        const echoDelay = ctx.createDelay(0.5);
        echoDelay.delayTime.setValueAtTime(0.15, now);
        const echoTone = ctx.createBiquadFilter();
        echoTone.type = 'lowpass';
        echoTone.frequency.setValueAtTime(2200, now);
        const echoGain = ctx.createGain();
        echoGain.gain.setValueAtTime(0.22, now);
        echoDelay.connect(echoTone);
        echoTone.connect(echoGain);
        echoGain.connect(warmFilter);

        notes.forEach(([freq, offset, amp, dur]) => {
          scheduleMalletTransient(offset, 1650, 1.4, 0.055);
          scheduleTone(freq, offset, 0.009, dur, amp, 'sine');
          scheduleTone(freq, offset, 0.011, dur * 0.85, amp * 0.45, 'sine', undefined, undefined, echoDelay);
          scheduleTone(freq * 2, offset, 0.007, dur * 0.44, amp * 0.19, 'triangle');
          scheduleTone(freq * 2.756, offset, 0.004, 0.052, amp * 0.075, 'sine'); // kalimba tine shimmer
        });
        break;
      }

      case 'ritual_start': {
        // Resonant Tibetan singing bowl with softly beating partials (220, 221.3, 608, 1145 Hz)
        const partials: Array<[number, number, number, number]> = [
          [110.0, 0.18, 0.26, 1.55],   // warm sub-body anchor
          [220.0, 0.44, 0.28, 1.55],   // singing bowl fundamental
          [221.3, 0.34, 0.30, 1.52],   // 1.3 Hz natural acoustic beating partner
          [608.0, 0.21, 0.22, 1.12],   // authentic bowl overtone
          [609.4, 0.13, 0.24, 1.06],   // shimmer beating overtone
          [1145.0, 0.075, 0.18, 0.72], // luminous metallic halo
        ];
        partials.forEach(([freq, amp, atk, decay], idx) => {
          scheduleTone(freq, idx * 0.008, atk, decay, amp, 'sine');
        });
        break;
      }

      case 'step_transition': {
        // Organic water-droplet upward pitch chirp + airy breath + crystalline harmonic ping
        scheduleTone(580, 0, 0.0045, 0.11, 0.48, 'sine', 960, 0.052);
        scheduleTone(880.0, 0.055, 0.012, 0.42, 0.30, 'sine');
        scheduleTone(881.5, 0.058, 0.014, 0.40, 0.15, 'sine');
        scheduleTone(1318.51, 0.13, 0.014, 0.40, 0.19, 'sine');

        // Soft airy breath whoosh tucked beneath the droplet
        const breathSrc = ctx.createBufferSource();
        breathSrc.buffer = this.getWebPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1550, now);
        bp.Q.setValueAtTime(2.0, now);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.linearRampToValueAtTime(0.14, now + 0.07);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        breathSrc.connect(bp);
        bp.connect(bg);
        bg.connect(warmFilter);
        breathSrc.start(now);
        breathSrc.stop(now + 0.30);
        break;
      }

      case 'ritual_complete': {
        // Peaceful pentatonic/maj9 harp & celesta bloom arpeggio (C4-E4-G4-B4-D5-G5-B5)
        const arp: Array<[number, number, number, number, number]> = [
          [261.63, 0.0, 0.36, 1.55, 0.06],   // C4
          [329.63, 0.105, 0.34, 1.50, 0.08], // E4
          [392.0, 0.215, 0.36, 1.46, 0.10],  // G4
          [493.88, 0.335, 0.38, 1.42, 0.14], // B4
          [587.33, 0.465, 0.38, 1.38, 0.18], // D5
          [783.99, 0.61, 0.35, 1.32, 0.24],  // G5
          [987.77, 0.77, 0.24, 1.18, 0.30],  // B5 sunlit crown
        ];

        // Sympathetic warm C3 bass swell beneath the chord bloom
        scheduleTone(130.81, 0.02, 0.34, 1.75, 0.24, 'sine');

        arp.forEach(([freq, offset, amp, decay, celestaBlend]) => {
          // Warm acoustic harp body
          scheduleTone(freq, offset, 0.011, decay, amp * (1 - celestaBlend * 0.3), 'sine');
          scheduleTone(freq * 2, offset, 0.009, decay * 0.56, amp * 0.22, 'triangle');
          scheduleTone(freq * 3, offset, 0.007, decay * 0.26, amp * 0.07, 'sine');
          // Delicate celesta octave bell bloom on upper notes
          if (celestaBlend > 0.1) {
            scheduleTone(freq * 2, offset + 0.005, 0.008, decay * 0.72, amp * celestaBlend * 0.65, 'sine');
          }
        });
        break;
      }

      case 'gentle_undo': {
        // Soft descending warm felt-piano interval (G4 -> E4) — calming & reassuring
        const feltNotes: Array<[number, number, number, number]> = [
          [392.0, 0.0, 0.42, 0.34],   // G4
          [329.63, 0.115, 0.46, 0.48], // E4
        ];
        feltNotes.forEach(([freq, offset, amp, dur]) => {
          scheduleMalletTransient(offset, 780, 1.2, 0.06); // velvety felt hammer thump
          scheduleTone(freq, offset, 0.014, dur, amp, 'sine');
          scheduleTone(freq * 2, offset, 0.014, dur * 0.45, amp * 0.16, 'triangle');
          scheduleTone(freq * 0.5, offset, 0.018, dur * 0.6, amp * 0.12, 'sine'); // warm wooden soundboard
        });
        break;
      }
    }
  }

  private async startWebAmbient(period: AmbientPeriod): Promise<void> {
    const ctx = this.ensureWebContext();
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // Will resume automatically on first user gesture
    }

    if (ctx.state !== 'running') {
      return;
    }

    if (!this.isUnlocked) {
      this.isUnlocked = true;
      this.emit();
    }

    if (this.webAmbient && this.webAmbient.period === period) {
      this.applyAmbientVolume();
      return;
    }

    // Smoothly crossfade out any previous ambient session
    if (this.webAmbient) {
      this.webAmbient.stop(AMBIENT_FADE_SECONDS);
      this.webAmbient = null;
    }

    if (!this.ambientActive || this.masterMuted || this.ambientPeriod !== period) {
      return;
    }

    this.webAmbient = this.createWebSynthesizedAmbient(ctx, period);
  }

  /**
   * Lush continuous zero-network procedural Web Audio ambient soundscapes with smooth 1.2s fades.
   */
  private createWebSynthesizedAmbient(ctx: AudioContext, period: AmbientPeriod): WebAmbientSession {
    const bus = this.ensureWebMasterBus(ctx);
    const now = ctx.currentTime;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.effectiveWebAmbientGain()),
      now + AMBIENT_FADE_SECONDS,
    );
    masterGain.connect(bus.limiter);

    const stoppables: Array<{ stop: () => void; disconnect: () => void }> = [];
    const disconnectables: Array<{ disconnect: () => void }> = [masterGain];

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(
      period === 'evening' ? 560 : period === 'afternoon' ? 1150 : 980,
      now,
    );
    padFilter.Q.setValueAtTime(0.7, now);
    padFilter.connect(masterGain);

    // Subtle send of the ambient pad into the warm wooden room for enveloping depth
    const padReverbSend = ctx.createGain();
    padReverbSend.gain.setValueAtTime(0.24, now);
    padFilter.connect(padReverbSend);
    padReverbSend.connect(bus.reverbInput);
    disconnectables.push(padFilter, padReverbSend);

    // Period-specific warm acoustic pad voices: [freqHz, amp, oscType, lfoRateHz, lfoDepthRatio]
    const padVoices: Record<
      AmbientPeriod,
      Array<[number, number, OscillatorType, number, number]>
    > = {
      // Warm dawn major-7th harmonic pad (C3-G3-B3-E4 + delicate G4 sunlit shimmer)
      morning: [
        [130.81, 0.28, 'sine', 0.085, 0.24],
        [196.0, 0.22, 'triangle', 0.115, 0.28],
        [246.94, 0.16, 'sine', 0.145, 0.34],
        [329.63, 0.17, 'sine', 0.105, 0.30],
        [392.0, 0.065, 'sine', 0.175, 0.45],
      ],
      // Calm suspended emerald pad (D3-A3-E4 + faint airy A4 shimmer)
      afternoon: [
        [146.83, 0.27, 'sine', 0.08, 0.24],
        [220.0, 0.23, 'triangle', 0.11, 0.26],
        [329.63, 0.18, 'sine', 0.135, 0.32],
        [440.0, 0.075, 'sine', 0.165, 0.44],
      ],
      // Cozy deep velvet twilight fifth drone (A2-E3-B3 + soft warm A3)
      evening: [
        [110.0, 0.34, 'sine', 0.07, 0.20],
        [164.81, 0.26, 'triangle', 0.095, 0.24],
        [220.0, 0.13, 'sine', 0.12, 0.28],
        [246.94, 0.12, 'sine', 0.14, 0.34],
      ],
    };

    padVoices[period].forEach(([freq, amp, type, lfoHz, depth]) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      // Gentle chorus detune partner for organic living warmth
      const oscDetune = ctx.createOscillator();
      oscDetune.type = 'sine';
      oscDetune.frequency.setValueAtTime(freq * 1.0022, now);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(amp, now);

      const detuneMix = ctx.createGain();
      detuneMix.gain.setValueAtTime(0.32, now);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(lfoHz, now);

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.setValueAtTime(amp * depth, now);

      lfo.connect(lfoDepth);
      lfoDepth.connect(voiceGain.gain);

      osc.connect(voiceGain);
      oscDetune.connect(detuneMix);
      detuneMix.connect(voiceGain);
      voiceGain.connect(padFilter);

      osc.start(now);
      oscDetune.start(now);
      lfo.start(now);

      stoppables.push(osc, oscDetune, lfo);
      disconnectables.push(voiceGain, detuneMix, lfoDepth);
    });

    // Organic breeze / hearth-hush noise texture with gentle gust LFO
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer =
      period === 'evening'
        ? this.getWebBrownNoiseBuffer(ctx)
        : this.getWebPinkNoiseBuffer(ctx);
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = period === 'evening' ? 'lowpass' : 'bandpass';
    const baseNoiseFreq = period === 'evening' ? 320 : period === 'afternoon' ? 760 : 560;
    noiseFilter.frequency.setValueAtTime(baseNoiseFreq, now);
    noiseFilter.Q.setValueAtTime(period === 'evening' ? 0.7 : 0.85, now);

    const noiseGain = ctx.createGain();
    const baseNoiseAmp = period === 'evening' ? 0.34 : period === 'afternoon' ? 0.42 : 0.30;
    noiseGain.gain.setValueAtTime(baseNoiseAmp, now);

    // Slow natural breeze gust LFO modulating both filter sweep and noise level
    const gustLfo = ctx.createOscillator();
    gustLfo.type = 'sine';
    gustLfo.frequency.setValueAtTime(period === 'afternoon' ? 0.095 : 0.08, now);

    const gustFreqDepth = ctx.createGain();
    gustFreqDepth.gain.setValueAtTime(
      period === 'evening' ? 55 : period === 'afternoon' ? 165 : 110,
      now,
    );
    const gustAmpDepth = ctx.createGain();
    gustAmpDepth.gain.setValueAtTime(baseNoiseAmp * 0.28, now);

    gustLfo.connect(gustFreqDepth);
    gustFreqDepth.connect(noiseFilter.frequency);
    gustLfo.connect(gustAmpDepth);
    gustAmpDepth.connect(noiseGain.gain);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    noiseSrc.start(now);
    gustLfo.start(now);
    stoppables.push(noiseSrc, gustLfo);
    disconnectables.push(noiseFilter, noiseGain, gustFreqDepth, gustAmpDepth);

    // For evening: add a whisper-soft distant rain-on-leaves pink layer above the warm hearth brown noise
    if (period === 'evening') {
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.getWebPinkNoiseBuffer(ctx);
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.setValueAtTime(640, now);
      rainFilter.Q.setValueAtTime(0.8, now);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.11, now);

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start(now);
      stoppables.push(rainSrc);
      disconnectables.push(rainFilter, rainGain);
    }

    let stopped = false;
    return {
      period,
      masterGain,
      stop: (fadeSeconds = AMBIENT_FADE_SECONDS) => {
        if (stopped) return;
        stopped = true;
        try {
          const t = ctx.currentTime;
          anchorGainForRamp(masterGain.gain, t);
          masterGain.gain.linearRampToValueAtTime(0.0001, t + fadeSeconds);
          setTimeout(() => {
            stoppables.forEach((node) => {
              try {
                node.stop();
                node.disconnect();
              } catch {
                // Already cleaned up
              }
            });
            disconnectables.forEach((node) => {
              try {
                node.disconnect();
              } catch {
                // Ignore
              }
            });
          }, Math.ceil((fadeSeconds + 0.1) * 1000));
        } catch {
          // Ignore teardown errors
        }
      },
    };
  }

  private effectiveAmbientGain(): number {
    return clamp01(this.ambientVolume);
  }

  private effectiveWebAmbientGain(): number {
    return clamp01(this.ambientVolume) * 0.42;
  }

  private applyAmbientVolume(): void {
    if (Platform.OS === 'web') {
      if (this.webAmbient && this.audioCtx && this.audioCtx.state === 'running') {
        const t = this.audioCtx.currentTime;
        const target = Math.max(0.0001, this.effectiveWebAmbientGain());
        try {
          anchorGainForRamp(this.webAmbient.masterGain.gain, t);
          this.webAmbient.masterGain.gain.setTargetAtTime(target, t, 0.18);
        } catch {
          // Ignore gain automation errors
        }
      }
      return;
    }

    if (this.nativeAmbientSound) {
      void this.nativeAmbientSound
        .setVolumeAsync(this.effectiveAmbientGain())
        .catch(() => undefined);
    }
  }

  // -------------------------------------------------------------------------
  // Native Expo (expo-av) implementation
  // -------------------------------------------------------------------------

  private async ensureNativeAudioMode(): Promise<void> {
    if (this.nativeAudioConfigured) return;
    const Audio = getExpoAudio();
    if (!Audio?.setAudioModeAsync) return;
    this.nativeAudioConfigured = true;
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch {
      // Non-fatal on simulators or restricted environments
    }
  }

  private async getOrCreateNativeSfx(
    Audio: ExpoAVAudioModule,
    name: SfxName,
    asset: NativeAssetModule,
  ): Promise<ExpoAVSoundLike | null> {
    const cached = this.nativeSfxCache.get(name);
    if (cached) return cached;

    const pending = this.nativeSfxPending.get(name);
    if (pending) return pending;

    if (!Audio.Sound) return null;

    const creationPromise = Audio.Sound.createAsync(asset, {
      shouldPlay: false,
      volume: this.sfxVolume,
    })
      .then(({ sound }) => {
        this.nativeSfxCache.set(name, sound);
        return sound;
      })
      .catch(() => null)
      .finally(() => {
        this.nativeSfxPending.delete(name);
      });

    this.nativeSfxPending.set(name, creationPromise);
    return creationPromise;
  }

  private async playNativeSfx(name: SfxName): Promise<void> {
    const Audio = getExpoAudio();
    const asset = getNativeSfxAsset(name);
    if (!Audio?.Sound || !asset) return;

    try {
      await this.ensureNativeAudioMode();
      const sound = await this.getOrCreateNativeSfx(Audio, name, asset);
      if (!sound) return;
      await sound.setVolumeAsync(this.sfxVolume);
      await sound.replayAsync();
    } catch {
      // Never crash native UI if audio session is interrupted
    }
  }

  private async startNativeAmbient(period: AmbientPeriod): Promise<void> {
    const Audio = getExpoAudio();
    const asset = getNativeAmbientAsset(period);
    if (!Audio?.Sound || !asset) return;

    const fadeToken = ++this.nativeFadeToken;
    try {
      await this.ensureNativeAudioMode();

      if (this.nativeAmbientSound && this.nativeAmbientPeriod === period) {
        await this.nativeAmbientSound.setVolumeAsync(this.effectiveAmbientGain());
        await this.nativeAmbientSound.playAsync();
        return;
      }

      if (this.nativeAmbientSound) {
        const prev = this.nativeAmbientSound;
        this.nativeAmbientSound = null;
        this.nativeAmbientPeriod = null;
        await this.fadeOutAndUnloadNativeAmbient(prev);
      }

      if (fadeToken !== this.nativeFadeToken || !this.ambientActive || this.masterMuted) {
        return;
      }

      const { sound } = await Audio.Sound.createAsync(asset, {
        isLooping: true,
        shouldPlay: true,
        volume: 0.01,
      });

      if (fadeToken !== this.nativeFadeToken || !this.ambientActive || this.masterMuted) {
        await sound.unloadAsync().catch(() => undefined);
        return;
      }

      this.nativeAmbientSound = sound;
      this.nativeAmbientPeriod = period;

      // Gentle 8-step fade-in over ~800ms, reading live ambientVolume on each step
      for (let step = 1; step <= 8; step++) {
        if (fadeToken !== this.nativeFadeToken) break;
        await new Promise((r) => setTimeout(r, 100));
        if (fadeToken !== this.nativeFadeToken) break;
        const liveTargetVol = this.effectiveAmbientGain();
        await sound.setVolumeAsync((liveTargetVol * step) / 8).catch(() => undefined);
      }
    } catch {
      // Fail gracefully without throwing
    }
  }

  private async fadeOutAndUnloadNativeAmbient(sound: ExpoAVSoundLike): Promise<void> {
    try {
      const startVol = this.effectiveAmbientGain();
      for (let step = 4; step >= 1; step--) {
        await sound.setVolumeAsync((startVol * step) / 5).catch(() => undefined);
        await new Promise((r) => setTimeout(r, 70));
      }
      await sound.stopAsync().catch(() => undefined);
      await sound.unloadAsync().catch(() => undefined);
    } catch {
      // Ignore cleanup errors
    }
  }

  private async stopAmbientInternal(): Promise<void> {
    this.nativeFadeToken++;

    if (this.webAmbient) {
      this.webAmbient.stop(AMBIENT_FADE_SECONDS);
      this.webAmbient = null;
    }

    if (this.nativeAmbientSound) {
      const prev = this.nativeAmbientSound;
      this.nativeAmbientSound = null;
      this.nativeAmbientPeriod = null;
      await this.fadeOutAndUnloadNativeAmbient(prev);
    }
  }

  private clearPreviewTimers(): void {
    this.previewTimers.forEach((timer) => clearTimeout(timer));
    this.previewTimers = [];
  }
}

// ---------------------------------------------------------------------------
// Singleton instance & convenient functional / React hook exports
// ---------------------------------------------------------------------------

export const soundEngine = new SolsticeSoundEngine();

export const playSfx = (name: SfxName, options?: PlaySfxOptions): Promise<void> =>
  soundEngine.playSfx(name, options);

export const setAmbientPeriod = (period: AmbientPeriod): Promise<void> =>
  soundEngine.setAmbientPeriod(period);

export const toggleAmbient = (period?: AmbientPeriod): Promise<boolean> =>
  soundEngine.toggleAmbient(period);

export const toggleSfx = (): boolean => soundEngine.toggleSfx();

export const isMuted = (): boolean => soundEngine.isMuted();

export const isAmbientPlaying = (): boolean => soundEngine.isAmbientPlaying();

/**
 * Reactive React hook subscribing to Solstice sound engine state.
 */
export function useSoundEngine(): SoundEngineState & {
  playSfx: (name: SfxName, options?: PlaySfxOptions) => Promise<void>;
  setAmbient: (period: AmbientPeriod, active: boolean) => Promise<void>;
  setAmbientPeriod: (period: AmbientPeriod) => Promise<void>;
  toggleAmbient: (period?: AmbientPeriod) => Promise<boolean>;
  setSfxEnabled: (enabled: boolean) => void;
  toggleSfx: () => boolean;
  setAmbientVolume: (volume: number) => void;
  setMuted: (muted: boolean) => Promise<void>;
  toggleMute: () => Promise<boolean>;
  previewAll: () => Promise<void>;
  stopAll: () => Promise<void>;
} {
  const [state, setState] = useState<SoundEngineState>(() => soundEngine.getState());

  useEffect(() => {
    return soundEngine.subscribe(setState);
  }, []);

  return {
    ...state,
    playSfx: (name, options) => soundEngine.playSfx(name, options),
    setAmbient: (period, active) => soundEngine.setAmbient(period, active),
    setAmbientPeriod: (period) => soundEngine.setAmbientPeriod(period),
    toggleAmbient: (period) => soundEngine.toggleAmbient(period),
    setSfxEnabled: (enabled) => soundEngine.setSfxEnabled(enabled),
    toggleSfx: () => soundEngine.toggleSfx(),
    setAmbientVolume: (v) => soundEngine.setAmbientVolume(v),
    setMuted: (muted) => soundEngine.setMuted(muted),
    toggleMute: () => soundEngine.toggleMute(),
    previewAll: () => soundEngine.previewAll(),
    stopAll: () => soundEngine.stopAll(),
  };
}

export default soundEngine;
