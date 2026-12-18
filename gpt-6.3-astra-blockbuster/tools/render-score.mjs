/* =========================================================================
   render-score.mjs —— 46 秒好莱坞 IMAX 史诗混合管弦电影配乐离线合成器
   对标《星际穿越》《沙丘》：巨型铜管 BRAAAM / 太鼓战鼓 / 管风琴琶音 / 弦乐齐奏 / 切幕气爆
   48kHz 16-bit 立体声无损 WAV
   ========================================================================= */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const DUR = 46.0;
const N = Math.floor(SR * DUR);

const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 20261211;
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

/* 1. 好莱坞巨型铜管 BRAAAM（多层失谐铜管锯齿 + 二阶谐振低通包络 + 极低频冲击） */
function addBraaam(t0, dur, midiRoot, amp = 0.52) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  const baseF = hz(midiRoot);
  const detunes = [-0.011, -0.004, 0.0, 0.0045, 0.012];
  const pans = [-0.55, -0.25, 0.0, 0.25, 0.55];

  detunes.forEach((dt, vi) => {
    const f0 = baseF * (1 + dt);
    const fSub = baseF * 0.5;
    let ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, phSub = 0;
    let lp1 = 0, lp2 = 0;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i;
      if (idx >= N) break;
      const u = i / len;
      const t = i / SR;
      // 略微下滑的电影铜管怒吼音高
      const pitchBend = 1.0 - 0.018 * Math.pow(u, 1.5);
      ph1 += (2 * Math.PI * f0 * pitchBend) / SR;
      ph2 += (2 * Math.PI * f0 * 2.0 * pitchBend) / SR;
      phSub += (2 * Math.PI * fSub * pitchBend) / SR;

      const saw1 = 2 * ((ph1 / (2 * Math.PI)) % 1) - 1;
      const saw2 = 2 * ((ph2 / (2 * Math.PI)) % 1) - 1;
      const raw = saw1 * 0.65 + saw2 * 0.35;

      // 铜管亮度扫频：起音骤亮 -> 厚重延音
      const cut = 0.04 + 0.24 * Math.exp(-t * 2.4) + 0.06 * Math.sin(u * Math.PI);
      lp1 += cut * (raw - lp1);
      lp2 += cut * (lp1 - lp2);

      const atk = Math.min(1, t / 0.055);
      const rel = Math.pow(1 - u, 1.65);
      const val = (lp2 * 0.85 + Math.sin(phSub) * 0.55) * atk * rel * (amp / detunes.length) * 2.4;
      mix(idx, val, pans[vi]);
    }
  });
}

/* 2. 史诗太鼓 / 电影重低音战鼓（Sub Drop + 鼓皮瞬态冲击） */
function addTaiko(t0, amp = 0.58, pan = 0, pitch = 1.0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.65 * SR);
  let ph = 0, prevN = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const f = (165 * Math.exp(-t * 26.0) + 41.0) * pitch;
    ph += (2 * Math.PI * f) / SR;
    const body = Math.sin(ph) * Math.exp(-t * 5.2);
    const n = rnd() * 2 - 1;
    const slap = (n * 0.5 + prevN * 0.5) * Math.exp(-t * 48.0) * 0.55;
    prevN = n;
    const env = Math.min(1, i / 45);
    mix(idx, (body + slap) * env * amp, pan);
  }
}

/* 3. 深空极低频冲击跌落 (Sub-Bass Impact Drop 110Hz -> 30Hz) */
function addSubDrop(t0, dur = 1.6, amp = 0.62) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const u = i / len;
    const f = 108 * Math.pow(30 / 108, Math.pow(u, 0.55));
    ph += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / 80) * Math.pow(1 - u, 1.8);
    mix(idx, Math.sin(ph) * env * amp, 0);
  }
}

/* 4. 电影切幕反向上升气爆 / Shepard 紧张度拉升 Riser */
function addRiser(tStart, tHit, amp = 0.28) {
  const dur = tHit - tStart;
  const s0 = Math.floor(tStart * SR);
  const len = Math.floor(dur * SR);
  let ph = 0, bp = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const u = i / len;
    const env = Math.pow(u, 2.8);
    const f = 110 * Math.pow(8.5, u * u);
    ph += (2 * Math.PI * f) / SR;
    const n = rnd() * 2 - 1;
    const c = 0.03 + 0.38 * u * u;
    lp += c * (n - lp);
    bp = n - lp;
    const v = (bp * 0.7 + Math.sin(ph) * 0.35) * env * amp;
    mix(idx, v, Math.sin(u * 12) * 0.35);
  }
}

