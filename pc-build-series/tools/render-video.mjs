/* =========================================================================
   tools/render-video.mjs —— 原生 1920×1080 (16:9) 多集装机教程视频渲染器
   用法：
     node pc-build-series/tools/render-video.mjs --ep ep01-overview --mode snap
     node pc-build-series/tools/render-video.mjs --ep ep01-overview --mode video --fps 60
     node pc-build-series/tools/render-video.mjs --ep ep01-overview --mode video --fps 30
   ========================================================================= */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { SERIES_ROOT, parseArgs, epPaths } from './lib.mjs';

const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const mode = args.get('--mode', 'snap');
const fps = parseInt(args.get('--fps', '30'), 10);

const paths = epPaths(epId);
const timeline = JSON.parse(readFileSync(paths.timelineJsonPath, 'utf8'));

const WIDTH = 1920;
const HEIGHT = 1080;
const DUR = timeline.totalDuration;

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

function buildAutoSnapshots() {
  const list = [];
  for (let i = 0; i < timeline.scenes.length; i++) {
    const sc = timeline.scenes[i];
    const scCues = timeline.cues.filter(c => c.scene === sc.id);
    if (scCues.length >= 4) {
      // 多条要点场景（如 5 条铁律），逐条采样方便全覆盖质检
      scCues.forEach((c, idx) => {
        const ts = Number((c.start + c.duration * 0.62).toFixed(2));
        list.push([`${String(i + 1).padStart(2, '0')}_${sc.id}_item${idx + 1}`, ts]);
      });
    } else {
      const mid = Number((sc.start + (sc.end - sc.start) * 0.68).toFixed(2));
      list.push([`${String(i + 1).padStart(2, '0')}_${sc.id}`, mid]);
    }
  }
  return list;
}

async function main() {
  const browser = findBrowser();
  const port = 9400 + Math.floor(Math.random() * 400);
  const prof = resolve(os.tmpdir(), `pc-tutorial-${process.pid}-${Date.now()}`);
  mkdirSync(prof, { recursive: true });

  const engineHtml = resolve(SERIES_ROOT, 'engine/index.html');
  const url = `${pathToFileURL(engineHtml).href}?ep=${encodeURIComponent(epId)}&render=1&t=0`;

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

    let ready = false;
    for (let k = 0; k < 60; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.TUTORIAL_PLAYER && window.TUTORIAL_PLAYER.ready)',
        returnByValue: true
      });
      if (r.result && r.result.value) { ready = true; break; }
      await new Promise(r => setTimeout(r, 80));
    }
    if (!ready) throw new Error('TUTORIAL_PLAYER 初始化超时');

    if (mode === 'snap') {
      mkdirSync(paths.snapsDir, { recursive: true });
      const snaps = buildAutoSnapshots();
      console.log(`[SNAP] Capturing ${snaps.length} QA keyframes for ${epId} (${WIDTH}x${HEIGHT})...`);
      for (const [label, ts] of snaps) {
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.TUTORIAL_PLAYER.seek(${ts}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const outPng = resolve(paths.snapsDir, `${label}.png`);
        writeFileSync(outPng, Buffer.from(data, 'base64'));
        console.log(`  OK  ${label}.png  (t=${ts}s)`);
      }
    } else if (mode === 'video') {
      mkdirSync(paths.finalDir, { recursive: true });
      const totalFrames = Math.round(DUR * fps);
      const bgmPath = resolve(paths.audioDir, 'bgm.wav');
      const outMp4 = resolve(paths.finalDir, `${epId}-1080p${fps}-BGM.mp4`);

      console.log(`[VIDEO] Rendering ${epId}: ${totalFrames} frames (${DUR.toFixed(2)}s @ ${fps}fps, ${WIDTH}x${HEIGHT})...`);
      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(fps),
        '-i', 'pipe:0'
      ];
      if (existsSync(bgmPath)) ffArgs.push('-i', bgmPath);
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
      if (existsSync(bgmPath)) {
        ffArgs.push('-c:a', 'aac', '-ar', '48000', '-b:a', '256k', '-shortest');
      }
      ffArgs.push('-movflags', '+faststart', outMp4);

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', c => { ffErr += c.toString(); });

      const t0 = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const gt = f / fps;
        await cdp.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.TUTORIAL_PLAYER.seek(${gt.toFixed(5)}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));
        if ((f + 1) % (fps * 8) === 0 || f === totalFrames - 1) {
          const el = (Date.now() - t0) / 1000;
          const rate = (f + 1) / Math.max(0.1, el);
          console.log(`  [${((f + 1) / totalFrames * 100).toFixed(1)}%] frame ${f + 1}/${totalFrames} (${el.toFixed(1)}s, ${rate.toFixed(1)} fps)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(res => ff.on('close', res));
      if (code !== 0) throw new Error(`ffmpeg failed (${code}):\n${ffErr.slice(-800)}`);
      console.log(`[OK] 1080p${fps} 视频导出成功 -> ${outMp4}`);
    } else {
      throw new Error(`未知模式：${mode}（支持 snap 或 video）`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    await new Promise(r => setTimeout(r, 250));
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
