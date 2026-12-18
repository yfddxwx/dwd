/* =========================================================================
   render-claude-audio.mjs —— Anthropic · Claude Fable 5.2 · 118 BPM 暖调人文原声电子母带
   - 72 拍 = 36.61017s @ 118 BPM，48kHz Stereo WAV
   - 暖毛毡钢琴和弦 (Dmaj9 → Bm9 → Gmaj9 → Asus4) + 木质马林巴颗粒琶音 + 温润模拟底鼓/刷军鼓 + 机械微距 UI 触感音效
   ========================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_WAV = path.join(__dirname, '..', 'final', 'claude_beat_118bpm.wav');
fs.mkdirSync(path.dirname(OUT_WAV), { recursive: true });

const SR = 48000;
const BPM = 118;
const BEAT = 60 / BPM; // 0.508474576s
const TOTAL = 72 * BEAT; // 36.610169s
const N = Math.ceil(TOTAL * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 520118;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed / 0xffffffff) * 2 - 1; };

function addSample(idx, l, r) {
  if (idx >= 0 && idx < N) { L[idx] += l; R[idx] += r; }
}

/* 温润模拟底鼓（带柔暖木质敲击瞬态，绝不生硬） */
function addWarmKick(t0, amp = 0.64) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.24 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const freq = 46 + 98 * Math.exp(-t * 32);
    ph += 2 * Math.PI * freq / SR;
    const env = Math.min(1, t / 0.0025) * Math.exp(-t * 14.5);
    const body = Math.sin(ph) * env + 0.14 * Math.sin(ph * 2.0) * Math.exp(-t * 45);
    const v = body * amp;
    addSample(s0 + i, v, v);
  }
}

/* 爵士感刷击军鼓 + 暖指响 */
function addBrushSnap(t0, amp = 0.34) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.14 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = rand();
    lp += (n - lp) * 0.24;
    const bp = (n - lp) * 0.65 + lp * 0.35;
    const env = Math.exp(-t * 36) * (1 + 0.45 * Math.exp(-Math.pow((t - 0.008) / 0.004, 2)));
    const wood = Math.sin(2 * Math.PI * 1120 * t) * Math.exp(-t * 120) * 0.35;
    const v = (bp * 0.55 + wood) * env * amp;
    addSample(s0 + i, v * 0.94, v * 1.06);
  }
}

/* 细腻沙锤/木质击边（Shaker） */
function addShaker(t0, amp = 0.11, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.055 * SR);
  let prev = 0;
  const gL = Math.cos((pan + 1) * Math.PI / 4);
  const gR = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = rand();
    const hp = n - prev * 0.86; prev = n;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 58);
    const v = hp * env * amp;
    addSample(s0 + i, v * gL, v * gR);
  }
}

/* 温暖毛毡钢琴和弦（Felt Piano / Electric Rhodes 混合质地） */
function addFeltPianoChord(t0, freqs, dur, amp = 0.15) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor((dur + 0.45) * SR);
  for (let nIdx = 0; nIdx < freqs.length; nIdx++) {
    const f = freqs[nIdx];
    const spread = (nIdx - (freqs.length - 1) / 2) * 0.22;
    const gL = Math.cos((spread + 1) * Math.PI / 4);
    const gR = Math.sin((spread + 1) * Math.PI / 4);
    const strumOff = Math.floor(nIdx * 0.011 * SR);
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const atk = Math.min(1, t / 0.014);
      const dec = Math.exp(-t * 2.15);
      const rel = t > dur ? Math.exp(-(t - dur) * 9.0) : 1;
      const env = atk * dec * rel;
      const tone =
        Math.sin(2 * Math.PI * f * t) * 0.72 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.20 * Math.exp(-t * 3.8) +
        Math.sin(2 * Math.PI * f * 3 * t) * 0.07 * Math.exp(-t * 7.5);
      const hammer = Math.sin(2 * Math.PI * f * 4.5 * t) * Math.exp(-t * 95) * 0.06;
      const v = (tone + hammer) * env * amp / freqs.length;
      addSample(s0 + strumOff + i, v * gL, v * gR);
    }
  }
}

