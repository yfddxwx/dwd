/* =========================================================================
   three-demo/ep02-photoreal.js —— EP02《CPU 与主板 LGA 插槽安装》Three.js 电影级写实 PBR 3D 引擎
   - 100% 本地离线零配额：Three.js 0.172 + RoundedBoxGeometry + ExtrudeGeometry + TubeGeometry + InstancedMesh
   - 2048px 软阴影 (PCFSoftShadowMap) + 自定义暗棚摄影棚软箱 PMREM HDRI 环境反射
   - 2K 程序化多通道 PBR 贴图（多层 PCB 阻焊/铜线/丝印、各向异性微拉丝镀镍 IHS、喷砂阳极铝、LGA 镀金针床）
   - 1,400+ 真 3D 倾斜微金针 InstancedMesh（1 Draw Call 呈现真实微距视差！）
   - ACES Filmic 电影色调映射 + UnrealBloomPass 柔和辉光 + SMAA 抗锯齿
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

const W = 1920;
const H = 1080;
const DURATION = 15.0;

const clamp01 = v => Math.max(0, Math.min(1, v));
const inv = (a, b, x) => clamp01((x - a) / (b - a));
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

/* ==================== 1. 2K 程序化多通道 PBR 贴图工坊 ==================== */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// A) 暗黑多层主板 PCB（阻焊层 + 精密 45° 差分铜箔走线 + 过孔焊盘 + 细微丝印）
function createPcbTextures() {
  const S = 1024;
  const colC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  // 哑光深曜黑阻焊底色
  cCtx.fillStyle = '#0B0F16';
  cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#909090'; // 基础粗糙度 ~0.56
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, S, S);

  // 玻璃纤维微织纹底噪
  for (let y = 0; y < S; y += 4) {
    cCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.04)';
    cCtx.fillRect(0, y, S, 2);
    bCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    bCtx.fillRect(0, y, S, 2);
  }

  // 精密 45° 差分铜箔走线束（让主板像真实旗舰 Z890 / X870 PCB！）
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
        [cCtx, '#16202E', 2.2],
        [rCtx, '#424242', 2.4], // 铜线在阻焊下反光更细腻
        [bCtx, '#B4B4B4', 2.4]  // 真实铜箔凸起高度
      ]) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
      }
      // 过孔微铜环
      const end = pts[pts.length - 1];
      cCtx.fillStyle = '#6E5B32';
      cCtx.beginPath(); cCtx.arc(end[0], end[1], 3.2, 0, Math.PI * 2); cCtx.fill();
      cCtx.fillStyle = '#04060A';
      cCtx.beginPath(); cCtx.arc(end[0], end[1], 1.4, 0, Math.PI * 2); cCtx.fill();
    }
  }

  // 精细主板暗灰装饰丝印线条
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

  const wrap = (cvs, srgb) => {
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  return {
    map: wrap(colC, true),
    roughnessMap: wrap(roughC, false),
    bumpMap: wrap(bumpC, false)
  };
}

