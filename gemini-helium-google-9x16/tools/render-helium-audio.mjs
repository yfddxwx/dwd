/* =========================================================================
   render-helium-audio.mjs —— 132 BPM 明快轻盈 C Major 谷歌发布会律动电音 + 触感 UI 音效
   精确对齐 Gemini Helium 9:16 全片 80 拍 (36.36s)：
   - Google 标志性轻快马林巴晶振主音 + 五档思维升调卡点 + 六卡 Bento 连响 + 谷歌四音谢幕钟声
   ========================================================================= */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const BPM = 132;
const BEAT = 60 / BPM; // 0.454545s
const TOTAL = 80 * BEAT; // 36.3636s
const N = Math.floor(SR * TOTAL);

const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 20261218;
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

function addKick(t0, amp = 0.58) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.22 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const f = 186 * Math.exp(-t * 38) + 52;
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 22) * Math.exp(-t * 15);
    const click = Math.sin(2 * Math.PI * 2250 * t) * Math.exp(-t * 170) * 0.22;
    mix(idx, (Math.sin(ph) * env + click) * amp, 0);
  }
}

function addSnap(t0, amp = 0.34, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.10 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const burst = Math.exp(-t * 50) + 0.65 * Math.exp(-Math.max(0, t - 0.010) * 60) * (t > 0.010 ? 1 : 0);
    const n = rnd() * 2 - 1;
    lp += 0.24 * (n - lp);
    const tonal = Math.sin(2 * Math.PI * 2640 * t) * Math.exp(-t * 72) * 0.22;
    mix(idx, ((n - lp) * burst * 0.72 + tonal) * amp, pan);
  }
}

function addHat(t0, amp = 0.13, open = false, pan = 0.18) {
  const s0 = Math.floor(t0 * SR), len = Math.floor((open ? 0.16 : 0.042) * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.94; prev = n;
    mix(idx, hp * Math.exp(-t * (open ? 19 : 94)) * amp, pan);
  }
}

/* 轻弹富有空气感的 Helium 贝斯 */
function addHeliumBass(t0, dur, midi, amp = 0.34) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  const f = hz(midi);
  let ph = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    ph += (2 * Math.PI * f) / SR;
    const saw = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
    const tri = 1 - 4 * Math.abs(((ph / (2 * Math.PI)) % 1) - 0.5);
    const cut = 0.045 + 0.34 * Math.exp(-t * 17);
    lp += cut * ((saw * 0.52 + tri * 0.48) - lp);
    const env = Math.min(1, i / 36) * Math.exp(-t * (3.4 / Math.max(0.16, dur)));
    mix(idx, (lp + Math.sin(ph) * 0.48) * env * amp, 0);
  }
}

/* 谷歌发布会标志性轻快马林巴-水晶弹拨（Marimba/Kalimba Pluck） */
function addGooglePluck(t0, midi, amp = 0.20, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.28 * SR);
  const f = hz(midi);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 12.5);
    const body = Math.sin(2 * Math.PI * f * t) * 0.72
               + Math.sin(2 * Math.PI * f * 3.98 * t) * 0.22 * Math.exp(-t * 28)
               + Math.sin(2 * Math.PI * f * 2.0 * t) * 0.14 * Math.exp(-t * 18);
    mix(idx, body * env * amp, pan);
  }
}

/* 清透明亮谷歌风玻璃和弦 */
function addGlassChord(t0, dur, midis, amp = 0.22, staccato = false) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  midis.forEach((m, k) => {
    const f = hz(m);
    const pan = ((k / Math.max(1, midis.length - 1)) * 2 - 1) * 0.56;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i; if (idx >= N) break;
      const t = i / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * (staccato ? 6.4 : 1.72));
      const v = Math.sin(2 * Math.PI * f * t) * 0.68
              + Math.sin(2 * Math.PI * f * 2 * t) * 0.22 * Math.exp(-t * 5.2)
              + Math.sin(2 * Math.PI * f * 3 * t) * 0.08 * Math.exp(-t * 11);
      mix(idx, v * env * (amp / Math.sqrt(midis.length)), pan);
    }
  });
}

function addPop(t0, f1, f2, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.082 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const u = i / len;
    const f = f1 * Math.pow(f2 / f1, u);
    ph += (2 * Math.PI * f) / SR;
    mix(idx, Math.sin(ph) * Math.min(1, i / 18) * Math.pow(1 - u, 2.2) * amp, pan);
  }
}

function addClick(t0, freq = 2850, amp = 0.24, pan = 0) {
  const s0 = Math.floor(t0 * SR), len = Math.floor(0.030 * SR);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx >= N) break;
    const t = i / SR;
    mix(idx, (Math.sin(2 * Math.PI * freq * t) + Math.sin(2 * Math.PI * freq * 1.58 * t) * 0.45) * Math.exp(-t * 145) * amp, pan);
  }
}

