/* =========================================================================
   tools/mix-episode.mjs —— 广播级百炼配音混音 + BGM 侧链闪避 + SRT 字幕导出器
   用法：
     node pc-build-series/tools/mix-episode.mjs --ep ep01-overview --fps 30
   ========================================================================= */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, epPaths } from './lib.mjs';

const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const fps = parseInt(args.get('--fps', '30'), 10);
const wavOnly = args.has('--wav-only');

const paths = epPaths(epId);
const timeline = JSON.parse(readFileSync(paths.timelineJsonPath, 'utf8'));
mkdirSync(paths.finalDir, { recursive: true });

/* ---------- 1. 导出标准外挂 SRT 字幕文件（可直接上传 B站 / YouTube CC） ---------- */
function fmtSrtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
}

const srtContent = timeline.cues.map((c, idx) => (
  `${idx + 1}\n${fmtSrtTime(c.start)} --> ${fmtSrtTime(c.end)}\n${c.subtitle}\n`
)).join('\n');

const srtPath = resolve(paths.finalDir, `${epId}.srt`);
writeFileSync(srtPath, srtContent, 'utf8');
console.log(`[SRT] 外挂字幕已导出 -> ${srtPath}`);

/* ---------- 2. 检查真实配音 WAV 并执行广播级侧链闪避混音 ---------- */
const voicedCues = timeline.cues.filter(c => existsSync(resolve(paths.audioDir, c.audioFile)));
const bgmWav = resolve(paths.audioDir, 'bgm.wav');
const srcMp4 = resolve(paths.finalDir, `${epId}-1080p${fps}-BGM.mp4`);
const masterWav = resolve(paths.audioDir, 'master.wav');
const outVoMp4 = resolve(paths.finalDir, `${epId}-1080p${fps}-VO.mp4`);

if (voicedCues.length === 0) {
  console.log('[MIX] 当前尚未生成百炼人声 WAV（处于无配音预览/估算状态），跳过人声混音。');
  console.log(`      配置 $env:DASHSCOPE_API_KEY 后运行 build-episode.mjs 即可自动合成带百炼旁白的终版成片！`);
  process.exit(0);
}

if (!existsSync(bgmWav)) throw new Error('缺少 BGM 音频：' + bgmWav);
if (!wavOnly && !existsSync(srcMp4)) throw new Error('缺少视频底流：' + srcMp4);

const totalDur = timeline.totalDuration;
const clipFilters = voicedCues.map((c, idx) => {
  const inIdx = idx + 1;
  const delayMs = Math.max(0, Math.round(c.start * 1000));
  return `[${inIdx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs}[v${inIdx}]`;
});

const vLabels = voicedCues.map((_, idx) => `[v${idx + 1}]`).join('');

const filterComplex = [
  ...clipFilters,
  // 科技干货教程男声增强链：去 80Hz 低频嗡鸣 + 185Hz 胸腔磁性 + 3.1kHz 清晰度 + 轻压缩 + 微空间感
  `${vLabels}amix=inputs=${voicedCues.length}:duration=longest:normalize=0,` +
    `highpass=f=80,` +
    `equalizer=f=185:t=q:w=1.3:g=1.8,` +
    `equalizer=f=3100:t=q:w=1.4:g=2.4,` +
    `equalizer=f=8500:t=q:w=1.2:g=1.2,` +
    `acompressor=threshold=-18dB:ratio=2.8:attack=10:release=140:makeup=3.0,` +
    `volume=1.32,` +
    `apad,atrim=0:${totalDur.toFixed(3)},` +
    `asplit=2[vo_mix][vo_sc]`,
  // 教程配乐通过真实侧链压缩在旁白开口时丝滑压低，停顿间隙自然托底
  `[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.68,apad,atrim=0:${totalDur.toFixed(3)}[bgm_in]`,
  `[bgm_in][vo_sc]sidechaincompress=threshold=0.018:ratio=5.2:attack=20:release=320:makeup=1.0[bgm_ducked]`,
  // 双轨融合 + EBU R128 广播级 -14 LUFS 响度标准
  `[bgm_ducked][vo_mix]amix=inputs=2:duration=first:normalize=0,` +
    `loudnorm=I=-14:TP=-1.0:LRA=8,` +
    `aresample=48000,apad,atrim=0:${totalDur.toFixed(3)},afade=t=out:st=${Math.max(0, totalDur - 0.6).toFixed(3)}:d=0.6[out]`
].join(';');

const mixArgs = [
  '-y',
  '-i', bgmWav,
  ...voicedCues.flatMap(c => ['-i', resolve(paths.audioDir, c.audioFile)]),
  '-filter_complex', filterComplex,
  '-map', '[out]',
  '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
  masterWav
];

console.log(`[MIX] 正在混音 ${voicedCues.length}/${timeline.cues.length} 段百炼配音 + 侧链闪避母带...`);
const resMix = spawnSync('ffmpeg', mixArgs, { encoding: 'utf8' });
if (resMix.status !== 0) {
  console.error(resMix.stderr);
  process.exit(resMix.status || 1);
}

if (wavOnly) {
  console.log(`[DONE] 广播级配音母带已生成 -> ${masterWav}`);
  process.exit(0);
}

const muxArgs = [
  '-y',
  '-i', srcMp4,
  '-i', masterWav,
  '-map', '0:v:0',
  '-map', '1:a:0',
  '-c:v', 'copy',
  '-c:a', 'aac', '-ar', '48000', '-b:a', '256k',
  '-movflags', '+faststart',
  outVoMp4
];

console.log(`[MUX] 无损合流视频与广播级配音音轨 -> ${outVoMp4}`);
const resMux = spawnSync('ffmpeg', muxArgs, { encoding: 'utf8' });
if (resMux.status !== 0) {
  console.error(resMux.stderr);
  process.exit(resMux.status || 1);
}

console.log(`[DONE] 带百炼配音完整成片已生成 -> ${outVoMp4}`);