// B) 精细各向异性微拉丝金属贴图（用于 CPU 镀镍 IHS 顶盖、不锈钢 LGA 压盖、VRM 散热装甲）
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
    // 细喷砂阳极氧化铝微粒质感（VRM 散热块）
    for (let i = 0; i < 24000; i++) {
      const x = rnd() * S, y = rnd() * S;
      const v = rnd() > 0.5 ? 255 : 0;
      const a = 0.03 + rnd() * 0.05;
      cCtx.fillStyle = `rgba(${v},${v},${v},${a})`;
      cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = `rgba(${v},${v},${v},${a * 2.2})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  } else {
    // 精密单向微拉丝发丝纹（CPU IHS / 不锈钢扣具）
    for (let i = 0; i < 1600; i++) {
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

  const wrap = (cvs, srgb) => {
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  return {
    map: wrap(colC, true),
    roughnessMap: wrap(roughC, false),
    bumpMap: wrap(bumpC, false)
  };
}

// C) 摄影棚黑镜暗纹地板纹理（无粗糙网格，极微弱细腻金属倒影感）
function createStudioFloorTexture() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#05080F';
  ctx.fillRect(0, 0, S, S);
  // 极淡的微米建筑暗线，不抢主角！
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= S; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ==================== 2. 暗棚摄影棚软箱 PMREM HDRI 环境生成器 ==================== */
function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x03050a);

  // 顶部主柔光软箱（制造苹果/ROG级金属倒角锋利冷白高光带！）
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

  // 1) 顶部宽幅主柔光条（适度强度，确保不锈钢与镀镍拉丝质感细腻丰富、绝不泛白过曝！）
  addPanel([3.2, 8.8, 2.2], [Math.PI / 2.2, -0.25, 0], 10.5, 3.2, 0xfffdf8, 2.6);
  // 2) 左侧暖琥珀金轮廓灯箱（激发 LGA 金针与金三角的高贵暖金金属光泽！）
  addPanel([-8.5, 4.2, 3.5], [0, Math.PI / 2.4, 0], 7.5, 3.2, 0xffb85c, 2.8);
  // 3) 后方电青科技轮廓灯条（克制勾勒黑色 VRM 装甲与压杆金属边缘！）
  addPanel([1.5, 4.8, -8.5], [0.25, 0, 0], 11.0, 2.0, 0x38bdf8, 2.2);
  // 4) 前下方微弱冷蓝补光软箱（提亮暗部金属倒角细节！）
  addPanel([-1.5, 2.5, 9.0], [0, Math.PI, 0], 7.5, 2.2, 0x93c5fd, 1.1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

/* ==================== 3. 高精度 CNC / 冲压 3D 硬件装配构建 ==================== */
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

// 真实 Torx T20 梅花法兰螺丝（LatheGeometry + 六角星凹槽）
function createTorxScrew(metalMat, darkMat) {
  const g = new THREE.Group();
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.028, 24), metalMat);
  washer.position.y = 0.014;
  washer.castShadow = true;
  g.add(washer);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.055, 24), metalMat);
  head.position.y = 0.052;
  head.castShadow = true;
  g.add(head);
  // 六瓣梅花星槽
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.026), darkMat);
    slot.position.y = 0.078;
    slot.rotation.y = (i * Math.PI) / 3;
    g.add(slot);
  }
  return g;
}

function buildMotherboardAndSocket(mats) {
  const root = new THREE.Group();

  // 1) 多层倒角旗舰主板局部（宽 6.8，厚 0.16，深 6.2）
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.16, 6.2, 4, 0.035), mats.pcb);
  pcb.position.set(0.25, -0.08, 0.05);
  pcb.receiveShadow = true;
  pcb.castShadow = true;
  root.add(pcb);

  // 2) 左侧巨型 CNC 铣槽暗铝 VRM 散热装甲（模仿 ROG/MSI 旗舰多棱切面！）
  const vrmLeft = new THREE.Group();
  const vrmBase = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.66, 3.65, 4, 0.045), mats.anodizedDark);
  vrmBase.position.set(-2.35, 0.33, -0.45);
  vrmBase.castShadow = true; vrmBase.receiveShadow = true;
  vrmLeft.add(vrmBase);
  // 顶部斜切高光散热鳍片阵列（8 道真实铣槽，受光极有层次！）
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.14, 0.14, 3, 0.02), mats.anodizedGunmetal);
    fin.position.set(-2.32, 0.70, -1.92 + i * 0.42);
    fin.castShadow = true; fin.receiveShadow = true;
    vrmLeft.add(fin);
  }
  // I/O 装甲拉丝银装饰条 + 极克制微光青线
  const accentBar = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.04, 2.85, 2, 0.01), mats.brushedSteel);
  accentBar.position.set(-1.72, 0.67, -0.45);
  vrmLeft.add(accentBar);
  root.add(vrmLeft);

  // 3) 顶部 CNC VRM 散热块 + 真实 8-Pin CPU 供电插座（像 ep02_art.jpg 一样位于右上方后缘！）
  const vrmTop = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.56, 0.88, 4, 0.04), mats.anodizedDark);
  vrmTop.position.set(-0.22, 0.28, -2.35);
  vrmTop.castShadow = true; vrmTop.receiveShadow = true;
  root.add(vrmTop);
  for (let i = 0; i < 7; i++) {
    const fin = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.15, 0.80, 3, 0.02), mats.anodizedGunmetal);
    fin.position.set(-1.26 + i * 0.34, 0.60, -2.35);
    fin.castShadow = true;
    root.add(fin);
  }
  // 8-Pin CPU 黑色尼龙供电座（8 个独立立体插孔格子！）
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

  // 4) 14+2 相真实供电电感（倒角磨砂黑磁芯）+ 日系拉丝固态铝电容阵列！
  const chokeGeo = new RoundedBoxGeometry(0.28, 0.24, 0.28, 3, 0.032);
  const capGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.24, 24);
  const capRingGeo = new THREE.CylinderGeometry(0.090, 0.090, 0.035, 24);
  // 左侧 8 相
  for (let i = 0; i < 8; i++) {
    const z = -1.45 + i * 0.36;
    const choke = new THREE.Mesh(chokeGeo, mats.chokeMatte);
    choke.position.set(-1.38, 0.12, z);
    choke.castShadow = true; choke.receiveShadow = true;
    root.add(choke);
    if (i % 1 === 0) {
      const cap = new THREE.Mesh(capGeo, mats.brushedSteel);
      cap.position.set(-1.05, 0.12, z);
      cap.castShadow = true;
      root.add(cap);
      const topMark = new THREE.Mesh(capRingGeo, mats.darkMetal);
      topMark.position.set(-1.05, 0.228, z);
      root.add(topMark);
    }
  }
  // 上侧 5 相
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

  // 5) 几十颗微型 SMD 贴片电容（InstancedMesh 增加微距科技精密感！）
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

  // 6) 右侧 4 条精密 DDR5 内存插槽（前景右缘增强真实主板纵深构图！）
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

  // ==================== 7) 核心主角：精密 LGA 1700/1851 插槽总成 ====================
  const socketRoot = new THREE.Group();
  socketRoot.position.set(0.05, 0.0, 0.02);
  root.add(socketRoot);

  // 不锈钢底层固定背框（压在主板上的 CNC 钢板，带 3 颗真实 Torx 梅花螺丝！）
  const basePlateShape = makeRoundedRectShape(2.14, 2.38, 0.12);
  const baseHole = makeRoundedRectShape(1.56, 1.76, 0.06);
  basePlateShape.holes.push(baseHole);
  const basePlateGeo = new THREE.ExtrudeGeometry(basePlateShape, {
    depth: 0.055, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3
  });
  basePlateGeo.rotateX(-Math.PI / 2);
  const basePlate = new THREE.Mesh(basePlateGeo, mats.stainless);
  basePlate.position.y = 0.008;
  basePlate.castShadow = true; basePlate.receiveShadow = true;
  socketRoot.add(basePlate);

  // 3 颗真实 Torx T20 梅花螺丝（上 2 颗 + 下中 1 颗，与真实 LGA1700/1851 扣具一致！）
  for (const [tx, tz] of [[-0.86, -1.04], [0.86, -1.04], [0.0, 1.05]]) {
    const screw = createTorxScrew(mats.stainless, mats.cavityBlack);
    screw.position.set(tx, 0.068, tz);
    socketRoot.add(screw);
  }

  // 黑色耐高温 LCP 绝缘插座内框（4 条围壁 + 左右两侧防呆凸键！）
  const sockHousing = new THREE.Group();
  const hWallMat = mats.darkPlastic;
  const hwT = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.18, 0.14, 2, 0.018), hWallMat);
  hwT.position.set(0, 0.09, -0.82);
  const hwB = hwT.clone(); hwB.position.z = 0.82;
  const hwL = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 1.76, 2, 0.018), hWallMat);
  hwL.position.set(-0.73, 0.09, 0);
  const hwR = hwL.clone(); hwR.position.x = 0.73;
  // 插座内部深黑微针床底座
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.54), mats.cavityBlack);
  bed.position.y = 0.03; bed.receiveShadow = true;
  // 左右物理防呆凸块（Alignment Keys，精确对应 CPU 基板凹槽！）
  const keyL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.14, 0.09, 2, 0.015), hWallMat);
  keyL.position.set(-0.66, 0.11, -0.34);
  const keyR = keyL.clone(); keyR.position.x = 0.66;
  sockHousing.add(hwT, hwB, hwL, hwR, bed, keyL, keyR);
  socketRoot.add(sockHousing);

  // ★ 1,400+ 真 3D 倾斜微角度镀金 LGA 针脚阵列（InstancedMesh 1 Draw Call 打造真微距黄金质感！）
  const cols = 38, rows = 42;
  const pinGeo = new THREE.BoxGeometry(0.017, 0.052, 0.011);
  const validPins = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // 中央留出真实矩形电容岛空白（像真实 LGA1700/1851 一样！）
      if (c >= 13 && c <= 24 && r >= 13 && r <= 28) continue;
      // 四个极角略微退让
      if ((c < 2 || c > cols - 3) && (r < 2 || r > rows - 3)) continue;
      validPins.push([
        -0.61 + (c / (cols - 1)) * 1.22,
        -0.69 + (r / (rows - 1)) * 1.38,
        r < rows / 2 ? 0.34 : -0.34 // 上下半区对称斜角倾角，旋转时呈现真实丝绸双色金光！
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

  // 插座中央矩形微电容岛（真实绿色微电路 + 12 颗微电容）
  const island = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.032, 0.56, 2, 0.008), mats.cpuSubstrate);
  island.position.set(0, 0.058, 0);
  socketRoot.add(island);
  for (let i = 0; i < 10; i++) {
    const mc = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.028), mats.smdTan);
    mc.position.set(i % 2 === 0 ? -0.09 : 0.09, 0.078, -0.20 + Math.floor(i / 2) * 0.10);
    socketRoot.add(mc);
  }

  // 插座左下角「金色防呆三角定位标」（发光浮雕 + 柔和光圈！）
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

  // ★ 真实镂空冲压不锈钢 LGA 固定压盖（ExtrudeGeometry 居中开窗 + 枢轴位于后侧 z = -0.94！）
  const platePivot = new THREE.Group();
  platePivot.position.set(0, 0.14, -0.94);
  socketRoot.add(platePivot);

  const plateOuter = makeRoundedRectShape(1.82, 1.98, 0.11);
  const plateWindow = makeRoundedRectShape(1.18, 1.38, 0.08);
  plateOuter.holes.push(plateWindow);
  const plateGeo = new THREE.ExtrudeGeometry(plateOuter, {
    depth: 0.068, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4
  });
  plateGeo.rotateX(-Math.PI / 2);
  const loadPlate = new THREE.Mesh(plateGeo, mats.stainless);
  loadPlate.position.set(0, 0.0, 0.94);
  loadPlate.castShadow = true; loadPlate.receiveShadow = true;
  platePivot.add(loadPlate);
  // 压盖前缘卡舌（压杆下压时压在此卡舌上）
  const plateTab = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.055, 0.24, 3, 0.015), mats.stainless);
  plateTab.position.set(0, 0.03, 1.98);
  plateTab.castShadow = true;
  platePivot.add(plateTab);

  // ★ 真实弯折钢丝不锈钢压杆（TubeGeometry 精准弯折路径 + 枢轴位于后右侧 [0.98, 0.14, -0.94]！）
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
  const leverGeo = new THREE.TubeGeometry(leverCurve, 64, 0.036, 16, false);
  const loadLever = new THREE.Mesh(leverGeo, mats.chrome);
  loadLever.castShadow = true;
  leverPivot.add(loadLever);

  // 右前方金属压杆锁钩（L 型冲压卡耳）
  const hookBase = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.22, 3, 0.02), mats.stainless);
  hookBase.position.set(1.06, 0.09, 0.94);
  hookBase.castShadow = true;
  const hookLip = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.048, 0.16, 2, 0.012), mats.stainless);
  hookLip.position.set(1.00, 0.19, 0.94);
  hookLip.castShadow = true;
  socketRoot.add(hookBase, hookLip);

  // ==================== 8) 核心主角：高精度阶梯镀镍 CPU 处理器 ====================
  const cpuGroup = new THREE.Group();
  socketRoot.add(cpuGroup);

  // 深墨绿多层玻璃纤维基板（带真实圆角倒角与高精金属侧边！）
  const sub = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.062, 1.56, 3, 0.015), mats.cpuSubstrate);
  sub.castShadow = true; sub.receiveShadow = true;
  cpuGroup.add(sub);

  // 底面金色 LGA 触点贴片阵列（悬停倾斜视角下隐约折射金光！）
  const bottomPads = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.012, 1.44), mats.lgaGold);
  bottomPads.position.y = -0.033;
  cpuGroup.add(bottomPads);

  // 基板上表面外围微电容阵
  for (let i = -3; i <= 3; i++) {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.028), mats.smdTan);
    c1.position.set(i * 0.14, 0.038, 0.69);
    const c2 = c1.clone(); c2.position.z = -0.69;
    cpuGroup.add(c1, c2);
  }

  // 第一层阶梯镀镍铜底翼（Stepped IHS Flange，受压盖两侧压紧的真实金属翼！）
  const ihsFlangeShape = makeRoundedRectShape(1.16, 1.32, 0.10);
  const ihsFlangeGeo = new THREE.ExtrudeGeometry(ihsFlangeShape, {
    depth: 0.055, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4
  });
  ihsFlangeGeo.rotateX(-Math.PI / 2);
  const ihsFlange = new THREE.Mesh(ihsFlangeGeo, mats.brushedNickel);
  ihsFlange.position.y = 0.030;
  ihsFlange.castShadow = true; ihsFlange.receiveShadow = true;
  cpuGroup.add(ihsFlange);

  // 第二层主均热镀镍镜面顶盖（宽大柔和 CNC 倒角，像真 Core Ultra / i9 顶盖！）
  const ihsTopShape = makeRoundedRectShape(1.00, 1.18, 0.11);
  const ihsTopGeo = new THREE.ExtrudeGeometry(ihsTopShape, {
    depth: 0.088, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.028, bevelSegments: 5
  });
  ihsTopGeo.rotateX(-Math.PI / 2);
  const ihsTop = new THREE.Mesh(ihsTopGeo, mats.brushedNickel);
  ihsTop.position.y = 0.088;
  ihsTop.castShadow = true; ihsTop.receiveShadow = true;
  cpuGroup.add(ihsTop);

  // CPU 左下角发光金色防呆三角标！（精准对齐插座左下角金三角！）
  const cpuTri = new THREE.Mesh(triGeo, mats.glowGold);
  cpuTri.position.set(-0.67, 0.032, 0.76);
  cpuGroup.add(cpuTri);

  // ==================== 9) 金三角垂直对齐激光束 + 接触光环（复刻 ep02_art.jpg 灵魂！） ====================
  const laserGroup = new THREE.Group();
  socketRoot.add(laserGroup);

  const laserCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 1.0, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe599, transparent: true, opacity: 0.95 })
  );
  const laserGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 1.0, 16),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  const laserHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.04, 0.16, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  laserHalo.rotation.x = -Math.PI / 2;
  laserHalo.position.set(-0.64, 0.19, 0.74);

  const laserBeam = new THREE.Group();
  laserBeam.position.set(-0.64, 0.19, 0.74);
  laserBeam.add(laserCore, laserGlow);
  laserGroup.add(laserBeam, laserHalo);

  // 锁止成功微光环（第 12~15 秒压杆锁紧瞬间亮起柔和翡翠确认光晕！）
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

  return { root, socketRoot, platePivot, leverPivot, cpuGroup, laserGroup, laserBeam, laserHalo, lockRing };
}

/* ==================== 4. 初始化渲染器、灯光、后处理与确定性时间轴 ==================== */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03050a);
scene.fog = new THREE.FogExp2(0x03050a, 0.024);

// 烘焙自定义暗棚摄影棚软箱 HDRI 环境贴图
const studioEnv = buildStudioEnvironment(renderer);
scene.environment = studioEnv;

const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 60);

// 暗棚黑镜摄影台地板
const floorTex = createStudioFloorTexture();
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(42, 42),
  new THREE.MeshStandardMaterial({
    map: floorTex, color: 0x090d16, metalness: 0.75, roughness: 0.22, envMapIntensity: 0.8
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.18;
floor.receiveShadow = true;
scene.add(floor);

// 三点电影实拍级布光 + 2048px 柔和真阴影！
const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.0);
keyLight.position.set(4.2, 7.6, 4.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 20.0;
keyLight.shadow.camera.left = -4.5;
keyLight.shadow.camera.right = 4.5;
keyLight.shadow.camera.top = 4.5;
keyLight.shadow.camera.bottom = -4.5;
keyLight.shadow.bias = -0.0003;
keyLight.shadow.normalBias = 0.012;
scene.add(keyLight);

const warmPinSpot = new THREE.SpotLight(0xffb454, 14, 16, Math.PI / 4, 0.6, 1.5);
warmPinSpot.position.set(-4.2, 3.6, 4.2);
warmPinSpot.target.position.set(0.05, 0.1, 0.02);
scene.add(warmPinSpot, warmPinSpot.target);

const cyanRimSpot = new THREE.SpotLight(0x38bdf8, 8.5, 18, Math.PI / 3.2, 0.65, 1.5);
cyanRimSpot.position.set(3.8, 3.8, -5.2);
cyanRimSpot.target.position.set(-0.5, 0.2, 0);
scene.add(cyanRimSpot, cyanRimSpot.target);

// 高精度多通道 PBR 材质库
const pcbTex = createPcbTextures();
const nickelTex = createBrushedMetalTextures('#C8D0DA', 0.10, false);
const steelTex = createBrushedMetalTextures('#A4AEB9', 0.13, false);
const anodizedTex = createBrushedMetalTextures('#1B222E', 0.06, true);

const mats = {
  pcb: new THREE.MeshStandardMaterial({
    map: pcbTex.map, roughnessMap: pcbTex.roughnessMap, bumpMap: pcbTex.bumpMap,
    bumpScale: 0.008, metalness: 0.16, roughness: 0.76, envMapIntensity: 0.65
  }),
  brushedNickel: new THREE.MeshStandardMaterial({
    map: nickelTex.map, roughnessMap: nickelTex.roughnessMap, bumpMap: nickelTex.bumpMap,
    bumpScale: 0.004, metalness: 0.94, roughness: 0.28, envMapIntensity: 1.15
  }),
  stainless: new THREE.MeshStandardMaterial({
    map: steelTex.map, roughnessMap: steelTex.roughnessMap, bumpMap: steelTex.bumpMap,
    bumpScale: 0.0045, metalness: 0.92, roughness: 0.30, envMapIntensity: 1.05
  }),
  chrome: new THREE.MeshStandardMaterial({
    color: 0xd0d8e2, metalness: 0.96, roughness: 0.18, envMapIntensity: 1.2
  }),
  brushedSteel: new THREE.MeshStandardMaterial({
    map: steelTex.map, metalness: 0.90, roughness: 0.26, envMapIntensity: 1.05
  }),
  anodizedDark: new THREE.MeshStandardMaterial({
    map: anodizedTex.map, bumpMap: anodizedTex.bumpMap, bumpScale: 0.004,
    color: 0x19202b, metalness: 0.80, roughness: 0.38, envMapIntensity: 1.25
  }),
  anodizedGunmetal: new THREE.MeshStandardMaterial({
    map: anodizedTex.map, color: 0x2c3647, metalness: 0.86, roughness: 0.30, envMapIntensity: 1.35
  }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x11151d, metalness: 0.82, roughness: 0.32 }),
  chokeMatte: new THREE.MeshStandardMaterial({ color: 0x1e232d, metalness: 0.35, roughness: 0.58 }),
  darkPlastic: new THREE.MeshStandardMaterial({ color: 0x151a23, metalness: 0.08, roughness: 0.48 }),
  cavityBlack: new THREE.MeshStandardMaterial({ color: 0x05070b, metalness: 0.05, roughness: 0.85 }),
  cpuSubstrate: new THREE.MeshStandardMaterial({ color: 0x0d463a, metalness: 0.22, roughness: 0.40, envMapIntensity: 0.85 }),
  lgaGold: new THREE.MeshStandardMaterial({ color: 0xe2ad3f, metalness: 0.96, roughness: 0.22, envMapIntensity: 1.55 }),
  smdTan: new THREE.MeshStandardMaterial({ color: 0xc29252, metalness: 0.45, roughness: 0.35 }),
  glowGold: new THREE.MeshStandardMaterial({
    color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 2.6, metalness: 0.4, roughness: 0.2
  })
};

const rig = buildMotherboardAndSocket(mats);
scene.add(rig.root);

// 后处理管线：高阈值电影级 UnrealBloomPass（只让金三角与激光柔光，金属镜面绝不泛白！）
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.45, 1.35);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass(W, H));

/* ==================== 5. 15 秒电影级镜头与机械联动时间轴 ==================== */
const STEPS = [
  {
    end: 3.6,
    kicker: 'STEP 01 · UNLOCK ILM SOCKET',
    title: '抬起不锈钢压杆与压盖',
    desc: '轻压向外脱钩抬起不锈钢压杆，掀开冲压固定框，完整露出 <em>1,400+ 镀金微针脚</em>'
  },
  {
    end: 8.2,
    kicker: 'STEP 02 · GOLD TRIANGLE LASER ALIGN',
    title: '金三角防呆精准对位',
    desc: '将 CPU 左下角 <em>发光金三角</em> 与插座防呆缺口垂直对齐，保持绝对水平零倾角'
  },
  {
    end: 11.4,
    kicker: 'STEP 03 · ZERO-FORCE DROP-IN',
    title: '垂直轻放 · 严禁下压',
    desc: '借重力垂直平稳落座金针床，<em>绝不用手指按压顶盖</em>，随后平稳合上不锈钢压盖'
  },
  {
    end: 15.1,
    kicker: 'STEP 04 · LEVER LOCK · 咔哒 ✓',
    title: '扣紧压杆 · 稳固完成',
    desc: '压下不锈钢压杆顺滑扣入金属锁钩，轻微阻尼感与咔哒声即代表 <em>完美锁紧</em>'
  }
];

const elKicker = document.getElementById('step-kicker');
const elTitle = document.getElementById('step-title');
const elDesc = document.getElementById('step-desc');
const elProg = document.getElementById('prog-fill');
const elTc = document.getElementById('hud-tr');

function seek(t) {
  const time = Math.max(0, Math.min(DURATION, t));

  // 1) 机械联动曲线
  // 压杆：0.4~1.8s 抬起至 125°；11.5~13.3s 压下扣死！
  const openLever = easeInOut(inv(0.4, 1.8, time));
  const closeLever = easeInOut(inv(11.5, 13.3, time));
  const leverAmt = openLever * (1 - closeLever);
  const leverOut = Math.sin(inv(0.2, 0.9, time) * Math.PI) * 0.14 + Math.sin(inv(12.6, 13.5, time) * Math.PI) * 0.14;

  // 冲压不锈钢压盖：1.3~2.8s 掀开至 106°；9.9~11.3s 合上压住 CPU 两侧金属翼！
  const openPlate = easeInOut(inv(1.3, 2.8, time));
  const closePlate = easeInOut(inv(9.9, 11.3, time));
  const plateAmt = openPlate * (1 - closePlate);

  rig.leverPivot.rotation.x = -leverAmt * 2.18;
  rig.leverPivot.rotation.y = leverOut;
  rig.platePivot.rotation.x = -plateAmt * 1.85;

  // 2) CPU 精准飞入悬停 → 垂直零阻力落座！
  const cpuIn = easeOut(inv(2.9, 4.6, time));
  const cpuDrop = easeInOut(inv(7.9, 9.7, time));
  const showCpu = time >= 2.85;
  rig.cpuGroup.visible = showCpu;
  if (showCpu) {
    const hoverY = 0.86 + Math.sin(time * 2.4) * 0.025 * (1 - cpuDrop);
    const curY = lerp(hoverY, 0.132, cpuDrop);
    const curX = lerp(2.2, 0.0, cpuIn);
    const curZ = lerp(-0.55, 0.0, cpuIn);
    rig.cpuGroup.position.set(curX, curY, curZ);
    rig.cpuGroup.rotation.set(0, 0, lerp(-0.08, 0, cpuIn));
  }

  // 3) 标志性金色防呆三角对齐激光（4.4s~8.8s 精准连接 CPU 左下金三角 → 插座左下金三角！）
  const laserFadeIn = easeOut(inv(4.3, 5.1, time));
  const laserFadeOut = 1 - easeInOut(inv(8.3, 9.4, time));
  const laserVis = laserFadeIn * laserFadeOut;
  rig.laserGroup.visible = laserVis > 0.01 && showCpu;
  if (rig.laserGroup.visible) {
    const topY = rig.cpuGroup.position.y + 0.02;
    const botY = 0.18;
    const h = Math.max(0.02, topY - botY);
    rig.laserBeam.scale.set(1, h, 1);
    rig.laserBeam.position.y = botY + h * 0.5;
    rig.laserBeam.children[0].material.opacity = 0.92 * laserVis;
    rig.laserBeam.children[1].material.opacity = 0.34 * laserVis;
    const pulse = 1 + 0.12 * Math.sin(time * 7.5);
    rig.laserHalo.scale.set(pulse, pulse, 1);
    rig.laserHalo.material.opacity = 0.85 * laserVis;
  }

  // 4) 锁止成功微光确认圈（13.1s~15.0s）
  const lockP = easeOut(inv(13.1, 13.7, time));
  rig.lockRing.material.opacity = lockP * (0.65 + 0.25 * Math.sin(time * 6.0));
  const ls = 1 + 0.12 * Math.sin(time * 5.0);
  rig.lockRing.scale.set(ls, ls, 1);

  // 5) 电影级连续丝滑摇臂机位运镜（完整收录掀起的压盖顶部，且在全轨道保持金属拉丝清晰质感！）
  const p = time / DURATION;
  const yaw = lerp(-0.56, -0.32, easeInOut(inv(0, 5.2, time)))
            + lerp(0, 0.30, easeInOut(inv(5.2, 11.2, time)))
            + lerp(0, -0.22, easeInOut(inv(11.2, 15.0, time)));
  const dist = lerp(6.65, 5.65, easeInOut(inv(2.6, 6.4, time)))
             + lerp(0, 0.65, easeInOut(inv(10.5, 14.8, time)));
  const elev = lerp(3.75, 2.85, easeInOut(inv(2.6, 6.6, time)))
             + lerp(0, 0.68, easeInOut(inv(10.5, 14.8, time)));

  // 将目标点左偏 -0.78，略抬高 0.42 让掀开的不锈钢压盖完整落于安全画幅内！
  const target = new THREE.Vector3(-0.78, 0.44, 0.06);
  camera.position.set(
    target.x + Math.sin(yaw) * dist,
    elev,
    target.z + Math.cos(yaw) * dist
  );
  camera.lookAt(target);

  // 6) 更新极简 HUD 文案与进度条
  const step = STEPS.find(s => time <= s.end) || STEPS[STEPS.length - 1];
  elKicker.textContent = step.kicker;
  elTitle.textContent = step.title;
  elDesc.innerHTML = step.desc;
  elProg.style.width = `${(p * 100).toFixed(1)}%`;
  elTc.textContent = `1080P 60FPS · ${time.toFixed(1).padStart(4, '0')}s / ${DURATION.toFixed(1)}s`;

  composer.render();
}

window.DEMO_PLAYER = {
  ready: true,
  duration: DURATION,
  seek
};

// 首次渲染默认停在最惊艳的金三角激光对位帧（支持浏览器打开交互预览）
const params = new URLSearchParams(window.location.search);
const initT = parseFloat(params.get('t') ?? '6.2') || 0;
seek(initT);
