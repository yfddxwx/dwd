/* =========================================================================
   tools/generate-vo.mjs —— 阿里云百炼 CLI / API 批量配音 & 音画自动对轨引擎
   默认直接调用本机已登录的百炼 CLI (`bailian.cmd speech synthesize`)，零配置即用！
   用法：
     node pc-build-series/tools/generate-vo.mjs --ep ep01-overview
     node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --model qwen-audio-3.1-tts-flash --voice xunanchuan_v3.1
     node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --backend http     (强制用 DASHSCOPE_API_KEY 直连 HTTP)
     node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --estimate         (离线估算时间轴)
     node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --sync-only        (已有 wav 时仅重算对轨)
   ========================================================================= */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadDotEnv, parseArgs, epPaths, probeDurationSec, estimateChineseSpeechSec } from './lib.mjs';

loadDotEnv();

const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const force = args.has('--force');
const estimateOnly = args.has('--estimate');
const syncOnly = args.has('--sync-only');
const backendReq = args.get('--backend', 'auto'); // auto | cli | http

const paths = epPaths(epId);
const script = JSON.parse(readFileSync(paths.scriptPath, 'utf8'));

const model = args.get('--model', process.env.BAILIAN_TTS_MODEL || script.tts?.model || 'qwen-audio-3.1-tts-flash');
const voice = args.get('--voice', process.env.BAILIAN_TTS_VOICE || script.tts?.voice || 'xunanchuan_v3.1');
const rate = args.get('--rate', String(script.tts?.rate ?? '1.05'));
const instruction = args.get('--instruction', script.tts?.instruction || '沉稳清晰的数码科技教程解说，语速适中，吐字利落，关键避坑点自然强调');
const language = script.tts?.language || 'zh';
const languageType = script.tts?.languageType || 'Chinese';
const endpoint = process.env.BAILIAN_ENDPOINT || 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
const apiKey = process.env.DASHSCOPE_API_KEY || '';

mkdirSync(paths.audioDir, { recursive: true });

// 同时导出一份带编号的台词本
const consoleText = [
  `# ${script.seriesName} · ${script.episodeCode}《${script.title}》配音台词本`,
  `# 百炼模型：${model}  |  音色：${voice}`,
  '',
  ...script.cues.map(c => `[${c.id}] (${c.scene})\n${c.ttsText || c.subtitle}\n`)
].join('\n');
writeFileSync(resolve(paths.audioDir, 'VO_SCRIPT_FOR_CONSOLE.txt'), consoleText, 'utf8');

function findBailianCli() {
  const candidates = process.platform === 'win32'
    ? ['bailian.cmd', 'bl.cmd', 'bailian']
    : ['bailian', 'bl'];
  for (const bin of candidates) {
    const r = spawnSync('where', [bin], { encoding: 'utf8', shell: false });
    if (r.status === 0 && r.stdout.trim()) {
      return r.stdout.trim().split(/\r?\n/)[0].trim();
    }
  }
  return null;
}

function hashLine(m, v, rt, inst, txt) {
  return createHash('sha256').update(`${m}|${v}|${rt}|${inst}|${txt}`).digest('hex').slice(0, 16);
}

function normalizeAndTrimWav(inFile, outFile) {
  const r = spawnSync('ffmpeg', [
    '-y', '-i', inFile,
    '-af', 'silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-44dB,areverse',
    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
    outFile
  ], { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`ffmpeg normalize failed: ${r.stderr}`);
  }
}

function synthesizeBailianCli(cliBin, cueId, text, outWavPath) {
  const tmpTxtName = `${cueId}.tmp.txt`;
  const tmpRawName = `${cueId}.raw.wav`;
  const tmpTxtPath = resolve(paths.audioDir, tmpTxtName);
  const tmpRawPath = resolve(paths.audioDir, tmpRawName);
  writeFileSync(tmpTxtPath, text, 'utf8');

  const safeInst = instruction ? instruction.replace(/\s+/g, '') : '';
  const cliArgs = [
    'speech', 'synthesize',
    '--text-file', tmpTxtName,
    '--model', model,
    '--voice', voice,
    '--format', 'wav',
    '--sample-rate', '24000',
    '--rate', String(rate),
    '--language', language,
    '--out', tmpRawName,
    '--quiet'
  ];
  if (safeInst) {
    cliArgs.push('--instruction', safeInst);
  }

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = spawnSync(cliBin, cliArgs, {
        cwd: paths.audioDir,
        encoding: 'utf8',
        shell: process.platform === 'win32'
      });
      if (r.status !== 0 || !existsSync(tmpRawPath)) {
        throw new Error((r.stderr || r.stdout || `exit code ${r.status}`).trim());
      }
      normalizeAndTrimWav(tmpRawPath, outWavPath);
      try { unlinkSync(tmpRawPath); } catch {}
      try { unlinkSync(tmpTxtPath); } catch {}
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        console.warn(`  [Retry ${attempt}/3] ${err.message}`);
      }
    }
  }
  try { unlinkSync(tmpTxtPath); } catch {}
  try { unlinkSync(tmpRawPath); } catch {}
  throw lastErr;
}

