/* =========================================================================
   render-gemini-video.mjs —— 60fps 1080×1080 Gemini 4 3D 苹果风短片截帧与导出器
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
  const port = 9550 + Math.floor(Math.random() * 320);
  const prof = resolve(os.tmpdir(), `gemini-film-${process.pid}-${Date.now()}`);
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
    '--window-size=1080,1080',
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
      width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    for (let k = 0; k < 50; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.GEMINI_FILM && window.GEMINI_FILM.ready)',
        returnByValue: true
      });
      if (r.result && r.result.value) break;
      await new Promise(r => setTimeout(r, 80));
    }

    if (mode === 'snap') {
      const outDir = resolve(root, 'snaps');
      mkdirSync(outDir, { recursive: true });
      const snaps = [
        ['01_meet', 0.28],
        ['02_think', 1.65],
        ['03_hero', 5.20],
        ['04_elements', 10.60],
        ['05_slider', 14.15],
        ['06_rings', 17.80],
        ['07_bento', 22.00],
        ['08_bench', 26.60],
        ['09_finale', 30.20],
        ['10_endcard', 32.60]
      ];
      for (const [lbl, t] of snaps) {
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.GEMINI_FILM.seek(${t}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(resolve(outDir, `gm_${lbl}.png`), Buffer.from(data, 'base64'));
        console.log(`OK  gm_${lbl}.png`);
      }
    } else if (mode === 'video') {
      const dur = 33.75;
      const totalFrames = Math.round(dur * fps);
      const audioPath = resolve(root, 'final/gemini_beat_128bpm.wav');
      const outMp4 = resolve(root, 'final/Gemini-4-Apple-1080x1080-60fps.mp4');
      mkdirSync(resolve(root, 'final'), { recursive: true });

      console.log(`[GEMINI 60FPS] Rendering ${totalFrames} frames (${dur}s @ ${fps}fps, 1080x1080)...`);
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
          expression: `new Promise(res => { window.GEMINI_FILM.seek(${gt.toFixed(5)}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
        if ((f + 1) % 200 === 0 || f === totalFrames - 1) {
          console.log(`  [${((f + 1) / totalFrames * 100).toFixed(1)}%] frame ${f + 1}/${totalFrames} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(res => ff.on('close', res));
      if (code !== 0) throw new Error(`ffmpeg failed (${code}):\n${ffErr.slice(-800)}`);
      console.log(`Gemini 4 60fps 大片导出成功: ${outMp4}`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    await new Promise(r => setTimeout(r, 250));
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => { console.error(err); process.exit(1); });
