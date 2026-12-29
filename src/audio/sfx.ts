export type SfxType =
  | 'click'
  | 'select'
  | 'move'
  | 'card'
  | 'dice'
  | 'combat'
  | 'explosion'
  | 'reroll'
  | 'build'
  | 'supply_warn'
  | 'victory'
  | 'defeat'
  | 'tutorial_step';

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Plays synthesized tactical sound effects directly into the provided SFX destination node.
 */
export function triggerSfx(ctx: AudioContext, dest: AudioNode, type: SfxType): void {
  const now = ctx.currentTime;

  switch (type) {
    case 'click': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.055);
      break;
    }

    case 'select': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.065);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.085);
      break;
    }

    case 'move': {
      // Heavy double-boot / tank tread thump
      [0, 0.09].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 115 : 92, now + offset);
        osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.11);
        gain.gain.setValueAtTime(0.28, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        osc.connect(gain).connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
      break;
    }

    case 'card': {
      // Crisp parchment/tactical card snap
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.12);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(3200, now + 0.09);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      noise.connect(filter).connect(gain).connect(dest);
      noise.start(now);
      break;
    }

    case 'dice': {
      // Rapid 4-bounce wooden/bone die clatter
      [0, 0.055, 0.115, 0.18].forEach((t, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(780 - i * 110, now + t);
        osc.frequency.exponentialRampToValueAtTime(260, now + t + 0.035);
        gain.gain.setValueAtTime(0.14 * (1 - i * 0.15), now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.04);
        osc.connect(gain).connect(dest);
        osc.start(now + t);
        osc.stop(now + t + 0.045);
      });
      break;
    }

    case 'combat': {
      // Artillery volley + bolter burst
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.35);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.32);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.35, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      noise.connect(filter).connect(nGain).connect(dest);
      noise.start(now);

      const boom = ctx.createOscillator();
      const bGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(140, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.28);
      bGain.gain.setValueAtTime(0.42, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      boom.connect(bGain).connect(dest);
      boom.start(now);
      boom.stop(now + 0.32);
      break;
    }

    case 'explosion': {
      // Deep Hive / Fortification collapse blast
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.65);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.6);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      noise.connect(filter).connect(gain).connect(dest);
      noise.start(now);

      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(95, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 0.55);
      sGain.gain.setValueAtTime(0.35, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      sub.connect(sGain).connect(dest);
      sub.start(now);
      sub.stop(now + 0.6);
      break;
    }

    case 'reroll': {
      // Dramatic brass war-horn swell for Dante / Ghazghkull reroll
      [220, 330].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.03, now + 0.35);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.45);
      });
      break;
    }

    case 'build': {
      // Metallic Manufactorum anvil clang
      [587, 880, 1318].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain).connect(dest);
        osc.start(now);
        osc.stop(now + 0.3);
      });
      break;
    }

    case 'supply_warn': {
      // Urgent vox klaxon double-beep
      [0, 0.16].forEach((t) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(480, now + t);
        osc.frequency.setValueAtTime(360, now + t + 0.06);
        gain.gain.setValueAtTime(0.16, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.13);
        osc.connect(gain).connect(dest);
        osc.start(now + t);
        osc.stop(now + t + 0.14);
      });
      break;
    }

    case 'tutorial_step': {
      // Crisp triumphant 3-note confirmation chime
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(0.18, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.22);
        osc.connect(gain).connect(dest);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.25);
      });
      break;
    }

    case 'victory': {
      // Triumphant Imperial brass fanfare arpeggio
      [293.66, 440, 587.33, 739.99, 880].forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, t);
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.58);
      });
      break;
    }

    case 'defeat': {
      // Solemn descending minor war-horn dirge
      [293.66, 261.63, 233.08, 220].forEach((freq, i) => {
        const t = now + i * 0.18;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, t);
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.52);
      });
      break;
    }
  }
}
