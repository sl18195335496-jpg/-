import { LanguageMode, TOUR_CHAPTERS } from '../data/tourScript';

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private streamGain: GainNode | null = null;
  private caveGain: GainNode | null = null;
  private isInitialized = false;
  private isMuted = false;
  private isPlaying = false;
  private lastBirdTime = 0;
  private lastStepTime = 0;
  private lastDripTime = 0;

  public init() {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.isMuted ? 0 : 0.42;
    master.connect(ctx.destination);
    this.masterGain = master;

    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.3;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windFilter = windFilter;
    this.windGain = windGain;

    const streamSrc = ctx.createBufferSource();
    streamSrc.buffer = noiseBuffer;
    streamSrc.loop = true;
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 1120;
    streamFilter.Q.value = 0.9;
    const streamGain = ctx.createGain();
    streamGain.gain.value = 0;
    streamSrc.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(master);
    streamSrc.start();
    this.streamGain = streamGain;

    const caveOsc = ctx.createOscillator();
    caveOsc.type = 'sine';
    caveOsc.frequency.value = 66;
    const caveFilter = ctx.createBiquadFilter();
    caveFilter.type = 'lowpass';
    caveFilter.frequency.value = 115;
    const caveGain = ctx.createGain();
    caveGain.gain.value = 0;
    caveOsc.connect(caveFilter);
    caveFilter.connect(caveGain);
    caveGain.connect(master);
    caveOsc.start();
    this.caveGain = caveGain;

    this.isInitialized = true;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.42,
        this.ctx.currentTime,
        0.15,
      );
    }
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (!this.ctx || !this.masterGain) return;
    if (playing && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!playing) {
      this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      this.streamGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      this.caveGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    }
  }

  public update(sec: number, activeMotion = this.isPlaying) {
    if (!this.isInitialized || !this.ctx || !activeMotion || this.isMuted) {
      return;
    }

    const now = this.ctx.currentTime;
    let targetWind = 0;
    let targetStream = 0;
    let targetCave = 0;

    if (sec < 12) {
      targetWind = 0.34;
      targetStream = 0.04;
      if (now - this.lastBirdTime > 2.6 + Math.random() * 2.2) {
        this.triggerBirdChirp();
        this.lastBirdTime = now;
      }
    } else if (sec < 26) {
      targetWind = 0.14;
      targetStream = 0.32;
      if (now - this.lastStepTime > 0.78) {
        this.triggerSoftFootstep();
        this.lastStepTime = now;
      }
    } else if (sec < 36) {
      const p = (sec - 26) / 10;
      targetWind = 0.14 * (1 - p);
      targetStream = 0.3 * (1 - p * 0.65);
      targetCave = 0.14 * p;
    } else if (sec < 48) {
      targetWind = 0;
      targetStream = 0.08;
      targetCave = 0.18;
      if (now - this.lastDripTime > 1.4 + Math.random() * 1.3) {
        this.triggerCavernDrip(0.22);
        this.lastDripTime = now;
      }
    } else {
      const fade = Math.max(0, 1 - (sec - 48) / 10);
      targetWind = 0.08 * (1 - fade);
      targetStream = 0.03 * fade;
      targetCave = 0.14 * fade;
      if (fade > 0.25 && now - this.lastDripTime > 2.3) {
        this.triggerCavernDrip(0.15 * fade);
        this.lastDripTime = now;
      }
    }

    this.windGain?.gain.setTargetAtTime(targetWind, now, 0.35);
    this.windFilter?.frequency.setTargetAtTime(
      275 + Math.sin(now * 0.45) * 100,
      now,
      0.3,
    );
    this.streamGain?.gain.setTargetAtTime(targetStream, now, 0.35);
    this.caveGain?.gain.setTargetAtTime(targetCave, now, 0.45);
  }

  private triggerBirdChirp() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 1850 + Math.random() * 650;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.26, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private triggerSoftFootstep() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112 + Math.random() * 22, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  private triggerCavernDrip(volume = 0.2) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const startFreq = 900 + Math.random() * 480;

    [0, 0.26, 0.56].forEach((delay, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.48, t + 0.055);

      const amp = volume * Math.pow(0.45, idx);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(amp * 0.25, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.isInitialized = false;
  }
}

export class NarrationController {
  private lastSpokenChapterKey: string | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public reset() {
    this.lastSpokenChapterKey = null;
    this.stop();
  }

  public stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public syncTime(sec: number, isPlaying: boolean, langMode: LanguageMode) {
    if (!isPlaying || !this.enabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const active = TOUR_CHAPTERS.find(
      (ch) => sec >= ch.narrationStartSec && sec < ch.endSec,
    );
    if (!active) return;

    const targetLang = langMode === 'en' ? 'en' : 'zh';
    const spokenKey = `${active.id}:${targetLang}`;
    if (this.lastSpokenChapterKey === spokenKey) return;

    this.lastSpokenChapterKey = spokenKey;
    window.speechSynthesis.cancel();

    const text =
      targetLang === 'en' ? active.narrationText.en : active.narrationText.zh;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang === 'en' ? 'en-US' : 'zh-CN';
    utterance.rate = targetLang === 'en' ? 0.94 : 0.96;
    utterance.pitch = 0.98;
    utterance.volume = 0.92;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      targetLang === 'en'
        ? voices.find((v) => v.lang.toLowerCase().startsWith('en'))
        : voices.find((v) => v.lang.toLowerCase().includes('zh-cn')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    window.speechSynthesis.speak(utterance);
  }
}