/* 5. 《星际穿越》管风琴 + 宏大弦乐铺底和弦 */
function addOrchestralChord(t0, dur, midis, amp = 0.24, bright = 0.22, attack = 0.55) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  midis.forEach((m, k) => {
    const f = hz(m);
    const pan = midis.length > 1 ? ((k / (midis.length - 1)) * 2 - 1) * 0.68 : 0;
    let ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, ph3 = rnd() * 6.28;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const idx = s0 + i;
      if (idx >= N) break;
      const t = i / SR;
      const u = i / len;
      ph1 += (2 * Math.PI * f) / SR;
      ph2 += (2 * Math.PI * f * 1.0038) / SR;
      ph3 += (2 * Math.PI * f * 0.9962) / SR;

      // 管风琴奇偶泛音 + 宽弦乐叠层
      const raw = (Math.sin(ph1) + Math.sin(ph2) + Math.sin(ph3)) * 0.34
                + Math.sin(ph1 * 2.0) * 0.28
                + Math.sin(ph2 * 3.0) * 0.14
                + (2 * ((ph3 / (2 * Math.PI)) % 1) - 1) * 0.18;
      lp += bright * (raw - lp);

      const atk = Math.min(1, t / attack);
      const rel = Math.min(1, (dur - t) / Math.min(1.4, dur * 0.35));
      const swell = 0.78 + 0.22 * Math.sin(u * Math.PI);
      mix(idx, lp * atk * rel * swell * (amp / Math.sqrt(midis.length)), pan);
    }
  });
}

/* 6. 晶莹管风琴 / 钢琴时钟琶音（《星际穿越》标志性宿命感！） */
function addOrganArp(t0, dur, midi, amp = 0.16, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  const f = hz(midi);
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 3.4);
    const v = Math.sin(2 * Math.PI * f * t) * 0.65
            + Math.sin(2 * Math.PI * f * 2 * t) * 0.24 * Math.exp(-t * 5)
            + Math.sin(2 * Math.PI * f * 3 * t) * 0.10 * Math.exp(-t * 8);
    mix(idx, v * env * amp, pan);
  }
}

/* 7. 精密电影时钟滴答声（强化 24H 持久模式时间流逝压迫感！） */
function addTick(t0, amp = 0.14, pan = 0) {
  const s0 = Math.floor(t0 * SR);
  const len = Math.floor(0.055 * SR);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const n = rnd() * 2 - 1;
    const hp = n - prev * 0.92;
    prev = n;
    const ping = Math.sin(2 * Math.PI * 3400 * t) * 0.45 + hp * 0.75;
    mix(idx, ping * Math.exp(-t * 85) * amp, pan);
  }
}

/* ===================== 46 秒院线电影配乐全曲总谱 (D Minor -> D Major Epic) ===================== */

/* ---- ACT 1 (0.0 - 7.5s): 深空奇点苏醒 ---- */
addSubDrop(0.05, 2.2, 0.58);
addBraaam(0.12, 2.8, 38, 0.36); // 低沉 D1 苏醒号角
addOrchestralChord(0.3, 7.6, [38, 50, 57, 62, 65], 0.28, 0.14, 1.4); // Dm 悬念深空铺底
addOrganArp(4.9, 1.8, 74, 0.12, -0.35);
addOrganArp(5.5, 1.8, 77, 0.12, 0.35);
addOrganArp(6.1, 1.8, 81, 0.14, 0.0);
addRiser(5.9, 7.5, 0.30);

/* ---- ACT 2 (7.5 - 16.0s): 原生视听 · 光影脉冲 ---- */
addSubDrop(7.50, 1.6, 0.62);
addTaiko(7.50, 0.55, 0, 1.0);
addOrchestralChord(7.5, 4.4, [38, 50, 57, 65, 69], 0.28, 0.18, 0.4); // Dm9
addOrchestralChord(11.8, 4.4, [34, 46, 53, 62, 65], 0.30, 0.20, 0.4); // Bbmaj7
// 脉冲心跳低音 + 晶莹星光琶音
const arp2 = [62, 69, 74, 69, 65, 69, 74, 77];
for (let i = 0; i < 16; i++) {
  const t = 7.75 + i * 0.5;
  if (t >= 15.6) break;
  addOrganArp(t, 0.9, arp2[i % arp2.length], 0.13, Math.sin(i * 1.1) * 0.55);
  if (i % 4 === 0) addTaiko(t, 0.34, -0.15, 1.15);
  if (i % 4 === 2) addTick(t, 0.13, 0.35);
}
addRiser(14.5, 16.0, 0.32);

/* ---- ACT 3 (16.0 - 25.5s): 24H 持久自主 · 《星际穿越》管风琴时钟推演 ---- */
addSubDrop(16.00, 1.6, 0.60);
addBraaam(16.02, 2.2, 38, 0.38);
addOrchestralChord(16.0, 4.8, [36, 48, 55, 64, 67], 0.30, 0.22, 0.5); // C
addOrchestralChord(20.6, 5.1, [33, 45, 52, 60, 64], 0.34, 0.26, 0.5); // Am -> 蓄势抬升
// 连续精密 16 分音符时钟滴答 + 宿命感管风琴循环琶音
const arp3 = [64, 69, 72, 76, 72, 69, 64, 69, 65, 69, 74, 77, 74, 69, 65, 69];
for (let i = 0; i < 36; i++) {
  const t = 16.2 + i * 0.25;
  if (t >= 25.2) break;
  addOrganArp(t, 0.55, arp3[i % arp3.length], 0.11 + (i / 36) * 0.05, Math.sin(i * 0.65) * 0.55);
  if (i % 2 === 0) addTick(t, 0.14, (i % 4 === 0 ? -0.35 : 0.35));
  if (i % 8 === 0) addTaiko(t, 0.42 + (i / 36) * 0.15, 0, 1.0);
}
addRiser(23.8, 25.5, 0.38);

