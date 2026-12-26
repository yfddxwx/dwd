/* =========================================================================
   three-ep02/ep02-pbr2.js —— EP02《CPU 与主板安装实战》全 7 场 157.80s Three.js PBR 2.0 电影级重制版
   - 完整对齐 episodes/ep02-cpu-mobo/timeline.js（16 条真实百炼 CLI 配音时间轴，零重配音）
   - 复用 three-demo 调优光影标定：
       * PMREM 暗棚摄影棚软箱 HDRI + ACES Filmic (exposure 1.04)
       * 4× MSAA WebGLRenderTarget + 半分辨率 UnrealBloomPass (threshold 1.35, strength 0.22)
       * 1536×1536 PCFSoftShadowMap（兼顾锐利软阴影与 4,734 帧导出速度）
   - 新增全集级 3D 教学资产：
       * 防静电旗舰主板原装纸盒 (moboBox)
       * 可联动/弹飞/保修展示的 3D 黑色塑料 PnP 针脚保护盖 (pnpCap)
       * CPU 背面 1,700+ 平整金色 LGA 触点贴图 (createCpuBottomPadsTexture)
       * 红色脉冲 LGA 针脚警戒激光围栏 (pinFence) + 双侧绿色基板握持提示 (gripL/gripR)
       * 三重对齐激光系统（金三角主激光 + 双侧半圆防呆槽青色激光）+ ±0.5mm 微晃核验
       * 翡翠水平自查光框 (levelRing) & 锁钩确认环 (lockRing)
       * 片尾 EP03 写实 3D 预告：双通道 RGB DDR5 内存条 + M.2 2280 NVMe 固态硬盘
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920;
const H = 1080;

const K = window.HW_KIT;
const TIMELINE = window.EPISODE_TIMELINE;
if (!K || !TIMELINE) {
  throw new Error('缺少 HW_KIT 或 EPISODE_TIMELINE 数据');
}

const SCENES = TIMELINE.scenes || [];
const CUES = TIMELINE.cues || [];
const DURATION = TIMELINE.totalDuration || 157.796;

const clamp01 = v => Math.max(0, Math.min(1, v));
const inv = (a, b, x) => clamp01((x - a) / Math.max(1e-6, b - a));
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = inv(a, b, x);
  return t * t * (3 - 2 * t);
};
const pulse01 = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));

/* ==================== 1. 程序化多通道 PBR 贴图工坊 ==================== */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function wrapTex(cvs, srgb, repeat = false) {
  const tex = new THREE.CanvasTexture(cvs);
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A) 暗黑多层主板 PCB（阻焊层 + 45° 差分铜箔走线 + 过孔焊盘 + 暗灰丝印）
function createPcbTextures() {
  const S = 1024;
  const colC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#162233';
  cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#8A8A8A';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    cCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.04)';
    cCtx.fillRect(0, y, S, 2);
    bCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    bCtx.fillRect(0, y, S, 2);
  }

  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let b = 0; b < 46; b++) {
    const startX = rnd() * S;
    const startY = rnd() * S;
    const lines = 2 + Math.floor(rnd() * 4);
    const dirX = rnd() > 0.5 ? 1 : -1;
    const len1 = 60 + rnd() * 220;
    const len2 = 40 + rnd() * 140;
    const len3 = 50 + rnd() * 180;
    for (let k = 0; k < lines; k++) {
      const off = k * 5.5;
      const pts = [
        [startX + off, startY],
        [startX + off, startY + len1],
        [startX + off + dirX * len2, startY + len1 + len2],
        [startX + off + dirX * len2, startY + len1 + len2 + len3]
      ];
      for (const [ctx, stroke, lw] of [
        [cCtx, '#283D5A', 2.4],
        [rCtx, '#424242', 2.4],
        [bCtx, '#B4B4B4', 2.4]
      ]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
      }
      const end = pts[pts.length - 1];
      cCtx.fillStyle = '#9E8145';
      cCtx.beginPath(); cCtx.arc(end[0], end[1], 3.2, 0, Math.PI * 2); cCtx.fill();
      cCtx.fillStyle = '#04060A';
      cCtx.beginPath(); cCtx.arc(end[0], end[1], 1.4, 0, Math.PI * 2); cCtx.fill();
    }
  }

  cCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  cCtx.lineWidth = 1.6;
  cCtx.strokeRect(28, 28, S - 56, S - 56);
  for (let i = 0; i < 90; i++) {
    const vx = 40 + rnd() * (S - 80);
    const vy = 40 + rnd() * (S - 80);
    cCtx.fillStyle = 'rgba(180, 145, 72, 0.55)';
    cCtx.beginPath(); cCtx.arc(vx, vy, 2.3, 0, Math.PI * 2); cCtx.fill();
    cCtx.fillStyle = '#06080E';
    cCtx.beginPath(); cCtx.arc(vx, vy, 1.0, 0, Math.PI * 2); cCtx.fill();
  }

  return {
    map: wrapTex(colC, true, true),
    roughnessMap: wrapTex(roughC, false, true),
    bumpMap: wrapTex(bumpC, false, true)
  };
}

// B) 各向异性微拉丝金属 / 喷砂阳极氧化铝
function createBrushedMetalTextures(baseHex = '#D2D8E0', streakStrength = 0.08, grain = false) {
  const S = 512;
  const colC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  let s = 4242;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  if (grain) {
    for (let i = 0; i < 20000; i++) {
      const x = rnd() * S, y = rnd() * S;
      const v = rnd() > 0.5 ? 255 : 0;
      const a = 0.03 + rnd() * 0.05;
      cCtx.fillStyle = `rgba(${v},${v},${v},${a})`;
      cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = `rgba(${v},${v},${v},${a * 2.2})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  } else {
    for (let i = 0; i < 1500; i++) {
      const y = rnd() * S;
      const bright = rnd() > 0.5 ? 255 : 0;
      const a = rnd() * streakStrength;
      cCtx.fillStyle = `rgba(${bright},${bright},${bright},${a})`;
      cCtx.fillRect(0, y, S, 1 + rnd() * 1.2);
      rCtx.fillStyle = `rgba(${bright},${bright},${bright},${a * 2.4})`;
      rCtx.fillRect(0, y, S, 1.2);
      bCtx.fillStyle = `rgba(${bright},${bright},${bright},${a * 3.0})`;
      bCtx.fillRect(0, y, S, 1.2);
    }
  }

  return {
    map: wrapTex(colC, true, true),
    roughnessMap: wrapTex(roughC, false, true),
    bumpMap: wrapTex(bumpC, false, true)
  };
}

// C) 摄影棚黑镜暗纹地板
function createStudioFloorTexture() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111C30';
  ctx.fillRect(0, 0, S, S);
  const pool = ctx.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.65);
  pool.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  pool.addColorStop(1, 'rgba(17, 28, 48, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= S; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }
  const tex = wrapTex(c, true, true);
  tex.repeat.set(8, 8);
  return tex;
}

// D) CPU 背面 1,700+ 平整镀金 LGA 触点贴图（vo_03 翻转展示！）
function createCpuBottomPadsTexture() {
  const S = 512;
  const colC = makeCanvas(S, S);
  const rghC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = rghC.getContext('2d');

  // 深墨绿 PCB 底色
  cCtx.fillStyle = '#0D463A';
  cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, S, S);

  // 中央矩形电容隔离区
  const cx0 = 180, cx1 = 332, cy0 = 166, cy1 = 346;

  // 外围整齐排列的 1,400+ 平整金色圆形/椭圆触点
  const cols = 38, rows = 44;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = 28 + (c / (cols - 1)) * (S - 56);
      const py = 26 + (r / (rows - 1)) * (S - 52);
      if (px > cx0 - 6 && px < cx1 + 6 && py > cy0 - 6 && py < cy1 + 6) continue;
      if ((c < 2 || c > cols - 3) && (r < 2 || r > rows - 3)) continue;
      cCtx.fillStyle = '#E5B44A';
      cCtx.beginPath();
      cCtx.ellipse(px, py, 3.8, 4.4, 0, 0, Math.PI * 2);
      cCtx.fill();
      rCtx.fillStyle = '#242424';
      rCtx.beginPath();
      rCtx.ellipse(px, py, 3.8, 4.4, 0, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  // 中央 SMD 微电容阵
  cCtx.fillStyle = '#09342B';
  cCtx.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
  cCtx.strokeStyle = 'rgba(229, 180, 74, 0.35)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(cx0 + 3, cy0 + 3, cx1 - cx0 - 6, cy1 - cy0 - 6);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const mx = cx0 + 22 + c * 32;
      const my = cy0 + 18 + r * 26;
      cCtx.fillStyle = '#C99B58';
      cCtx.fillRect(mx, my, 16, 10);
      cCtx.fillStyle = '#DCE3EC';
      cCtx.fillRect(mx, my, 3.5, 10);
      cCtx.fillRect(mx + 12.5, my, 3.5, 10);
    }
  }

  // 金色左下三角标记（与正面一致，方便对比防呆）
  cCtx.fillStyle = '#FACC15';
  cCtx.beginPath();
  cCtx.moveTo(14, S - 14);
  cCtx.lineTo(54, S - 14);
  cCtx.lineTo(14, S - 54);
  cCtx.closePath();
  cCtx.fill();

  return {
    map: wrapTex(colC, true, false),
    roughnessMap: wrapTex(rghC, false, false)
  };
}

// E) CPU 顶盖激光蚀刻文字贴图（保持细腻真实金属丝印质感）
function createIhsEtchTexture() {
  const Wc = 512, Hc = 512;
  const c = makeCanvas(Wc, Hc);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, Wc, Hc);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
  ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('LGA DESKTOP', Wc / 2, 168);

  ctx.font = '800 54px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(20, 29, 44, 0.80)';
  ctx.fillText('CORE PRO', Wc / 2, 232);

  ctx.font = '600 24px Consolas, monospace';
  ctx.fillStyle = 'rgba(42, 54, 72, 0.68)';
  ctx.fillText('i9 · 24-CORE · 6.0GHz', Wc / 2, 278);

  // 底部极细丝印与二维码示意块
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 326, 80, 80);
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      if (((x * 7 + y * 13) % 3) === 0) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.6)';
        ctx.fillRect(224 + x * 11, 334 + y * 11, 8, 8);
      }
    }
  }
  ctx.font = '600 18px Consolas, monospace';
  ctx.fillStyle = 'rgba(42, 54, 72, 0.6)';
  ctx.fillText('SN: 2026-EP02-PBR2', Wc / 2, 438);

  return wrapTex(c, true, false);
}

// F) 黑色塑料 PnP 保护盖顶面浮雕警告贴图
function createPnpCapTexture() {
  const S = 512;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181C24';
  ctx.fillRect(0, 0, S, S);

  // 塑料微磨砂颗粒
  let s = 9091;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 6500; i++) {
    const v = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},0.035)`;
    ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
  }

  // 外圈加强筋凹槽框
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, S - 56, S - 56);

  // 顶部提醒三角 + 文字
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(S / 2, 118);
  ctx.lineTo(S / 2 + 54, 212);
  ctx.lineTo(S / 2 - 54, 212);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', S / 2, 200);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.76)';
  ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('REMOVE', S / 2, 286);
  ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.62)';
  ctx.fillText('AUTO-EJECT ON LOCK', S / 2, 326);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('保留黑盖 · 返修保修凭证', S / 2, 382);

  return wrapTex(c, true, false);
}

