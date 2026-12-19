/* =========================================================================
   tools/render-bgm.mjs —— 教程向 108 BPM 科技解说配乐 + 精准时间轴机械音效合成器
   - 根据 episodes/<ep>/timeline.json 的实际总时长与各幕/各句节点动态编曲
   - 柔和克制的现代科技纪录片风格（温暖电钢和弦 + 轻弹低音 + 细腻脉冲 + 机械卡扣/预警/通电音效）
   - 专为中文口播旁白留出 1kHz-4kHz 中频空间，配合侧链闪避久听不累
   ========================================================================= */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs, epPaths } from './lib.mjs';

const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const paths = epPaths(epId);
const timeline = JSON.parse(readFileSync(paths.timelineJsonPath, 'utf8'));

const SR = 48000;
const BPM = 108;
const BEAT = 60 / BPM; // 0.55555s
const TOTAL = timeline.totalDuration;
const N = Math.ceil(SR * TOTAL);

const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 20261219;
function rnd() {
  seed |= 0;
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function mix(idx, v, pan = 0) {
  if (idx < 0 || idx >= N) return;
  const p = (pan + 1) * 0.5;
  L[idx] += v * Math.cos(p * Math.PI * 0.5);
  R[idx] += v * Math.sin(p * Math.PI * 0.5);
}

/* ---------- 乐器基元（温暖科技解说质感） ---------- */
function addSoftKick(t0, amp = 0.24) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.18 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const f = 132 * Math.exp(-t * 34) + 46;
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 30) * Math.exp(-t * 17);
    mix(idx, Math.sin(ph) * env * amp, 0);
  }
}

function addSoftHat(t0, amp = 0.05, pan = 0.16) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.036 * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.92; prev = n;
    mix(idx, hp * Math.exp(-t * 105) * amp, pan);
  }
}

function addWarmPadChord(t0, dur, midis, amp = 0.14) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  midis.forEach((m, k) => {
    const f = hz(m);
    const pan = ((k / Math.max(1, midis.length - 1)) * 2 - 1) * 0.45;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i; if (idx >= N) break;
      const t = i / SR;
      const att = Math.min(1, t / 0.12);
      const rel = Math.min(1, (dur - t) / 0.35);
      const env = att * Math.max(0, rel);
      // 柔和电钢/Rhodes 泛音，避免刺耳中高频与人声打架
      const v = Math.sin(2 * Math.PI * f * t) * 0.78
              + Math.sin(2 * Math.PI * f * 2 * t) * 0.14 * Math.exp(-t * 2.4);
      mix(idx, v * env * (amp / Math.sqrt(midis.length)), pan);
    }
  });
}

function addPluck(t0, midi, amp = 0.095, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.32 * SR);
  const f = hz(midi);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 9.5);
    const v = Math.sin(2 * Math.PI * f * t) * 0.8 + Math.sin(2 * Math.PI * f * 2 * t) * 0.18 * Math.exp(-t * 22);
    mix(idx, v * env * amp, pan);
  }
}

function addWarmBass(t0, dur, midi, amp = 0.16) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  const f = hz(midi);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const env = Math.min(1, t / 0.015) * Math.exp(-t * (2.6 / Math.max(0.2, dur)));
    const v = Math.sin(2 * Math.PI * f * t) * 0.82 + Math.sin(2 * Math.PI * f * 2 * t) * 0.16;
    mix(idx, v * env * amp, 0);
  }
}

/* ---------- 精准硬件与 UI 交互音效库 ---------- */
function addSfxClick(t0, amp = 0.24) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.045 * SR);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const t = i / SR;
    const v = (Math.sin(2 * Math.PI * 2450 * t) + 0.5 * Math.sin(2 * Math.PI * 3680 * t)) * Math.exp(-t * 120);
    mix(idx, v * amp, 0.08);
  }
}

function addSfxWhoosh(tCenter, dur = 0.34, amp = 0.16) {
  const s0 = Math.floor((tCenter - dur / 2) * SR), len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / len;
    const env = Math.sin(u * Math.PI);
    const n = rnd() * 2 - 1;
    lp += (0.04 + 0.28 * env) * (n - lp);
    mix(idx, (n - lp) * env * env * amp, (u - 0.5) * 0.65);
  }
}

function addSfxAlert(t0, amp = 0.20) {
  // 清脆双音避坑警示音（柔和不刺耳）
  [0, 0.11].forEach((off, idx) => {
    const f = idx === 0 ? 784 : 622;
    const s0 = Math.floor((t0 + off) * SR), len = Math.floor(0.14 * SR);
    for (let i = 0; i < len; i++) {
      const k = s0 + i; if (k < 0 || k >= N) continue;
      const t = i / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 22);
      mix(k, (Math.sin(2 * Math.PI * f * t) * 0.75 + Math.sin(2 * Math.PI * f * 2 * t) * 0.2) * env * amp, -0.1);
    }
  });
}

