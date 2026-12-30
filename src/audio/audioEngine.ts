import { MARTIAL_SOUNDTRACKS, MartialSoundtrack, midiToFreq } from './soundtracks';
import { SfxType, triggerSfx } from './sfx';

export interface AudioSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  currentTrackIndex: number; // 0..7
  autoCycleTracks: boolean;
}

const STORAGE_KEY = 'armageddon92_audio_settings_v2';
const LEGACY_STORAGE_KEY_V1 = 'armageddon92_audio_settings_v1';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  currentTrackIndex: 0,
  autoCycleTracks: true,
};

export function loadAudioSettings(): AudioSettings {
  try {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
        musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
        currentTrackIndex:
          typeof parsed.currentTrackIndex === 'number' &&
          parsed.currentTrackIndex >= 0 &&
          parsed.currentTrackIndex < MARTIAL_SOUNDTRACKS.length
            ? parsed.currentTrackIndex
            : 0,
        autoCycleTracks: typeof parsed.autoCycleTracks === 'boolean' ? parsed.autoCycleTracks : true,
      };
    }

    // Migrate v1 settings while adopting the new default autoCycleTracks: true
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      const migrated: AudioSettings = {
        sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
        musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
        currentTrackIndex:
          typeof parsed.currentTrackIndex === 'number' &&
          parsed.currentTrackIndex >= 0 &&
          parsed.currentTrackIndex < MARTIAL_SOUNDTRACKS.length
            ? parsed.currentTrackIndex
            : 0,
        autoCycleTracks: true,
      };
      saveAudioSettings(migrated);
      return migrated;
    }

    return { ...DEFAULT_AUDIO_SETTINGS };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore quota errors
  }
}

/**
 * Offline Web Audio API Martial Music & SFX Engine.
 * Automatically unlocks on first iOS Safari user gesture and loops any of the 8 martial soundtracks seamlessly.
 */
class ArmageddonAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private snareNoiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings = loadAudioSettings();
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private loopsOnCurrentTrack = 0;
  private listeners: Set<(s: AudioSettings) => void> = new Set();

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribe(fn: (s: AudioSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    saveAudioSettings(this.settings);
    const snap = this.getSettings();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      // Master compressor for warm, cohesive orchestral loudness
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicEnabled ? 0.34 : 0;
      this.musicGain.connect(comp);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfxEnabled ? 0.65 : 0;
      this.sfxGain.connect(comp);

      // Simple stereo-hall feedback delay for cinematic orchestral depth
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.21;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2200;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.32;
      this.reverbSend.connect(delay);
      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(this.musicGain);

      // Pre-allocate snare noise buffer
      const bufLen = Math.floor(this.ctx.sampleRate * 0.16);
      this.snareNoiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = this.snareNoiseBuffer.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  /**
   * Call on first user interaction (tap/click) to unlock iPhone Safari Web Audio and start music if enabled.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.settings.musicEnabled && !this.schedulerTimer) {
      this.startScheduler();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.settings.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.65 : 0, this.ctx.currentTime, 0.02);
    }
    this.notify();
  }

  public setMusicEnabled(enabled: boolean): void {
    this.settings.musicEnabled = enabled;
    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.34 : 0, ctx.currentTime, 0.06);
    }
    if (enabled) {
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
    this.notify();
  }

  public setTrackIndex(index: number): void {
    const clamped =
      ((index % MARTIAL_SOUNDTRACKS.length) + MARTIAL_SOUNDTRACKS.length) %
      MARTIAL_SOUNDTRACKS.length;
    this.settings.currentTrackIndex = clamped;
    this.currentStep = 0;
    this.loopsOnCurrentTrack = 0;
    if (this.ctx && this.settings.musicEnabled) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
      if (!this.schedulerTimer) {
        this.startScheduler();
      }
    }
    this.notify();
  }

  public nextTrack(): void {
    this.setTrackIndex(this.settings.currentTrackIndex + 1);
  }

  public setAutoCycleTracks(enabled: boolean): void {
    this.settings.autoCycleTracks = enabled;
    this.notify();
  }

  public playSfx(type: SfxType): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    triggerSfx(ctx, this.sfxGain, type);
  }

  private startScheduler(): void {
    if (this.schedulerTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.nextStepTime = ctx.currentTime + 0.08;
    this.schedulerTimer = setInterval(() => this.scheduleAhead(), 60);
  }

  private stopScheduler(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.settings.musicEnabled || this.ctx.state !== 'running') return;

    while (this.nextStepTime < this.ctx.currentTime + 0.18) {
      const track = MARTIAL_SOUNDTRACKS[this.settings.currentTrackIndex];
      const stepDuration = 60 / track.bpm / 2; // eighth-note grid
      this.scheduleStep(track, this.currentStep, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.currentStep++;
      if (this.currentStep >= track.steps) {
        this.currentStep = 0;
        this.loopsOnCurrentTrack++;
        // If auto-cycle is on, seamlessly switch tracks after 4 full loops (~35-45s)
        if (this.settings.autoCycleTracks && this.loopsOnCurrentTrack >= 4) {
          this.loopsOnCurrentTrack = 0;
          this.settings.currentTrackIndex =
            (this.settings.currentTrackIndex + 1) % MARTIAL_SOUNDTRACKS.length;
          this.notify();
        }
      }
    }
  }

  private scheduleStep(
    track: MartialSoundtrack,
    step: number,
    time: number,
    stepDur: number
  ): void {
    if (!this.ctx || !this.musicGain || !this.reverbSend) return;

    // 1. Brass Lead (Warm detuned French Horn / Trumpet ensemble)
    const leadNote = track.brassLead[step];
    if (leadNote !== null && leadNote !== undefined) {
      this.playBrassVoice(midiToFreq(leadNote), time, stepDur * 1.75, 0.16, 1550, true);
    }

    // 2. Bass Brass (Deep Tuba / Contrabass Trombone)
    const bassNote = track.bassBrass[step];
    if (bassNote !== null && bassNote !== undefined) {
      this.playBrassVoice(midiToFreq(bassNote), time, stepDur * 1.6, 0.22, 520, false);
    }

    // 3. Gothic Choir / String Pad Chords
    const chord = track.padChords[step];
    if (chord && chord.length > 0) {
      this.playChoirChord(chord, time, stepDur * 7.8);
    }

    // 4. Timpani / War Kettle Drum
    const timpNote = track.timpani[step];
    if (timpNote !== null && timpNote !== undefined) {
      this.playTimpani(midiToFreq(timpNote), time);
    }

    // 5. Military Snare Cadence
    const snareHit = track.snare[step] ?? 0;
    if (snareHit > 0) {
      if (snareHit === 3) {
        // Snare buzz roll / flam
        this.playSnare(time, 0.14);
        this.playSnare(time + stepDur * 0.35, 0.16);
        this.playSnare(time + stepDur * 0.68, 0.2);
      } else {
        this.playSnare(time, snareHit === 2 ? 0.2 : 0.09);
      }
    }

    // 6. Heavy Anvil / War Bell Strike
    if (track.anvil[step]) {
      this.playAnvil(time);
    }
  }

  private playBrassVoice(
    freq: number,
    time: number,
    dur: number,
    peakGain: number,
    cutoff: number,
    sendReverb: boolean
  ): void {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.0045, time); // ensemble chorus warmth

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.45, time);
    filter.frequency.linearRampToValueAtTime(cutoff, time + 0.06);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.5, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.045);
    gain.gain.setValueAtTime(peakGain * 0.8, time + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain!);
    if (sendReverb) {
      gain.connect(this.reverbSend!);
    }

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  private playChoirChord(midiNotes: number[], time: number, dur: number): void {
    const ctx = this.ctx!;
    const perNoteGain = 0.055 / Math.max(1, midiNotes.length / 3);
    for (const m of midiNotes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(720, time);
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(perNoteGain, time + dur * 0.25);
      gain.gain.setValueAtTime(perNoteGain * 0.85, time + dur * 0.75);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter).connect(gain);
      gain.connect(this.musicGain!);
      gain.connect(this.reverbSend!);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  private playTimpani(freq: number, time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.07);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, time + 0.42);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.36, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

    osc.connect(gain);
    gain.connect(this.musicGain!);
    osc.start(time);
    osc.stop(time + 0.48);
  }

  private playSnare(time: number, level: number): void {
    const ctx = this.ctx!;
    if (!this.snareNoiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.snareNoiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    src.connect(filter).connect(gain).connect(this.musicGain!);
    src.start(time);
    src.stop(time + 0.12);
  }

  private playAnvil(time: number): void {
    const ctx = this.ctx!;
    [415, 622, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.075 / (i + 1), time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
      osc.connect(gain);
      gain.connect(this.musicGain!);
      gain.connect(this.reverbSend!);
      osc.start(time);
      osc.stop(time + 0.38);
    });
  }
}

export const audioEngine = new ArmageddonAudioEngine();