// G) 主板原装防静电包装盒贴图（侧面/顶边旗舰包装质感）
function createMoboBoxTextures() {
  // 顶面（主板压在上面，露出四周深炭灰/科技蓝包装边框！）
  const topC = makeCanvas(1024, 1024);
  const tCtx = topC.getContext('2d');
  tCtx.fillStyle = '#243248';
  tCtx.fillRect(0, 0, 1024, 1024);

  // 哑光纸板斜纹肌理
  tCtx.strokeStyle = 'rgba(255,255,255,0.035)';
  tCtx.lineWidth = 2;
  for (let i = -1024; i < 2048; i += 14) {
    tCtx.beginPath();
    tCtx.moveTo(i, 0);
    tCtx.lineTo(i + 1024, 1024);
    tCtx.stroke();
  }
  // 外圈包装印刷金边与角标
  tCtx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  tCtx.lineWidth = 6;
  tCtx.strokeRect(22, 22, 980, 980);

  // 底部边缘醒目旗舰文字（露出在主板前缘下方！）
  tCtx.fillStyle = 'rgba(248, 250, 252, 0.75)';
  tCtx.font = '800 32px "Segoe UI", sans-serif';
  tCtx.textAlign = 'left';
  tCtx.fillText('Z890 / X870 PRO GAMING WIFI', 48, 978);
  tCtx.fillStyle = 'rgba(251, 191, 36, 0.85)';
  tCtx.font = '700 22px Consolas, monospace';
  tCtx.textAlign = 'right';
  tCtx.fillText('ANTI-STATIC BOX · DRY SURFACE', 976, 976);

  // 侧面包装条（前/左视角清晰可见这是纸盒！）
  const sideC = makeCanvas(1024, 192);
  const sCtx = sideC.getContext('2d');
  const g = sCtx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#1C283C');
  g.addColorStop(0.5, '#2B3B55');
  g.addColorStop(1, '#1C283C');
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 1024, 192);
  sCtx.fillStyle = '#38BDF8';
  sCtx.fillRect(0, 0, 1024, 12);
  sCtx.fillStyle = '#F59E0B';
  sCtx.fillRect(36, 62, 16, 68);
  sCtx.fillStyle = '#E2E8F0';
  sCtx.font = '800 44px "Segoe UI", Arial, sans-serif';
  sCtx.textAlign = 'left';
  sCtx.fillText('PRO GAMING MOTHERBOARD', 74, 104);
  sCtx.fillStyle = '#94A3B8';
  sCtx.font = '600 24px Consolas, monospace';
  sCtx.fillText('ATX · LGA · DDR5 · PCIe 5.0 · KEEP BOX & PnP CAP FOR WARRANTY', 74, 144);

  return {
    top: wrapTex(topC, true, false),
    side: wrapTex(sideC, true, false)
  };
}

// H) M.2 2280 NVMe SSD 贴纸与丝印纹理
function createNvmeLabelTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, 0, 1024, 16);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(0, 240, 1024, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 60px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NVMe GEN5 PRO', 46, 124);
  ctx.fillStyle = '#FBBF24';
  ctx.font = '700 32px Consolas, monospace';
  ctx.fillText('M.2 2280 · 2TB · 14,500 MB/s', 46, 182);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 28px Consolas, monospace';
  ctx.fillText('PCIe 5.0 x4', 974, 124);
  return wrapTex(c, true, false);
}

/* ==================== 2. 明亮科技摄影棚 6 软箱 PMREM HDRI ==================== */
function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x24344d);

  const addPanel = (pos, rot, w, h, color, intensity) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  addPanel([2.5, 9.2, 2.0], [Math.PI / 2.2, -0.20, 0], 14.0, 6.5, 0xffffff, 4.0);
  addPanel([-7.5, 4.8, 6.2], [0, Math.PI / 3.2, 0], 9.5, 4.8, 0xfff3de, 4.0);
  addPanel([7.5, 4.5, 6.5], [0, -Math.PI / 3.2, 0], 9.0, 4.5, 0xe0f2fe, 3.2);
  addPanel([0, 3.2, 10.5], [0, Math.PI, 0], 11.0, 4.2, 0xf0f9ff, 2.6);
  addPanel([1.0, 5.2, -9.0], [0.22, 0, 0], 13.0, 2.8, 0x38bdf8, 3.0);
  addPanel([-9.5, 3.5, -1.5], [0, Math.PI / 2.1, 0], 8.0, 3.5, 0xffc978, 2.8);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

/* ==================== 3. 高精度 3D 硬件装配工厂 ==================== */
function makeRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createTorxScrew(metalMat, darkMat) {
  const g = new THREE.Group();
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.028, 22), metalMat);
  washer.position.y = 0.014;
  washer.castShadow = true;
  g.add(washer);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.055, 22), metalMat);
  head.position.y = 0.052;
  head.castShadow = true;
  g.add(head);
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.026), darkMat);
    slot.position.y = 0.078;
    slot.rotation.y = (i * Math.PI) / 3;
    g.add(slot);
  }
  return g;
}

// 3D 黑色塑料 PnP 针脚保护盖构造（带压筋、两侧卡耳与警告丝印）
function buildPnpCapMesh(mats, pnpTex) {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    map: pnpTex, roughness: 0.56, metalness: 0.06, envMapIntensity: 0.55
  });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.11, 1.58, 3, 0.022), mats.pnpPlastic);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 顶面警告印刷贴片
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.38), topMat);
  label.rotation.x = -Math.PI / 2;
  label.position.y = 0.057;
  g.add(label);

  // 底面模压加强筋与圆形脱模顶针痕迹（掀开压盖时朝向镜头，避免平板纯黑！）
  for (let i = -2; i <= 2; i++) {
    const uRib = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.022, 0.045, 2, 0.008), mats.darkMetal);
    uRib.position.set(0, -0.058, i * 0.24);
    g.add(uRib);
  }
  const innerFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.14, 0.015, 1.28)),
    new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.55 })
  );
  innerFrame.position.y = -0.056;
  g.add(innerFrame);

  // 左右两侧防滑压耳与卡扣翼
  for (const side of [-1, 1]) {
    const clip = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.14, 0.42, 2, 0.016), mats.pnpPlastic);
    clip.position.set(side * 0.72, -0.02, 0.02);
    clip.castShadow = true;
    g.add(clip);
    const rib = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.04, 1.24, 2, 0.008), mats.darkMetal);
    rib.position.set(side * 0.64, 0.068, 0);
    g.add(rib);
  }

  // 前后抓手微棱
  for (const zSign of [-1, 1]) {
    const tab = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.045, 0.10, 2, 0.01), mats.darkPlastic);
    tab.position.set(0, 0.066, zSign * 0.72);
    g.add(tab);
  }

  // 极细琥珀色提醒描边（默认不透明，vo_05 / vo_15 时微亮！）
  const warnOutlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.46, 0.13, 1.62));
  const warnOutline = new THREE.LineSegments(
    warnOutlineGeo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0 })
  );
  g.add(warnOutline);
  g.userData.warnOutline = warnOutline;
  return g;
}

