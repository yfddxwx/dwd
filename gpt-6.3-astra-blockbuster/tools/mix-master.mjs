/* =========================================================================
   mix-master.mjs —— 好莱坞杜比质感双轨音频混音母带处理
   1. 5 条真人质感 Charon 电影旁白（广播级 EQ + 压缩 + 轻微院线大厅空气感）精准对轨
   2. 46s 史诗管弦配乐通过动态 Sidechain Compression 在旁白发声时自动丝滑闪避 -5dB
   3. 终极响度归一化 loudnorm (-14 LUFS / -1.0 dBTP) 输出 48kHz Stereo WAV
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const A = name => resolve(root, 'audio', name);

const outWav = A('final_master.wav');

/* 精确时间轴对位（毫秒）：
   vo01 (3.73s) -> 1100ms  (1.10s - 4.83s, Shot 1)
   vo02 (6.92s) -> 8100ms  (8.10s - 15.02s, Shot 2)
   vo03 (8.97s) -> 16300ms (16.30s - 25.27s, Shot 3)
   vo04 (5.96s) -> 26000ms (26.00s - 31.96s, Shot 4)
   [32.0s - 36.5s Shot 5 纯高潮铜管与战鼓冲击！]
   vo05 (8.60s) -> 36900ms (36.90s - 45.50s, Shot 6 Finale)
*/
const filterComplex = [
  '[1:a]aresample=48000,aformat=channel_layouts=stereo,adelay=1100|1100[v1]',
  '[2:a]aresample=48000,aformat=channel_layouts=stereo,adelay=8100|8100[v2]',
  '[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=16300|16300[v3]',
  '[4:a]aresample=48000,aformat=channel_layouts=stereo,adelay=26000|26000[v4]',
  '[5:a]aresample=48000,aformat=channel_layouts=stereo,adelay=36900|36900[v5]',
  // 合并全部旁白并做院线旁白链：高通去浊 + 胸腔厚度 + 磁性临场感 + 轻微影院空间回响
  '[v1][v2][v3][v4][v5]amix=inputs=5:duration=longest:normalize=0,' +
    'highpass=f=75,' +
    'equalizer=f=175:t=q:w=1.2:g=2.8,' +
    'equalizer=f=3100:t=q:w=1.4:g=2.6,' +
    'acompressor=threshold=-18dB:ratio=3.2:attack=8:release=140:makeup=3.5,' +
    'aecho=0.88:0.82:55|115:0.14|0.08,' +
    'volume=1.35,' +
    'asplit=2[vo_mix][vo_sc]',
  // 管弦配乐通过真实侧链压缩自动为旁白让位，旁白间隙立刻恢宏爆发！
  '[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.88[score_in]',
  '[score_in][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=25:release=320:makeup=1.0[score_ducked]',
  // 最终双轨融合 + 广播级响度母带
  '[score_ducked][vo_mix]amix=inputs=2:duration=first:normalize=0,' +
    'loudnorm=I=-14:TP=-1.0:LRA=9,' +
    'atrim=0:46.0,afade=t=out:st=44.8:d=1.2[out]'
].join(';');

const ffArgs = [
  '-y',
  '-i', A('score.wav'),
  '-i', A('vo01.wav'),
  '-i', A('vo02.wav'),
  '-i', A('vo03.wav'),
  '-i', A('vo04.wav'),
  '-i', A('vo05.wav'),
  '-filter_complex', filterComplex,
  '-map', '[out]',
  '-ar', '48000',
  '-ac', '2',
  '-c:a', 'pcm_s16le',
  outWav
];

console.log('[MIX] Mastering 46s Dolby-style score + Charon trailer voiceover...');
const res = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
if (res.status !== 0) {
  console.error(res.stderr);
  process.exit(res.status || 1);
}
console.log('Mastered audio saved:', outWav);
