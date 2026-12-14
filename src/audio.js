import { Howl, Howler } from 'howler';
import { ASSETS } from './data.js';

const SFX_NAMES = [
  'click', 'tick', 'stamp', 'cash', 'paper', 'bell',
  'tea', 'wash', 'repair', 'walkout', 'engine_good', 'engine_bad'
];

class AudioManager {
  constructor() {
    this.sfxMap = {};
    this.voiceCache = {};
    this.bgm = null;
    this.muted = false;
    this.bgmVolume = 0.35;
    this.sfxVolume = 0.8;
    this.unlocked = false;
    this.lastTickAt = 0;
  }

  init({ muted = false, bgmVolume = 0.35, sfxVolume = 0.8 } = {}) {
    this.muted = !!muted;
    this.bgmVolume = bgmVolume;
    this.sfxVolume = sfxVolume;
    Howler.mute(this.muted);

    this.bgm = new Howl({
      src: [ASSETS.bgm],
      loop: true,
      volume: this.bgmVolume,
      html5: false,
      onloaderror: () => { }
    });

    for (const name of SFX_NAMES) {
      this.sfxMap[name] = new Howl({
        src: [ASSETS.sfx(name)],
        volume: this.sfxVolume,
        preload: true,
        onloaderror: () => {
          this.sfxMap[name]._broken = true;
        }
      });
    }
  }

  unlockAndStartBGM() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume();
      }
      if (this.bgm && !this.bgm.playing() && !this.muted && this.bgmVolume > 0) {
        this.bgm.play();
      }
    } catch (_) { }
  }

  playSFX(name) {
    if (this.muted || this.sfxVolume <= 0) return;
    if (name === 'tick') {
      const now = Date.now();
      if (now - this.lastTickAt < 50) return;
      this.lastTickAt = now;
    }

    const sound = this.sfxMap[name];
    if (sound && !sound._broken) {
      sound.volume(this.sfxVolume);
      sound.play();
    }
  }

  playVoice(charId, eventKey) {
    if (this.muted || this.sfxVolume <= 0) return;
    const key = `${charId}_${eventKey}`;
    if (this.voiceCache[key] === 'missing') return;

    if (!this.voiceCache[key]) {
      const howl = new Howl({
        src: [ASSETS.voice(charId, eventKey)],
        volume: Math.min(1, this.sfxVolume * 1.15),
        onloaderror: () => {
          this.voiceCache[key] = 'missing';
        }
      });
      this.voiceCache[key] = howl;
      howl.play();
    } else {
      this.voiceCache[key].volume(Math.min(1, this.sfxVolume * 1.15));
      this.voiceCache[key].play();
    }
  }

  setMuted(val) {
    this.muted = !!val;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing() && this.bgmVolume > 0) {
      this.bgm.play();
    }
  }

  setBgmVolume(val) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(val)));
    if (this.bgm) {
      this.bgm.volume(this.bgmVolume);
      if (this.bgmVolume > 0 && !this.muted && this.unlocked && !this.bgm.playing()) {
        this.bgm.play();
      } else if (this.bgmVolume === 0 && this.bgm.playing()) {
        this.bgm.pause();
      }
    }
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val)));
  }
}

export const AudioFX = new AudioManager();