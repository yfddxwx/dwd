/* =========================================================================
   tools/render-covers.mjs —— 批量导出全套 12 张 1920×1080 电影感 B站/YouTube 封面（总封面 + EP00–EP10）
   - 若 covers/art/<id>_art.jpg(或 .png) 存在，优先使用香蕉模型 3D 暗棚超写实原画；
   - 否则自动启用本仓库 WebGL2 PBR 3D 硬件英雄特写无缝补齐；
   - 用法：
       node pc-build-series/tools/render-covers.mjs
       node pc-build-series/tools/render-covers.mjs --only 00_master,ep00,ep01,ep02
   ========================================================================= */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { SERIES_ROOT, parseArgs } from './lib.mjs';

const args = parseArgs();
const onlyRaw = args.get('--only', '');
const onlySet = onlyRaw ? new Set(onlyRaw.split(',').map(s => s.trim()).filter(Boolean)) : null;

const COVERS_DIR = resolve(SERIES_ROOT, 'covers');
const ART_DIR = resolve(COVERS_DIR, 'art');
const FINAL_DIR = resolve(COVERS_DIR, 'final');

const COVERS = [
  {
    id: '00_master',
    outName: '00_SERIES_MASTER_cover.png',
    badge: '全 11 集完结',
    subLabel: '硬核合集总封面',
    topRight: '1080P · 11 EPISODES',
    line1: '零基础装机',
    line2: '全流程必修课',
    hookHtml: 'Three.js PBR 2.0 拆解 · <em>从采购配单到一次点亮</em>',
    chips: [
      { text: 'CPU 防歪针' },
      { text: '12V-2x6 防烧', danger: true },
      { text: '纯净 Win11' }
    ],
    footerTech: 'EP00 – EP10 COMPLETE SERIES  ·  THREE.JS PBR 2.0 CINEMATICS',
    accent1: '#38BDF8', accent2: '#FBBF24', accent3: '#34D399',
    glowA: 'rgba(56, 189, 248, 0.20)', glowB: 'rgba(56, 189, 248, 0.42)',
    borderC: 'rgba(56, 189, 248, 0.62)', hookHi: '#FBBF24'
  },
  {
    id: 'ep00',
    outName: 'EP00_buying_guide_cover.png',
    badge: 'EP00 / 11',
    subLabel: '采购配单先导篇',
    topRight: '1080P · PBR 2.0 3D',
    line1: '装机采购指南',
    line2: '预算搭配防坑',
    hookHtml: '拒绝高价低配与矿卡！<em>预算 · 兼容 · 验货全清单</em>',
    chips: [
      { text: '预算黄金比' },
      { text: '防买错DDR5' },
      { text: '避坑矿卡翻新', danger: true }
    ],
    footerTech: 'EP00 BUYING GUIDE  ·  BUDGET, COMPATIBILITY & CHANNEL AUDIT',
    accent1: '#FBBF24', accent2: '#38BDF8', accent3: '#34D399',
    glowA: 'rgba(251, 191, 36, 0.22)', glowB: 'rgba(251, 191, 36, 0.44)',
    borderC: 'rgba(251, 191, 36, 0.64)', hookHi: '#38BDF8'
  },
  {
    id: 'ep01',
    outName: 'EP01_overview_cover.png',
    badge: 'EP01 / 11',
    subLabel: '装机总览篇',
    topRight: '1080P · 3D 硬件拆解',
    line1: '装机全景图',
    line2: '八大件与5铁律',
    hookHtml: '动手前必背 <em>5 条避坑红线</em> · 零基础入门',
    chips: [
      { text: '八大件分工' },
      { text: '主板四大区' },
      { text: '风道铁律' }
    ],
    footerTech: 'EP01 OVERVIEW  ·  8 CORE COMPONENTS & 5 GOLDEN RULES',
    accent1: '#38BDF8', accent2: '#22D3EE', accent3: '#34D399',
    glowA: 'rgba(34, 211, 238, 0.18)', glowB: 'rgba(34, 211, 238, 0.40)',
    borderC: 'rgba(34, 211, 238, 0.60)', hookHi: '#FBBF24'
  },
  {
    id: 'ep02',
    outName: 'EP02_cpu_mobo_cover.png',
    badge: 'EP02 / 11',
    subLabel: 'CPU 安装实战',
    topRight: '1080P · 3D 微距拆解',
    line1: 'CPU 安装',
    line2: '针脚防歪指南',
    hookHtml: '金三角精准对齐 · <em>严禁按压防弯针！</em>',
    chips: [
      { text: 'Intel LGA1700/1851' },
      { text: 'AMD AM5' },
      { text: '压杆咔哒锁止' }
    ],
    footerTech: 'EP02 CPU & SOCKET  ·  GOLD TRIANGLE ALIGNMENT',
    accent1: '#FBBF24', accent2: '#F59E0B', accent3: '#38BDF8',
    glowA: 'rgba(245, 158, 11, 0.20)', glowB: 'rgba(245, 158, 11, 0.42)',
    borderC: 'rgba(251, 191, 36, 0.62)', hookHi: '#FB7185'
  },
  {
    id: 'ep03',
    outName: 'EP03_ram_ssd_cover.png',
    badge: 'EP03 / 11',
    subLabel: '内存与固态实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '内存与固态',
    line2: '双通道撕蓝膜',
    hookHtml: '必插 <em>A2 / B2 双槽</em> · 漏撕蓝膜直接降速！',
    chips: [
      { text: 'A2/B2 双通道' },
      { text: 'M.2 30°斜插' },
      { text: '撕导热蓝膜', danger: true }
    ],
    footerTech: 'EP03 DDR5 & NVME  ·  DUAL-CHANNEL & THERMAL PAD',
    accent1: '#34D399', accent2: '#22D3EE', accent3: '#38BDF8',
    glowA: 'rgba(16, 185, 129, 0.20)', glowB: 'rgba(16, 185, 129, 0.40)',
    borderC: 'rgba(52, 211, 153, 0.62)', hookHi: '#34D399'
  },
  {
    id: 'ep04',
    outName: 'EP04_cooler_paste_cover.png',
    badge: 'EP04 / 11',
    subLabel: '散热与硅脂实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '散热与硅脂',
    line2: '撕红膜防100°C',
    hookHtml: '<em>底座保护膜必撕！</em> 五点涂法与风道朝向',
    chips: [
      { text: '必撕底座红膜', danger: true },
      { text: '五点涂硅脂' },
      { text: '冷排高位防气阻' }
    ],
    footerTech: 'EP04 COOLER & PASTE  ·  PEEL FILM & AIRFLOW DIRECTION',
    accent1: '#FB7185', accent2: '#F59E0B', accent3: '#FBBF24',
    glowA: 'rgba(239, 68, 68, 0.20)', glowB: 'rgba(239, 68, 68, 0.42)',
    borderC: 'rgba(251, 113, 133, 0.65)', hookHi: '#FB7185'
  },
  {
    id: 'ep05',
    outName: 'EP05_case_standoff_cover.png',
    badge: 'EP05 / 11',
    subLabel: '机箱入箱实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '机箱与铜柱',
    line2: '拆多余防短路',
    hookHtml: '<em>多一颗铜柱通电烧板！</em> 主板斜插对角锁',
    chips: [
      { text: '分细牙粗牙' },
      { text: '删多余铜柱', danger: true },
      { text: 'I/O 挡板避坑' }
    ],
    footerTech: 'EP05 CASE & STANDOFFS  ·  ATX 9-HOLE SHORT-CIRCUIT AUDIT',
    accent1: '#38BDF8', accent2: '#FB7185', accent3: '#FBBF24',
    glowA: 'rgba(239, 68, 68, 0.18)', glowB: 'rgba(56, 189, 248, 0.40)',
    borderC: 'rgba(251, 113, 133, 0.62)', hookHi: '#FB7185'
  },
  {
    id: 'ep06',
    outName: 'EP06_psu_cables_cover.png',
    badge: 'EP06 / 11',
    subLabel: '电源与走线实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '全模组电源',
    line2: '8Pin绝不混插',
    hookHtml: '<em>严禁跨品牌混线！</em> 4+4 与 6+2 一秒分清',
    chips: [
      { text: '原装线铁律', danger: true },
      { text: '风扇朝下进风' },
      { text: '背线三预穿' }
    ],
    footerTech: 'EP06 MODULAR PSU  ·  EPS 4+4 VS PCIE 6+2 PINOUT',
    accent1: '#FBBF24', accent2: '#34D399', accent3: '#38BDF8',
    glowA: 'rgba(245, 158, 11, 0.20)', glowB: 'rgba(245, 158, 11, 0.42)',
    borderC: 'rgba(251, 191, 36, 0.62)', hookHi: '#FB7185'
  },
  {
    id: 'ep07',
    outName: 'EP07_gpu_install_cover.png',
    badge: 'EP07 / 11',
    subLabel: '显卡防烧实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '显卡与防烧',
    line2: '12V-2x6插到底',
    hookHtml: '<em>露黄 1mm 就烧融！</em> 咔哒锁槽 + 防弯支架',
    chips: [
      { text: '零缝隙零露黄', danger: true },
      { text: '留直 ≥35mm' },
      { text: '双8Pin独立线' }
    ],
    footerTech: 'EP07 GPU INSTALL  ·  12V-2x6 ANTI-MELT & ANTI-SAG BRACE',
    accent1: '#34D399', accent2: '#FB7185', accent3: '#FBBF24',
    glowA: 'rgba(16, 185, 129, 0.20)', glowB: 'rgba(16, 185, 129, 0.42)',
    borderC: 'rgba(52, 211, 153, 0.62)', hookHi: '#FB7185'
  },
  {
    id: 'ep08',
    outName: 'EP08_front_panel_cover.png',
    badge: 'EP08 / 11',
    subLabel: '跳线与理线实战',
    topRight: '1080P · 3D 硬件拆解',
    line1: '跳线与理线',
    line2: 'F_PANEL全图解',
    hookHtml: '5 秒插对开机键 · <em>USB 3.0 垂直防弯针</em>',
    chips: [
      { text: '右上空针坐标' },
      { text: '5V不插12V', danger: true },
      { text: '三通道理线' }
    ],
    footerTech: 'EP08 FRONT PANEL  ·  F_PANEL MAP & USB 3.0 PIN SAFETY',
    accent1: '#38BDF8', accent2: '#A78BFA', accent3: '#34D399',
    glowA: 'rgba(167, 139, 250, 0.18)', glowB: 'rgba(56, 189, 248, 0.40)',
    borderC: 'rgba(167, 139, 250, 0.60)', hookHi: '#FBBF24'
  },
  {
    id: 'ep09',
    outName: 'EP09_first_boot_cover.png',
    badge: 'EP09 / 11',
    subLabel: '首次通电排障',
    topRight: '1080P · 3D 排障指南',
    line1: '首次点亮',
    line2: 'Debug四灯秒排',
    hookHtml: '黑屏别慌！电源 I/O · <em>线插显卡</em> · 四灯速查',
    chips: [
      { text: '开关拨至 I' },
      { text: '线必插显卡', danger: true },
      { text: '四色自检灯' }
    ],
    footerTech: 'EP09 FIRST BOOT  ·  EZ DEBUG 4-LED INSTANT TROUBLESHOOT',
    accent1: '#34D399', accent2: '#FBBF24', accent3: '#38BDF8',
    glowA: 'rgba(16, 185, 129, 0.20)', glowB: 'rgba(16, 185, 129, 0.42)',
    borderC: 'rgba(52, 211, 153, 0.62)', hookHi: '#FBBF24'
  },
  {
    id: 'ep10',
    outName: 'EP10_bios_os_cover.png',
    badge: 'EP10 · 大结局',
    subLabel: '调优装系统收官',
    topRight: '1080P · GRAND FINALE',
    line1: 'BIOS装系统',
    line2: '新机满血起飞',
    hookHtml: '<em>XMP / EXPO</em> · ReBAR · 纯净 Win11 · 240Hz',
    chips: [
      { text: '内存跑满6000' },
      { text: '官网零广告' },
      { text: '开高刷新率' }
    ],
    footerTech: 'EP10 GRAND FINALE  ·  BIOS TUNING & CLEAN WINDOWS 11',
    accent1: '#FBBF24', accent2: '#38BDF8', accent3: '#34D399',
    glowA: 'rgba(251, 191, 36, 0.20)', glowB: 'rgba(251, 191, 36, 0.44)',
    borderC: 'rgba(251, 191, 36, 0.66)', hookHi: '#34D399'
  }
];

