/* =========================================================================
   render-apple-audio.mjs —— 128 BPM 苹果商业广告级律动电音 + 触感 UI 音效合成器
   完全对齐 72 拍 (33.75s) 每一个切镜、响指、开关喀哒、表冠滴答与 Bento 弹出！
   ========================================================================= */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const BPM = 128;
const BEAT = 60 / BPM;     // 0.46875s
const TOTAL = 72 * BEAT;   // 33.75s
const N = Math.floor(SR * TOTAL);

const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 1282026;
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

/* 干脆利落的苹果风 Tight Punchy Kick */
function addKick(t0, amp = 0.62) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.24 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const f = 175 * Math.exp(-t * 36) + 46;
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 25) * Math.exp(-t * 14);
    const click = Math.sin(2 * Math.PI * 1900 * t) * Math.exp(-t * 160) * 0.25;
    mix(idx, (Math.sin(ph) * env + click) * amp, 0);
  }
}

/* 清脆响指 / 拍手 (Apple "Don't Blink" 灵魂打击乐!) */
function addSnap(t0, amp = 0.34, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.11 * SR);
  let bp = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    // 双层微延迟瞬态营造真实清脆响指/击掌质感
    const burst = Math.exp(-t * 48) + 0.65 * Math.exp(-Math.max(0, t - 0.011) * 58) * (t > 0.011 ? 1 : 0);
    const n = rnd() * 2 - 1;
    lp += 0.24 * (n - lp);
    bp = n - lp;
    const tonal = Math.sin(2 * Math.PI * 2350 * t) * Math.exp(-t * 65) * 0.22;
    mix(idx, (bp * burst * 0.72 + tonal) * amp, pan);
  }
}

/* 16 分音符律动闭镲 Hi-hat */
function addHat(t0, amp = 0.14, open = false, pan = 0.18) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor((open ? 0.18 : 0.045) * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.94; prev = n;
    mix(idx, hp * Math.exp(-t * (open ? 18 : 90)) * amp, pan);
  }
}

/* Funky 弹性合成贝斯 Pluck Bass（切分律动，彻底告别呆滞！） */
function addFunkBass(t0, dur, midi, amp = 0.36) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  const f = hz(midi);
  let ph = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    ph += (2 * Math.PI * f) / SR;
    const saw = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
    const sq = Math.sin(ph) >= 0 ? 0.6 : -0.6;
    const raw = saw * 0.65 + sq * 0.35;
    // 弹性滤波器敲击感
    const cut = 0.04 + 0.36 * Math.exp(-t * 16);
    lp += cut * (raw - lp);
    const env = Math.min(1, i / 40) * Math.exp(-t * (3.2 / Math.max(0.18, dur)));
    mix(idx, (lp + Math.sin(ph) * 0.45) * env * amp, 0);
  }
}

/* 明亮现代苹果风电钢/合成和弦 (Bright Rhodes / Pluck Chords) */
function addAppleChord(t0, dur, midis, amp = 0.22, staccato = false) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  midis.forEach((m, k) => {
    const f = hz(m);
    const pan = ((k / Math.max(1, midis.length - 1)) * 2 - 1) * 0.55;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i; if (idx >= N) break;
      const t = i / SR;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * (staccato ? 6.5 : 1.7));
      const v = Math.sin(2 * Math.PI * f * t) * 0.68
              + Math.sin(2 * Math.PI * f * 2 * t) * 0.22 * Math.exp(-t * 5)
              + Math.sin(2 * Math.PI * f * 3 * t) * 0.09 * Math.exp(-t * 10);
      mix(idx, v * env * (amp / Math.sqrt(midis.length)), pan);
    }
  });
}

/* 苹果 UI 触感气泡 Pop / Bento 弹出音效 */
function addPop(t0, f1, f2, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.085 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const u = i / len;
    const f = f1 * Math.pow(f2 / f1, u);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 20) * Math.pow(1 - u, 2.2);
    mix(idx, Math.sin(ph) * env * amp, pan);
  }
}

/* 苹果开关清脆喀哒 / 表冠微振动 Click */
function addClick(t0, freq = 2600, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.032 * SR);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const v = (Math.sin(2 * Math.PI * freq * t) + Math.sin(2 * Math.PI * freq * 1.62 * t) * 0.5) * Math.exp(-t * 140);
    mix(idx, v * amp, pan);
  }
}

/* 丝滑空气 Whip Whoosh 切镜扫频 */
function addWhoosh(tCenter, dur = 0.36, amp = 0.22) {
  const s0 = Math.floor((tCenter - dur / 2) * SR);
  const len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / len;
    const env = Math.sin(u * Math.PI);
    const n = rnd() * 2 - 1;
    const cut = 0.04 + 0.34 * env;
    lp += cut * (n - lp);
    mix(idx, (n - lp) * env * env * amp, (u - 0.5) * 0.7);
  }
}

/* =================== 编曲总谱：72 拍 @ 128 BPM (F# Major / Eb Minor 极亮时尚调式!) =================== */
// F# Major / Eb Minor 五声时尚电子律动，极其明亮、现代、上头！
const CHORDS = [
  [54, 61, 66, 70, 73], // F#maj9
  [51, 58, 63, 66, 70], // D#m9
  [47, 54, 59, 63, 66], // Bmaj9
  [49, 56, 61, 65, 68]  // C#9
];
const BASS_ROOTS = [42, 39, 35, 37]; // F#2, D#2, B1, C#2