/* 温润木质马林巴/卡林巴颗粒拨弦（Anthropic 手工质感！） */
function addMarimbaPluck(t0, freq, amp = 0.16, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.36 * SR);
  const gL = Math.cos((pan + 1) * Math.PI / 4);
  const gR = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 11.5);
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.80 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * 0.16 * Math.exp(-t * 42) +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.10 * Math.exp(-t * 20);
    const v = s * env * amp;
    addSample(s0 + i, v * gL, v * gR);
  }
}

/* 温厚大提琴式模拟次低音 */
function addWarmBass(t0, freq, dur, amp = 0.28) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor((dur + 0.08) * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.018) * (t < dur ? Math.exp(-t * 2.4) : Math.exp(-(t - dur) * 26));
    const s = Math.sin(2 * Math.PI * freq * t) * 0.78 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 5.0);
    const v = s * env * amp;
    addSample(s0 + i, v, v);
  }
}

/* 机械键轴/陶瓷旋钮微距触感音效 */
function addCeramicClick(t0, freq = 1480, amp = 0.28) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.06 * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = freq * (1 + 0.18 * Math.exp(-t * 90));
    const v = (Math.sin(2 * Math.PI * f * t) * 0.78 + Math.sin(2 * Math.PI * f * 2.1 * t) * 0.22) * Math.exp(-t * 78) * amp;
    addSample(s0 + i, v, v);
  }
}

function addWarmSwell(t0, dur, amp = 0.22) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const n = rand();
    lp += (n - lp) * (0.015 + p * 0.22);
    const env = Math.pow(p, 2.2) * Math.exp(-Math.max(0, p - 0.92) * 35);
    const tone = Math.sin(2 * Math.PI * (220 + p * 370) * (i / SR)) * 0.22;
    const v = (lp * 0.65 + tone) * env * amp;
    addSample(s0 + i, v * (0.9 + 0.1 * Math.sin(p * 8)), v * (0.9 - 0.1 * Math.sin(p * 8)));
  }
}

/* ---------- 1. 主节奏轨：D大调 / B小调 118 BPM 温暖人文律动 ---------- */
// Dmaj9 (D3, F#3, A3, C#4, E4) -> Bm9 (B2, D3, F#3, A3, C#4) -> Gmaj9 (G2, B2, D3, F#3, A3) -> Asus4 (A2, D3, E3, A3, C#4)
const PROG = [
  { bass: 73.42,  chord: [293.66, 369.99, 440.00, 554.37, 659.25], arp: [587.33, 659.25, 739.99, 880.00, 1108.73] },
  { bass: 61.74,  chord: [246.94, 293.66, 369.99, 440.00, 554.37], arp: [493.88, 587.33, 739.99, 880.00, 987.77] },
  { bass: 98.00,  chord: [196.00, 293.66, 369.99, 440.00, 493.88], arp: [587.33, 739.99, 880.00, 987.77, 1174.66] },
  { bass: 110.00, chord: [220.00, 293.66, 329.63, 440.00, 554.37], arp: [554.37, 659.25, 739.99, 880.00, 1108.73] }
];

for (let b = 0; b < 68; b++) {
  const t = b * BEAT;
  const bar = Math.floor(b / 4);
  const inBar = b % 4;
  const p = PROG[bar % 4];
  const isIntro = b < 8;
  const isFinale = b >= 60;
  const isBreak = b >= 58 && b < 60;

  if (isIntro) {
    if (b < 5) {
      addCeramicClick(t, 1280 + b * 110, 0.28);
      if (b === 0 || b === 2 || b === 4) addWarmKick(t, 0.50);
      if (b === 1 || b === 3) addBrushSnap(t, 0.30);
      addMarimbaPluck(t, p.arp[b % p.arp.length], 0.14, (b % 2 ? 0.35 : -0.35));
    } else if (b < 7) {
      addCeramicClick(t, 1680, 0.28);
      addCeramicClick(t + BEAT * 0.5, 2040, 0.28);
      addWarmKick(t, 0.54);
    } else {
      addWarmSwell(t, BEAT * 0.96, 0.28);
    }
    continue;
  }

  if (isBreak) {
    addWarmKick(t, 0.62);
    addCeramicClick(t, b === 58 ? 1420 : 1860, 0.32);
    if (b === 59) addWarmSwell(t + BEAT * 0.2, BEAT * 0.78, 0.26);
    continue;
  }

  if (inBar === 0 || inBar === 2) addWarmKick(t, isFinale ? 0.62 : 0.58);
  if (inBar === 2 && bar % 2 === 1) addWarmKick(t + BEAT * 0.75, 0.36);
  if (inBar === 1 || inBar === 3) addBrushSnap(t, 0.32);

  addShaker(t + BEAT * 0.5, 0.095, inBar % 2 ? 0.32 : -0.32);
  addShaker(t + BEAT * 0.25, 0.048, -0.18);
  addShaker(t + BEAT * 0.75, 0.055, 0.20);

  // 温暖毛毡钢琴和弦每小节第 1 拍与第 3 拍柔缓铺入
  if (inBar === 0) {
    addFeltPianoChord(t, p.chord, BEAT * 2.4, isFinale ? 0.24 : 0.19);
    addWarmBass(t, p.bass, BEAT * 1.85, 0.30);
  } else if (inBar === 2) {
    addFeltPianoChord(t, p.chord, BEAT * 1.8, isFinale ? 0.17 : 0.14);
    addWarmBass(t, p.bass * 1.5, BEAT * 1.1, 0.22);
  }

  // 马林巴清脆十六分/八分人文琶音
  for (let s = 0; s < 2; s++) {
    const idx = (inBar * 2 + s + bar) % p.arp.length;
    addMarimbaPluck(t + s * BEAT * 0.5, p.arp[idx], s === 0 ? 0.13 : 0.085, s === 0 ? -0.30 : 0.30);
  }
}

