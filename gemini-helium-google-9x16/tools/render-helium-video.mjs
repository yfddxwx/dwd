/* =========================================================================
   render-helium-video.mjs —— 原生 1080×1920 (9:16 抖音画幅) 60fps Gemini Helium 导出器
   ========================================================================= */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const mode = getArg('--mode', 'snap');
const fps = parseInt(getArg('--fps', '60'), 10);

const WIDTH = 1080;
const HEIGHT = 1920;
const BEAT = 60 / 132;
const DUR = 80 * BEAT; // 36.3636s

function findBrowser() {
  const list = [
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && resolve(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe')
  ].filter(Boolean);
  for (const c of list) if (existsSync(c)) return c;
  throw new Error('找不到 Chrome 或 Edge');
}

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
      this.ws.addEventListener('message', ev => {
        const m = JSON.parse(ev.data);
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
  throw new Error('CDP timeout');
}

async function main() {
  const browser = findBrowser();
  const port = 9600 + Math.floor(Math.random() * 300);
  const prof = resolve(os.tmpdir(), `helium-film-${process.pid}-${Date.now()}`);
  mkdirSync(prof, { recursive: true });

  const url = pathToFileURL(resolve(root, 'app/index.html')).href + '?t=0';
  const chrome = spawn(browser, [
    '--headless=new',
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--mute-audio',
    '--force-device-scale-factor=1',
    `--window-size=${WIDTH},${HEIGHT}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${prof}`,
    url
  ], { stdio: 'ignore' });

  let cdp;
  try {
    cdp = new CDP(await waitWs(port));
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false
    });

    for (let k = 0; k < 50; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.HELIUM_FILM && window.HELIUM_FILM.ready)',
        returnByValue: true
      });
      if (r.result && r.result.value) break;
      await new Promise(r => setTimeout(r, 80));
    }

    if (mode === 'snap') {
      const outDir = resolve(root, 'snaps');
      mkdirSync(outDir, { recursive: true });
      const snaps = [
        ['01_hook_dots',   0.26],
        ['02_hook_blue',   0.72],
        ['03_hook_flash',  1.95],
        ['04_hero_3d',     5.40],
        ['05_workstation', 11.40],
        ['06_slider_5g',   15.05],
        ['07_rings_5g',    17.65],
        ['08_bento_wall',  22.80],
        ['09_bench_3d',    28.20],
        ['10_climax',      30.65],
        ['11_finale_3d',   32.60],
        ['12_endcard',     35.60]
      ];
      for (const [lbl, t] of snaps) {
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.HELIUM_FILM.seek(${t}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(resolve(outDir, `he_${lbl}.png`), Buffer.from(data, 'base64'));
        console.log(`OK  he_${lbl}.png`);
      }
    } else if (mode === 'video') {
      const totalFrames = Math.round(DUR * fps);
      const audioPath = resolve(root, 'final/helium_google_132bpm.wav');
      const outMp4 = resolve(root, 'final/Gemini-Helium-Google-1080x1920-60fps.mp4');
      mkdirSync(resolve(root, 'final'), { recursive: true });

      console.log(`[HELIUM 9:16 60FPS] Rendering ${totalFrames} frames (${DUR.toFixed(2)}s @ ${fps}fps, ${WIDTH}x${HEIGHT})...`);
      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(fps),
        '-i', 'pipe:0'
      ];
      if (existsSync(audioPath)) ffArgs.push('-i', audioPath);
      ffArgs.push(
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level', '4.2',
        '-preset', 'medium',
        '-crf', '18',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-color_range', 'tv',
        '-r', String(fps)
      );
      if (existsSync(audioPath)) {
        ffArgs.push('-c:a', 'aac', '-ar', '48000', '-b:a', '256k', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=8,aresample=48000', '-shortest');
      }
      ffArgs.push('-movflags', '+faststart', outMp4);

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', c => { ffErr += c.toString(); });

      const t0 = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const gt = f / fps;
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.HELIUM_FILM.seek(${gt.toFixed(5)}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
        if ((f + 1) % 240 === 0 || f === totalFrames - 1) {
          console.log(`  [${((f + 1) / totalFrames * 100).toFixed(1)}%] frame ${f + 1}/${totalFrames} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(res => ff.on('close', res));
      if (code !== 0) throw new Error(`ffmpeg failed (${code}):\n${ffErr.slice(-800)}`);
      console.log(`Gemini Helium 9:16 60fps 抖音大片导出成功: ${outMp4}`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    await new Promise(r => setTimeout(r, 250));
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => { console.error(err); process.exit(1); });