/* ---- ACT 4 (25.5 - 32.0s): 百万上下文超光速冲刺 ---- */
addSubDrop(25.50, 1.6, 0.68);
addBraaam(25.50, 2.4, 38, 0.48);
addOrchestralChord(25.5, 3.4, [34, 46, 58, 62, 69, 74], 0.36, 0.30, 0.25); // Bbmaj7 高能
addOrchestralChord(28.8, 3.4, [36, 48, 60, 64, 72, 76], 0.40, 0.34, 0.25); // Csus -> 蓄爆
// 密集战鼓驱动推进
for (let i = 0; i < 24; i++) {
  const t = 25.5 + i * 0.25;
  if (t >= 31.8) break;
  if (i % 2 === 0) addTaiko(t, i % 4 === 0 ? 0.58 : 0.38, (i % 4 === 0 ? -0.2 : 0.25), i % 4 === 0 ? 0.95 : 1.25);
  addOrganArp(t, 0.38, 62 + [0, 7, 12, 14, 15, 19][i % 6], 0.14, Math.cos(i * 0.9) * 0.6);
}
addRiser(30.2, 32.0, 0.46);

/* ---- ACT 5 (32.0 - 36.5s): 黑洞基准双连击高潮！(ZERO VO · 纯院线音爆!) ---- */
// 冲击 1：67.3% Terminal-Bench 4.1
addSubDrop(32.00, 1.8, 0.74);
addBraaam(32.00, 2.1, 38, 0.68);
addTaiko(32.00, 0.72, 0, 0.9);
addTaiko(32.50, 0.44, -0.4, 1.2);
addTaiko(33.00, 0.50, 0.4, 1.1);
addTaiko(33.50, 0.54, -0.3, 1.0);
addTaiko(33.75, 0.48, 0.3, 1.2);
addTaiko(34.00, 0.58, 0.0, 1.15);

// 冲击 2：71.7% Vals Index v2.3
addSubDrop(34.30, 1.9, 0.76);
addBraaam(34.30, 2.2, 41, 0.72); // F1 拔高半音阶张力！
addTaiko(34.30, 0.75, 0, 0.88);
addTaiko(34.80, 0.52, -0.35, 1.15);
addTaiko(35.30, 0.58, 0.35, 1.05);
addTaiko(35.65, 0.52, -0.25, 1.25);
addTaiko(35.95, 0.60, 0.25, 1.15);
addTaiko(36.22, 0.65, 0.0, 1.3);
addRiser(34.9, 36.5, 0.55);

/* ---- ACT 6 (36.5 - 46.0s): 星辰降临史诗终章（D Major 辉煌圣咏和弦！） ---- */
addSubDrop(36.50, 2.8, 0.72);
addTaiko(36.50, 0.70, 0, 0.86);
addBraaam(36.52, 3.2, 38, 0.46); // 辉煌低音托底
// 宽银幕辉煌 Dadd9 管弦齐奏（从暗涌转为圣洁耀眼的星辰光明！）
addOrchestralChord(36.55, 8.8, [38, 50, 57, 62, 66, 69, 76, 81], 0.44, 0.28, 0.55);
// 缓缓散落的晶莹星光终音
[37.4, 38.6, 39.8, 41.2, 42.6].forEach((t, k) => {
  addOrganArp(t, 2.6, [74, 78, 81, 86, 88][k], 0.13, (k - 2) * 0.28);
});

/* ===================== 巨型音乐厅立体声混响 + 院线母带软限幅 ===================== */
const dL = [1553, 2411, 3769, 5303, 7127];
const dR = [1667, 2593, 3947, 5527, 7433];
const rL = new Float32Array(N);
const rR = new Float32Array(N);
for (let k = 0; k < dL.length; k++) {
  const g = 0.22 / (k + 1);
  const a = dL[k], b = dR[k];
  for (let i = 0; i < N; i++) {
    if (i >= a) rL[i] += L[i - a] * g + rR[i - a] * 0.36;
    if (i >= b) rR[i] += R[i - b] * g + rL[i - b] * 0.36;
  }
}

const pcm = Buffer.alloc(N * 4);
const fadeOut = Math.floor(SR * 1.4);
for (let i = 0; i < N; i++) {
  const fade = i > N - fadeOut ? Math.pow((N - i) / fadeOut, 1.5) : 1.0;
  const sL = Math.tanh((L[i] + rL[i] * 0.52) * 1.08) * 0.92 * fade;
  const sR = Math.tanh((R[i] + rR[i] * 0.52) * 1.08) * 0.92 * fade;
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

const outPath = resolve(dirname(fileURLToPath(import.meta.url)), '../audio/score.wav');
writeFileSync(outPath, Buffer.concat([hdr, pcm]));
console.log(`Generated 46s IMAX orchestral trailer score: ${outPath} (${((44 + pcm.length) / 1024 / 1024).toFixed(2)} MB)`);
