/* 内联构建脚本：生成零依赖单文件 dist/index.html */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => readFileSync(resolve(root, p), 'utf8');

let html = rd('index.html');

html = html.replace(
  /<link rel="stylesheet" href="([^"]+)">/g,
  (_, href) => `<style>\n${rd(href)}\n</style>`
);

html = html.replace(
  /<script src="([^"]+)"><\/script>/g,
  (_, src) => `<script>\n/* ==== ${src} ==== */\n${rd(src)}\n</script>`
);

html = html.replace(
  '<!DOCTYPE html>',
  `<!--
  GPT-6.3 Astra · 1080×1080 旗舰宣传短片（单文件离线版）
  6 幕 × 8 秒 = 48 秒 · 原生 1080×1080 Canvas/SVG + WebAudio 程序化配乐
  调试参数：?s=1..6  ?t=0..8  ?raw=1  ?hud=0
-->\n<!DOCTYPE html>`
);

mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist/index.html'), html, 'utf8');

const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`dist/index.html  ${kb} KB  —— 单文件构建完成`);