function addWhoosh(tCenter, dur = 0.36, amp = 0.22) {
  const s0 = Math.floor((tCenter - dur / 2) * SR), len = Math.floor(dur * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= N) continue;
    const u = i / len, env = Math.sin(u * Math.PI), n = rnd() * 2 - 1;
    lp += (0.045 + 0.36 * env) * (n - lp);
    mix(idx, (n - lp) * env * env * amp, (u - 0.5) * 0.72);
  }
}

/* =================== C Major / Fmaj9 轻快明亮 132 BPM 总谱 =================== */
const CHORDS = [
  [60, 64, 67, 71, 74], // Cmaj9
  [57, 60, 64, 67, 71], // Am9
  [53, 57, 60, 64, 67], // Fmaj9
  [55, 59, 62, 67, 71]  // G6/9
];
const BASS_ROOTS = [36, 45, 41, 43]; // C2, A2, F2, G2
const ARP_PAT = [
  [72, 76, 79, 83, 84, 79, 76, 74],
  [69, 72, 76, 79, 81, 76, 72, 71],
  [65, 69, 72, 76, 79, 76, 72, 69],
  [67, 71, 74, 79, 83, 79, 74, 71]
];

for (let b = 0; b < 80; b++) {
  const t = b * BEAT;
  const bar = Math.floor(b / 4);
  const inBar = b % 4;
  const root = BASS_ROOTS[bar % 4];
  const chord = CHORDS[bar % 4];
  const arp = ARP_PAT[bar % 4];

  if (b < 6) {
    // Act 1 黄金 3 秒钩子：强力弹性鼓点 + 谷歌气泡上扬音
    addKick(t, 0.54);
    addSnap(t, 0.34, b % 2 === 0 ? -0.24 : 0.24);
    if (b >= 4) {
      addPop(t, 440, 1020, 0.25, -0.32);
      addPop(t + BEAT * 0.5, 540, 1340, 0.27, 0.32);
      addSnap(t + BEAT * 0.5, 0.28, 0.2);
      addGooglePluck(t, 72 + (b - 4) * 5, 0.20, -0.25);
      addGooglePluck(t + BEAT * 0.5, 76 + (b - 4) * 5, 0.22, 0.25);
    } else {
      addPop(t, 330 + b * 85, 720 + b * 125, 0.24, 0);
      addGooglePluck(t, [72, 76, 79, 84][b], 0.22, (b - 1.5) * 0.25);
    }
  } else if (b < 8) {
    // Beats 6..8: 谷歌四点高速旋涡汇聚加速上升
    addGooglePluck(t, 72 + (b - 6) * 4, 0.20, -0.3);
    addGooglePluck(t + BEAT * 0.5, 76 + (b - 6) * 4, 0.22, 0.3);
    if (b === 7) {
      addWhoosh(t + BEAT * 0.55, 0.52, 0.38);
      addHat(t, 0.20, true, 0);
    }
  } else if (b < 68) {
    // 主体全速推进（Act 2 ~ Act 6）
    addKick(t, 0.56);
    if (inBar === 1 || inBar === 3) addSnap(t, 0.34, inBar === 1 ? -0.18 : 0.18);
    addHat(t + BEAT * 0.25, 0.08, false, 0.24);
    addHat(t + BEAT * 0.50, 0.15, inBar === 3, -0.22);
    addHat(t + BEAT * 0.75, 0.09, false, 0.28);

    // 轻快谷歌风 8 分音符马林巴晶振织体
    addGooglePluck(t, arp[(inBar * 2) % 8], 0.14, -0.34);
    addGooglePluck(t + BEAT * 0.5, arp[(inBar * 2 + 1) % 8], 0.13, 0.34);

    if (inBar === 0) {
      addHeliumBass(t, 0.34, root, 0.40);
      addHeliumBass(t + BEAT * 0.75, 0.22, root + 12, 0.28);
    } else if (inBar === 1) {
      addHeliumBass(t + BEAT * 0.5, 0.26, root + 7, 0.32);
    } else if (inBar === 2) {
      addHeliumBass(t, 0.28, root, 0.36);
      addHeliumBass(t + BEAT * 0.5, 0.24, root + 12, 0.30);
    } else {
      addHeliumBass(t + BEAT * 0.25, 0.20, root + 12, 0.28);
      addHeliumBass(t + BEAT * 0.75, 0.18, root + 7, 0.26);
    }

    if (inBar === 0) addGlassChord(t, 0.82, chord, 0.23, false);
    if (inBar === 2) addGlassChord(t + BEAT * 0.5, 0.40, chord, 0.17, true);

    // Beats 66, 67: "更轻。" / "无界。" 高潮双拍重击
    if (b === 66 || b === 67) {
      addSnap(t, 0.44, 0);
      addPop(t, 480, 1400, 0.30, 0);
      if (b === 67) addWhoosh(t + BEAT * 0.5, 0.46, 0.38);
    }
  } else if (b === 68) {
    // Act 7 氦晶终章大爆发
    addKick(t, 0.64);
    addGlassChord(t, 3.0, [48, 60, 64, 67, 71, 74, 79], 0.38, false);
    addPop(t, 560, 1620, 0.24, 0);
  } else if (b === 72) {
    addKick(t, 0.44);
    addGlassChord(t, 2.0, [53, 60, 64, 67, 72, 76], 0.28, false);
  } else if (b === 75) {
    // 纯白官方 Google DeepMind 谢幕页：经典谷歌明亮四音晶钟 C5 -> E5 -> G5 -> C6!
    const notes = [72, 76, 79, 84];
    notes.forEach((m, idx) => {
      addGooglePluck(t + idx * 0.085, m, 0.26, (idx - 1.5) * 0.24);
    });
    addGlassChord(t + 0.16, 2.2, [60, 67, 72, 76, 79, 84], 0.34, false);
  }
}

