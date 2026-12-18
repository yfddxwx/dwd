/* =========================================================
   render-audio.mjs —— 离线合成 48 秒 48kHz 立体声电影感配乐 WAV
   与 6 幕 × 8 秒画面严格逐拍对齐，带立式混响、切幕冲击与母带限幅
   ========================================================= */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const TOTAL_SEC = 48.0;
const N = Math.floor(SR * TOTAL_SEC);

const L = new Float32Array(N);
const R = new Float32Array(N);

/* 确定性伪随机 */
let seed = 632026;
function rnd() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);

/* 立体声声像混音器 */
function mixSample(idx, val, pan) {
  if (idx < 0 || idx >= N) return;
  const p = (pan + 1) * 0.5;
  L[idx] += val * Math.cos(p * Math.PI * 0.5);
  R[idx] += val * Math.sin(p * Math.PI * 0.5);
}

/* 温暖模拟音色合成（支持 sine / tri / saw / bell / pad） */
function addTone(t0, dur, freq, amp, type = 'sine', pan = 0, attack = 0.012, detune = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  const atk = Math.max(1, Math.floor(attack * SR));
  let lp = 0;
  const alpha = type === 'saw' ? 0.14 : 0.35;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const env = i < atk
      ? i / atk
      : Math.pow(1 - (i - atk) / Math.max(1, len - atk), type === 'pad' ? 1.35 : 2.3);
    const ph1 = 2 * Math.PI * freq * t;
    const ph2 = 2 * Math.PI * freq * (1 + detune) * t;
    let v = 0;
    if (type === 'sine' || type === 'pad') {
      v = Math.sin(ph1) * 0.72 + Math.sin(ph2) * 0.28 + Math.sin(ph1 * 2) * 0.10;
    } else if (type === 'tri') {
      v = (2 / Math.PI) * Math.asin(Math.sin(ph1));
    } else if (type === 'saw') {
      const raw = (2 * ((freq * t) % 1) - 1) * 0.65 + (2 * ((freq * (1 + detune) * t) % 1) - 1) * 0.35;
      lp += alpha * (raw - lp);
      v = lp;
    } else if (type === 'bell') {
      v = Math.sin(ph1) * 0.65 + Math.sin(ph1 * 2.002) * 0.24 * Math.exp(-t * 5) + Math.sin(ph1 * 3.998) * 0.11 * Math.exp(-t * 10);
    }
    mixSample(idx, v * env * amp, pan);
  }
}

/* 音高滑音（底鼓 / 水滴 / 切幕低频冲击） */
function addGlide(t0, dur, f1, f2, amp, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const u = i / len;
    const f = f1 * Math.pow(f2 / f1, Math.pow(u, 0.72));
    phase += (2 * Math.PI * f) / SR;
    const env = (i < 120 ? i / 120 : 1) * Math.pow(1 - u, 1.9);
    mixSample(idx, Math.sin(phase) * env * amp, pan);
  }
}

/* 高通滤波噪声（踩镲 / 扫描 / 气流感过渡） */
function addNoise(t0, dur, amp, pan = 0, reverse = false) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const u = i / len;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.86;
    prev = n;
    const env = reverse ? Math.pow(u, 2.6) * (1 - u * 0.15) : Math.pow(1 - u, 2.8);
    mixSample(idx, hp * env * amp, pan);
  }
}

/* ================= 编曲：6 幕 × 8 秒 = 48 秒 ================= */
const SCALE = [0, 2, 3, 5, 7, 10, 12, 14, 15, 19, 22, 24];

/* ---- ACT 01 (0..8s): 星辰觉醒 · 宽广极光铺底 + 星光钟音 ---- */
{
  const root = 57; // A3
  // 深空铺底和弦 (Am9 -> Fmaj9)
  [0.0, 4.0].forEach((off, ci) => {
    const chord = ci === 0 ? [45, 57, 64, 67, 71] : [41, 53, 60, 64, 69];
    chord.forEach((m, k) => {
      addTone(off + k * 0.06, 4.4, hz(m), k === 0 ? 0.22 : 0.085, 'pad', (k - 2) * 0.28, 0.45, 0.004);
    });
  });
  // 星光闪烁琶音
  const stepDur = 60 / 84 / 2;
  for (let s = 0; s * stepDur < 7.8; s++) {
    const t = 0.25 + s * stepDur;
    const note = root + 12 + SCALE[(s * 2) % 8];
    addTone(t, 0.72, hz(note), s % 2 === 0 ? 0.085 : 0.055, 'bell', Math.sin(s * 0.9) * 0.55, 0.006);
  }
  addGlide(0.02, 0.45, 130, 38, 0.34, 0);
  addNoise(7.1, 0.9, 0.10, 0, true); // 切幕上升气流
}