function buildMainRig(mats, texPack) {
  const root = new THREE.Group();

  // 0) 防静电主板原装纸盒（位于 PCB 正下方，底面 y = -0.68，顶面紧贴 PCB 底面 y = -0.16！）
  const boxSideMat = new THREE.MeshStandardMaterial({
    map: texPack.box.side, roughness: 0.78, metalness: 0.04, envMapIntensity: 0.4
  });
  const boxTopMat = new THREE.MeshStandardMaterial({
    map: texPack.box.top, roughness: 0.80, metalness: 0.03, envMapIntensity: 0.35
  });
  const boxPlainMat = new THREE.MeshStandardMaterial({
    color: 0x222f44, roughness: 0.82, metalness: 0.04
  });
  const moboBox = new THREE.Mesh(
    new THREE.BoxGeometry(7.95, 0.52, 7.25),
    [boxSideMat, boxSideMat, boxTopMat, boxPlainMat, boxSideMat, boxSideMat]
  );
  moboBox.position.set(0.25, -0.422, 0.12);
  moboBox.receiveShadow = true;
  moboBox.castShadow = true;
  root.add(moboBox);

  // 1) 多层倒角旗舰主板 PCB
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.16, 6.2, 4, 0.035), mats.pcb);
  pcb.position.set(0.25, -0.08, 0.05);
  pcb.receiveShadow = true;
  pcb.castShadow = true;
  root.add(pcb);

  // 2) 左侧 CNC 铣槽暗铝 VRM 散热装甲
  const vrmBase = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.66, 3.65, 4, 0.045), mats.anodizedDark);
  vrmBase.position.set(-2.35, 0.33, -0.45);
  vrmBase.castShadow = true;
  vrmBase.receiveShadow = true;
  root.add(vrmBase);
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.14, 0.14, 3, 0.02), mats.anodizedGunmetal);
    fin.position.set(-2.32, 0.70, -1.92 + i * 0.42);
    fin.castShadow = true;
    fin.receiveShadow = true;
    root.add(fin);
  }
  const accentBar = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.04, 2.85, 2, 0.01), mats.brushedSteel);
  accentBar.position.set(-1.72, 0.67, -0.45);
  root.add(accentBar);

  // 3) 顶部 VRM 散热块 + 8-Pin EPS 供电座
  const vrmTop = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.56, 0.88, 4, 0.04), mats.anodizedDark);
  vrmTop.position.set(-0.22, 0.28, -2.35);
  vrmTop.castShadow = true;
  vrmTop.receiveShadow = true;
  root.add(vrmTop);
  for (let i = 0; i < 7; i++) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.15, 0.80, 3, 0.02), mats.anodizedGunmetal);
    fin.position.set(-1.26 + i * 0.34, 0.60, -2.35);
    fin.castShadow = true;
    root.add(fin);
  }
  const epsHdr = new THREE.Group();
  epsHdr.position.set(1.55, 0.16, -2.32);
  const epsShell = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.32, 0.42, 3, 0.025), mats.darkPlastic);
  epsShell.castShadow = true;
  epsHdr.add(epsShell);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.13), mats.cavityBlack);
      hole.position.set(-0.24 + c * 0.16, 0.14, -0.08 + r * 0.16);
      epsHdr.add(hole);
    }
  }
  root.add(epsHdr);

  // 4) 14+2 相电感与固态铝电容阵列
  const chokeGeo = new RoundedBoxGeometry(0.28, 0.24, 0.28, 3, 0.032);
  const capGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.24, 20);
  const capRingGeo = new THREE.CylinderGeometry(0.090, 0.090, 0.035, 20);
  for (let i = 0; i < 8; i++) {
    const z = -1.45 + i * 0.36;
    const choke = new THREE.Mesh(chokeGeo, mats.chokeMatte);
    choke.position.set(-1.38, 0.12, z);
    choke.castShadow = true; choke.receiveShadow = true;
    root.add(choke);
    const cap = new THREE.Mesh(capGeo, mats.brushedSteel);
    cap.position.set(-1.05, 0.12, z);
    cap.castShadow = true;
    root.add(cap);
    const topMark = new THREE.Mesh(capRingGeo, mats.darkMetal);
    topMark.position.set(-1.05, 0.228, z);
    root.add(topMark);
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.82 + i * 0.38;
    const choke = new THREE.Mesh(chokeGeo, mats.chokeMatte);
    choke.position.set(x, 0.12, -1.62);
    choke.castShadow = true; choke.receiveShadow = true;
    root.add(choke);
    const cap = new THREE.Mesh(capGeo, mats.brushedSteel);
    cap.position.set(x, 0.12, -1.30);
    cap.castShadow = true;
    root.add(cap);
  }

  // 5) SMD 微电容阵
  const smdGeo = new RoundedBoxGeometry(0.055, 0.028, 0.032, 2, 0.006);
  const smdPositions = [];
  for (let i = 0; i < 16; i++) {
    smdPositions.push([-1.12 + (i % 8) * 0.30, 0.015, 1.38 + Math.floor(i / 8) * 0.14]);
    smdPositions.push([1.28 + Math.floor(i / 8) * 0.12, 0.015, -0.95 + (i % 8) * 0.26]);
  }
  const smdInst = new THREE.InstancedMesh(smdGeo, mats.smdTan, smdPositions.length);
  const dummy = new THREE.Object3D();
  smdPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    smdInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(smdInst);

  // 6) 右侧 4 条 DDR5 内存插槽
  for (let i = 0; i < 4; i++) {
    const sx = 1.92 + i * 0.34;
    const slotG = new THREE.Group();
    slotG.position.set(sx, 0, 0.15);
    const wallL = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.28, 3.6, 2, 0.01), mats.darkPlastic);
    wallL.position.set(-0.042, 0.14, 0); wallL.castShadow = true;
    const wallR = wallL.clone(); wallR.position.x = 0.042;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.09), mats.darkPlastic);
    notch.position.set(0, 0.12, 0.28);
    const latchF = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.34, 0.16, 2, 0.02), mats.anodizedGunmetal);
    latchF.position.set(0, 0.17, 1.88);
    const latchB = latchF.clone(); latchB.position.z = -1.88;
    slotG.add(wallL, wallR, notch, latchF, latchB);
    root.add(slotG);
  }

  // ==================== 7) LGA 插槽总成 ====================
  const socketRoot = new THREE.Group();
  socketRoot.position.set(0.05, 0.0, 0.02);
  root.add(socketRoot);

  const basePlateShape = makeRoundedRectShape(2.14, 2.38, 0.12);
  basePlateShape.holes.push(makeRoundedRectShape(1.56, 1.76, 0.06));
  const basePlateGeo = new THREE.ExtrudeGeometry(basePlateShape, {
    depth: 0.055, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3
  });
  basePlateGeo.rotateX(-Math.PI / 2);
  const basePlate = new THREE.Mesh(basePlateGeo, mats.stainless);
  basePlate.position.y = 0.008;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  socketRoot.add(basePlate);

  for (const [tx, tz] of [[-0.86, -1.04], [0.86, -1.04], [0.0, 1.05]]) {
    const screw = createTorxScrew(mats.stainless, mats.cavityBlack);
    screw.position.set(tx, 0.068, tz);
    socketRoot.add(screw);
  }

  const sockHousing = new THREE.Group();
  const hwT = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.18, 0.14, 2, 0.018), mats.darkPlastic);
  hwT.position.set(0, 0.09, -0.82);
  const hwB = hwT.clone(); hwB.position.z = 0.82;
  const hwL = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 1.76, 2, 0.018), mats.darkPlastic);
  hwL.position.set(-0.73, 0.09, 0);
  const hwR = hwL.clone(); hwR.position.x = 0.73;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.54), mats.cavityBlack);
  bed.position.y = 0.03; bed.receiveShadow = true;
  // 左右物理防呆凸块（Alignment Keys，z = -0.34）
  const keyL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.14, 0.09, 2, 0.015), mats.darkPlastic);
  keyL.position.set(-0.66, 0.11, -0.34);
  const keyR = keyL.clone(); keyR.position.x = 0.66;
  // 防呆凸块青色微高亮环（vo_09 对位时点亮）
  const keyGlowGeo = new THREE.BoxGeometry(0.10, 0.025, 0.12);
  const keyGlowMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const keyGlowL = new THREE.Mesh(keyGlowGeo, keyGlowMat);
  keyGlowL.position.set(-0.66, 0.185, -0.34);
  const keyGlowR = new THREE.Mesh(keyGlowGeo, keyGlowMat);
  keyGlowR.position.set(0.66, 0.185, -0.34);
  sockHousing.add(hwT, hwB, hwL, hwR, bed, keyL, keyR, keyGlowL, keyGlowR);
  socketRoot.add(sockHousing);

  // ★ 1,400+ 真 3D 倾斜镀金 LGA 针脚阵列
  const cols = 38, rows = 42;
  const pinGeo = new THREE.BoxGeometry(0.017, 0.052, 0.011);
  const validPins = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c >= 13 && c <= 24 && r >= 13 && r <= 28) continue;
      if ((c < 2 || c > cols - 3) && (r < 2 || r > rows - 3)) continue;
      validPins.push([
        -0.61 + (c / (cols - 1)) * 1.22,
        -0.69 + (r / (rows - 1)) * 1.38,
        r < rows / 2 ? 0.34 : -0.34
      ]);
    }
  }
  const pinInst = new THREE.InstancedMesh(pinGeo, mats.lgaGold, validPins.length);
  pinInst.receiveShadow = true;
  validPins.forEach(([px, pz, tilt], i) => {
    dummy.position.set(px, 0.068, pz);
    dummy.rotation.set(tilt, 0, 0.15);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  });
  socketRoot.add(pinInst);

  // 中央矩形电容岛
  const island = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.032, 0.56, 2, 0.008), mats.cpuSubstrate);
  island.position.set(0, 0.058, 0);
  socketRoot.add(island);
  for (let i = 0; i < 10; i++) {
    const mc = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.028), mats.smdTan);
    mc.position.set(i % 2 === 0 ? -0.09 : 0.09, 0.078, -0.20 + Math.floor(i / 2) * 0.10);
    socketRoot.add(mc);
  }

  // 插座左下角金色防呆三角
  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(0.18, 0);
  triShape.lineTo(0, 0.18);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.02, bevelEnabled: false });
  triGeo.rotateX(-Math.PI / 2);
  const socketTri = new THREE.Mesh(triGeo, mats.glowGold);
  socketTri.position.set(-0.79, 0.175, 0.89);
  socketRoot.add(socketTri);

  // 镂空冲压不锈钢压盖（枢轴在后 z = -0.94）
  const platePivot = new THREE.Group();
  platePivot.position.set(0, 0.14, -0.94);
  socketRoot.add(platePivot);

  const plateOuter = makeRoundedRectShape(1.82, 1.98, 0.11);
  plateOuter.holes.push(makeRoundedRectShape(1.18, 1.38, 0.08));
  const plateGeo = new THREE.ExtrudeGeometry(plateOuter, {
    depth: 0.068, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4
  });
  plateGeo.rotateX(-Math.PI / 2);
  const loadPlate = new THREE.Mesh(plateGeo, mats.stainless);
  loadPlate.position.set(0, 0.0, 0.94);
  loadPlate.castShadow = true;
  loadPlate.receiveShadow = true;
  platePivot.add(loadPlate);

  const plateTab = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.055, 0.24, 3, 0.015), mats.stainless);
  plateTab.position.set(0, 0.03, 1.98);
  plateTab.castShadow = true;
  platePivot.add(plateTab);

  // ★ 黑色 PnP 保护盖（附着版：随压盖开合，抬离压盖顶面防止倒角穿插；自由版：vo_13 弹飞 & vo_15 保修展示）
  const pnpCapAttached = buildPnpCapMesh(mats, texPack.pnp);
  pnpCapAttached.position.set(0, 0.095, 0.94);
  platePivot.add(pnpCapAttached);

  const pnpCapFree = buildPnpCapMesh(mats, texPack.pnp);
  pnpCapFree.visible = false;
  socketRoot.add(pnpCapFree);

  // 弯折不锈钢压杆（枢轴在后右侧）
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.98, 0.14, -0.94);
  socketRoot.add(leverPivot);

  const leverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.0, 0.0),
    new THREE.Vector3(0.02, 0.0, 0.04),
    new THREE.Vector3(0.06, 0.02, 0.95),
    new THREE.Vector3(0.06, 0.04, 1.94),
    new THREE.Vector3(0.18, 0.07, 2.08),
    new THREE.Vector3(-0.08, 0.07, 2.16)
  ]);
  const loadLever = new THREE.Mesh(new THREE.TubeGeometry(leverCurve, 56, 0.036, 14, false), mats.chrome);
  loadLever.castShadow = true;
  leverPivot.add(loadLever);

  const hookBase = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.22, 3, 0.02), mats.stainless);
  hookBase.position.set(1.06, 0.09, 0.94);
  hookBase.castShadow = true;
  const hookLip = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.048, 0.16, 2, 0.012), mats.stainless);
  hookLip.position.set(1.00, 0.19, 0.94);
  hookLip.castShadow = true;
  socketRoot.add(hookBase, hookLip);

  // ==================== 8) 阶梯镀镍 CPU（含背面 1,700+ 平整触点贴图 + 握持提示条） ====================
  const cpuGroup = new THREE.Group();
  socketRoot.add(cpuGroup);

  const sub = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.062, 1.56, 3, 0.015), mats.cpuSubstrate);
  sub.castShadow = true;
  sub.receiveShadow = true;
  cpuGroup.add(sub);

  // 底面真实镀金平触点板（使用 createCpuBottomPadsTexture）
  const bottomPadsMat = new THREE.MeshStandardMaterial({
    map: texPack.cpuBottom.map,
    roughnessMap: texPack.cpuBottom.roughnessMap,
    metalness: 0.92,
    roughness: 0.34,
    envMapIntensity: 1.25
  });
  const bottomPads = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.50), bottomPadsMat);
  bottomPads.rotation.x = Math.PI / 2;
  bottomPads.position.y = -0.0325;
  cpuGroup.add(bottomPads);

  // 基板两侧半圆防呆凹槽标记（z = -0.34，对应 keyL / keyR）
  const notchDotGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.068, 16);
  const notchL = new THREE.Mesh(notchDotGeo, mats.cavityBlack);
  notchL.position.set(-0.68, 0.0, -0.34);
  const notchR = notchL.clone(); notchR.position.x = 0.68;
  cpuGroup.add(notchL, notchR);

  // 基板外围 SMD 微电容
  for (let i = -3; i <= 3; i++) {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.028), mats.smdTan);
    c1.position.set(i * 0.14, 0.038, 0.69);
    const c2 = c1.clone(); c2.position.z = -0.69;
    cpuGroup.add(c1, c2);
  }

  // 第一层阶梯镀镍底翼
  const ihsFlangeGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.16, 1.32, 0.10), {
    depth: 0.055, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4
  });
  ihsFlangeGeo.rotateX(-Math.PI / 2);
  const ihsFlange = new THREE.Mesh(ihsFlangeGeo, mats.brushedNickel);
  ihsFlange.position.y = 0.030;
  ihsFlange.castShadow = true;
  ihsFlange.receiveShadow = true;
  cpuGroup.add(ihsFlange);

  // 第二层主均热顶盖 + 激光蚀刻丝印
  const ihsTopGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.00, 1.18, 0.11), {
    depth: 0.088, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.028, bevelSegments: 5
  });
  ihsTopGeo.rotateX(-Math.PI / 2);
  const ihsTop = new THREE.Mesh(ihsTopGeo, mats.brushedNickel);
  ihsTop.position.y = 0.088;
  ihsTop.castShadow = true;
  ihsTop.receiveShadow = true;
  cpuGroup.add(ihsTop);

  const ihsEtch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.06),
    new THREE.MeshBasicMaterial({ map: texPack.ihsEtch, transparent: true, opacity: 0.88 })
  );
  ihsEtch.rotation.x = -Math.PI / 2;
  ihsEtch.position.y = 0.206;
  cpuGroup.add(ihsEtch);

  // CPU 左下角发光金三角
  const cpuTri = new THREE.Mesh(triGeo, mats.glowGold);
  cpuTri.position.set(-0.67, 0.032, 0.76);
  cpuGroup.add(cpuTri);

  // 双侧安全握持翡翠提示条（vo_07 "只捏住绿色基板左右两侧边缘"）
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 2.3, transparent: true, opacity: 0.0
  });
  const gripL = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.095, 0.62, 2, 0.015), gripMat);
  gripL.position.set(-0.735, 0.01, 0.22);
  const gripR = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.095, 0.62, 2, 0.015), gripMat);
  gripR.position.set(0.735, 0.01, 0.22);
  cpuGroup.add(gripL, gripR);

  // ==================== 9) 教学视觉特效：红线针脚围栏 + 三重对齐激光 + 翡翠自查光框 ====================
  // A) 红色脉冲针脚警戒围栏（pin_safety）
  const pinFence = new THREE.Group();
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185, emissive: 0xef4444, emissiveIntensity: 2.4,
    transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const fw = 1.38, fd = 1.56, fh = 0.28;
  const fN = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.025, 0.02), fenceMat); fN.position.set(0, fh, -fd / 2);
  const fS = fN.clone(); fS.position.z = fd / 2;
  const fW = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, fd), fenceMat); fW.position.set(-fw / 2, fh, 0);
  const fE = fW.clone(); fE.position.x = fw / 2;
  pinFence.add(fN, fS, fW, fE);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10), fenceMat);
      post.position.set(sx * fw / 2, 0.17, sz * fd / 2);
      pinFence.add(post);
    }
  }
  const fenceWallMat = new THREE.MeshBasicMaterial({
    color: 0xef4444, transparent: true, opacity: 0.0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const fSheetN = new THREE.Mesh(new THREE.PlaneGeometry(fw, 0.20), fenceWallMat);
  fSheetN.position.set(0, 0.18, -fd / 2);
  const fSheetS = fSheetN.clone(); fSheetS.position.z = fd / 2;
  const fSheetW = new THREE.Mesh(new THREE.PlaneGeometry(fd, 0.20), fenceWallMat);
  fSheetW.rotation.y = Math.PI / 2; fSheetW.position.set(-fw / 2, 0.18, 0);
  const fSheetE = fSheetW.clone(); fSheetE.position.x = fw / 2;
  pinFence.add(fSheetN, fSheetS, fSheetW, fSheetE);
  socketRoot.add(pinFence);

  // B) 金三角主激光束 + 地面光晕（align_drop vo_08..10）
  const makeLaserBeam = (coreHex, glowHex) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 1.0, 14),
      new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: 0.0 })
    );
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 1.0, 14),
      new THREE.MeshBasicMaterial({
        color: glowHex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    g.add(core, glow);
    return { g, core, glow };
  };

  const goldLaser = makeLaserBeam(0xfff1a8, 0xf59e0b);
  goldLaser.g.position.set(-0.64, 0.5, 0.74);
  const goldHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.04, 0.17, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  goldHalo.rotation.x = -Math.PI / 2;
  goldHalo.position.set(-0.64, 0.19, 0.74);
  socketRoot.add(goldLaser.g, goldHalo);

  // C) 双侧半圆防呆槽青色激光束（align_drop vo_09..10）
  const cyanLaserL = makeLaserBeam(0xccf7ff, 0x06b6d4);
  cyanLaserL.g.position.set(-0.67, 0.5, -0.34);
  const cyanLaserR = makeLaserBeam(0xccf7ff, 0x06b6d4);
  cyanLaserR.g.position.set(0.67, 0.5, -0.34);
  socketRoot.add(cyanLaserL.g, cyanLaserR.g);

  // D) 压杆锁钩确认光环（emerald）
  const lockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.24, 32),
    new THREE.MeshBasicMaterial({
      color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  lockRing.rotation.x = -Math.PI / 2;
  lockRing.position.set(1.02, 0.22, 0.94);
  socketRoot.add(lockRing);

  // E) CPU 顶盖水平无翘角翡翠光框（sanity_check vo_14）
  const levelRing = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.48, 0.04, 1.66)),
    new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0 })
  );
  levelRing.position.set(0, 0.23, 0);
  socketRoot.add(levelRing);

  // F) 保修警告琥珀光环（围绕 vo_15 浮空的黑色 PnP 保护盖）
  const warrantyRing = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 0.96, 48),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  warrantyRing.rotation.x = -Math.PI / 2;
  socketRoot.add(warrantyRing);

  return {
    root, moboBox, socketRoot, platePivot, leverPivot,
    pnpCapAttached, pnpCapFree,
    cpuGroup, gripL, gripR, keyGlowMat,
    pinFence, fenceMat, fenceWallMat,
    goldLaser, goldHalo, cyanLaserL, cyanLaserR,
    lockRing, levelRing, warrantyRing
  };
}

