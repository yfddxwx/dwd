/* =========================================================================
   mix-helium-vo.mjs —— Gemini Helium 9:16 抖音宣传片 · 科技感广播级双轨混音 & 无损合流器
   - 7 段百炼 Qwen-Audio-3.1-TTS-Plus (许南川 xunanchuan_v3.1) 科技风旁白精准卡幕对轨
   - 132 BPM 谷歌律动配乐通过真实侧链压缩 (sidechaincompress) 在旁白发声时丝滑闪避
   - EBU R128 (-14 LUFS / -1.0 dBTP) 响度标准化 + 60fps 1080×1920 视频流无损封装
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const A = name => resolve(root, 'audio', name);
const F = name => resolve(root, 'final', name);

const bgmWav = F('helium_google_132bpm.wav');
const srcMp4 = F('Gemini-Helium-Google-1080x1920-60fps.mp4');
const masterWav = A('helium_master_vo.wav');
const outMp4 = F('Gemini-Helium-Google-1080x1920-60fps-VO.mp4');

if (!existsSync(bgmWav)) throw new Error('Missing BGM WAV: ' + bgmWav);
if (!existsSync(srcMp4)) throw new Error('Missing 60fps MP4: ' + srcMp4);

/* 精准 7 幕时间轴对位（36.36s @ 132 BPM）：
   Act 1 (0.00 - 3.64s) : vo01 -> 180ms   (atempo=1.08 -> ~3.06s, 结束于 3.24s, 留出 0.40s 爆闪前奏)
   Act 2 (3.64 - 8.18s) : vo02 -> 3900ms  (atempo=1.10 -> ~4.05s, 结束于 7.95s)
   Act 3 (8.18 - 13.64s): vo03 -> 8360ms  (atempo=1.16 -> ~5.02s, 结束于 13.38s)
   Act 4 (13.64- 19.09s): vo04 -> 14000ms (atempo=1.02 -> ~4.41s, 结束于 18.41s)
   Act 5 (19.09- 25.45s): vo05 -> 19350ms (atempo=1.08 -> ~5.74s, 结束于 25.09s)
   Act 6 (25.45- 30.91s): vo06 -> 25680ms (atempo=1.08 -> ~4.06s, 结束于 29.74s, 留出 30.0s 更轻/无界高潮)
   Act 7 (30.91- 36.36s): vo07 -> 31180ms (atempo=1.08 -> ~4.60s, 结束于 35.78s, 留出纯白谢幕钟声余韵)
*/
const clips = [
  { file: 'vo01.wav', delayMs: 180,   tempo: 1.08 },
  { file: 'vo02.wav', delayMs: 3900,  tempo: 1.10 },
  { file: 'vo03.wav', delayMs: 8360,  tempo: 1.16 },
  { file: 'vo04.wav', delayMs: 14000, tempo: 1.02 },
  { file: 'vo05.wav', delayMs: 19350, tempo: 1.08 },
  { file: 'vo06.wav', delayMs: 25680, tempo: 1.08 },
  { file: 'vo07.wav', delayMs: 31180, tempo: 1.08 }
];

const clipFilters = clips.map((c, idx) => {
  const inIdx = idx + 1;
  return `[${inIdx}:a]` +
    `silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,` +
    `atempo=${c.tempo},` +
    `aresample=48000,aformat=channel_layouts=stereo,` +
    `adelay=${c.delayMs}|${c.delayMs}[v${inIdx}]`;
});

const vLabels = clips.map((_, idx) => `[v${idx + 1}]`).join('');

const filterComplex = [
  ...clipFilters,
  // 合并 7 段旁白并做科技感发布会人声链：去低频浑浊 + 磁性低中频 + 3.2kHz 清晰临场 + 8.8kHz 未来空气感 + 微量空间质感
  `${vLabels}amix=inputs=${clips.length}:duration=longest:normalize=0,` +
    `highpass=f=85,` +
    `equalizer=f=185:t=q:w=1.3:g=2.0,` +
    `equalizer=f=3200:t=q:w=1.5:g=2.8,` +
    `equalizer=f=8800:t=q:w=1.2:g=1.8,` +
    `acompressor=threshold=-17dB:ratio=3.0:attack=8:release=130:makeup=3.2,` +
    `aecho=0.90:0.86:38|78:0.10|0.05,` +
    `volume=1.38,` +
    `apad,atrim=0:36.37,` +
    `asplit=2[vo_mix][vo_sc]`,
  // 132 BPM 谷歌电音配乐通过真实侧链压缩自动为旁白让位（等长对齐避免截断尾韵钟声）
  `[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.84,apad,atrim=0:36.37[bgm_in]`,
  `[bgm_in][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=290:makeup=1.0[bgm_ducked]`,
  // 双轨融合 + EBU R128 广播级响度母带
  `[bgm_ducked][vo_mix]amix=inputs=2:duration=first:normalize=0,` +
    `loudnorm=I=-14:TP=-1.0:LRA=8,` +
    `aresample=48000,apad,atrim=0:36.367,afade=t=out:st=35.88:d=0.48[out]`
].join(';');

const mixArgs = [
  '-y',
  '-i', bgmWav,
  ...clips.flatMap(c => ['-i', A(c.file)]),
  '-filter_complex', filterComplex,
  '-map', '[out]',
  '-ar', '48000',
  '-ac', '2',
  '-c:a', 'pcm_s16le',
  masterWav
];

console.log('[MIX] Mastering 36.36s Google Helium soundtrack + Bailian tech voiceover...');
const resMix = spawnSync('ffmpeg', mixArgs, { encoding: 'utf8' });
if (resMix.status !== 0) {
  console.error(resMix.stderr);
  process.exit(resMix.status || 1);
}
console.log('Mastered WAV saved:', masterWav);

// 将混音母带无损合流回 60fps 1080x1920 视频（-c:v copy 零画质损耗！）
const muxArgs = [
  '-y',
  '-i', srcMp4,
  '-i', masterWav,
  '-map', '0:v:0',
  '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac',
  '-ar', '48000',
  '-b:a', '256k',
  '-movflags', '+faststart',
  outMp4
];

console.log('[MUX] Muxing mastered voiceover track into 60fps 1080x1920 Douyin MP4...');
const resMux = spawnSync('ffmpeg', muxArgs, { encoding: 'utf8' });
if (resMux.status !== 0) {
  console.error(resMux.stderr);
  process.exit(resMux.status || 1);
}
console.log('Voiced 60fps Douyin MP4 ready:', outMp4);