/* =================== 精准画面 UI 触感音效 =================== */
[18, 30, 42, 56].forEach(b => addWhoosh(b * BEAT, 0.34, 0.24));

// Act 3 工作台入场 & 3 胶囊弹出
addPop(18 * BEAT + 0.10, 260, 760, 0.26, 0);
[0.85, 1.25, 1.65].forEach((off, i) => addPop(18 * BEAT + off, 540 + i * 115, 1060 + i * 165, 0.23, (i - 1) * 0.34));

// Act 4 五档思维推杆阶梯声：MINIMAL -> LOW -> MEDIUM -> HIGH -> XHIGH!
const gearNotes = [72, 74, 76, 79, 84];
[0.42, 0.84, 1.26, 1.66].forEach((off, i) => {
  addClick(30 * BEAT + off, 2000 + i * 420, 0.34, (i - 1.5) * 0.24);
  addGooglePluck(30 * BEAT + off, gearNotes[i + 1], 0.24, (i - 1.5) * 0.24);
});
// Act 4 Phase B 4 张毛玻璃卡片激活声
[0.28, 0.62, 0.96, 1.30].forEach((off, i) => {
  addPop(30 * BEAT + 2.30 + off, 740 + i * 100, 1340 + i * 150, 0.20, (i % 2 === 0 ? -0.28 : 0.28));
});

// Act 5 竖屏 Bento Wall 6 张 3D 卡片弹跳连响
[0.02, 0.22, 0.42, 0.62, 0.82, 1.02].forEach((off, i) => {
  addPop(42 * BEAT + off, 340 + i * 68, 820 + i * 124, 0.26, (i % 2 === 0 ? -0.34 : 0.34));
  addClick(42 * BEAT + off, 2250 + i * 210, 0.15, 0);
});

// Act 6 纯白谷歌棚 3 座液态玻璃塔升腾声 + Gray Swan 安全徽章声
[0.14, 0.56, 0.98].forEach((off, i) => {
  addWhoosh(56 * BEAT + off + 0.18, 0.42, 0.24);
  addGooglePluck(56 * BEAT + off + 0.08, [72, 76, 84][i], 0.22, (i - 1) * 0.32);
});
addClick(56 * BEAT + 1.58, 3100, 0.24, 0);

/* 立体声轻清混响 + 母带软限幅 */
const dL = [929, 1607, 2477], dR = [1019, 1723, 2657];
const rL = new Float32Array(N), rR = new Float32Array(N);
for (let k = 0; k < 3; k++) {
  const g = 0.14 / (k + 1), a = dL[k], b = dR[k];
  for (let i = 0; i < N; i++) {
    if (i >= a) rL[i] += L[i - a] * g + rR[i - a] * 0.20;
    if (i >= b) rR[i] += R[i - b] * g + rL[i - b] * 0.20;
  }
}

const pcm = Buffer.alloc(N * 4);
const fadeOut = Math.floor(SR * 0.48);
for (let i = 0; i < N; i++) {
  const fade = i > N - fadeOut ? (N - i) / fadeOut : 1;
  const sL = Math.tanh((L[i] + rL[i] * 0.30) * 1.16) * 0.92 * fade;
  const sR = Math.tanh((R[i] + rR[i] * 0.30) * 1.16) * 0.92 * fade;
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

const finalDir = resolve(dirname(fileURLToPath(import.meta.url)), '../final');
mkdirSync(finalDir, { recursive: true });
const outWav = resolve(finalDir, 'helium_google_132bpm.wav');
writeFileSync(outWav, Buffer.concat([hdr, pcm]));
console.log(`Generated 132 BPM Google Gemini Helium soundtrack (${TOTAL.toFixed(2)}s): ${outWav}`);
