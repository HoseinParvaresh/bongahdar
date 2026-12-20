// موتور صداپیشگی هوشمند (سنتز لحن و گفتار کاراکتر برای هر دیالوگ بر اساس جنسیت، تیپ و حس)

const ARCHETYPE_PROFILES = {
  elder: { malePitch: 132, femalePitch: 235, rateMs: 92, wobble: 8, wave: 'triangle' },
  dealer: { malePitch: 152, femalePitch: 268, rateMs: 72, wobble: 18, wave: 'sawtooth' },
  youth: { malePitch: 185, femalePitch: 315, rateMs: 64, wobble: 22, wave: 'triangle' },
  driver: { malePitch: 148, femalePitch: 255, rateMs: 76, wobble: 14, wave: 'triangle' },
  urgent: { malePitch: 168, femalePitch: 285, rateMs: 62, wobble: 16, wave: 'triangle' },
  lady: { malePitch: 150, femalePitch: 278, rateMs: 74, wobble: 12, wave: 'sine' },
  stylish: { malePitch: 175, femalePitch: 325, rateMs: 62, wobble: 20, wave: 'triangle' },
  auntie: { malePitch: 140, femalePitch: 244, rateMs: 88, wobble: 11, wave: 'triangle' },
  vip: { malePitch: 128, femalePitch: 252, rateMs: 84, wobble: 10, wave: 'sine' },
  ladyvip: { malePitch: 135, femalePitch: 262, rateMs: 82, wobble: 9, wave: 'sine' }
};

const MOOD_CONTOURS = {
  greet: [1.0, 1.08, 1.04, 1.12, 0.98],
  happy: [1.05, 1.15, 1.2, 1.12, 1.24],
  accept: [1.04, 1.12, 1.22, 1.28],
  counterCalm: [1.0, 0.96, 1.03, 0.95, 0.99],
  counterAnnoyed: [0.98, 0.91, 0.87, 0.84],
  insult: [1.14, 0.88, 1.1, 0.8, 0.76],
  caught: [1.05, 1.42, 1.28, 0.92],
  leave: [0.95, 0.86, 0.78, 0.72],
  tea: [0.96, 1.06, 1.14, 1.08]
};

class ProceduralVoiceEngine {
  constructor() {
    this.ctx = null;
    this.activeNodes = [];
    this.timers = [];
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stop() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
    for (const n of this.activeNodes) {
      try { n.stop(); } catch (_) {}
      try { n.disconnect(); } catch (_) {}
    }
    this.activeNodes = [];
  }

  speak({ gender = 'male', archetypeId = 'elder', pitchOffset = 0, moodKey = 'greet', text = '', volume = 0.8, muted = false } = {}) {
    if (muted || volume <= 0) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    this.stop();

    const profile = ARCHETYPE_PROFILES[archetypeId] || ARCHETYPE_PROFILES.elder;
    const baseFreq = (gender === 'female' ? profile.femalePitch : profile.malePitch) + (pitchOffset || 0);
    const contour = MOOD_CONTOURS[moodKey] || MOOD_CONTOURS.greet;
    const wordCount = Math.max(3, Math.min(8, Math.round((text || '').trim().split(/\s+/).length * 0.55) || 5));
    const gainLevel = Math.min(0.22, volume * 0.17);

    const now = ctx.currentTime + 0.02;
    let cursor = now;

    for (let i = 0; i < wordCount; i++) {
      const ratio = contour[i % contour.length];
      const jitter = ((i * 37 + (text.length || 7)) % 11 - 5) * (profile.wobble / 10);
      const freq = Math.max(85, Math.min(520, baseFreq * ratio + jitter));
      const dur = (profile.rateMs / 1000) * (i === wordCount - 1 ? 1.25 : 0.88);

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = profile.wave;
      osc.frequency.setValueAtTime(freq, cursor);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(75, freq * (moodKey === 'caught' ? 1.18 : (moodKey === 'insult' ? 0.88 : 0.96))),
        cursor + dur
      );

      // Vowel formant filter so it sounds like warm stylized voice chatter instead of raw beeps
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(gender === 'female' ? 1250 + (i % 3) * 260 : 780 + (i % 3) * 220, cursor);
      filter.Q.setValueAtTime(3.2, cursor);

      gain.gain.setValueAtTime(0.0001, cursor);
      gain.gain.linearRampToValueAtTime(gainLevel, cursor + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, cursor + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(cursor);
      osc.stop(cursor + dur + 0.02);
      this.activeNodes.push(osc);

      cursor += dur + (profile.rateMs / 1000) * 0.28;
    }
  }
}

export const VoiceSynth = new ProceduralVoiceEngine();