/* ---- ACT 02 (8..16s): 原生视听 · 120BPM 精密 FUI 脉冲 ---- */
{
  const base = 8.0, root = 50; // D3
  addGlide(base, 0.35, 150, 42, 0.42, 0);
  const step = 0.25; // 16分/8分节拍
  for (let i = 0; i < 32; i++) {
    const t = base + i * step;
    if (i % 4 === 0) addGlide(t, 0.19, 135, 42, 0.38, 0);
    if (i % 4 === 2) addNoise(t, 0.06, 0.075, (i % 8 === 2 ? -0.35 : 0.35), false);
    if (i % 2 === 0) {
      const m = root + SCALE[(i / 2) % 6];
      addTone(t, 0.18, hz(m), 0.11, 'saw', -0.25, 0.006, 0.003);
    }
    if (i % 8 === 5 || i % 8 === 7) {
      addTone(t, 0.09, hz(root + 24 + (i % 3) * 2), 0.065, 'bell', 0.45, 0.003);
    }
  }
  addTone(base, 4.2, hz(38), 0.17, 'pad', 0, 0.2, 0.002);
  addTone(base + 4.0, 4.0, hz(40), 0.17, 'pad', 0, 0.2, 0.002);
  addNoise(15.2, 0.8, 0.08, 0, true);
}

/* ---- ACT 03 (16..24s): 持久模式 ∞ · 极简温暖一笔画钢琴/竖琴 ---- */
{
  const base = 16.0, root = 62; // D4
  addGlide(base, 0.28, 120, 46, 0.26, 0);
  const melody = [0, 7, 10, 12, 14, 12, 10, 7, 5, 7, 10, 14, 15, 14, 12, 19];
  const step = 60 / 78 / 1.6;
  melody.forEach((deg, i) => {
    const t = base + 0.12 + i * step;
    if (t >= base + 7.7) return;
    addTone(t, 1.55, hz(root + deg), 0.125, 'bell', (i % 2 === 0 ? -0.32 : 0.32), 0.014);
    if (i % 4 === 0) {
      addTone(t, 2.6, hz(root - 12 + (i >= 8 ? -2 : 0)), 0.16, 'pad', 0, 0.08, 0.003);
    }
  });
  // 印章落款清脆一击 (t = 21.9s)
  addTone(base + 5.9, 1.4, hz(root + 12), 0.16, 'bell', 0.15, 0.004);
  addGlide(base + 5.9, 0.16, 180, 68, 0.22, 0);
  addNoise(23.2, 0.8, 0.085, 0, true);
}

/* ---- ACT 04 (24..32s): 1.05M 上下文 · 112BPM 等轴马林巴架构 ---- */
{
  const base = 24.0, root = 60; // C4
  addGlide(base, 0.28, 138, 44, 0.36, 0);
  const step = 60 / 112 / 2;
  for (let i = 0; i * step < 7.8; i++) {
    const t = base + i * step;
    const deg = SCALE[(i * 3 + Math.floor(i / 4)) % 10];
    const amp = i % 2 === 0 ? 0.14 : 0.085;
    addTone(t, 0.32, hz(root + deg), amp, 'bell', Math.sin(i * 0.7) * 0.5, 0.004);
    if (i % 4 === 0) addGlide(t, 0.18, 124, 44, 0.30, 0);
    if (i % 8 === 0) addTone(t, 1.8, hz(root - 12 + (i % 16 === 0 ? 0 : -5)), 0.16, 'pad', 0, 0.08);
  }
  addNoise(31.2, 0.8, 0.095, 0, true);
}

