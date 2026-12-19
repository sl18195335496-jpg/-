/**
 * 梅山龙宫·寻龙纪 Web Audio 音效与轻柔背景氛围音合成器
 * 说明：无外部失效音频依赖，所有音效均为实时合成的国风五声示意音。
 */

let sharedCtx: AudioContext | null = null;
let bgmInterval: number | null = null;
let bgmStep = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.06);
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  freq: number,
  gainPeak: number
) {
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  filter.Q.setValueAtTime(2.8, ctx.currentTime + startOffset);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(ctx.currentTime + startOffset);
}

/** 轻柔 UI 交互与收集音效 */
export function playSfx(kind: 'clue' | 'correct' | 'wrong' | 'seal' | 'hidden', enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (kind === 'clue') {
    playTone(ctx, 523.25, 0, 0.22, 'sine', 0.08);
    playTone(ctx, 659.25, 0.09, 0.26, 'sine', 0.07);
  } else if (kind === 'correct') {
    playTone(ctx, 523.25, 0, 0.22, 'sine', 0.09);
    playTone(ctx, 659.25, 0.08, 0.24, 'sine', 0.09);
    playTone(ctx, 783.99, 0.16, 0.38, 'sine', 0.09);
  } else if (kind === 'wrong') {
    playTone(ctx, 240, 0, 0.22, 'triangle', 0.08);
    playTone(ctx, 200, 0.12, 0.28, 'triangle', 0.07);
  } else if (kind === 'seal') {
    playTone(ctx, 293.66, 0, 0.5, 'sine', 0.11);
    playTone(ctx, 440, 0.08, 0.65, 'triangle', 0.09);
    playTone(ctx, 587.33, 0.18, 0.85, 'sine', 0.08);
  } else if (kind === 'hidden') {
    playTone(ctx, 587.33, 0, 0.28, 'sine', 0.09);
    playTone(ctx, 783.99, 0.1, 0.32, 'sine', 0.09);
    playTone(ctx, 987.77, 0.2, 0.55, 'sine', 0.08);
  }
}

/** 极舒缓的洞穴五声氛围背景音乐开关 */
export function setAmbientBgm(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  if (!enabled) {
    if (bgmInterval !== null) {
      window.clearInterval(bgmInterval);
      bgmInterval = null;
    }
    return;
  }

  const ctx = getAudioContext();
  if (!ctx || bgmInterval !== null) return;

  // Pentatonic water-echo notes (D4, E4, G4, A4, B4, D5)
  const scale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
  const pattern = [0, 3, 2, 4, 1, 5, 3, 0];

  const tick = () => {
    const activeCtx = getAudioContext();
    if (!activeCtx) return;
    const freq = scale[pattern[bgmStep % pattern.length]];
    playTone(activeCtx, freq, 0, 2.1, 'sine', 0.032);
    if (bgmStep % 2 === 0) {
      playTone(activeCtx, freq / 2, 0.05, 2.4, 'sine', 0.02);
    }
    bgmStep += 1;
  };

  tick();
  bgmInterval = window.setInterval(tick, 2200);
}

export function playCultureSound(soundId: string): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (soundId === 'snd-drum') {
    const pattern = [0, 0.55, 0.85, 1.45, 2.0, 2.35];
    pattern.forEach((t, idx) => {
      const base = idx % 3 === 0 ? 92 : 116;
      playTone(ctx, base, t, 0.42, 'sine', 0.34);
      playTone(ctx, base * 2.04, t, 0.22, 'triangle', 0.08);
    });
    return true;
  }

  if (soundId === 'snd-shange') {
    const notes: Array<[number, number, number]> = [
      [440, 0, 0.45],
      [523.25, 0.42, 0.38],
      [587.33, 0.78, 0.52],
      [659.25, 1.28, 0.72],
      [783.99, 1.98, 0.52],
      [659.25, 2.48, 0.9],
    ];
    notes.forEach(([freq, t, dur]) => {
      playTone(ctx, freq, t, dur, 'sine', 0.2);
      playTone(ctx, freq * 2, t, dur * 0.7, 'sine', 0.05);
    });
    return true;
  }

  if (soundId === 'snd-nuo') {
    const hits = [0, 0.22, 0.44, 0.76, 0.98, 1.2, 1.42, 1.72, 1.94, 2.2];
    hits.forEach((t, idx) => {
      if (idx % 2 === 0) {
        playNoiseBurst(ctx, t, 0.16, 1650, 0.22);
        playTone(ctx, 510, t, 0.14, 'triangle', 0.09);
      } else {
        playTone(ctx, 148, t, 0.18, 'square', 0.08);
        playNoiseBurst(ctx, t, 0.12, 920, 0.14);
      }
    });
    return true;
  }

  return false;
}
