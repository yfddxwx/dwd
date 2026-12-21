/* =========================================================================
   tools/render-three-demo.mjs —— 本地嵌入式 HTTP 服务 + Three.js 写实 3D 样片渲染器
   - 自带零配置 127.0.0.1 静态服务器，100% 离线加载 Three.js ES Modules（零 CORS 问题）
   - 支持：
       node pc-build-series/tools/render-three-demo.mjs --mode snap
       node pc-build-series/tools/render-three-demo.mjs --mode video --fps 60
   ========================================================================= */
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import os from 'node:os';
import { SERIES_ROOT, parseArgs } from './lib.mjs';

const args = parseArgs();
const mode = args.get('--mode', 'snap');
const fps = parseInt(args.get('--fps', '60'), 10);

const DEMO_DIR = resolve(SERIES_ROOT, 'three-demo');
const SNAPS_DIR = resolve(DEMO_DIR, 'snaps');
const FINAL_DIR = resolve(DEMO_DIR, 'final');
const WIDTH = 1920;
const HEIGHT = 1080;
const DURATION = 15.0;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

function startStaticServer(rootDir) {
  return new Promise((res, rej) => {
    const server = http.createServer((req, resp) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = resolve(rootDir, '.' + decodeURIComponent(cleanUrl));
      if (!filePath.startsWith(rootDir) || !existsSync(filePath)) {
        resp.writeHead(404);
        resp.end('Not found');
        return;
      }
      const ext = extname(filePath).toLowerCase();
      resp.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      resp.end(readFileSync(filePath));
    });
    server.on('error', rej);
    server.listen(0, '127.0.0.1', () => {
      res({ server, port: server.address().port });
    });
  });
}

function findBrowser() {
  const list = [
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && resolve(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe')
  ].filter(Boolean);
  for (const c of list) if (existsSync(c)) return c;
  throw new Error('找不到 Chrome 或 Edge 浏览器');
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
  }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
      this.ws.addEventListener('message', ev => {
        const m = JSON.parse(ev.data);
        if (m.method === 'Runtime.exceptionThrown') {
          const d = m.params?.exceptionDetails;
          console.error('[BROWSER ERROR]', d?.text, d?.exception?.description || '');
        }
        if (m.id && this.pending.has(m.id)) {
          const { resolve: r, reject: j } = this.pending.get(m.id);
          this.pending.delete(m.id);
          m.error ? j(new Error(m.error.message)) : r(m.result);
        }
      });
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch {} }
}

async function waitWs(port) {
  const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const arr = await r.json();
      const p = arr.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
      if (p) return p.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 120));
  }
  throw new Error('CDP 连接超时');
}

async function main() {
  const { server, port: httpPort } = await startStaticServer(SERIES_ROOT);
  const browser = findBrowser();
  const cdpPort = 9600 + Math.floor(Math.random() * 250);
  const prof = resolve(os.tmpdir(), `pc-three-demo-${process.pid}-${Date.now()}`);
  mkdirSync(prof, { recursive: true });

  const url = `http://127.0.0.1:${httpPort}/three-demo/index.html?t=0`;
  const chrome = spawn(browser, [
    '--headless=new',
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${WIDTH},${HEIGHT}`,
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${prof}`,
    url
  ], { stdio: 'ignore' });

  let cdp;
  try {
    cdp = new CDP(await waitWs(cdpPort));
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false
    });

    let ready = false;
    for (let k = 0; k < 80; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.DEMO_PLAYER && window.DEMO_PLAYER.ready)',
        returnByValue: true
      });
      if (r.result?.value) { ready = true; break; }
      await new Promise(r => setTimeout(r, 100));
    }
    if (!ready) throw new Error('DEMO_PLAYER 初始化超时');

    if (mode === 'snap') {
      mkdirSync(SNAPS_DIR, { recursive: true });
      const snaps = [
        ['01_socket_open', 2.9],
        ['02_laser_align', 6.4],
        ['03_zero_force_drop', 9.2],
        ['04_lever_locked', 13.8]
      ];
      console.log(`[SNAP] Capturing ${snaps.length} Three.js photoreal keyframes...`);
      for (const [label, ts] of snaps) {
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.DEMO_PLAYER.seek(${ts}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(resolve(SNAPS_DIR, `${label}.png`), Buffer.from(data, 'base64'));
        console.log(`  OK  ${label}.png  (t=${ts}s)`);
      }
    } else if (mode === 'video') {
      mkdirSync(FINAL_DIR, { recursive: true });
      const totalFrames = Math.round(DURATION * fps);
      const outMp4 = resolve(FINAL_DIR, `EP02-ThreeJS-Photoreal-1080p${fps}.mp4`);
      const bgmPath = resolve(SERIES_ROOT, 'episodes/ep02-cpu-mobo/audio/bgm.wav');
      const hasBgm = existsSync(bgmPath);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', '-',
        ...(hasBgm ? ['-i', bgmPath, '-t', String(DURATION)] : []),
        '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.2',
        '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-crf', '16', '-preset', 'medium',
        ...(hasBgm ? ['-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-af', 'afade=t=out:st=13.5:d=1.5'] : []),
        '-movflags', '+faststart',
        outMp4
      ];
      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', d => { ffErr += d.toString(); });

      console.log(`[VIDEO] Rendering Three.js Photoreal Demo: ${totalFrames} frames (${DURATION}s @ ${fps}fps)...`);
      const tStart = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const ts = (f / fps).toFixed(5);
        await cdp.send('Runtime.evaluate', {
          expression: `window.DEMO_PLAYER.seek(${ts}); true;`,
          returnByValue: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) {
          await new Promise(r => ff.stdin.once('drain', r));
        }
        if ((f + 1) % 120 === 0 || f === totalFrames - 1) {
          const el = (Date.now() - tStart) / 1000;
          console.log(`  [${(((f + 1) / totalFrames) * 100).toFixed(1)}%] frame ${f + 1}/${totalFrames} (${el.toFixed(1)}s, ${((f + 1) / el).toFixed(1)} fps)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(r => ff.on('close', r));
      if (code !== 0) throw new Error('FFmpeg error:\n' + ffErr.slice(-800));
      console.log(`[OK] 1080p${fps} Three.js 写实样片导出成功 -> ${outMp4}`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    server.close();
    setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} }, 400);
  }
}

main().catch(err => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
