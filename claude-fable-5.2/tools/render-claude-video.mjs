/* =========================================================================
   render-claude-video.mjs —— Headless Chrome GPU (RTX) + FFmpeg 60fps 导出器
   - --mode snap : 抓取 10 张 Claude Fable 5.2 全幕关键静帧到 snaps/
   - --mode video --fps 60 : 2,197 帧 (36.61s @ 60fps) -> 1080×1080 H.264 BT.709 + 48kHz AAC
   ========================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const APP_DIR = path.join(ROOT, 'app');
const SNAPS_DIR = path.join(ROOT, 'snaps');
const FINAL_DIR = path.join(ROOT, 'final');
const AUDIO_WAV = path.join(FINAL_DIR, 'claude_beat_118bpm.wav');
const OUT_MP4 = path.join(FINAL_DIR, 'Claude-Fable-5.2-Official-1080x1080-60fps.mp4');

fs.mkdirSync(SNAPS_DIR, { recursive: true });
fs.mkdirSync(FINAL_DIR, { recursive: true });

const args = process.argv.slice(2);
const modeIdx = args.indexOf('--mode');
const MODE = modeIdx >= 0 ? args[modeIdx + 1] : 'snap';
const fpsIdx = args.indexOf('--fps');
const FPS = fpsIdx >= 0 ? Number(args[fpsIdx + 1]) : 60;

const BEAT = 60 / 118;
const TOTAL = 72 * BEAT;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css' };

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const clean = (req.url || '/').split('?')[0];
      const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
      const full = path.join(APP_DIR, rel);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } else {
        res.writeHead(404); res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

function findChrome() {
  const list = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  for (const p of list) if (fs.existsSync(p)) return p;
  throw new Error('Chrome/Edge not found');
}

async function waitForCDP(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('CDP timeout');
}

class CDPClient {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { this.ws.close(); }
}

async function main() {
  const { srv, port: httpPort } = await startServer();
  const cdpPort = 9348 + Math.floor(Math.random() * 200);
  const chromePath = findChrome();
  const userDataDir = path.join(ROOT, '.chrome-profile-claude');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(chromePath, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--enable-webgl', '--ignore-gpu-blocklist',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1080,1080',
    '--hide-scrollbars', '--mute-audio',
    `http://127.0.0.1:${httpPort}/`
  ], { stdio: 'ignore' });

  let cdp = null;
  try {
    const wsUrl = await waitForCDP(cdpPort);
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    cdp = new CDPClient(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    for (let i = 0; i < 60; i++) {
      const r = await cdp.send('Runtime.evaluate', { expression: 'Boolean(window.CLAUDE_FILM)', returnByValue: true });
      if (r.result?.value) break;
      await new Promise(r => setTimeout(r, 100));
    }
    await new Promise(r => setTimeout(r, 250));

    if (MODE === 'snap') {
      const shots = [
        ['cl_01_built.png',    0.26],
        ['cl_02_clay.png',     3.26 * BEAT],
        ['cl_03_hero.png',     11.4 * BEAT],
        ['cl_04_code.png',     21.8 * BEAT],
        ['cl_05_slider.png',   28 * BEAT + 1.38],
        ['cl_06_rings.png',    36.8 * BEAT],
        ['cl_07_bento.png',    46.5 * BEAT],
        ['cl_08_bench.png',    56.6 * BEAT],
        ['cl_09_finale.png',   64.2 * BEAT],
        ['cl_10_endcard.png',  70.2 * BEAT]
      ];
      for (const [name, sec] of shots) {
        await cdp.send('Runtime.evaluate', { expression: `window.CLAUDE_FILM.seek(${sec.toFixed(4)})` });
        await new Promise(r => setTimeout(r, 60));
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SNAPS_DIR, name), Buffer.from(data, 'base64'));
        console.log(`OK  ${name}`);
      }
    } else {
      const totalFrames = Math.round(TOTAL * FPS);
      console.log(`[CLAUDE FABLE 5.2 · ${FPS}FPS] Rendering ${totalFrames} frames (${TOTAL.toFixed(2)}s, 1080x1080)...`);
      const ff = spawn('ffmpeg', [
        '-y',
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
        '-i', AUDIO_WAV,
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
        '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
        '-af', 'loudnorm=I=-14:TP=-1.0:LRA=7,aresample=48000',
        '-movflags', '+faststart', '-shortest',
        OUT_MP4
      ], { stdio: ['pipe', 'ignore', 'pipe'] });

      let ffErr = '';
      ff.stderr.on('data', d => { ffErr += d.toString(); });
      const ffDone = new Promise((res, rej) => ff.on('close', code => code === 0 ? res() : rej(new Error(ffErr.slice(-900)))));

      const tStart = Date.now();
      for (let i = 0; i < totalFrames; i++) {
        const sec = i / FPS;
        await cdp.send('Runtime.evaluate', { expression: `window.CLAUDE_FILM.seek(${sec.toFixed(5)})` });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if ((i + 1) % 200 === 0 || i === totalFrames - 1) {
          const el = ((Date.now() - tStart) / 1000).toFixed(1);
          console.log(`  [${(((i + 1) / totalFrames) * 100).toFixed(1)}%] frame ${i + 1}/${totalFrames} (${el}s)`);
        }
      }
      ff.stdin.end();
      await ffDone;
      console.log(`Claude Fable 5.2 60fps 宣传片导出成功: ${OUT_MP4}`);
    }
  } finally {
    try { cdp?.close(); } catch {}
    try { chrome.kill(); } catch {}
    srv.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(e => { console.error(e); process.exit(1); });