// ==================== 10) 片尾 EP03 写实 3D 预告组（双通道 RGB DDR5 + M.2 2280 NVMe SSD） ====================
function buildOutroPreviewGroup(mats, nvmeTex) {
  const g = new THREE.Group();

  // 黑色磨砂展览圆台
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.35, 0.16, 48),
    mats.anodizedDark
  );
  plinth.position.y = -0.10;
  plinth.receiveShadow = true;
  g.add(plinth);
  const plinthRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.20, 0.018, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.9 })
  );
  plinthRim.rotation.x = Math.PI / 2;
  plinthRim.position.y = -0.02;
  g.add(plinthRim);

  // 两根 CNC 铝合金 DDR5 RGB 内存条
  const ramGroup = new THREE.Group();
  const rgbBars = [];
  for (let i = 0; i < 2; i++) {
    const stick = new THREE.Group();
    // 铝质马甲主体
    const body = new THREE.Mesh(new RoundedBoxGeometry(3.55, 1.02, 0.16, 3, 0.025), mats.anodizedGunmetal);
    body.position.y = 0.72;
    body.castShadow = true;
    stick.add(body);
    // 侧面拉丝银饰条 + 斜切散热槽
    const trim = new THREE.Mesh(new RoundedBoxGeometry(3.12, 0.12, 0.175, 2, 0.012), mats.brushedNickel);
    trim.position.y = 0.68;
    stick.add(trim);
    for (let s = -3; s <= 3; s++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.18), mats.cavityBlack);
      slot.position.set(s * 0.42, 0.94, 0);
      slot.rotation.z = 0.28;
      stick.add(slot);
    }
    // 底部偏心金手指（展示 DDR5 防呆缺口！）
    const gfL = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.055), mats.lgaGold);
    gfL.position.set(-0.96, 0.14, 0);
    const gfR = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 0.055), mats.lgaGold);
    gfR.position.set(0.84, 0.14, 0);
    stick.add(gfL, gfR);
    // 顶部 RGB 导光条（适中自发光保留鲜艳青金渐层，绝不泛白过曝！）
    const rgbMat = new THREE.MeshStandardMaterial({
      color: i === 0 ? 0x38bdf8 : 0xfbbf24,
      emissive: i === 0 ? 0x0ea5e9 : 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.22
    });
    const rgbBar = new THREE.Mesh(new RoundedBoxGeometry(3.46, 0.16, 0.14, 3, 0.03), rgbMat);
    rgbBar.position.y = 1.28;
    stick.add(rgbBar);
    rgbBars.push(rgbMat);

    stick.position.set(-0.35 + i * 0.25, 0.08, -0.55 + i * 0.52);
    stick.rotation.y = 0.22;
    ramGroup.add(stick);
  }
  ramGroup.position.set(-0.2, 0.26, -0.25);
  g.add(ramGroup);

  // 一根 M.2 2280 NVMe PCIe 5.0 固态硬盘
  const ssd = new THREE.Group();
  const sPcb = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.055, 0.78, 2, 0.012), mats.pcb);
  sPcb.castShadow = true;
  ssd.add(sPcb);
  // 金属贴纸顶面
  const sLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 0.64),
    new THREE.MeshStandardMaterial({ map: nvmeTex, roughness: 0.36, metalness: 0.45 })
  );
  sLabel.rotation.x = -Math.PI / 2;
  sLabel.position.set(-0.08, 0.032, 0);
  ssd.add(sLabel);
  // 镀镍主控芯片 + 双颗闪存颗粒（微露侧边增加 3D 厚度）
  const ctrl = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.42, 2, 0.008), mats.brushedNickel);
  ctrl.position.set(0.68, 0.042, 0);
  ssd.add(ctrl);
  // M-key 金手指
  const mKeyA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 0.14), mats.lgaGold);
  mKeyA.position.set(1.36, 0, -0.26);
  const mKeyB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 0.46), mats.lgaGold);
  mKeyB.position.set(1.36, 0, 0.12);
  ssd.add(mKeyA, mKeyB);
  // 半圆螺丝扣尾槽
  const sNotch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 16), mats.brushedSteel);
  sNotch.position.set(-1.32, 0, 0);
  ssd.add(sNotch);

  ssd.position.set(0.25, 0.36, 1.32);
  ssd.rotation.set(0.18, -0.28, 0.04);
  g.add(ssd);

  return { g, ramGroup, ssd, rgbBars };
}

/* ==================== 4. 渲染器、灯光、材质与优化后处理 ==================== */
const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const ctx = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111b2e);
scene.fog = new THREE.FogExp2(0x111b2e, 0.011);
scene.environment = buildStudioEnvironment(renderer);

const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 60);

