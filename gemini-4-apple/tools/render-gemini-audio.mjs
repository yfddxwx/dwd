/* =========================================================================
   render-gemini-audio.mjs —— 128 BPM 明亮清透 G Major 科技律动电音 + 触感 UI 音效
   精确对齐 Gemini 4 全片 72 拍 (33.75s)，含四档 Thinking 升调清脆和声与 Bento 连弹
   ========================================================================= */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const BPM = 128;
const BEAT = 60 / BPM;
const TOTAL = 72 * BEAT; // 33.75s
const N = Math.floor(SR * TOTAL);

const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 4042026;
function rnd() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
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

function addKick(t0, amp = 0.60) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.24 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const f = 178 * Math.exp(-t * 36) + 49;
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 25) * Math.exp(-t * 14);
    const click = Math.sin(2 * Math.PI * 2100 * t) * Math.exp(-t * 160) * 0.24;
    mix(idx, (Math.sin(ph) * env + click) * amp, 0);
  }
}

function addSnap(t0, amp = 0.34, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.11 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const burst = Math.exp(-t * 48) + 0.65 * Math.exp(-Math.max(0, t - 0.011) * 58) * (t > 0.011 ? 1 : 0);
    const n = rnd() * 2 - 1;
    lp += 0.24 * (n - lp);
    const tonal = Math.sin(2 * Math.PI * 2520 * t) * Math.exp(-t * 68) * 0.22;
    mix(idx, ((n - lp) * burst * 0.72 + tonal) * amp, pan);
  }
}

function addHat(t0, amp = 0.14, open = false, pan = 0.18) {
  const s0 = Math.floor(t0 * SR), len = Math.floor((open ? 0.18 : 0.045) * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.94; prev = n;
    mix(idx, hp * Math.exp(-t * (open ? 18 : 90)) * amp, pan);
  }
}

function addFunkBass(t0, dur, midi, amp = 0.36) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  const f = hz(midi);
  let ph = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    ph += (2 * Math.PI * f) / SR;
    const saw = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
    const sq = Math.sin(ph) >= 0 ? 0.6 : -0.6;
    const cut = 0.04 + 0.36 * Math.exp(-t * 16);
    lp += cut * ((saw * 0.65 + sq * 0.35) - lp);
    const env = Math.min(1, i / 40) * Math.exp(-t * (3.2 / Math.max(0.18, dur)));
    mix(idx, (lp + Math.sin(ph) * 0.45) * env * amp, 0);
  }
}

function addCrystalChord(t0, dur, midis, amp = 0.22, staccato = false) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  midis.forEach((m, k) => {
    const f = hz(m);
    const pan = ((k / Math.max(1, midis.length - 1)) * 2 - 1) * 0.58;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i; if (idx >= N) break;
      const t = i / SR;
      const env = Math.min(1, t / 0.007) * Math.exp(-t * (staccato ? 6.2 : 1.65));
      const v = Math.sin(2 * Math.PI * f * t) * 0.66
              + Math.sin(2 * Math.PI * f * 2 * t) * 0.24 * Math.exp(-t * 4.8)
              + Math.sin(2 * Math.PI * f * 4 * t) * 0.08 * Math.exp(-t * 12);
      mix(idx, v * env * (amp / Math.sqrt(midis.length)), pan);
    }
  });
}

function addPop(t0, f1, f2, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.085 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const u = i / len;
    const f = f1 * Math.pow(f2 / f1, u);
    ph += (2 * Math.PI * f) / SR;
    mix(idx, Math.sin(ph) * Math.min(1, i / 20) * Math.pow(1 - u, 2.2) * amp, pan);
  }
}

function addClick(t0, freq = 2700, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.032 * SR);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    mix(idx, (Math.sin(2 * Math.PI * freq * t) + Math.sin(2 * Math.PI * freq * 1.62 * t) * 0.5) * Math.exp(-t * 140) * amp, pan);
  }
}

function addWhoosh(tCenter, dur = 0.36, amp = 0.22) {
  const s0 = Math.floor((tCenter - dur / 2) * SR), len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / len, env = Math.sin(u * Math.PI), n = rnd() * 2 - 1;
    lp += (0.04 + 0.34 * env) * (n - lp);
    mix(idx, (n - lp) * env * env * amp, (u - 0.5) * 0.7);
  }
}

/* =================== G Major / E Minor 晶莹星辉 128 BPM 总谱 =================== */
const CHORDS = [
  [55, 62, 67, 71, 74], // Gmaj9
  [52, 59, 64, 67, 71], // Em9
  [48, 55, 60, 64, 67], // Cmaj9
  [50, 57, 62, 66, 69]  // D9
];
const BASS_ROOTS = [43, 40, 36, 38]; // G2, E2, C2, D2