function findBrowser() {
  const list = [
    process.env.CHROME_PATH,
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && resolve(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    process.env['ProgramFiles(x86)'] && resolve(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
    process.env.ProgramFiles && resolve(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ].filter(Boolean);
  for (const c of list) if (existsSync(c)) return c;
  throw new Error('找不到 Chrome 或 Edge 浏览器（可设置 CHROME_PATH 环境变量）');
}

function findArtUrl(id) {
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const p = resolve(ART_DIR, `${id}_art.${ext}`);
    if (existsSync(p)) return pathToFileURL(p).href;
  }
  return null;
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
          console.error('[BROWSER ERROR]', m.params?.exceptionDetails?.text);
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
  mkdirSync(FINAL_DIR, { recursive: true });
  const browser = findBrowser();
  const port = 9500 + Math.floor(Math.random() * 350);
  const prof = resolve(os.tmpdir(), `pc-covers-${process.pid}-${Date.now()}`);
  mkdirSync(prof, { recursive: true });

  const url = pathToFileURL(resolve(COVERS_DIR, 'index.html')).href;
  const chrome = spawn(browser, [
    '--headless=new',
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1920,1080',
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
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
    });

    let ready = false;
    for (let k = 0; k < 50; k++) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: 'Boolean(window.COVER_STAGE_READY)',
        returnByValue: true
      });
      if (r.result?.value) { ready = true; break; }
      await new Promise(r => setTimeout(r, 80));
    }
    if (!ready) throw new Error('封面舞台初始化超时');

    const targets = onlySet ? COVERS.filter(c => onlySet.has(c.id)) : COVERS;
    console.log(`[COVERS] Exporting ${targets.length} cinema 16:9 covers (1920x1080)...`);

    for (const cfg of targets) {
      const artUrl = findArtUrl(cfg.id);
      const payload = { ...cfg, artUrl };
      await cdp.send('Runtime.evaluate', {
        expression: `window.renderCover(${JSON.stringify(payload)})`,
        awaitPromise: true
      });
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const outPath = resolve(FINAL_DIR, cfg.outName);
      writeFileSync(outPath, Buffer.from(data, 'base64'));
      const srcTag = artUrl ? 'NanoBanana 3D Art' : 'WebGL2 PBR 3D';
      console.log(`  OK  ${cfg.outName.padEnd(32)} [${srcTag}]`);
    }
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} }, 400);
  }
}

main().catch(err => {
  console.error('[ERROR]', err.message || err);
  process.exit(1);
});