/* ---- ACT 05 (32..40s): 基准测试 · 120BPM 包豪斯 16 拍硬核卡点 ---- */
{
  const base = 32.0, root = 57; // A3
  for (let beat = 0; beat < 16; beat++) {
    const t = base + beat * 0.5;
    // 每一拍精准卡点底鼓 + 合成贝斯
    addGlide(t, 0.20, 148, 42, 0.42, 0);
    const bassMidi = root - 12 + (beat % 4 === 0 ? 0 : (beat % 4 === 2 ? 7 : 3));
    addTone(t, 0.26, hz(bassMidi), 0.15, 'saw', -0.18, 0.005, 0.004);
    // 半拍清脆敲击
    addNoise(t + 0.25, 0.055, 0.095, (beat % 2 === 0 ? 0.38 : -0.38), false);
    addTone(t + 0.25, 0.11, hz(root + 12 + SCALE[beat % 8]), 0.085, 'tri', (beat % 2 === 0 ? -0.4 : 0.4), 0.003);
    // 第 2 拍 & 第 6 拍基准柱卡弹出重音
    if (beat === 2 || beat === 6) {
      addTone(t, 0.45, hz(root + 12), 0.16, 'bell', 0, 0.004);
      addTone(t, 0.45, hz(root + 19), 0.12, 'bell', 0.25, 0.004);
    }
  }
  addNoise(39.15, 0.85, 0.11, 0, true);
}

/* ---- ACT 06 (40..48s): 启程星辰 · 流体水滴 + 史诗星光终章和弦 ---- */
{
  const base = 40.0, root = 57; // A3 -> Fmaj9 -> Cmaj9/G -> Aadd9
  // 0.78s 液滴落水声 + 涟漪泛音
  addGlide(base + 0.78, 0.22, 820, 210, 0.26, 0);
  addGlide(base + 0.78, 0.42, 136, 38, 0.38, 0);
  [0.78, 2.55, 4.45].forEach((ti, k) => {
    addGlide(base + ti, 0.16, 720 + k * 90, 240, 0.14, (k - 1) * 0.3);
  });

  // 形变段流动音符
  const step = 60 / 88 / 2;
  for (let s = 0; s * step < 4.5; s++) {
    const t = base + 0.85 + s * step;
    addTone(t, 0.78, hz(root + 12 + SCALE[(s * 2) % 9]), 0.08, 'bell', Math.sin(s * 0.8) * 0.5, 0.008);
  }

  // 4.5s 终章大锁版：明亮恢宏的 A major / Starlight 终结和弦！
  const finaleChord = [45, 57, 64, 69, 73, 76, 81];
  addGlide(base + 4.5, 0.55, 130, 36, 0.42, 0);
  finaleChord.forEach((m, k) => {
    addTone(base + 4.5 + k * 0.045, 3.45 - k * 0.04, hz(m), k === 0 ? 0.22 : 0.095, 'pad', (k - 3) * 0.26, 0.18, 0.004);
  });
  // 最后一颗星芒余韵
  addTone(base + 5.6, 2.2, hz(88), 0.075, 'bell', 0, 0.01);
}

/* ================= 立体声空气感多拍混响 ================= */
const delaysL = [1327, 2111, 3187, 4637];
const delaysR = [1453, 2269, 3413, 4909];
const revL = new Float32Array(N);
const revR = new Float32Array(N);
for (let k = 0; k < 4; k++) {
  const g = 0.20 / (k + 1);
  const dL = delaysL[k], dR = delaysR[k];
  for (let i = 0; i < N; i++) {
    if (i >= dL) revL[i] += L[i - dL] * g + revR[i - dL] * 0.32;
    if (i >= dR) revR[i] += R[i - dR] * g + revL[i - dR] * 0.32;
  }
}

/* ================= 混合 + 结尾淡出 + 软限幅母带 ================= */
const outPCM = Buffer.alloc(N * 4);
const fadeOutSamples = Math.floor(SR * 0.65);
for (let i = 0; i < N; i++) {
  const fade = i > N - fadeOutSamples ? (N - i) / fadeOutSamples : 1;
  const sL = Math.tanh((L[i] + revL[i] * 0.45) * 1.15) * 0.90 * fade;
  const sR = Math.tanh((R[i] + revR[i] * 0.45) * 1.15) * 0.90 * fade;
  outPCM.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), i * 4);
  outPCM.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), i * 4 + 2);
}

/* 写 44 字节 RIFF/WAV 头 */
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + outPCM.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);      // PCM
header.writeUInt16LE(2, 22);      // Stereo
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(outPCM.length, 40);

const outPath = resolve(dirname(fileURLToPath(import.meta.url)), '../dist/soundtrack.wav');
writeFileSync(outPath, Buffer.concat([header, outPCM]));
console.log(`Generated 48s stereo soundtrack: ${outPath} (${((44 + outPCM.length) / 1024 / 1024).toFixed(2)} MB)`);