for (let b = 0; b < 72; b++) {
  const t = b * BEAT;
  const bar = Math.floor(b / 4);
  const inBar = b % 4;
  const root = BASS_ROOTS[bar % 4];
  const chord = CHORDS[bar % 4];

  if (b < 7) {
    addKick(t, 0.52);
    addSnap(t, 0.32, (b % 2 === 0 ? -0.25 : 0.25));
    if (b >= 5) {
      addPop(t, 420, 980, 0.24, -0.3);
      addPop(t + BEAT * 0.5, 520, 1260, 0.26, 0.3);
      addSnap(t + BEAT * 0.5, 0.28, 0.2);
    } else {
      addPop(t, 310 + b * 75, 660 + b * 115, 0.22, 0);
    }
  } else if (b === 7) {
    addWhoosh(t + BEAT * 0.5, 0.48, 0.34);
    addHat(t, 0.18, true, 0);
  } else if (b < 60) {
    addKick(t, 0.56);
    if (inBar === 1 || inBar === 3) addSnap(t, 0.34, inBar === 1 ? -0.18 : 0.18);
    addHat(t + BEAT * 0.25, 0.08, false, 0.25);
    addHat(t + BEAT * 0.50, 0.16, inBar === 3, -0.22);
    addHat(t + BEAT * 0.75, 0.09, false, 0.28);

    if (inBar === 0) {
      addFunkBass(t, 0.35, root, 0.42);
      addFunkBass(t + BEAT * 0.75, 0.24, root + 12, 0.30);
    } else if (inBar === 1) {
      addFunkBass(t + BEAT * 0.5, 0.28, root + 7, 0.34);
    } else if (inBar === 2) {
      addFunkBass(t, 0.30, root, 0.38);
      addFunkBass(t + BEAT * 0.5, 0.26, root + 10, 0.32);
    } else {
      addFunkBass(t + BEAT * 0.25, 0.22, root + 12, 0.30);
      addFunkBass(t + BEAT * 0.75, 0.20, root + 7, 0.28);
    }

    if (inBar === 0) addCrystalChord(t, 0.85, chord, 0.24, false);
    if (inBar === 2) addCrystalChord(t + BEAT * 0.5, 0.42, chord, 0.18, true);

    if (b === 58 || b === 59) {
      addSnap(t, 0.42, 0);
      addPop(t, 460, 1320, 0.28, 0);
      if (b === 59) addWhoosh(t + BEAT * 0.5, 0.46, 0.36);
    }
  } else if (b === 60) {
    addKick(t, 0.65);
    addCrystalChord(t, 3.2, [43, 55, 62, 67, 71, 74, 79], 0.38, false);
    addPop(t, 560, 1560, 0.22, 0);
  } else if (b === 64) {
    addKick(t, 0.46);
    addCrystalChord(t, 2.2, [48, 55, 60, 64, 67, 74], 0.28, false);
  } else if (b === 67) {
    const tEnd = 67.5 * BEAT;
    addClick(tEnd, 2900, 0.22, 0);
    addCrystalChord(tEnd, 2.3, [55, 67, 71, 74, 79], 0.34, false);
  }
}

/* 精准画面 UI 触感音效 */
[16, 28, 40, 52].forEach(b => addWhoosh(b * BEAT, 0.34, 0.24));
addPop(16 * BEAT + 0.12, 240, 720, 0.26, 0);
[0.95, 1.35, 1.75].forEach((off, i) => addPop(16 * BEAT + off, 540 + i * 110, 1020 + i * 160, 0.22, (i - 1) * 0.35));

// Act 4 四档思考深度推杆阶梯声：LOW -> MED -> HIGH -> XHIGH!
[0.20, 0.52, 0.86].forEach((off, i) => {
  addClick(28 * BEAT + off, 2100 + i * 480, 0.34, (i - 1) * 0.25);
  addCrystalChord(28 * BEAT + off, 0.45, [67 + i * 4, 74 + i * 4], 0.14, true);
});
[2.10, 2.80, 3.50, 4.20].forEach((off, i) => addPop(28 * BEAT + off, 760 + i * 95, 1340 + i * 145, 0.20, (i - 1.5) * 0.25));

// Act 5 Bento Wall 6 张 3D 卡片飞入连响！
[0.02, 0.20, 0.38, 0.56, 0.74, 0.92].forEach((off, i) => {
  addPop(40 * BEAT + off, 320 + i * 68, 780 + i * 120, 0.26, (i % 2 === 0 ? -0.35 : 0.35));
  addClick(40 * BEAT + off, 2200 + i * 220, 0.14, 0);
});

// Act 6 白棚 3D 玻璃柱冲刺
addWhoosh(52 * BEAT + 0.32, 0.45, 0.24);
addWhoosh(52 * BEAT + 1.05, 0.45, 0.26);

const dL = [941, 1627, 2503], dR = [1033, 1741, 2671];
const rL = new Float32Array(N), rR = new Float32Array(N);
for (let k = 0; k < 3; k++) {
  const g = 0.15 / (k + 1), a = dL[k], b = dR[k];
  for (let i = 0; i < N; i++) {
    if (i >= a) rL[i] += L[i - a] * g + rR[i - a] * 0.22;
    if (i >= b) rR[i] += R[i - b] * g + rL[i - b] * 0.22;
  }
}

const pcm = Buffer.alloc(N * 4);
const fadeOut = Math.floor(SR * 0.45);
for (let i = 0; i < N; i++) {
  const fade = i > N - fadeOut ? (N - i) / fadeOut : 1;
  const sL = Math.tanh((L[i] + rL[i] * 0.32) * 1.18) * 0.92 * fade;
  const sR = Math.tanh((R[i] + rR[i] * 0.32) * 1.18) * 0.92 * fade;
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), i * 4);
  pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), i * 4 + 2);
}

const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4);
hdr.write('WAVE', 8); hdr.write('fmt ', 12);
hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28);
hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);

const outWav = resolve(dirname(fileURLToPath(import.meta.url)), '../final/gemini_beat_128bpm.wav');
writeFileSync(outWav, Buffer.concat([hdr, pcm]));
console.log(`Generated 128 BPM Gemini 4 soundtrack (${TOTAL.toFixed(2)}s): ${outWav}`);
