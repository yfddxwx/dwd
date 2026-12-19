/* =========================================================================
   tools/lib.mjs —— 系列构建脚本公共工具（参数解析、.env 读取、路径管理、ffprobe）
   ========================================================================= */
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const SERIES_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function loadDotEnv() {
  const envPath = resolve(SERIES_ROOT, '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key] && val) {
      process.env[key] = val;
    }
  }
}

export function parseArgs(argv = process.argv.slice(2)) {
  const map = new Map();
  const flags = new Set();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        map.set(a, next);
        i++;
      } else {
        flags.add(a);
      }
    }
  }
  return {
    get: (k, def) => (map.has(k) ? map.get(k) : def),
    has: k => flags.has(k) || map.has(k)
  };
}

export function epPaths(epId) {
  const epDir = resolve(SERIES_ROOT, 'episodes', epId);
  if (!existsSync(epDir)) {
    throw new Error(`找不到剧集目录：${epDir}`);
  }
  return {
    epId,
    epDir,
    scriptPath: resolve(epDir, 'script.json'),
    timelineJsonPath: resolve(epDir, 'timeline.json'),
    timelineJsPath: resolve(epDir, 'timeline.js'),
    audioDir: resolve(epDir, 'audio'),
    snapsDir: resolve(epDir, 'snaps'),
    finalDir: resolve(epDir, 'final')
  };
}

export function probeDurationSec(filePath) {
  const r = spawnSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath
  ], { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`ffprobe failed on ${filePath}: ${r.stderr}`);
  }
  const sec = parseFloat((r.stdout || '').trim());
  if (!Number.isFinite(sec) || sec <= 0) {
    throw new Error(`Invalid audio duration for ${filePath}: "${r.stdout}"`);
  }
  return sec;
}

export function estimateChineseSpeechSec(text) {
  const clean = text.replace(/\s+/g, '');
  const cnChars = (clean.match(/[\u4e00-\u9fa5]/g) || []).length;
  const enWords = (text.match(/[A-Za-z0-9.+-]+/g) || []).length;
  const majorPunct = (clean.match(/[。！？；]/g) || []).length;
  const minorPunct = (clean.match(/[，、：]/g) || []).length;
  // 沉稳教程语速约 5.1 字/秒 + 英文术语 0.38s/词 + 标点自然停顿
  const est = cnChars / 5.1 + enWords * 0.38 + majorPunct * 0.20 + minorPunct * 0.12 + 0.28;
  return Math.max(2.0, Number(est.toFixed(3)));
}