function addSfxChime(t0, amp = 0.22) {
  [64, 71, 76].forEach((m, k) => {
    const s0 = Math.floor((t0 + k * 0.065) * SR), len = Math.floor(0.45 * SR);
    const f = hz(m);
    for (let i = 0; i < len; i++) {
      const idx = s0 + i; if (idx < 0 || idx >= N) continue;
      const t = i / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 6.5);
      mix(idx, Math.sin(2 * Math.PI * f * t) * env * amp * 0.65, (k - 1) * 0.35);
    }
  });
}

function addSfxPowerOn(t0, amp = 0.26) {
  // 经典主板 POST 自检通电短滴声 + 亮屏清音
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.11 * SR);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const t = i / SR;
    const env = Math.min(1, t / 0.004) * Math.min(1, (0.11 - t) / 0.015);
    mix(idx, Math.sin(2 * Math.PI * 1000 * t) * env * amp, 0);
  }
  addSfxChime(t0 + 0.16, amp * 0.85);
}

function addSfxPop(t0, amp = 0.28) {
  // 清脆塑料保护盖“啪嗒”弹飞音效
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.085 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / len;
    const f = 320 * Math.pow(3.6, u);
    ph += (2 * Math.PI * f) / SR;
    mix(idx, Math.sin(ph) * Math.min(1, i / 12) * Math.pow(1 - u, 2.0) * amp, 0.15);
  }
}

/* ---------- 1. 编排全集柔和科技解说循环和声 ---------- */
const PROG = [
  { chord: [57, 60, 64, 67], bass: 45, arp: [69, 72, 76, 72] }, // Am7
  { chord: [53, 57, 60, 64], bass: 41, arp: [65, 69, 72, 69] }, // Fmaj7
  { chord: [60, 64, 67, 71], bass: 48, arp: [72, 76, 79, 76] }, // Cmaj7
  { chord: [55, 59, 62, 67], bass: 43, arp: [67, 71, 74, 71] }  // G6
];

const barDur = BEAT * 4;
const totalBars = Math.ceil(TOTAL / barDur);

for (let bar = 0; bar < totalBars; bar++) {
  const tBar = bar * barDur;
  const p = PROG[bar % PROG.length];

  // 温暖电钢底和弦
  addWarmPadChord(tBar, barDur * 0.98, p.chord, 0.15);

  // 轻柔稳健低音
  addWarmBass(tBar, BEAT * 1.9, p.bass, 0.15);
  addWarmBass(tBar + BEAT * 2.5, BEAT * 1.4, p.bass, 0.11);

  // 克制的现代科普节拍律动
  for (let b = 0; b < 4; b++) {
    const tb = tBar + b * BEAT;
    if (b === 0 || b === 2) addSoftKick(tb, 0.19);
    addSoftHat(tb + BEAT * 0.5, 0.045, b % 2 === 0 ? -0.18 : 0.18);
    // 科技感轻拨分解音（稀疏克制）
    if (b === 0 || b === 1 || b === 3) {
      addPluck(tb + (b === 1 ? BEAT * 0.5 : 0), p.arp[b], 0.068, (b - 1.5) * 0.22);
    }
  }
}

/* ---------- 2. 精确按 timeline.json 自动打点章节转场与交互音效 ---------- */
for (let i = 1; i < timeline.scenes.length; i++) {
  addSfxWhoosh(timeline.scenes[i].start, 0.34, 0.18);
}

for (const cue of timeline.cues) {
  if (!cue.sfx) continue;
  const ts = Math.max(0.05, cue.start - 0.08);
  if (cue.sfx === 'click') addSfxClick(ts, 0.22);
  else if (cue.sfx === 'alert') addSfxAlert(ts, 0.22);
  else if (cue.sfx === 'chime') addSfxChime(ts, 0.22);
  else if (cue.sfx === 'poweron') addSfxPowerOn(ts, 0.24);
  else if (cue.sfx === 'pop') addSfxPop(ts, 0.28);
  else if (cue.sfx === 'whoosh') addSfxWhoosh(cue.end + 0.12, 0.32, 0.16);
}

/* ---------- 3. 轻度防削波软限幅 + 首尾淡入淡出 + 写 48kHz WAV ---------- */
const fadeInN = Math.floor(0.35 * SR);
const fadeOutN = Math.floor(1.1 * SR);
for (let i = 0; i < N; i++) {
  let g = 1;
  if (i < fadeInN) g *= i / fadeInN;
  if (i > N - fadeOutN) g *= Math.max(0, (N - i) / fadeOutN);
  L[i] = Math.tanh(L[i] * g * 1.15) * 0.86;
  R[i] = Math.tanh(R[i] * g * 1.15) * 0.86;
}

function writeWavStereo(outPath, left, right, sr) {
  const numSamples = left.length;
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  writeFileSync(outPath, buf);
}

mkdirSync(paths.audioDir, { recursive: true });
const outWav = resolve(paths.audioDir, 'bgm.wav');
writeWavStereo(outWav, L, R, SR);
console.log(`[BGM] Rendered ${TOTAL.toFixed(2)}s tutorial soundtrack + synced SFX -> ${outWav}`);
