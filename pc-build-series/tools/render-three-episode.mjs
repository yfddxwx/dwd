/* =========================================================================
   tools/render-three-episode.mjs —— 通用 Three.js PBR 2.0 分集渲染器
   - 嵌入式 127.0.0.1 HTTP 静态服务器（100% 离线沙盒可用，零 CORS）
   - 严格广播级 TV-range BT.709 (yuv420p) H.264 High@L4.2 + 48kHz 256k AAC
   - 用法：
       node pc-build-series/tools/render-three-episode.mjs --ep ep00-buying-guide --mode snap
       node pc-build-series/tools/render-three-episode.mjs --ep ep00-buying-guide --mode video --fps 30
   ========================================================================= */
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import os from 'node:os';
import { SERIES_ROOT, parseArgs } from './lib.mjs';

const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const mode = args.get('--mode', 'snap');
const fps = parseInt(args.get('--fps', '30'), 10);

const STAGE_DIR = resolve(SERIES_ROOT, 'three-pbr2', epId);
const SNAPS_DIR = resolve(STAGE_DIR, 'snaps');
const FINAL_DIR = resolve(SERIES_ROOT, 'episodes', epId, 'final');
const MASTER_WAV = resolve(SERIES_ROOT, 'episodes', epId, 'audio', 'master.wav');
const WIDTH = 1920;
const HEIGHT = 1080;

if (!existsSync(resolve(STAGE_DIR, 'index.html'))) {
  console.error(`[ERROR] 找不到 Three.js 舞台页面: ${resolve(STAGE_DIR, 'index.html')}`);
  process.exit(1);
}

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
    server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port }));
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
        } else if (m.method === 'Log.entryAdded' && m.params?.entry?.level === 'error') {
          console.error('[BROWSER LOG]', m.params.entry.text);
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
  const cdpPort = 9650 + Math.floor(Math.random() * 280);
  const prof = resolve(os.tmpdir(), `pc-pbr2-${epId}-${process.pid}-${Date.now()}`);
  mkdirSync(prof, { recursive: true });

  const url = `http://127.0.0.1:${httpPort}/three-pbr2/${epId}/index.html?t=0`;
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
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false
    });

    let info = null;
    for (let k = 0; k < 120; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'window.PBR2_PLAYER && window.PBR2_PLAYER.ready ? { duration: window.PBR2_PLAYER.duration, snapPoints: window.PBR2_PLAYER.snapPoints || [] } : null',
        returnByValue: true
      });
      if (r.result?.value) {
        info = r.result.value;
        break;
      }
      await new Promise(r => setTimeout(r, 100));
    }
    if (!info || !info.duration) throw new Error('PBR2_PLAYER 初始化超时');

    if (mode === 'snap') {
      mkdirSync(SNAPS_DIR, { recursive: true });
      const snaps = info.snapPoints;
      console.log(`[SNAP] ${epId}: capturing ${snaps.length} keyframes (duration=${info.duration.toFixed(3)}s)...`);
      for (const [label, ts] of snaps) {
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.PBR2_PLAYER.seek(${ts}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(resolve(SNAPS_DIR, `${label}.png`), Buffer.from(data, 'base64'));
        console.log(`  OK  ${label}.png  (t=${ts}s)`);
      }
    } else if (mode === 'video') {
      if (!existsSync(MASTER_WAV)) {
        throw new Error(`找不到混音音轨: ${MASTER_WAV}`);
      }
      mkdirSync(FINAL_DIR, { recursive: true });
      const totalFrames = Math.ceil(info.duration * fps);
      const outMp4 = resolve(FINAL_DIR, `${epId}-PBR2-1080p${fps}-VO.mp4`);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
        '-i', MASTER_WAV,
        '-map', '0:v:0', '-map', '1:a:0',
        '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.2',
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-color_range', 'tv',
        '-crf', '17', '-preset', 'medium',
        '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
        '-shortest',
        '-movflags', '+faststart',
        outMp4
      ];
      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', d => { ffErr += d.toString(); });

      console.log(`[VIDEO] ${epId}: rendering ${totalFrames} frames (${info.duration.toFixed(3)}s @ ${fps}fps) -> ${outMp4}`);
      const tStart = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const ts = Math.min(info.duration, f / fps).toFixed(5);
        await cdp.send('Runtime.evaluate', {
          expression: `window.PBR2_PLAYER.seek(${ts}); true;`,
          returnByValue: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) {
          await new Promise(r => ff.stdin.once('drain', r));
        }
        if ((f + 1) % 120 === 0 || f === totalFrames - 1) {
          const el = (Date.now() - tStart) / 1000;
          const rate = (f + 1) / Math.max(0.01, el);
          const eta = (totalFrames - f - 1) / Math.max(0.01, rate);
          console.log(`  [${(((f + 1) / totalFrames) * 100).toFixed(1)}%] frame ${f + 1}/${totalFrames} (${el.toFixed(1)}s, ${rate.toFixed(2)} fps, ETA ${eta.toFixed(0)}s)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(r => ff.on('close', r));
      if (code !== 0) throw new Error('FFmpeg error:\n' + ffErr.slice(-1000));
      console.log(`[OK] ${epId} PBR 2.0 成片导出成功 -> ${outMp4}`);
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