// 科技摄影棚地板
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(46, 46),
  new THREE.MeshStandardMaterial({
    map: createStudioFloorTexture(), color: 0x1a2740, metalness: 0.52, roughness: 0.34, envMapIntensity: 0.95
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.18;
floor.receiveShadow = true;
scene.add(floor);

// 半球天光消除暗部死黑
const hemiLight = new THREE.HemisphereLight(0xe6f2ff, 0x3b4e6b, 1.40);
scene.add(hemiLight);

// 三点摄影棚布光 + 前侧主补光
const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.75);
keyLight.position.set(4.2, 7.6, 4.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1536, 1536);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 22.0;
keyLight.shadow.camera.left = -5.2;
keyLight.shadow.camera.right = 5.2;
keyLight.shadow.camera.top = 5.2;
keyLight.shadow.camera.bottom = -5.2;
keyLight.shadow.bias = -0.0003;
keyLight.shadow.normalBias = 0.012;
scene.add(keyLight);

const frontFill = new THREE.DirectionalLight(0xe0f2fe, 1.45);
frontFill.position.set(-2.2, 4.2, 8.5);
scene.add(frontFill);

const warmPinSpot = new THREE.SpotLight(0xffd08a, 18, 18, Math.PI / 4, 0.6, 1.5);
warmPinSpot.position.set(-4.2, 3.8, 4.2);
warmPinSpot.target.position.set(0.05, 0.1, 0.02);
scene.add(warmPinSpot, warmPinSpot.target);

const cyanRimSpot = new THREE.SpotLight(0x38bdf8, 12.5, 20, Math.PI / 3.2, 0.65, 1.5);
cyanRimSpot.position.set(3.8, 4.0, -5.2);
cyanRimSpot.target.position.set(-0.5, 0.2, 0);
scene.add(cyanRimSpot, cyanRimSpot.target);

// 片尾 DDR5/M.2 展台柔和前侧补光（提亮阳极金属马甲斜面与斜切散热槽）
const outroFill = new THREE.DirectionalLight(0xdbeafe, 0.0);
outroFill.position.set(-2.6, 3.2, 5.8);
scene.add(outroFill);

// 贴图包与材质库
const pcbTex = createPcbTextures();
const nickelTex = createBrushedMetalTextures('#C8D0DA', 0.10, false);
const steelTex = createBrushedMetalTextures('#A4AEB9', 0.13, false);
const anodizedTex = createBrushedMetalTextures('#243044', 0.06, true);
const texPack = {
  cpuBottom: createCpuBottomPadsTexture(),
  ihsEtch: createIhsEtchTexture(),
  pnp: createPnpCapTexture(),
  box: createMoboBoxTextures(),
  nvme: createNvmeLabelTexture()
};

const mats = {
  pcb: new THREE.MeshStandardMaterial({
    map: pcbTex.map, roughnessMap: pcbTex.roughnessMap, bumpMap: pcbTex.bumpMap,
    bumpScale: 0.008, metalness: 0.16, roughness: 0.72, envMapIntensity: 0.85
  }),
  brushedNickel: new THREE.MeshStandardMaterial({
    map: nickelTex.map, roughnessMap: nickelTex.roughnessMap, bumpMap: nickelTex.bumpMap,
    bumpScale: 0.004, metalness: 0.90, roughness: 0.30, envMapIntensity: 1.05
  }),
  stainless: new THREE.MeshStandardMaterial({
    map: steelTex.map, roughnessMap: steelTex.roughnessMap, bumpMap: steelTex.bumpMap,
    bumpScale: 0.0045, metalness: 0.88, roughness: 0.32, envMapIntensity: 1.0
  }),
  chrome: new THREE.MeshStandardMaterial({
    color: 0xd8e0ea, metalness: 0.94, roughness: 0.20, envMapIntensity: 1.1
  }),
  brushedSteel: new THREE.MeshStandardMaterial({
    map: steelTex.map, metalness: 0.86, roughness: 0.28, envMapIntensity: 1.0
  }),
  anodizedDark: new THREE.MeshStandardMaterial({
    map: anodizedTex.map, bumpMap: anodizedTex.bumpMap, bumpScale: 0.004,
    color: 0x334259, metalness: 0.72, roughness: 0.36, envMapIntensity: 1.4
  }),
  anodizedGunmetal: new THREE.MeshStandardMaterial({
    map: anodizedTex.map, color: 0x4f627d, metalness: 0.80, roughness: 0.28, envMapIntensity: 1.45
  }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x2c3a4f, metalness: 0.75, roughness: 0.32 }),
  chokeMatte: new THREE.MeshStandardMaterial({ color: 0x38465c, metalness: 0.32, roughness: 0.52 }),
  darkPlastic: new THREE.MeshStandardMaterial({ color: 0x2c384a, metalness: 0.08, roughness: 0.44 }),
  pnpPlastic: new THREE.MeshStandardMaterial({ color: 0x2d3849, metalness: 0.08, roughness: 0.48, envMapIntensity: 0.85 }),
  cavityBlack: new THREE.MeshStandardMaterial({ color: 0x0d131d, metalness: 0.05, roughness: 0.82 }),
  cpuSubstrate: new THREE.MeshStandardMaterial({ color: 0x15735e, metalness: 0.20, roughness: 0.38, envMapIntensity: 0.95 }),
  lgaGold: new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.94, roughness: 0.22, envMapIntensity: 1.65 }),
  smdTan: new THREE.MeshStandardMaterial({ color: 0xc29252, metalness: 0.45, roughness: 0.35 }),
  glowGold: new THREE.MeshStandardMaterial({
    color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 2.6, metalness: 0.4, roughness: 0.2
  })
};

const rig = buildMainRig(mats, texPack);
scene.add(rig.root);

const outro = buildOutroPreviewGroup(mats, texPack.nvme);
outro.g.visible = false;
scene.add(outro.g);

// ★ 4× MSAA RenderTarget + 半分辨率高阈值 Bloom（无 SMAAPass，渲染速度与锐度兼得！）
const renderTarget = new THREE.WebGLRenderTarget(W, H, {
  samples: 4,
  type: THREE.HalfFloatType
});
const composer = new EffectComposer(renderer, renderTarget);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.38, 1.95);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

/* ==================== 5. 2D 广播级 HUD（顶栏 + 右侧玻璃卡片 + 3D 锚点标签 + 同步字幕） ==================== */
function getActiveSceneIndex(t) {
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (t >= SCENES[i].start) return i;
  }
  return 0;
}

function drawTopHUD(t, activeIdx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.fillRect(0, 75, W, 1.5);

  // 集数徽标
  K.rrect(ctx, 36, 18, 128, 40, 8);
  ctx.fillStyle = K.PAL.cyan;
  ctx.fill();
  ctx.fillStyle = '#06111F';
  ctx.font = `800 20px ${K.FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('EP02 / 11', 100, 45);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 21px ${K.FONT_CN}`;
  ctx.textAlign = 'left';
  ctx.fillText('零基础装机必修课 · PBR 2.0', 180, 46);

  // 7 章节进度条
  const x0 = 490, x1 = W - 210;
  const gap = 10;
  const segW = (x1 - x0 - gap * (SCENES.length - 1)) / SCENES.length;
  for (let i = 0; i < SCENES.length; i++) {
    const sc = SCENES[i];
    const sx = x0 + i * (segW + gap);
    const done = i < activeIdx;
    const act = i === activeIdx;

    ctx.fillStyle = act ? '#F8FAFC' : (done ? '#94A3B8' : '#475569');
    ctx.font = `${act ? 700 : 600} 15px ${K.FONT_CN}`;
    ctx.textAlign = 'center';
    ctx.fillText(sc.shortTitle, sx + segW / 2, 34);

    K.rrect(ctx, sx, 46, segW, 8, 4);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fill();

    const fill = done ? 1 : (act ? inv(sc.start, sc.end, t) : 0);
    if (fill > 0) {
      K.rrect(ctx, sx, 46, Math.max(8, segW * fill), 8, 4);
      ctx.fillStyle = act ? K.PAL.cyanBright : 'rgba(56, 189, 248, 0.52)';
      ctx.fill();
    }
  }

  const fmt = sec => {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 18px ${K.FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${fmt(t)} / ${fmt(DURATION)}`, W - 36, 45);
  ctx.restore();
}

function drawSceneHeader(sc, localP) {
  const alpha = Math.min(easeOut(inv(0, 0.04, localP)), 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FBBF24';
  ctx.font = `800 16px ${K.FONT_MONO}`;
  ctx.fillText(`SCENE ${sc.shortTitle.slice(0, 2)} · THREE.JS PBR 2.0`, 48, 118);

  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `900 38px ${K.FONT_CN}`;
  ctx.fillText(sc.title, 48, 162);
  ctx.restore();
}

function drawRightCard(card) {
  if (!card) return;
  const x = 1408, y = 114, w = 468;
  const lineH = 74;
  const h = 88 + card.items.length * lineH + 14;

  ctx.save();
  K.rrect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(7, 12, 22, 0.80)';
  ctx.fill();
  ctx.strokeStyle = card.accent || 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 顶部发光强调线
  K.rrect(ctx, x + 22, y + 18, 46, 4, 2);
  ctx.fillStyle = card.accent || K.PAL.cyan;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = card.accent || K.PAL.cyan;
  ctx.font = `800 15px ${K.FONT_MONO}`;
  ctx.fillText(card.kicker, x + 22, y + 48);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 24px ${K.FONT_CN}`;
  ctx.fillText(card.title, x + 22, y + 80);

  card.items.forEach((it, idx) => {
    const iy = y + 108 + idx * lineH;
    // 序号/图标徽章
    K.rrect(ctx, x + 22, iy, 36, 36, 8);
    ctx.fillStyle = it.danger ? 'rgba(239, 68, 68, 0.22)' : (it.ok ? 'rgba(16, 185, 129, 0.22)' : 'rgba(56, 189, 248, 0.16)');
    ctx.fill();
    ctx.strokeStyle = it.danger ? 'rgba(251, 113, 133, 0.6)' : (it.ok ? 'rgba(52, 211, 153, 0.6)' : 'rgba(56, 189, 248, 0.45)');
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = it.danger ? '#FB7185' : (it.ok ? '#34D399' : '#38BDF8');
    ctx.font = `800 18px ${K.FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(it.badge || String(idx + 1), x + 40, iy + 25);

    ctx.textAlign = 'left';
    ctx.fillStyle = it.danger ? '#FECDD3' : '#F1F5F9';
    ctx.font = `700 19px ${K.FONT_CN}`;
    ctx.fillText(it.l1, x + 72, iy + 18);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 16px ${K.FONT_CN}`;
    ctx.fillText(it.l2, x + 72, iy + 43);
  });

  ctx.restore();
}

const tmpV3 = new THREE.Vector3();
function projectWorld(worldPos) {
  tmpV3.copy(worldPos).project(camera);
  if (tmpV3.z > 1 || tmpV3.z < -1) return null;
  return {
    x: (tmpV3.x * 0.5 + 0.5) * W,
    y: (-tmpV3.y * 0.5 + 0.5) * H
  };
}

function drawCallout(worldPos, label, accent, offX, offY, alpha = 1) {
  if (alpha <= 0.02) return;
  const p = projectWorld(worldPos);
  if (!p) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 18px ${K.FONT_CN}`;
  const tw = ctx.measureText(label).width;
  const pw = tw + 28;
  const ph = 38;

  // 将标签安全限制在左中 3D 安全画幅内，绝不压顶栏 / 右卡 / 字幕
  const cx = Math.max(48 + pw / 2, Math.min(1360 - pw / 2, p.x + offX));
  const cy = Math.max(198 + ph / 2, Math.min(890 - ph / 2, p.y + offY));

  // 引导折线
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  // 锚点圆点
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 磨砂胶囊标签
  K.rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 999);
  ctx.fillStyle = 'rgba(6, 11, 22, 0.86)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}

function drawSubtitles(t) {
  const cue = CUES.find(c => t >= c.start - 0.05 && t <= c.end + 0.12);
  if (!cue) return;
  const text = cue.subtitle || cue.ttsText;
  const keywords = cue.keywords || [];
  const alpha = Math.min(clamp01((t - (cue.start - 0.05)) / 0.14), clamp01(((cue.end + 0.12) - t) / 0.16));
  if (alpha <= 0.01) return;

  let tokens = [{ str: text, hi: false, danger: false }];
  for (const kw of keywords) {
    if (!kw) continue;
    const isDanger = typeof kw === 'object' ? Boolean(kw.danger) : false;
    const word = typeof kw === 'object' ? kw.word : kw;
    const next = [];
    for (const tk of tokens) {
      if (tk.hi || !tk.str.includes(word)) {
        next.push(tk);
      } else {
        const parts = tk.str.split(word);
        parts.forEach((p, idx) => {
          if (p) next.push({ str: p, hi: false, danger: false });
          if (idx < parts.length - 1) next.push({ str: word, hi: true, danger: isDanger });
        });
      }
    }
    tokens = next;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 32px ${K.FONT_CN}`;
  const maxW = 1520;
  const lines = [];
  if (ctx.measureText(text).width <= maxW) {
    lines.push(tokens);
  } else {
    const mid = Math.floor(text.length * 0.5);
    let splitAt = -1;
    for (let off = 0; off < 12; off++) {
      for (const d of [off, -off]) {
        const idx = mid + d;
        if (idx > 6 && idx < text.length - 6 && '，。、；：！？ '.includes(text[idx])) {
          splitAt = idx + 1;
          break;
        }
      }
      if (splitAt > 0) break;
    }
    if (splitAt < 0) splitAt = mid;
    const l1 = [], l2 = [];
    let cur = 0;
    for (const tk of tokens) {
      const end = cur + tk.str.length;
      if (end <= splitAt) l1.push(tk);
      else if (cur >= splitAt) l2.push(tk);
      else {
        const cut = splitAt - cur;
        l1.push({ ...tk, str: tk.str.slice(0, cut) });
        l2.push({ ...tk, str: tk.str.slice(cut) });
      }
      cur = end;
    }
    lines.push(l1, l2);
  }

  const lineH = 44;
  const widths = lines.map(ln => ln.reduce((a, tk) => a + ctx.measureText(tk.str).width, 0));
  const boxW = Math.min(1640, Math.max(...widths) + 64);
  const boxH = lines.length * lineH + 24;
  const boxX = (W - boxW) / 2;
  const boxY = H - boxH - 26;

  K.rrect(ctx, boxX, boxY, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, li) => {
    let cx = (W - widths[li]) / 2;
    const cy = boxY + 14 + li * lineH + lineH / 2;
    for (const tk of ln) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(5, 8, 15, 0.9)';
      ctx.strokeText(tk.str, cx, cy);
      ctx.fillStyle = tk.hi ? (tk.danger ? '#FB7185' : '#FACC15') : '#F8FAFC';
      ctx.fillText(tk.str, cx, cy);
      cx += ctx.measureText(tk.str).width;
    }
  });
  ctx.restore();
}