async function synthesizeBailianHttp(text, outWavPath) {
  const payload = {
    model,
    input: { text, voice, language_type: languageType }
  };

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const body = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}: ${body.message || body.code || JSON.stringify(body)}`);
      }
      const audioObj = body?.output?.audio;
      const tmpRaw = outWavPath + '.raw';
      if (audioObj?.url) {
        const dl = await fetch(audioObj.url);
        if (!dl.ok) throw new Error(`下载音频失败 HTTP ${dl.status}`);
        writeFileSync(tmpRaw, Buffer.from(await dl.arrayBuffer()));
      } else if (audioObj?.data) {
        writeFileSync(tmpRaw, Buffer.from(audioObj.data, 'base64'));
      } else {
        throw new Error(`响应缺少音频字段: ${JSON.stringify(body).slice(0, 260)}`);
      }
      normalizeAndTrimWav(tmpRaw, outWavPath);
      try { unlinkSync(tmpRaw); } catch {}
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        console.warn(`  [Retry ${attempt}/3] ${err.message}`);
        await new Promise(r => setTimeout(r, 1200 * attempt));
      }
    }
  }
  throw lastErr;
}

async function main() {
  const metaPath = resolve(paths.audioDir, '.vo-cache.json');
  const cache = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};
  const cliBin = findBailianCli();

  let modeUsed = 'estimate';
  if (estimateOnly) {
    modeUsed = 'estimate';
  } else if (syncOnly) {
    modeUsed = 'sync-only';
  } else if (backendReq === 'cli' || (backendReq === 'auto' && cliBin)) {
    if (!cliBin) throw new Error('未找到百炼 CLI (bailian.cmd / bl)');
    modeUsed = 'bailian-cli';
  } else if (apiKey) {
    modeUsed = 'bailian-http';
  } else {
    console.warn('[WARN] 未检测到百炼 CLI 或 DASHSCOPE_API_KEY，回退到 --estimate 时间轴估算模式。');
    modeUsed = 'estimate';
  }

  console.log(`[VO] Episode: ${epId} | Mode: ${modeUsed} | Model: ${model} | Voice: ${voice} | Rate: ${rate}`);

  const durations = new Map();
  const hasAudioMap = new Map();

  for (const cue of script.cues) {
    const wavPath = resolve(paths.audioDir, `${cue.id}.wav`);
    const mp3Path = resolve(paths.audioDir, `${cue.id}.mp3`);
    const ttsText = cue.ttsText || cue.subtitle;
    const sig = hashLine(model, voice, rate, instruction, ttsText);

    if (modeUsed === 'bailian-cli' || modeUsed === 'bailian-http') {
      if (!force && existsSync(wavPath) && cache[cue.id] === sig) {
        console.log(`  [CACHE] ${cue.id}.wav (复用缓存)`);
      } else {
        console.log(`  [TTS]   生成 ${cue.id}: "${ttsText.slice(0, 30)}..."`);
        if (modeUsed === 'bailian-cli') {
          synthesizeBailianCli(cliBin, cue.id, ttsText, wavPath);
        } else {
          await synthesizeBailianHttp(ttsText, wavPath);
        }
        cache[cue.id] = sig;
        writeFileSync(metaPath, JSON.stringify(cache, null, 2), 'utf8');
      }
      const d = probeDurationSec(wavPath);
      durations.set(cue.id, d);
      hasAudioMap.set(cue.id, true);
      console.log(`          -> ${cue.id}.wav (${d.toFixed(3)}s)`);
    } else if (modeUsed === 'sync-only') {
      if (!existsSync(wavPath) && existsSync(mp3Path)) {
        normalizeAndTrimWav(mp3Path, wavPath);
      }
      if (existsSync(wavPath)) {
        const d = probeDurationSec(wavPath);
        durations.set(cue.id, d);
        hasAudioMap.set(cue.id, true);
        console.log(`  [SYNC]  ${cue.id}.wav = ${d.toFixed(3)}s`);
      } else {
        const est = estimateChineseSpeechSec(ttsText);
        durations.set(cue.id, est);
        hasAudioMap.set(cue.id, false);
        console.log(`  [MISS]  ${cue.id}.wav 缺失，估算 ${est.toFixed(3)}s`);
      }
    } else {
      if (existsSync(wavPath)) {
        const d = probeDurationSec(wavPath);
        durations.set(cue.id, d);
        hasAudioMap.set(cue.id, true);
        console.log(`  [WAV]   ${cue.id}.wav = ${d.toFixed(3)}s`);
      } else {
        const est = estimateChineseSpeechSec(ttsText);
        durations.set(cue.id, est);
        hasAudioMap.set(cue.id, false);
        console.log(`  [EST]   ${cue.id} ≈ ${est.toFixed(3)}s`);
      }
    }
  }

  // 构建全自动音画同步时间轴 (timeline.json & timeline.js)
  let cursor = Number(script.leadInSec ?? 0.45);
  const timelineCues = [];

  for (const cue of script.cues) {
    const dur = Number(durations.get(cue.id).toFixed(3));
    const start = Number(cursor.toFixed(3));
    const end = Number((start + dur).toFixed(3));
    const pauseSec = Number(((cue.pauseAfterMs ?? 350) / 1000).toFixed(3));

    timelineCues.push({
      id: cue.id,
      scene: cue.scene,
      ttsText: cue.ttsText || cue.subtitle,
      subtitle: cue.subtitle || cue.ttsText,
      keywords: cue.keywords || [],
      sfx: cue.sfx || null,
      audioFile: `${cue.id}.wav`,
      hasAudio: Boolean(hasAudioMap.get(cue.id)),
      start,
      end,
      duration: dur,
      pauseAfterSec: pauseSec
    });
    cursor = end + pauseSec;
  }

  const totalDuration = Number((cursor + Number(script.tailOutSec ?? 1.2)).toFixed(3));

  const timelineScenes = [];
  for (let i = 0; i < script.scenes.length; i++) {
    const sc = script.scenes[i];
    const scCues = timelineCues.filter(c => c.scene === sc.id);
    const first = scCues[0];
    const last = scCues[scCues.length - 1];

    let start = i === 0 ? 0 : timelineScenes[i - 1].end;
    let end = totalDuration;
    if (i < script.scenes.length - 1 && last) {
      end = Number((last.end + last.pauseAfterSec * 0.62).toFixed(3));
    }
    timelineScenes.push({
      id: sc.id,
      shortTitle: sc.shortTitle,
      title: sc.title,
      start,
      end,
      cueCount: scCues.length,
      firstCueStart: first ? first.start : start
    });
  }

  const realCount = timelineCues.filter(c => c.hasAudio).length;
  const timeline = {
    episodeId: script.episodeId,
    episodeCode: script.episodeCode,
    seriesName: script.seriesName,
    title: script.title,
    generatedAt: new Date().toISOString(),
    ttsBackend: modeUsed,
    ttsModel: model,
    ttsVoice: voice,
    audioStatus: realCount === timelineCues.length ? 'voiced' : (realCount > 0 ? 'partial' : 'estimated'),
    voicedCues: realCount,
    totalCues: timelineCues.length,
    totalDuration,
    scenes: timelineScenes,
    cues: timelineCues
  };

  writeFileSync(paths.timelineJsonPath, JSON.stringify(timeline, null, 2), 'utf8');
  writeFileSync(
    paths.timelineJsPath,
    `/* Auto-generated by generate-vo.mjs (${timeline.audioStatus}) */\nwindow.EPISODE_TIMELINE = ${JSON.stringify(timeline, null, 2)};\n`,
    'utf8'
  );

  console.log(`\n[OK] 时间轴同步完成！总时长: ${totalDuration.toFixed(2)}s | 章节: ${timelineScenes.length} 幕 | 真实配音: ${realCount}/${timelineCues.length}`);
  console.log(`     -> ${paths.timelineJsonPath}`);
  console.log(`     -> ${paths.timelineJsPath}`);
}

main().catch(err => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