/* ---------- 2. 毫秒精准交互微距音效（与 Claude 画面动作严丝合缝） ---------- */
// Act 2 Hero 3D 陶釉星芒弹出
addFeltPianoChord(8 * BEAT, [293.66, 440.00, 554.37, 659.25, 880.00], 2.2, 0.24);
// Act 3 3D Claude Code 工作站三枚铭牌依次落位
[1.00, 1.42, 1.84].forEach((off, i) => addCeramicClick(16 * BEAT + off, 1240 + i * 240, 0.24));
// Act 4 四档陶瓷思考强度推杆阶梯咔哒（LOW -> MEDIUM -> HIGH -> XHIGH）
[0.22, 0.58, 0.94].forEach((off, i) => {
  addCeramicClick(28 * BEAT + off, 1180 + i * 280, 0.32);
  addMarimbaPluck(28 * BEAT + off, 587.33 * Math.pow(1.1225, i * 2), 0.16, 0);
});
// Act 4 切入 3D 三色釉环 + 4 枚状态确认
addWarmSwell(28 * BEAT + 1.55, 0.32, 0.20);
[0.35, 0.90, 1.45, 2.00].forEach((off, i) => addCeramicClick(28 * BEAT + 1.84 + off, 1460 + i * 160, 0.24));
// Act 5 3D Bento 6 张卡片依次飞入
[0.02, 0.22, 0.42, 0.62, 0.82, 1.02].forEach((off, i) => addCeramicClick(40 * BEAT + off, 1120 + i * 150, 0.20));
// Act 7 最终暖羊皮纸谢幕页：温暖 Dmaj9 终曲钢琴共鸣长音
addFeltPianoChord(67.5 * BEAT, [293.66, 369.99, 440.00, 554.37, 659.25, 880.00], 2.1, 0.32);
addMarimbaPluck(67.5 * BEAT, 1174.66, 0.16, 0);

/* ---------- 3. 轻柔黑胶式暖饱和母带 + 结尾自然淡出 ---------- */
const fadeStart = Math.floor((TOTAL - 0.85) * SR);
for (let i = 0; i < N; i++) {
  let l = L[i], r = R[i];
  if (i > fadeStart) {
    const f = Math.max(0, 1 - (i - fadeStart) / (N - fadeStart));
    l *= f * f; r *= f * f;
  }
  L[i] = Math.tanh(l * 1.14) * 0.90;
  R[i] = Math.tanh(r * 1.14) * 0.90;
}

const header = Buffer.alloc(44);
const dataBytes = N * 4;
header.write('RIFF', 0);
header.writeUInt32LE(36 + dataBytes, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(dataBytes, 40);

const pcm = Buffer.allocUnsafe(dataBytes);
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), i * 4);
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), i * 4 + 2);
}
fs.writeFileSync(OUT_WAV, Buffer.concat([header, pcm]));
console.log(`Generated 118 BPM Claude Fable 5.2 soundtrack (${TOTAL.toFixed(2)}s): ${OUT_WAV}`);