function drawSceneTransition(t) {
  for (let i = 1; i < SCENES.length; i++) {
    const dt = t - SCENES[i].start;
    if (Math.abs(dt) < 0.24) {
      const u = 1 - Math.abs(dt) / 0.24;
      const sx = ((dt + 0.24) / 0.48) * (W + 240) - 120;
      ctx.save();
      const grad = ctx.createLinearGradient(sx - 100, 0, sx + 100, 0);
      grad.addColorStop(0, 'rgba(56,189,248,0)');
      grad.addColorStop(0.5, `rgba(56,189,248,${0.24 * u})`);
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 100, 76, 200, H - 76);
      ctx.restore();
    }
  }
}

/* ==================== 6. 全 7 场 157.80s 确定性 3D 导演时间轴 ==================== */
function updateLaser(laserObj, x, botY, topY, z, opacity, pulseScale = 1) {
  const show = opacity > 0.01 && topY - botY > 0.02;
  laserObj.g.visible = show;
  if (!show) return;
  const h = Math.max(0.02, topY - botY);
  laserObj.g.position.set(x, botY + h * 0.5, z);
  laserObj.g.scale.set(pulseScale, h, pulseScale);
  laserObj.core.material.opacity = 0.94 * opacity;
  laserObj.glow.material.opacity = 0.34 * opacity;
}

const camTarget = new THREE.Vector3();

