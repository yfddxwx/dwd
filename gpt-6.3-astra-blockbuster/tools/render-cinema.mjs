/* =========================================================================
   render-cinema.mjs —— WebGL2 1080×1080 大片截帧自检 & 30fps MP4 导出器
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
const fps = parseInt(getArg('--fps', '30'), 10);

function findBrowser() {
  const candidates = [
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && resolve(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe')
  ].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  throw new Error('找不到 Chrome 或 Edge 浏览器');
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
  }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', err => rej(err));
      this.ws.addEventListener('message', ev => {
        const msg = JSON.parse(ev.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: r, reject: j } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) j(new Error(msg.error.message));
          else r(msg.result);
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

async function waitForWsUrl(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await resp.json();
      const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('等待 Chrome DevTools 端口超时');
}

async function main() {
  const browserPath = findBrowser();
  const port = 9450 + Math.floor(Math.random() * 350);
  const profileDir = resolve(os.tmpdir(), `astra-cinema-${process.pid}-${Date.now()}`);
  mkdirSync(profileDir, { recursive: true });

  const pageFile = resolve(root, 'engine/index.html');
  const pageUrl = pathToFileURL(pageFile).href + '?t=0';

  console.log(`[CINEMA-GL] Launching headless Chrome on port ${port}...`);
  const chrome = spawn(browserPath, [
    '--headless=new',
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--mute-audio',
    '--force-device-scale-factor=1',
    '--window-size=1080,1080',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    pageUrl
  ], { stdio: 'ignore' });

  let client;
  try {
    const wsUrl = await waitForWsUrl(port);
    client = new CDPClient(wsUrl);
    await client.connect();

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    /* 等待 WebGL2 引擎和纹理加载就绪 */
    let initOk = false;
    for (let k = 0; k < 100; k++) {
      const r = await client.send('Runtime.evaluate', {
        expression: 'JSON.stringify({ ready: Boolean(window.ASTRA_CINEMA && window.ASTRA_CINEMA.ready), err: window.ASTRA_CINEMA && window.ASTRA_CINEMA.error })',
        returnByValue: true
      });
      if (r.result && r.result.value) {
        const st = JSON.parse(r.result.value);
        if (st.err) throw new Error('Engine error: ' + st.err);
        if (st.ready) { initOk = true; break; }
      }
      await new Promise(r => setTimeout(r, 120));
    }
    if (!initOk) throw new Error('WebGL2 Cinema Engine 初始化超时');

    const glInfo = await client.send('Runtime.evaluate', {
      expression: '(() => { const gl = document.getElementById("gl-canvas").getContext("webgl2"); const ext = gl && gl.getExtension("WEBGL_debug_renderer_info"); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? gl.getParameter(gl.RENDERER) : "none"); })()',
      returnByValue: true
    });
    console.log('[CINEMA-GL] Renderer:', glInfo.result && glInfo.result.value);

    await client.send('Runtime.evaluate', {
      expression: 'window.dispatchEvent(new Event("resize"))'
    });

    if (mode === 'snap') {
      const outDir = resolve(root, 'snaps');
      mkdirSync(outDir, { recursive: true });
      const marks = [
        ['01_awakening', 5.6],
        ['02_perception', 12.6],
        ['03_persistent', 21.2],
        ['04_context', 28.8],
        ['05_bench1', 33.4],
        ['05_bench2', 35.4],
        ['06_finale', 41.8]
      ];
      for (const [label, t] of marks) {
        const t0 = Date.now();
        await client.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.ASTRA_CINEMA.seek(${t}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 97 });
        const f = resolve(outDir, `shot_${label}.png`);
        writeFileSync(f, Buffer.from(data, 'base64'));
        console.log(`OK  shot_${label}.png  (${Date.now() - t0}ms)`);
      }
    } else if (mode === 'video') {
      const totalDur = 46.0;
      const totalFrames = Math.round(totalDur * fps);
      const audioPath = resolve(root, 'audio/final_master.wav');
      const outMp4 = resolve(root, 'final/GPT-6.3-Astra-IMAX-1080x1080.mp4');
      mkdirSync(resolve(root, 'final'), { recursive: true });

      console.log(`[VIDEO] Rendering ${totalFrames} frames (${totalDur}s @ ${fps}fps, 1080x1080)...`);
      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(fps),
        '-i', 'pipe:0'
      ];
      if (existsSync(audioPath)) ffArgs.push('-i', audioPath);
      ffArgs.push(
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '16',
        '-pix_fmt', 'yuv420p',
        '-r', String(fps)
      );
      if (existsSync(audioPath)) {
        ffArgs.push('-c:a', 'aac', '-b:a', '256k', '-shortest');
      }
      ffArgs.push('-movflags', '+faststart', outMp4);

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', c => { ffErr += c.toString(); });

      const tStart = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const gt = f / fps;
        await client.send('Runtime.evaluate', {
          expression: `new Promise(res => { window.ASTRA_CINEMA.seek(${gt.toFixed(5)}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 97 });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res));

        if ((f + 1) % 100 === 0 || f === totalFrames - 1) {
          const pct = ((f + 1) / totalFrames * 100).toFixed(1);
          const sec = ((Date.now() - tStart) / 1000).toFixed(1);
          console.log(`  [${pct}%] frame ${f + 1}/${totalFrames} (${sec}s elapsed)`);
        }
      }
      ff.stdin.end();
      const code = await new Promise(res => ff.on('close', res));
      if (code !== 0) throw new Error(`ffmpeg failed (${code}):\n${ffErr.slice(-800)}`);
      console.log(`IMAX 大片导出成功: ${outMp4}`);
    }
  } finally {
    if (client) client.close();
    try { chrome.kill(); } catch {}
    await new Promise(r => setTimeout(r, 300));
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => { console.error(err); process.exit(1); });