/* ---- 1. 全曲 128 BPM 精准打击乐与切分 Funk 贝斯骨架 ---- */
for (let b = 0; b < 72; b++) {
  const t = b * BEAT;
  const bar = Math.floor(b / 4);
  const inBar = b % 4;
  const root = BASS_ROOTS[bar % 4];
  const chord = CHORDS[bar % 4];

  // Act 1 (Beats 0..7): "Don't Blink" 极简干脆响指 + 敲击！
  if (b < 7) {
    addKick(t, 0.52);
    addSnap(t, 0.32, (b % 2 === 0 ? -0.25 : 0.25));
    if (b >= 5) {
      // Beats 5-6 半拍快剪双响！
      addPop(t, 380, 920, 0.24, -0.3);
      addPop(t + BEAT * 0.5, 480, 1180, 0.26, 0.3);
      addSnap(t + BEAT * 0.5, 0.28, 0.2);
    } else {
      addPop(t, 280 + b * 70, 620 + b * 110, 0.22, 0);
    }
  } else if (b === 7) {
    // Beat 7: 蓄力扫频直冲主标 Drop!
    addWhoosh(t + BEAT * 0.5, 0.48, 0.34);
    addHat(t, 0.18, true, 0);
  }
  // Acts 2..6 (Beats 8..59): 完整时尚 128 BPM 苹果发布会上头电音律动！
  else if (b < 60) {
    // 四拍底鼓
    addKick(t, 0.56);
    // 2、4 拍清脆击掌响指
    if (inBar === 1 || inBar === 3) addSnap(t, 0.34, inBar === 1 ? -0.18 : 0.18);
    // 16 分切分踩镲律动
    addHat(t + BEAT * 0.25, 0.08, false, 0.25);
    addHat(t + BEAT * 0.50, 0.16, inBar === 3, -0.22);
    addHat(t + BEAT * 0.75, 0.09, false, 0.28);

    // 弹性切分 Funk 贝斯线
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

    // 明亮电钢和弦切分点缀
    if (inBar === 0) addAppleChord(t, 0.85, chord, 0.24, false);
    if (inBar === 2) addAppleChord(t + BEAT * 0.5, 0.42, chord, 0.18, true);

    // Beats 58-59 高能快剪连击冲刺终章！
    if (b === 58 || b === 59) {
      addSnap(t, 0.42, 0);
      addPop(t, 440, 1240, 0.28, 0);
      if (b === 59) addWhoosh(t + BEAT * 0.5, 0.46, 0.36);
    }
  }
  // Act 7 (Beats 60..71): 辉煌明亮的苹果终章 + 极简纯白谢幕单音！
  else if (b === 60) {
    addKick(t, 0.65);
    addAppleChord(t, 3.2, [42, 54, 61, 66, 70, 73, 78], 0.38, false); // F#maj9 耀眼绽放！
    addPop(t, 520, 1480, 0.22, 0);
  } else if (b === 64) {
    addKick(t, 0.46);
    addAppleChord(t, 2.2, [47, 54, 59, 63, 66, 73], 0.28, false);
  } else if (b === 67) {
    // 经典白底谢幕页切入瞬间 (Beat 67.5)：一颗极其干净、高级、辨识度拉满的苹果式单音和弦！
    const tEnd = 67.5 * BEAT;
    addClick(tEnd, 2800, 0.22, 0);
    addAppleChord(tEnd, 2.3, [54, 66, 70, 73, 78], 0.32, false);
  }
}

/* ---- 2. 精准贴合画面的苹果触感 UI 音效（精确到毫秒！） ---- */
// 每次场景切换丝滑 Whoosh
[16, 28, 40, 52].forEach(b => addWhoosh(b * BEAT, 0.34, 0.24));

// Act 3 Dynamic Island 展开 + 3 颗胶囊弹入
addPop(16 * BEAT + 0.22, 220, 680, 0.26, 0);
[1.4, 1.85, 2.3].forEach((off, i) => addPop(16 * BEAT + off, 520 + i * 110, 960 + i * 160, 0.22, (i - 1) * 0.35));

// Act 4 iOS 开关啪嗒拨开 + Apple Watch 表冠高速滴答 + 4 声绿勾提示音！
addClick(28 * BEAT + 0.52, 2400, 0.36, 0);
addPop(28 * BEAT + 0.53, 360, 880, 0.24, 0);
for (let k = 0; k < 14; k++) {
  addClick(28 * BEAT + 1.65 + k * 0.16, 3600 + k * 120, 0.11, Math.sin(k) * 0.3);
}
[2.15, 2.85, 3.55, 4.25].forEach((off, i) => {
  addPop(28 * BEAT + off, 740 + i * 90, 1280 + i * 140, 0.20, (i - 1.5) * 0.25);
});

// Act 5 Apple Bento Grid 6 张卡片错拍连环弹入！
[0.05, 0.24, 0.44, 0.64, 0.84, 1.04].forEach((off, i) => {
  addPop(40 * BEAT + off, 300 + i * 65, 760 + i * 120, 0.26, (i % 2 === 0 ? -0.35 : 0.35));
  addClick(40 * BEAT + off, 2100 + i * 220, 0.14, 0);
});

// Act 6 两根基准柱竞速上升光效
addWhoosh(52 * BEAT + 0.42, 0.45, 0.24);
addWhoosh(52 * BEAT + 1.22, 0.45, 0.26);

/* ---- 3. 精致明亮空气感短混响 + 商业母带限幅 ---- */
const dL = [941, 1627, 2503];
const dR = [1033, 1741, 2671];
const rL = new Float32Array(N);
const rR = new Float32Array(N);
for (let k = 0; k < 3; k++) {
  const g = 0.15 / (k + 1);
  const a = dL[k], b = dR[k];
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

const outWav = resolve(dirname(fileURLToPath(import.meta.url)), '../final/apple_beat_128bpm.wav');
writeFileSync(outWav, Buffer.concat([hdr, pcm]));
console.log(`Generated 128 BPM Apple commercial soundtrack (${TOTAL.toFixed(2)}s): ${outWav}`);