function seek(rawT) {
  const t = Math.max(0, Math.min(DURATION, rawT));
  const scIdx = getActiveSceneIndex(t);
  const sc = SCENES[scIdx];
  const localP = inv(sc.start, sc.end, t);

  // ---------- A) 场景主容器显隐 ----------
  const isOutro = t >= 139.786;
  const outroBlend = smooth(139.65, 140.45, t);
  rig.root.visible = outroBlend < 0.99;
  outro.g.visible = outroBlend > 0.01;

  // 防静电主板原装纸盒（在 intro 与 sanity_check 显示，让主板稳稳垫在纸盒上！）
  const showBox = (t < 18.1) || (t >= 119.88 && t < 140.2);
  rig.moboBox.visible = showBox;
  const boxLift = t < 17.6 ? 1 : (t < 18.4 ? 1 - easeInOut(inv(17.6, 18.4, t)) : (t >= 119.5 ? easeInOut(inv(119.5, 120.4, t)) : 0));
  rig.root.position.y = lerp(0, 0.502, boxLift);

  // ---------- B) 压杆与冲压不锈钢压盖开合状态 ----------
  // 0..27.59: 压杆合着（仅在 vo_01..03 略作展示）
  // 27.59..32.5: 压杆下压拨出解锁并抬起至 125°
  // 32.0..37.2: 压盖随抬起掀开至 106°（黑盖紧贴压盖内/外表面随翻！）
  // 93.2..96.8: 压盖合上压住 CPU 两侧金属翼
  // 96.8..112.4: 压杆分段下压（vo_12 体验硬阻尼与微停顿），112.4s 彻底扣入锁钩！
  let leverAmt = 0;
  let leverOut = 0;
  let plateAmt = 0;

  if (t >= 27.6 && t < 96.5) {
    leverAmt = easeInOut(inv(28.5, 32.2, t));
    leverOut = Math.sin(inv(27.7, 29.0, t) * Math.PI) * 0.16;
    plateAmt = easeInOut(inv(31.8, 36.2, t));
  } else if (t >= 96.5) {
    plateAmt = 1 - easeInOut(inv(93.4, 96.6, t)); // 早已合上
    // 压杆分两段：vo_11 快速压到阻尼点（0.65），vo_12 缓慢克服硬阻尼带轻微机械震感，vo_13 瞬间扣死！
    if (t < 102.3) {
      leverAmt = lerp(1, 0.52, easeInOut(inv(96.8, 101.6, t)));
    } else if (t < 111.7) {
      const p12 = easeInOut(inv(102.3, 110.8, t));
      const tremor = Math.sin(t * 28) * 0.008 * Math.sin(p12 * Math.PI);
      leverAmt = lerp(0.52, 0.14, p12) + tremor;
    } else {
      leverAmt = lerp(0.14, 0.0, easeOut(inv(111.7, 112.6, t)));
      leverOut = Math.sin(inv(111.7, 112.9, t) * Math.PI) * 0.14;
    }
  }
  if (t >= 93.2 && t < 96.6) {
    plateAmt = 1 - easeInOut(inv(93.4, 96.4, t));
  }

  rig.leverPivot.rotation.x = -leverAmt * 2.18;
  rig.leverPivot.rotation.y = leverOut;
  rig.platePivot.rotation.x = -plateAmt * 1.85;

  // ---------- C) 黑色塑料 PnP 保护盖（附着 / 弹飞抛物线 / 保修悬浮） ----------
  const popped = t >= 112.1;
  rig.pnpCapAttached.visible = !popped;
  rig.pnpCapFree.visible = popped && !isOutro;
  const warnPulse = (0.5 + 0.5 * Math.sin(t * 6.5));
  rig.pnpCapAttached.userData.warnOutline.material.opacity = pulse01(38.1, 38.9, 46.1, 46.8, t) * (0.45 + 0.55 * warnPulse);

  if (popped && !isOutro) {
    if (t < 115.6) {
      // ★ vo_13 压杆锁死瞬间「啪嗒」弹飞 3D 翻滚抛物线！（t = 113.4s 为腾空峰值高光帧！）
      const u = clamp01((t - 112.1) / 2.9);
      const px = lerp(0.0, -1.25, u);
      const pz = lerp(0.0, 2.08, u);
      const py = 0.24 + 4 * 1.48 * u * (1 - u) - 0.14 * u;
      rig.pnpCapFree.position.set(px, py, pz);
      rig.pnpCapFree.rotation.set(
        u * Math.PI * 1.65,
        u * Math.PI * 0.9,
        -u * Math.PI * 1.25
      );
      rig.pnpCapFree.userData.warnOutline.material.opacity = 0.55 * (1 - smooth(114.8, 115.6, t));
    } else if (t < 130.5) {
      // 落回主板左前空位静置
      rig.pnpCapFree.position.set(-1.25, 0.10, 2.08);
      rig.pnpCapFree.rotation.set(0, 0.42, 0);
      rig.pnpCapFree.userData.warnOutline.material.opacity = 0.0;
    } else {
      // ★ vo_15 保修铁律：轻盈抬起悬浮在主板原装盒左前角，配琥珀警示光环，不遮挡右侧已锁 CPU！
      const lift = easeOut(inv(130.5, 132.0, t));
      const bob = Math.sin(t * 2.2) * 0.04;
      rig.pnpCapFree.position.set(
        lerp(-1.25, -1.92, lift),
        lerp(0.10, 0.86 + bob, lift),
        lerp(2.08, 2.02, lift)
      );
      rig.pnpCapFree.rotation.set(
        lerp(0, 0.42, lift),
        lerp(0.42, 0.48 + Math.sin(t * 1.1) * 0.10, lift),
        lerp(0, 0.06, lift)
      );
      rig.pnpCapFree.userData.warnOutline.material.opacity = lift * (0.45 + 0.55 * warnPulse);
    }
  }

  // 保修琥珀光环
  const wAlpha = pulse01(130.7, 131.6, 139.2, 139.8, t);
  rig.warrantyRing.visible = wAlpha > 0.01;
  rig.warrantyRing.position.set(rig.pnpCapFree.position.x, 0.06, rig.pnpCapFree.position.z);
  rig.warrantyRing.material.opacity = wAlpha * (0.45 + 0.25 * Math.sin(t * 5));

  // ---------- D) CPU 处理器位置与姿态 ----------
  // intro (0..17.9): 悬停优雅展示
  // vo_03 (18.1..27.3): 翻转背面展示 1,700+ 金色 LGA 平触点！
  // vo_04..06 (27.6..56.5): 退到右侧待命，突出插槽开盖与 1,400+ 金针微距！
  // vo_07 (56.8..66.1): 移入侧前景展示「捏住绿色基板左右边缘」绿色发光条
  // vo_08..10 (66.7..92.6): 垂直悬停对位 → 三重激光 → 垂直零阻力落座 → ±0.5mm 微晃确认！
  // lock_pop & sanity_check (93..139.8): 稳稳坐落插槽内部 y = 0.132
  let cpuVis = true;
  if (t < 18.0) {
    const enter = easeOut(inv(0.5, 3.0, t));
    rig.cpuGroup.position.set(lerp(2.4, 0.0, enter), 0.96 + Math.sin(t * 1.9) * 0.035, 0.0);
    rig.cpuGroup.rotation.set(0, Math.sin(t * 0.5) * 0.12, 0);
  } else if (t < 27.55) {
    // 翻转 CPU 展示底面金色触点矩阵 vs 主板针脚
    const flipIn = easeInOut(inv(18.2, 20.1, t));
    const flipOut = easeInOut(inv(25.6, 27.4, t));
    const flipAmt = flipIn * (1 - flipOut);
    rig.cpuGroup.position.set(lerp(0.0, -1.35, flipAmt), lerp(0.96, 1.48, flipAmt), lerp(0.0, 0.85, flipAmt));
    rig.cpuGroup.rotation.set(flipAmt * 2.18, 0.24 * flipAmt, -0.18 * flipAmt);
  } else if (t < 56.6) {
    const outP = easeInOut(inv(27.6, 29.0, t));
    rig.cpuGroup.position.set(lerp(0.0, 3.6, outP), 1.05, -0.6);
    rig.cpuGroup.rotation.set(0, 0, -0.1);
    cpuVis = outP < 0.98;
  } else if (t < 66.5) {
    const inP = easeOut(inv(56.6, 58.2, t));
    rig.cpuGroup.position.set(lerp(2.8, 0.35, inP), 1.08 + Math.sin(t * 2.3) * 0.03, 0.95);
    rig.cpuGroup.rotation.set(0.18, -0.22, 0);
  } else if (t < 82.1) {
    const centerP = easeInOut(inv(66.5, 68.5, t));
    rig.cpuGroup.position.set(
      lerp(0.35, 0.0, centerP),
      lerp(1.08, 0.86 + Math.sin(t * 2.2) * 0.02, centerP),
      lerp(0.95, 0.0, centerP)
    );
    rig.cpuGroup.rotation.set(lerp(0.18, 0.0, centerP), lerp(-0.22, 0.0, centerP), 0);
  } else if (t < 86.6) {
    // 水平垂直轻放落座
    const dropP = easeInOut(inv(82.2, 86.2, t));
    rig.cpuGroup.position.set(0.0, lerp(0.86, 0.132, dropP), 0.0);
    rig.cpuGroup.rotation.set(0, 0, 0);
  } else if (t < 91.2) {
    // ±0.5mm 微晃核验严丝合缝
    const wigEnv = Math.sin(inv(86.8, 90.8, t) * Math.PI);
    const wig = Math.sin((t - 86.8) * 14) * 0.024 * wigEnv;
    rig.cpuGroup.position.set(wig, 0.132, 0.0);
    rig.cpuGroup.rotation.set(0, 0, 0);
  } else {
    rig.cpuGroup.position.set(0.0, 0.132, 0.0);
    rig.cpuGroup.rotation.set(0, 0, 0);
  }
  rig.cpuGroup.visible = cpuVis;

  // 双侧翡翠安全握持条（vo_07）
  const gripAlpha = pulse01(56.8, 57.6, 65.4, 66.2, t);
  rig.gripL.material.opacity = gripAlpha * (0.68 + 0.30 * Math.sin(t * 6.0));
  rig.gripL.visible = rig.gripR.visible = gripAlpha > 0.02;

  // ---------- E) 红色针脚警戒围栏（pin_safety vo_06..07） ----------
  const fenceAlpha = pulse01(46.85, 47.6, 65.6, 66.4, t);
  rig.pinFence.visible = fenceAlpha > 0.01;
  rig.fenceMat.opacity = fenceAlpha * (0.65 + 0.35 * Math.sin(t * 7.2));
  rig.fenceWallMat.opacity = fenceAlpha * (0.10 + 0.06 * Math.sin(t * 7.2));

  // ---------- F) 三重对齐激光束（金三角 + 左右防呆凹槽青激光） ----------
  const goldVis = pulse01(66.7, 67.6, 85.4, 86.5, t);
  const topY = rig.cpuGroup.position.y + 0.02;
  updateLaser(rig.goldLaser, -0.64, 0.18, topY, 0.74, goldVis);
  rig.goldHalo.visible = goldVis > 0.01;
  rig.goldHalo.material.opacity = goldVis * 0.85;
  const gPulse = 1 + 0.12 * Math.sin(t * 7.5);
  rig.goldHalo.scale.set(gPulse, gPulse, 1);

  const cyanVis = pulse01(74.9, 75.7, 85.4, 86.5, t);
  updateLaser(rig.cyanLaserL, -0.67, 0.18, topY, -0.34, cyanVis);
  updateLaser(rig.cyanLaserR, 0.67, 0.18, topY, -0.34, cyanVis);
  rig.keyGlowMat.opacity = cyanVis * (0.65 + 0.3 * Math.sin(t * 6.5));

  // ---------- G) 翡翠锁钩确认环 & 顶盖水平光框 ----------
  const lockAlpha = pulse01(112.4, 113.0, 139.2, 139.8, t);
  rig.lockRing.visible = lockAlpha > 0.01;
  rig.lockRing.material.opacity = lockAlpha * (0.58 + 0.25 * Math.sin(t * 5.2));
  const ls = 1 + 0.11 * Math.sin(t * 4.5);
  rig.lockRing.scale.set(ls, ls, 1);

  const lvlAlpha = pulse01(120.1, 121.0, 130.0, 130.7, t);
  rig.levelRing.visible = lvlAlpha > 0.01;
  rig.levelRing.material.opacity = lvlAlpha * (0.65 + 0.25 * Math.sin(t * 4.8));

  // ---------- H) 片尾 EP03 写实预告动画 ----------
  outroFill.intensity = lerp(0.0, 2.4, outroBlend);
  if (outro.g.visible) {
    outro.g.position.y = lerp(-2.2, 0.0, easeOut(outroBlend));
    outro.ramGroup.rotation.y = Math.sin(t * 0.55) * 0.18;
    outro.ssd.position.y = 0.36 + Math.sin(t * 1.9) * 0.035;
    outro.rgbBars.forEach((m, i) => {
      const hue = i === 0 ? 0.54 + Math.sin(t * 0.6) * 0.04 : 0.11 + Math.sin(t * 0.6) * 0.03;
      m.emissive.setHSL(hue, 0.92, 0.46);
      m.color.setHSL(hue, 0.88, 0.58);
    });
  }

  // ---------- I) 7 场电影级平滑摇臂机位运镜（左偏构图，为右侧玻璃卡留足呼吸区！） ----------
  const yBase = rig.root.position.y;
  let yaw = -0.45, dist = 6.9, elev = 3.65, tx = -0.78, ty = 0.42 + yBase, tz = 0.06;

  if (t < 17.891) {
    // 01 intro：大气建立镜头（可见主板原装纸盒 + 悬停 CPU）
    yaw = lerp(-0.62, -0.22, localP);
    dist = lerp(8.0, 7.1, easeInOut(localP));
    elev = lerp(4.2, 3.6, easeInOut(localP));
    tx = -0.85; ty = 0.38 + yBase; tz = 0.15;
  } else if (t < 27.55) {
    // 02a vo_03：拉近看翻转的 CPU 背面金触点 vs 主板插槽
    const p = inv(17.891, 27.55, t);
    yaw = lerp(-0.32, 0.24, easeInOut(p));
    dist = 6.2; elev = 2.95; tx = -0.68; ty = 0.72; tz = 0.25;
  } else if (t < 38.2) {
    // 02b vo_04：展示抬杆 + 掀开压盖（确保掀起的压盖顶部完全落在 76px 顶栏下方！）
    const p = inv(27.55, 38.2, t);
    yaw = lerp(0.45, 0.66, easeInOut(p));
    dist = lerp(7.2, 7.65, easeInOut(p));
    elev = lerp(3.75, 4.05, easeInOut(p));
    tx = -0.80; ty = 0.58; tz = 0.0;
  } else if (t < 46.814) {
    // 02c vo_05：对准掀起压盖上的黑色 PnP 保护盖（完整收录顶部卡舌）
    const p = inv(38.2, 46.814, t);
    yaw = lerp(0.60, 0.36, easeInOut(p));
    dist = lerp(7.6, 7.0, easeInOut(p));
    elev = lerp(4.0, 3.65, easeInOut(p));
    tx = -0.78; ty = 0.72; tz = -0.25;
  } else if (t < 56.78) {
    // 03a vo_06：戏剧性微距推进 1,400+ 金色针脚与红线警戒围栏
    const p = inv(46.814, 56.78, t);
    yaw = lerp(-0.42, -0.05, easeInOut(p));
    dist = lerp(6.2, 5.5, easeInOut(p));
    elev = lerp(3.4, 2.85, easeInOut(p));
    tx = -0.62; ty = 0.34; tz = 0.0;
  } else if (t < 66.473) {
    // 03b vo_07：平移展示 CPU 两侧绿光握持手势（完整留出掀起压盖上缘呼吸空间）
    const p = inv(56.78, 66.473, t);
    yaw = lerp(-0.18, 0.24, easeInOut(p));
    dist = 6.95; elev = 3.45; tx = -0.70; ty = 0.62; tz = 0.28;
  } else if (t < 82.1) {
    // 04a/b vo_08..09：三重激光对齐经典斜仰微距
    const p = inv(66.473, 82.1, t);
    yaw = lerp(-0.48, 0.14, easeInOut(p));
    dist = lerp(6.55, 6.15, easeInOut(p));
    elev = lerp(3.25, 2.85, easeInOut(p));
    tx = -0.68; ty = 0.56; tz = 0.06;
  } else if (t < 92.983) {
    // 04c vo_10：垂直轻放落座 + ±0.5mm 微晃特写
    const p = inv(82.1, 92.983, t);
    yaw = lerp(0.14, -0.26, easeInOut(p));
    dist = lerp(5.25, 5.55, easeInOut(p));
    elev = lerp(2.48, 2.75, easeInOut(p));
    tx = -0.62; ty = 0.30; tz = 0.08;
  } else if (t < 111.7) {
    // 05a/b vo_11..12：合盖压杆硬阻尼侧视特写
    const p = inv(92.983, 111.7, t);
    yaw = lerp(0.55, 0.88, easeInOut(p));
    dist = lerp(6.05, 5.65, easeInOut(p));
    elev = lerp(2.95, 2.65, easeInOut(p));
    tx = -0.45; ty = 0.32; tz = 0.25;
  } else if (t < 119.881) {
    // 05c vo_13：压杆扣死瞬间 + 黑色保护盖腾空弹飞电影机位！
    const p = inv(111.7, 119.881, t);
    yaw = lerp(0.45, -0.28, easeInOut(p));
    dist = lerp(6.2, 6.95, easeInOut(p));
    elev = lerp(2.85, 3.35, easeInOut(p));
    tx = -0.78; ty = 0.62; tz = 0.55;
  } else if (t < 130.7) {
    // 06a vo_14：三项自查环绕镜头
    const p = inv(119.881, 130.7, t);
    yaw = lerp(-0.55, 0.42, easeInOut(p));
    dist = 6.95; elev = 3.65; tx = -0.75; ty = 0.36 + yBase; tz = 0.12;
  } else if (t < 139.786) {
    // 06b vo_15：拉远同框展示主板盒与悬浮黑盖保修警示！
    const p = inv(130.7, 139.786, t);
    yaw = lerp(-0.35, -0.58, easeInOut(p));
    dist = 7.45; elev = 3.85; tx = -0.88; ty = 0.44 + yBase; tz = 0.55;
  } else {
    // 07 outro：EP03 双通道 DDR5 + M.2 2280 预告旋转展台
    const p = inv(139.786, DURATION, t);
    yaw = lerp(-0.42, 0.38, p);
    dist = 6.85; elev = 2.65; tx = -0.68; ty = 0.72; tz = 0.15;
  }

  camTarget.set(tx, ty, tz);
  camera.position.set(
    tx + Math.sin(yaw) * dist,
    elev + (t < 139.786 ? yBase * 0.5 : 0),
    tz + Math.cos(yaw) * dist
  );
  camera.lookAt(camTarget);

  // ---------- J) 渲染 Three.js 写实 3D 主画面 ----------
  composer.render();

  // ---------- K) 绘制 2D 广播级 HUD 层 ----------
  ctx.clearRect(0, 0, W, H);
  drawTopHUD(t, scIdx);
  drawSceneHeader(sc, localP);
  drawSceneTransition(t);

  // 右侧玻璃要点卡（每场独立人工排版 l1/l2，绝不溢出）
  let card = null;
  if (scIdx === 0) {
    card = {
      kicker: 'ROADMAP · 4 STEPS',
      title: 'CPU 安装四步标准法',
      accent: K.PAL.cyan,
      items: [
        { badge: '1', l1: '抬杆开盖', l2: '主板垫在原装干燥纸盒上操作' },
        { badge: '2', l1: '对角对齐', l2: '认准金三角与两侧防呆凹槽' },
        { badge: '3', l1: '垂直轻放', l2: '零阻力平落，严禁手指下压' },
        { badge: '4', l1: '压杆弹盖', l2: '锁紧瞬间黑盖自动弹飞脱落' }
      ]
    };
  } else if (scIdx === 1) {
    card = {
      kicker: 'UNLOCK · ILM SOCKET',
      title: '开盖动作与黑盖铁律',
      accent: '#FBBF24',
      items: [
        { badge: '1', l1: 'LGA 精密架构', l2: '针脚在主板上，CPU 背面为平触点' },
        { badge: '2', l1: '下压 → 外拨 → 抬起', l2: '顺势掀开冲压不锈钢固定压盖' },
        { badge: '!', danger: true, l1: '先别手掰黑色保护盖', l2: '留着它，锁压杆时会自动弹飞' }
      ]
    };
  } else if (scIdx === 2) {
    card = {
      kicker: 'PIN SAFETY · RED LINE',
      title: '针脚防歪安全红线',
      accent: '#FB7185',
      items: [
        { badge: '×', danger: true, l1: '严禁触碰 / 擦拭针脚', l2: '一根斜向金针弯折即可能点不亮' },
        { badge: '×', danger: true, l1: '严禁上方悬停工具', l2: '螺丝刀掉落极易砸伤微针脚阵' },
        { badge: '✓', ok: true, l1: '只捏绿色基板两侧', l2: '拇指与食指稳稳夹持左右边缘' }
      ]
    };
  } else if (scIdx === 3) {
    card = {
      kicker: 'ALIGNMENT · ZERO FORCE',
      title: '三重防呆基准对位',
      accent: '#FACC15',
      items: [
        { badge: '①', l1: '左下角金色小三角', l2: '与插座同角发光三角严格对齐' },
        { badge: '②', l1: '两侧半圆防呆凹槽', l2: '咬合插座边缘两处凸起定位柱' },
        { badge: '!', danger: true, l1: '垂直轻放 · 严禁按压', l2: '轻晃半毫米卡死不移位即到位' }
      ]
    };
  } else if (scIdx === 4) {
    card = {
      kicker: 'LOCKING · AUTO-EJECT',
      title: '压杆硬阻尼与弹盖',
      accent: '#34D399',
      items: [
        { badge: '1', l1: '平稳扣回金属压盖', l2: '确保 CPU 两侧金属翼压入框内' },
        { badge: '2', l1: '硬阻尼 + 咯吱声正常', l2: '对准三角标即可果断向下压杆' },
        { badge: '✓', ok: true, l1: '卡入锁钩 · 黑盖弹飞', l2: '咔哒脱落即代表 CPU 锁定成功' }
      ]
    };
  } else if (scIdx === 5) {
    card = {
      kicker: 'CHECKLIST · WARRANTY',
      title: '收尾自查与保修铁律',
      accent: '#FBBF24',
      items: [
        { badge: '✓', ok: true, l1: '顶盖四周水平无翘角', l2: '确认 CPU 未偏位且受力均匀' },
        { badge: '✓', ok: true, l1: '压杆彻底卡在钩下', l2: '轻触不回弹，压盖紧贴顶翼' },
        { badge: '!', danger: true, l1: '黑盖务必装回主板盒', l2: '售后返修缺原厂保护盖可能拒保' }
      ]
    };
  } else {
    card = {
      kicker: 'NEXT · EP03 PREVIEW',
      title: '四步口诀 & 下集预告',
      accent: K.PAL.cyan,
      items: [
        { badge: '✓', ok: true, l1: '抬杆开盖 → 捏边对角', l2: '认准金三角与两侧半圆定位槽' },
        { badge: '✓', ok: true, l1: '轻放落位 → 压杆弹盖', l2: '黑盖入盒妥善保存防拒保' },
        { badge: '3', l1: 'EP03 DDR5 & M.2 实战', l2: '双通道槽位 A2/B2 与防呆插法' }
      ]
    };
  }
  drawRightCard(card);

  // 3D 空间锚点跟随标签（严格钳制在左中 3D 安全画幅）
  const baseW = new THREE.Vector3();
  if (t >= 18.2 && t < 27.3) {
    baseW.copy(rig.cpuGroup.position).add(rig.socketRoot.position).add(new THREE.Vector3(0, -0.15, 0));
    drawCallout(baseW, 'CPU 背面平整金触点', '#FACC15', -150, -90, pulse01(18.6, 19.3, 26.2, 27.0, t));
  }
  if (t >= 38.2 && t < 46.6) {
    const wp = new THREE.Vector3(0, 0.35, 0.9);
    rig.pnpCapAttached.getWorldPosition(wp);
    drawCallout(wp, '黑色保护盖 · 先别手掰!', '#FB7185', -155, -24, pulse01(38.4, 39.1, 45.8, 46.6, t));
  }
  if (t >= 47.0 && t < 56.5) {
    drawCallout(new THREE.Vector3(0.05, 0.25, 0.02), '1,400+ 斜向镀金微针脚', '#FB7185', -140, -108, pulse01(47.3, 48.0, 55.8, 56.5, t));
  }
  if (t >= 56.8 && t < 66.2) {
    const gp = new THREE.Vector3();
    rig.gripL.getWorldPosition(gp);
    drawCallout(gp, '只捏基板左右边缘', '#34D399', -155, -40, pulse01(57.2, 58.0, 65.4, 66.2, t));
  }
  if (t >= 66.7 && t < 85.4) {
    drawCallout(new THREE.Vector3(-0.59, 0.30, 0.76), '① 金三角严格对齐', '#FACC15', -150, 58, pulse01(67.0, 67.8, 84.6, 85.4, t));
  }
  if (t >= 75.0 && t < 85.4) {
    drawCallout(new THREE.Vector3(0.72, 0.32, -0.32), '② 半圆防呆槽咬合定位柱', '#22D3EE', 155, -135, pulse01(75.2, 76.0, 84.6, 85.4, t));
  }
  if (t >= 112.2 && t < 119.5) {
    const fp = new THREE.Vector3();
    rig.pnpCapFree.getWorldPosition(fp);
    drawCallout(fp, '啪嗒! 黑盖自动弹飞', '#FBBF24', -330, -85, pulse01(112.4, 112.9, 118.6, 119.4, t));
  }
  if (t >= 120.2 && t < 130.5) {
    drawCallout(new THREE.Vector3(0.05, 0.56 + yBase, 0.02), '顶盖水平无翘角 ✓', '#34D399', -145, -108, pulse01(120.5, 121.2, 129.6, 130.4, t));
    drawCallout(new THREE.Vector3(1.07, 0.30 + yBase, 0.96), '压杆扣死不回弹 ✓', '#34D399', 85, 62, pulse01(121.2, 122.0, 129.6, 130.4, t));
  }
  if (t >= 131.0 && t < 139.5) {
    const fp = new THREE.Vector3();
    rig.pnpCapFree.getWorldPosition(fp);
    drawCallout(fp, '保修凭证 · 装回主板盒!', '#FBBF24', -315, -145, pulse01(131.4, 132.2, 138.8, 139.5, t));
  }
  if (t >= 140.4) {
    drawCallout(new THREE.Vector3(-0.35, 1.38, -0.35), 'DDR5 双通道内存', '#38BDF8', -135, -75, pulse01(140.8, 141.6, 157.0, 157.8, t));
    drawCallout(new THREE.Vector3(0.45, 0.45, 1.32), 'M.2 2280 NVMe 固态', '#FBBF24', 100, 62, pulse01(141.2, 142.0, 157.0, 157.8, t));
  }

  // 底部同步高亮字幕（16 条真实百炼配音）
  drawSubtitles(t);
}

window.EP02_PBR2_PLAYER = {
  ready: true,
  duration: DURATION,
  seek
};

const params = new URLSearchParams(window.location.search);
const initT = parseFloat(params.get('t') ?? '0') || 0;
seek(initT);
