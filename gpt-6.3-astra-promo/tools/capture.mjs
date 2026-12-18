/* =========================================================
   capture.mjs —— 基于 Chrome CDP 的零依赖 1080×1080 截帧与 MP4 导出器
   用法：
     node tools/capture.mjs --mode snap             # 截 6 幕 × 3 关键帧自检图
     node tools/capture.mjs --mode video [--fps 30] # 导出 1080×1080 含配乐 MP4
   ========================================================= */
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
const useDist = !args.includes('--dev');
const hideHud = args.includes('--no-hud');

function findBrowser() {
  const candidates = [
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && resolve(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe')
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error('找不到 Chrome 或 Edge 浏览器');
}

/* 简易 CDP WebSocket 客户端（使用 Node 24 原生 WebSocket） */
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
  close() {
    try { this.ws.close(); } catch {}
  }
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
  const port = 9333 + Math.floor(Math.random() * 400);
  const profileDir = resolve(os.tmpdir(), `astra-cdp-${process.pid}-${Date.now()}`);
  mkdirSync(profileDir, { recursive: true });

  const pageFile = resolve(root, useDist ? 'dist/index.html' : 'index.html');
  if (!existsSync(pageFile)) throw new Error('找不到页面文件: ' + pageFile);
  const pageUrl = pathToFileURL(pageFile).href + `?s=1&t=0&raw=1${hideHud ? '&hud=0' : ''}`;

  console.log(`[CDP] Launching headless browser on port ${port}...`);
  const chrome = spawn(browserPath, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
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
      width: 1080,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false
    });

    /* 等待页面和 MG 引擎就绪 */
    for (let k = 0; k < 60; k++) {
      const r = await client.send('Runtime.evaluate', {
        expression: 'Boolean(window.MG && MG.scenes && MG.scenes.length && typeof MG.seek === "function")',
        returnByValue: true
      });
      if (r.result && r.result.value === true) break;
      await new Promise(r => setTimeout(r, 100));
    }

    /* 触发一次 resize 让 #stage 精确 1:1 贴合 1080×1080 */
    await client.send('Runtime.evaluate', {
      expression: 'window.dispatchEvent(new Event("resize")); document.fonts ? document.fonts.ready : true',
      awaitPromise: true
    });

    if (mode === 'snap') {
      const snapDir = resolve(root, 'snaps');
      mkdirSync(snapDir, { recursive: true });
      const times = [0.4, 4.0, 7.4];

      for (let s = 0; s < 6; s++) {
        for (const t of times) {
          await client.send('Runtime.evaluate', {
            expression: `new Promise(res => { MG.seek(${s}, ${t}); requestAnimationFrame(() => requestAnimationFrame(() => res(true))); })`,
            awaitPromise: true
          });
          const { data } = await client.send('Page.captureScreenshot', { format: 'png' });
          const fname = `s0${s + 1}_t${t.toFixed(1)}.png`;
          writeFileSync(resolve(snapDir, fname), Buffer.from(data, 'base64'));
          console.log(`OK  ${fname}`);
        }
      }
      console.log(`自检截图全部输出至: ${snapDir}`);
    } else if (mode === 'video') {
      const totalInfo = await client.send('Runtime.evaluate', {
        expression: 'MG.getTotalDuration()',
        returnByValue: true
      });
      const totalDur = totalInfo.result.value || 48;
      const totalFrames = Math.round(totalDur * fps);
      const audioPath = resolve(root, 'dist/soundtrack.wav');
      const outMp4 = resolve(root, 'dist/GPT-6.3-Astra-Promo-1080x1080.mp4');

      console.log(`[VIDEO] Rendering ${totalFrames} frames (${totalDur}s @ ${fps}fps, 1080x1080)...`);

      const ffArgs = [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'png',
        '-framerate', String(fps),
        '-i', 'pipe:0'
      ];
      if (existsSync(audioPath)) {
        ffArgs.push('-i', audioPath);
      }
      ffArgs.push(
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '17',
        '-pix_fmt', 'yuv420p',
        '-r', String(fps)
      );
      if (existsSync(audioPath)) {
        ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
      }
      ffArgs.push('-movflags', '+faststart', outMp4);

      const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
      let ffErr = '';
      ff.stderr.on('data', chunk => { ffErr += chunk.toString(); });

      const tStart = Date.now();
      for (let f = 0; f < totalFrames; f++) {
        const gt = f / fps;
        await client.send('Runtime.evaluate', {
          expression: `new Promise(res => { MG.seekGlobal(${gt.toFixed(5)}); requestAnimationFrame(() => res(true)); })`,
          awaitPromise: true
        });
        const { data } = await client.send('Page.captureScreenshot', { format: 'png' });
        const buf = Buffer.from(data, 'base64');
        if (!ff.stdin.write(buf)) {
          await new Promise(res => ff.stdin.once('drain', res));
        }
        if ((f + 1) % 120 === 0 || f === totalFrames - 1) {
          const pct = ((f + 1) / totalFrames * 100).toFixed(1);
          const sec = ((Date.now() - tStart) / 1000).toFixed(1);
          console.log(`  [${pct}%] frame ${f + 1}/${totalFrames}  (${sec}s elapsed)`);
        }
      }

      ff.stdin.end();
      const exitCode = await new Promise(res => ff.on('close', res));
      if (exitCode !== 0) {
        throw new Error(`ffmpeg failed (code ${exitCode}):\n${ffErr.slice(-800)}`);
      }
      console.log(`MP4 导出完成: ${outMp4}`);
    }
  } finally {
    if (client) client.close();
    try { chrome.kill(); } catch {}
    await new Promise(r => setTimeout(r, 300));
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
