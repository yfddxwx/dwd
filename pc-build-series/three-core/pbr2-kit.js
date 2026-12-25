/* =========================================================================
   three-core/pbr2-kit.js —— 《零基础装机必修课》Three.js PBR 2.0 共享写实引擎与硬件工厂
   - 统一光影标定：4 软箱 PMREM HDRI + ACESFilmic (1.04) + 1536px PCFSoftShadowMap
   - 4× MSAA WebGLRenderTarget + 半分辨率高阈值 UnrealBloomPass (threshold 1.65, strength 0.20)
   - 全套 3D PC 硬件装配：ATX 主板（4 区高亮 + A2/B2 槽位高亮）、CPU、DDR5 内存、
     M.2 NVMe 固态、三风扇显卡、塔式风冷（含可剥离保护膜）、ATX 3.1 全模组电源、
     侧透中塔风道机箱、工具套件、防呆供电线对比、旗舰彩盒
   - 统一广播级 2D HUD 合成器（顶栏 7 章、右侧玻璃卡、3D 锚点标签、关键词高亮字幕）
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1920;
export const H = 1080;

export const clamp01 = v => Math.max(0, Math.min(1, v));
export const inv = (a, b, x) => clamp01((x - a) / Math.max(1e-6, b - a));
export const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIn = t => t * t * t;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = inv(a, b, x);
  return t * t * (3 - 2 * t);
};
export const pulse01 = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));

/* ==================== 1. 程序化 PBR 贴图工坊 ==================== */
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

export function createPcbTextures() {
  const S = 1024;
  const colC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#162233'; cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#8A8A8A'; rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#787878'; bCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    cCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.04)';
    cCtx.fillRect(0, y, S, 2);
    bCtx.fillStyle = (y % 8 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    bCtx.fillRect(0, y, S, 2);
  }

  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let b = 0; b < 44; b++) {
    const startX = rnd() * S, startY = rnd() * S;
    const lines = 2 + Math.floor(rnd() * 4);
    const dirX = rnd() > 0.5 ? 1 : -1;
    const l1 = 60 + rnd() * 200, l2 = 40 + rnd() * 140, l3 = 50 + rnd() * 170;
    for (let k = 0; k < lines; k++) {
      const off = k * 5.5;
      const pts = [
        [startX + off, startY],
        [startX + off, startY + l1],
        [startX + off + dirX * l2, startY + l1 + l2],
        [startX + off + dirX * l2, startY + l1 + l2 + l3]
      ];
      for (const [ctx, stroke, lw] of [[cCtx, '#283D5A', 2.4], [rCtx, '#424242', 2.4], [bCtx, '#B4B4B4', 2.4]]) {
        ctx.strokeStyle = stroke; ctx.lineWidth = lw;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
      }
      const end = pts[pts.length - 1];
      cCtx.fillStyle = '#9E8145'; cCtx.beginPath(); cCtx.arc(end[0], end[1], 3.2, 0, Math.PI * 2); cCtx.fill();
      cCtx.fillStyle = '#04060A'; cCtx.beginPath(); cCtx.arc(end[0], end[1], 1.4, 0, Math.PI * 2); cCtx.fill();
    }
  }
  cCtx.strokeStyle = 'rgba(148,163,184,0.14)'; cCtx.lineWidth = 1.6;
  cCtx.strokeRect(24, 24, S - 48, S - 48);
  for (let i = 0; i < 80; i++) {
    const vx = 36 + rnd() * (S - 72), vy = 36 + rnd() * (S - 72);
    cCtx.fillStyle = 'rgba(180,145,72,0.55)'; cCtx.beginPath(); cCtx.arc(vx, vy, 2.3, 0, Math.PI * 2); cCtx.fill();
    cCtx.fillStyle = '#06080E'; cCtx.beginPath(); cCtx.arc(vx, vy, 1.0, 0, Math.PI * 2); cCtx.fill();
  }
  return {
    map: wrapTex(colC, true, true),
    roughnessMap: wrapTex(roughC, false, true),
    bumpMap: wrapTex(bumpC, false, true)
  };
}

export function createBrushedMetalTextures(baseHex = '#D2D8E0', streakStrength = 0.08, grain = false) {
  const S = 512;
  const colC = makeCanvas(S, S);
  const roughC = makeCanvas(S, S);
  const bumpC = makeCanvas(S, S);
  const cCtx = colC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  cCtx.fillStyle = baseHex; cCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#484848'; rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, S, S);

  let s = 4242;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  if (grain) {
    for (let i = 0; i < 18000; i++) {
      const x = rnd() * S, y = rnd() * S, v = rnd() > 0.5 ? 255 : 0, a = 0.03 + rnd() * 0.05;
      cCtx.fillStyle = `rgba(${v},${v},${v},${a})`; cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = `rgba(${v},${v},${v},${a * 2.2})`; bCtx.fillRect(x, y, 2, 2);
    }
  } else {
    for (let i = 0; i < 1400; i++) {
      const y = rnd() * S, bright = rnd() > 0.5 ? 255 : 0, a = rnd() * streakStrength;
      cCtx.fillStyle = `rgba(${bright},${bright},${bright},${a})`; cCtx.fillRect(0, y, S, 1 + rnd() * 1.2);
      rCtx.fillStyle = `rgba(${bright},${bright},${bright},${a * 2.4})`; rCtx.fillRect(0, y, S, 1.2);
      bCtx.fillStyle = `rgba(${bright},${bright},${bright},${a * 3.0})`; bCtx.fillRect(0, y, S, 1.2);
    }
  }
  return {
    map: wrapTex(colC, true, true),
    roughnessMap: wrapTex(roughC, false, true),
    bumpMap: wrapTex(bumpC, false, true)
  };
}

export function createStudioFloorTexture() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111C30'; ctx.fillRect(0, 0, S, S);
  const pool = ctx.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.65);
  pool.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  pool.addColorStop(1, 'rgba(17, 28, 48, 0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)'; ctx.lineWidth = 1.2;
  for (let i = 0; i <= S; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }
  const tex = wrapTex(c, true, true);
  tex.repeat.set(10, 10);
  return tex;
}

export function createMoboBoxTextures() {
  const topC = makeCanvas(1024, 1024);
  const tCtx = topC.getContext('2d');
  tCtx.fillStyle = '#243248'; tCtx.fillRect(0, 0, 1024, 1024);
  tCtx.strokeStyle = 'rgba(255,255,255,0.035)'; tCtx.lineWidth = 2;
  for (let i = -1024; i < 2048; i += 14) {
    tCtx.beginPath(); tCtx.moveTo(i, 0); tCtx.lineTo(i + 1024, 1024); tCtx.stroke();
  }
  tCtx.strokeStyle = 'rgba(56,189,248,0.58)'; tCtx.lineWidth = 6;
  tCtx.strokeRect(22, 22, 980, 980);
  tCtx.fillStyle = 'rgba(248,250,252,0.88)'; tCtx.font = '800 32px "Segoe UI",sans-serif';
  tCtx.textAlign = 'left'; tCtx.fillText('Z890 / X870 PRO GAMING WIFI', 48, 978);
  tCtx.fillStyle = 'rgba(251,191,36,0.92)'; tCtx.font = '700 22px Consolas,monospace';
  tCtx.textAlign = 'right'; tCtx.fillText('ANTI-STATIC WORKBENCH', 976, 976);

  const sideC = makeCanvas(1024, 192);
  const sCtx = sideC.getContext('2d');
  const g = sCtx.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#1C283C'); g.addColorStop(0.5, '#2B3B55'); g.addColorStop(1, '#1C283C');
  sCtx.fillStyle = g; sCtx.fillRect(0, 0, 1024, 192);
  sCtx.fillStyle = '#38BDF8'; sCtx.fillRect(0, 0, 1024, 12);
  sCtx.fillStyle = '#F59E0B'; sCtx.fillRect(36, 62, 16, 68);
  sCtx.fillStyle = '#E2E8F0'; sCtx.font = '800 44px "Segoe UI",sans-serif';
  sCtx.textAlign = 'left'; sCtx.fillText('PRO GAMING MOTHERBOARD', 74, 104);
  sCtx.fillStyle = '#94A3B8'; sCtx.font = '600 24px Consolas,monospace';
  sCtx.fillText('ATX · LGA · DDR5 · PCIe 5.0 · KEEP BOX FOR WARRANTY', 74, 144);
  return { top: wrapTex(topC, true, false), side: wrapTex(sideC, true, false) };
}

export function createNvmeLabelTexture() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111622'; ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = '#D97706'; ctx.fillRect(0, 0, 1024, 16);
  ctx.fillStyle = '#38BDF8'; ctx.fillRect(0, 240, 1024, 16);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '800 60px "Segoe UI",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('NVMe GEN4 / GEN5', 44, 124);
  ctx.fillStyle = '#FBBF24'; ctx.font = '700 32px Consolas,monospace';
  ctx.fillText('M.2 2280 · 2TB · PCIe NVMe', 44, 182);
  return wrapTex(c, true, false);
}

export function createPsuLabelTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1D2A40'; ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#F59E0B'; ctx.fillRect(0, 0, 14, 256);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 88px "Segoe UI",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('850W', 38, 118);
  ctx.fillStyle = '#FBBF24'; ctx.font = '800 30px "Segoe UI",sans-serif';
  ctx.fillText('80PLUS GOLD', 38, 166);
  ctx.fillStyle = '#38BDF8'; ctx.font = '700 24px Consolas,monospace';
  ctx.fillText('ATX 3.1 · PCIe 5.1 · FULL MODULAR', 38, 214);
  return wrapTex(c, true, false);
}

export function createRetailBoxTexture({ badge = 'OFFICIAL', title = 'HARDWARE', sub = 'SEALED · WARRANTY', accent = '#38BDF8', dark = '#1D2940' } = {}) {
  const c = makeCanvas(512, 640);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 640);
  g.addColorStop(0, '#283956');
  g.addColorStop(0.55, dark);
  g.addColorStop(1, '#131D2F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 640);

  // 顶部主题彩带
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 622, 512, 18);

  // 边框
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 38, 464, 564);

  // 装饰几何棱线
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 480); ctx.lineTo(472, 320);
  ctx.moveTo(40, 510); ctx.lineTo(472, 350);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 角标徽章
  ctx.fillStyle = accent;
  ctx.fillRect(48, 66, 200, 44);
  ctx.fillStyle = '#06101D';
  ctx.font = '800 22px Consolas,monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 148, 96);

  // 标题
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 58px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.fillText(title, 48, 224);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 26px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.fillText(sub, 48, 274);

  // 底部 SN/条码示意块
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(48, 520, 178, 52);
  ctx.fillStyle = '#0B0F18';
  for (let i = 0; i < 24; i++) {
    const bw = (i % 3 === 0) ? 4 : 2;
    ctx.fillRect(58 + i * 6.5, 528, bw, 36);
  }
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Consolas,monospace';
  ctx.textAlign = 'right';
  ctx.fillText('SN · VERIFIED', 464, 554);

  return wrapTex(c, true, false);
}

/* ==================== 2. 明亮科技摄影棚 6 软箱 PMREM HDRI & 渲染管线 ==================== */
function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x24344d);
  const addPanel = (pos, rot, w, h, color, intensity) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    mesh.position.set(...pos); mesh.rotation.set(...rot);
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

export function createPbr2Studio(glCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111b2e);
  scene.fog = new THREE.FogExp2(0x111b2e, 0.011);
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 80);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshStandardMaterial({
      map: createStudioFloorTexture(), color: 0x1a2740, metalness: 0.52, roughness: 0.34, envMapIntensity: 0.95
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  floor.receiveShadow = true;
  scene.add(floor);

  const hemiLight = new THREE.HemisphereLight(0xe6f2ff, 0x3b4e6b, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.85);
  keyLight.position.set(5.2, 8.8, 5.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1536, 1536);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 28.0;
  keyLight.shadow.camera.left = -8.5;
  keyLight.shadow.camera.right = 8.5;
  keyLight.shadow.camera.top = 8.5;
  keyLight.shadow.camera.bottom = -8.5;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.015;
  scene.add(keyLight);

  const warmPinSpot = new THREE.SpotLight(0xffd08a, 18, 24, Math.PI / 3.4, 0.6, 1.3);
  warmPinSpot.position.set(-5.8, 4.8, 5.2);
  warmPinSpot.target.position.set(0, 0.4, 0);
  scene.add(warmPinSpot, warmPinSpot.target);

  const cyanRimSpot = new THREE.SpotLight(0x38bdf8, 13, 26, Math.PI / 2.8, 0.65, 1.3);
  cyanRimSpot.position.set(5.2, 4.8, -6.4);
  cyanRimSpot.target.position.set(-0.6, 0.4, 0);
  scene.add(cyanRimSpot, cyanRimSpot.target);

  const frontFill = new THREE.DirectionalLight(0xe0f2fe, 1.55);
  frontFill.position.set(-2.2, 4.2, 8.5);
  scene.add(frontFill);

  const renderTarget = new THREE.WebGLRenderTarget(W, H, {
    samples: 4,
    type: THREE.HalfFloatType
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.38, 1.95));
  composer.addPass(new OutputPass());

  return { renderer, scene, camera, composer, lights: { hemiLight, keyLight, warmPinSpot, cyanRimSpot, frontFill }, floor };
}

export function createPbr2Materials() {
  const pcbTex = createPcbTextures();
  const nickelTex = createBrushedMetalTextures('#C8D0DA', 0.10, false);
  const steelTex = createBrushedMetalTextures('#A4AEB9', 0.13, false);
  const anodizedTex = createBrushedMetalTextures('#243044', 0.06, true);
  return {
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
    chrome: new THREE.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.94, roughness: 0.20, envMapIntensity: 1.1 }),
    brushedSteel: new THREE.MeshStandardMaterial({ map: steelTex.map, metalness: 0.86, roughness: 0.28, envMapIntensity: 1.0 }),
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
    cavityBlack: new THREE.MeshStandardMaterial({ color: 0x0d131d, metalness: 0.05, roughness: 0.82 }),
    cpuSubstrate: new THREE.MeshStandardMaterial({ color: 0x15735e, metalness: 0.20, roughness: 0.38, envMapIntensity: 0.95 }),
    lgaGold: new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.94, roughness: 0.22, envMapIntensity: 1.65 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc97732, metalness: 0.94, roughness: 0.24, envMapIntensity: 1.3 }),
    smdTan: new THREE.MeshStandardMaterial({ color: 0xc29252, metalness: 0.45, roughness: 0.35 }),
    glowGold: new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 2.3, metalness: 0.4, roughness: 0.2 }),
    glowCyan: new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 2.1, roughness: 0.2 }),
    glowEmerald: new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 2.1, roughness: 0.2 }),
    glowRed: new THREE.MeshStandardMaterial({ color: 0xfda4af, emissive: 0xef4444, emissiveIntensity: 2.2, roughness: 0.2 }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: 0x0e1726, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.05, depthWrite: false
    })
  };
}

/* ==================== 3. 可复用写实 3D PC 硬件工厂 (HW3D) ==================== */
function makeRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeZoneOutline(w, d, colorHex) {
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.26, d)),
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.0 })
  );
  return line;
}

export const HW3D = {
  // A) 完整 ATX 主板（含可选原装纸盒、LGA 针脚插槽、4× DDR5 槽、M.2 槽、PCIe×16 金属槽、4 区发光框）
  buildFullMotherboard(mats, boxTex) {
    const root = new THREE.Group();

    const boxSideMat = new THREE.MeshStandardMaterial({ map: boxTex.side, roughness: 0.78, metalness: 0.04 });
    const boxTopMat = new THREE.MeshStandardMaterial({ map: boxTex.top, roughness: 0.80, metalness: 0.03 });
    const boxPlainMat = new THREE.MeshStandardMaterial({ color: 0x222f44, roughness: 0.82, metalness: 0.04 });
    const moboBox = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.44, 6.6),
      [boxSideMat, boxSideMat, boxTopMat, boxPlainMat, boxSideMat, boxSideMat]
    );
    moboBox.position.set(0, -0.34, 0);
    moboBox.receiveShadow = true; moboBox.castShadow = true;
    moboBox.visible = false;
    root.add(moboBox);

    const pcb = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.12, 5.8, 3, 0.03), mats.pcb);
    pcb.position.y = -0.06;
    pcb.receiveShadow = true; pcb.castShadow = true;
    root.add(pcb);

    // 左侧 & 顶部 VRM 装甲
    const vrmL = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.44, 2.55, 3, 0.035), mats.anodizedDark);
    vrmL.position.set(-1.82, 0.22, -1.25); vrmL.castShadow = true; root.add(vrmL);
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.10, 0.11, 2, 0.015), mats.anodizedGunmetal);
      f.position.set(-1.80, 0.46, -2.2 + i * 0.36); root.add(f);
    }
    const vrmT = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.38, 0.56, 3, 0.03), mats.anodizedDark);
    vrmT.position.set(-0.35, 0.19, -2.35); vrmT.castShadow = true; root.add(vrmT);

    // 8-Pin EPS & 24-Pin ATX 供电座
    const eps = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.30, 2, 0.02), mats.darkPlastic);
    eps.position.set(1.15, 0.12, -2.42); root.add(eps);
    const atx24 = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.26, 1.38, 2, 0.02), mats.darkPlastic);
    atx24.position.set(2.08, 0.13, -0.78); root.add(atx24);

    // LGA 插槽 + 精简版真 3D 金针阵列（InstancedMesh）
    const sock = new THREE.Group();
    sock.position.set(-0.35, 0.0, -1.05);
    const frame = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.11, 1.54, 2, 0.02), mats.stainless);
    frame.position.y = 0.055; frame.castShadow = true; sock.add(frame);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 1.12), mats.cavityBlack);
    bed.position.y = 0.092; sock.add(bed);
    const pGeo = new THREE.BoxGeometry(0.022, 0.035, 0.015);
    const pins = new THREE.InstancedMesh(pGeo, mats.lgaGold, 16 * 18);
    const d = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < 18; r++) {
      for (let c = 0; c < 16; c++) {
        d.position.set(-0.42 + (c / 15) * 0.84, 0.122, -0.49 + (r / 17) * 0.98);
        d.rotation.set(r < 9 ? 0.3 : -0.3, 0, 0.1);
        d.updateMatrix();
        pins.setMatrixAt(idx++, d.matrix);
      }
    }
    sock.add(pins);
    const sTri = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.04, 3), mats.glowGold);
    sTri.rotation.x = Math.PI; sTri.position.set(-0.56, 0.125, 0.62); sock.add(sTri);
    root.add(sock);

    // 4× DDR5 内存插槽（带 A2/B2 独立高亮条）
    const slotHighlights = [];
    for (let i = 0; i < 4; i++) {
      const sx = 0.86 + i * 0.25;
      const slot = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.22, 2.55, 2, 0.012), mats.darkPlastic);
      slot.position.set(sx, 0.11, -0.88); slot.castShadow = true; root.add(slot);
      const hi = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.04, 2.60),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      hi.position.set(sx, 0.24, -0.88);
      root.add(hi);
      slotHighlights.push(hi);
    }

    // M.2 2280 NVMe 固态槽位（CPU 正下方）
    const m2Slot = new THREE.Group();
    m2Slot.position.set(-0.22, 0.0, 0.34);
    const m2Conn = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.12, 0.56, 2, 0.01), mats.darkPlastic);
    m2Conn.position.set(0.86, 0.06, 0); m2Slot.add(m2Conn);
    const m2Pad = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.03, 0.54, 2, 0.008), mats.anodizedGunmetal);
    m2Pad.position.set(0, 0.02, 0); m2Slot.add(m2Pad);
    root.add(m2Slot);

    // 金属加固 PCIe 5.0 ×16 显卡主插槽 + 副槽
    const pcie16 = new THREE.Group();
    pcie16.position.set(-0.35, 0.0, 1.05);
    const pRail = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.20, 0.18, 2, 0.015), mats.stainless);
    pRail.position.y = 0.10; pRail.castShadow = true; pcie16.add(pRail);
    const pSlit = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.10, 0.07), mats.cavityBlack);
    pSlit.position.y = 0.17; pcie16.add(pSlit);
    const pLatch = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.26, 0.26, 2, 0.015), mats.anodizedGunmetal);
    pLatch.position.set(1.28, 0.13, 0); pcie16.add(pLatch);
    root.add(pcie16);

    const pcieSub = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.14, 0.15, 2, 0.01), mats.darkPlastic);
    pcieSub.position.set(-0.48, 0.07, 1.88); root.add(pcieSub);

    // 芯片组散热装甲
    const pch = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.24, 1.48, 3, 0.03), mats.anodizedDark);
    pch.position.set(1.38, 0.12, 1.48); pch.castShadow = true; root.add(pch);
    const pchBar = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.04, 0.10, 2, 0.01), mats.glowCyan);
    pchBar.position.set(1.38, 0.25, 1.12); root.add(pchBar);

    // 4 区发光指示框（EP01 Scene 02）
    const zones = {
      cpu: makeZoneOutline(1.56, 1.72, 0xfbbf24),
      ram: makeZoneOutline(1.08, 2.75, 0x38bdf8),
      m2: makeZoneOutline(2.05, 0.72, 0x34d399),
      pcie: makeZoneOutline(2.75, 0.44, 0xa78bfa)
    };
    zones.cpu.position.set(-0.35, 0.16, -1.05);
    zones.ram.position.set(1.24, 0.18, -0.88);
    zones.m2.position.set(-0.22, 0.12, 0.34);
    zones.pcie.position.set(-0.35, 0.16, 1.05);
    root.add(zones.cpu, zones.ram, zones.m2, zones.pcie);

    return { root, moboBox, slotHighlights, zones, sockPos: new THREE.Vector3(-0.35, 0.12, -1.05), ramPos: new THREE.Vector3(1.11, 0.20, -0.88), m2Pos: new THREE.Vector3(-0.22, 0.09, 0.34), pciePos: new THREE.Vector3(-0.35, 0.20, 1.05) };
  },

  // B) 阶梯镀镍 CPU 处理器
  buildCpu(mats) {
    const g = new THREE.Group();
    const sub = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.052, 1.22, 2, 0.014), mats.cpuSubstrate);
    sub.castShadow = true; g.add(sub);
    const pads = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.014, 1.10), mats.lgaGold);
    pads.position.y = -0.028; g.add(pads);
    const ihsF = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.05, 1.04, 3, 0.018), mats.brushedNickel);
    ihsF.position.y = 0.045; ihsF.castShadow = true; g.add(ihsF);
    const ihsT = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.08, 0.90, 3, 0.024), mats.brushedNickel);
    ihsT.position.y = 0.095; ihsT.castShadow = true; g.add(ihsT);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.03, 3), mats.glowGold);
    tri.position.set(-0.46, 0.036, 0.52); g.add(tri);
    return g;
  },

  // C) CNC 铝合金 DDR5 RGB 内存条
  buildRamStick(mats, { hue = 0.54 } = {}) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.72, 0.12, 3, 0.02), mats.anodizedGunmetal);
    body.position.y = 0.48; body.castShadow = true; g.add(body);
    const trim = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.09, 0.132, 2, 0.01), mats.brushedNickel);
    trim.position.y = 0.44; g.add(trim);
    const gfL = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.042), mats.lgaGold);
    gfL.position.set(-0.68, 0.08, 0);
    const gfR = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.042), mats.lgaGold);
    gfR.position.set(0.60, 0.08, 0);
    g.add(gfL, gfR);
    const rgbMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(hue, 0.85, 0.58), emissive: new THREE.Color().setHSL(hue, 0.92, 0.46), emissiveIntensity: 1.45, roughness: 0.22 });
    const rgbBar = new THREE.Mesh(new RoundedBoxGeometry(2.48, 0.11, 0.105, 2, 0.02), rgbMat);
    rgbBar.position.y = 0.88; g.add(rgbBar);
    g.userData.rgbMat = rgbMat;
    return g;
  },

  // D) M.2 2280 NVMe 固态硬盘
  buildNvmeSsd(mats, nvmeTex) {
    const g = new THREE.Group();
    const pcb = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.045, 0.56, 2, 0.01), mats.pcb);
    pcb.castShadow = true; g.add(pcb);
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.46),
      new THREE.MeshStandardMaterial({ map: nvmeTex, roughness: 0.36, metalness: 0.42 })
    );
    lbl.rotation.x = -Math.PI / 2; lbl.position.set(-0.06, 0.025, 0); g.add(lbl);
    const ctrl = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.032, 0.28, 2, 0.006), mats.brushedNickel);
    ctrl.position.set(0.48, 0.032, 0); g.add(ctrl);
    const gfA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.10), mats.lgaGold); gfA.position.set(0.96, 0, -0.18);
    const gfB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.32), mats.lgaGold); gfB.position.set(0.96, 0, 0.08);
    g.add(gfA, gfB);
    return g;
  },

  // E) 旗舰三风扇独立显卡
  buildGpuTripleFan(mats) {
    const g = new THREE.Group();
    const shroud = new THREE.Mesh(new RoundedBoxGeometry(4.1, 0.72, 1.56, 3, 0.06), mats.anodizedGunmetal);
    shroud.castShadow = true; shroud.receiveShadow = true; g.add(shroud);
    const backplate = new THREE.Mesh(new RoundedBoxGeometry(4.06, 0.08, 1.52, 2, 0.02), mats.brushedSteel);
    backplate.position.y = 0.38; g.add(backplate);
    const bar = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.06, 0.08, 2, 0.015), mats.glowCyan);
    bar.position.set(0.55, 0.20, 0.79); g.add(bar);
    // 12V-2x6 供电口
    const pwrPort = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.18, 0.22, 2, 0.02), mats.darkPlastic);
    pwrPort.position.set(0.92, 0.16, 0.76); g.add(pwrPort);
    // 金属 I/O 挡板
    const io = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.88, 1.62, 2, 0.01), mats.stainless);
    io.position.set(-2.08, 0.0, 0); g.add(io);
    // PCIe ×16 金手指
    const gf = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 0.05), mats.lgaGold);
    gf.position.set(-0.92, -0.40, -0.42); g.add(gf);
    // 3 把可旋转轴流风扇（位于正面 +Z / 或下方）
    const fans = [];
    for (let i = -1; i <= 1; i++) {
      const fanG = new THREE.Group();
      fanG.position.set(i * 1.24, -0.37, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.04, 10, 28), mats.darkMetal);
      ring.rotation.x = Math.PI / 2; fanG.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20), mats.brushedNickel);
      fanG.add(hub);
      for (let b = 0; b < 7; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.34), mats.darkPlastic);
        const ang = (b / 7) * Math.PI * 2;
        blade.position.set(Math.sin(ang) * 0.28, 0, Math.cos(ang) * 0.28);
        blade.rotation.y = ang + 0.45;
        fanG.add(blade);
      }
      g.add(fanG);
      fans.push(fanG);
    }
    g.userData.fans = fans;
    return g;
  },

  // F) 塔式风冷散热器（铜热管 + 铝鳍片 + 可撕离透明保护膜！）
  buildTowerCooler(mats) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.14, 0.95, 2, 0.02), mats.copper);
    base.position.y = 0.07; g.add(base);
    // 可撕离保护膜（EP01 铁律②演示）
    const peelMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75,
      transparent: true, opacity: 0.78, roughness: 0.15
    });
    const peelFilm = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.022, 0.92, 2, 0.008), peelMat);
    peelFilm.position.set(0, -0.012, 0);
    g.add(peelFilm);

    for (let x = -1.5; x <= 1.5; x++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.92, 12), mats.copper);
      pipe.position.set(x * 0.18, 1.06, -0.22); g.add(pipe);
      const pipe2 = pipe.clone(); pipe2.position.z = 0.22; g.add(pipe2);
    }
    for (let i = 0; i < 11; i++) {
      const fin = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.032, 1.08, 2, 0.006), mats.brushedNickel);
      fin.position.set(0, 0.56 + i * 0.125, 0); fin.castShadow = true; g.add(fin);
    }
    const topCap = new THREE.Mesh(new RoundedBoxGeometry(1.20, 0.08, 1.10, 3, 0.02), mats.anodizedDark);
    topCap.position.set(0, 1.98, 0); g.add(topCap);

    // 前置 PWM 风扇
    const fan = new THREE.Group();
    fan.position.set(-0.68, 1.24, 0);
    fan.rotation.z = Math.PI / 2;
    const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 28), mats.darkPlastic);
    fRing.rotation.x = Math.PI / 2; fan.add(fRing);
    const fHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 18), mats.brushedSteel);
    fan.add(fHub);
    for (let b = 0; b < 7; b++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.36), mats.anodizedGunmetal);
      const a = (b / 7) * Math.PI * 2;
      bl.position.set(Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32);
      bl.rotation.y = a + 0.48;
      fan.add(bl);
    }
    g.add(fan);
    g.userData.fan = fan;
    g.userData.peelFilm = peelFilm;
    return g;
  },

  // G) 850W ATX 3.1 金牌全模组电源
  buildModularPsu(mats, psuTex) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(2.05, 1.25, 1.92, 3, 0.05), mats.anodizedDark);
    body.position.y = 0.625; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.88), new THREE.MeshStandardMaterial({ map: psuTex, roughness: 0.45 }));
    lbl.position.set(0, 0.625, 0.965); g.add(lbl);
    // 顶部金属风扇格栅
    for (let i = -4; i <= 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.03, 0.045), mats.darkMetal);
      bar.position.set(0, 1.26, i * 0.16); g.add(bar);
    }
    // 模组接口面板（右侧）
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const sock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.26), mats.cavityBlack);
        sock.position.set(1.03, 0.42 + r * 0.38, -0.52 + c * 0.34);
        g.add(sock);
      }
    }
    // 后置 I/O 总开关（红标）
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.18), mats.glowRed);
    sw.position.set(-1.03, 0.78, 0.45); g.add(sw);
    return g;
  },

  // H) 侧透中塔风道机箱 + 动态冷进热出气流箭头
  buildMidTowerCase(mats) {
    const g = new THREE.Group();
    const w = 3.2, h = 4.1, d = 1.9;
    // 镂空金属骨架（12 根棱梁 + 底板 + 电源仓 + 透明侧板）
    const bottom = new THREE.Mesh(new RoundedBoxGeometry(w, 0.14, d, 2, 0.02), mats.anodizedDark);
    bottom.position.y = 0.07; g.add(bottom);
    const top = bottom.clone(); top.position.y = h - 0.07; g.add(top);
    const backWall = new THREE.Mesh(new RoundedBoxGeometry(0.12, h, d, 2, 0.02), mats.anodizedDark);
    backWall.position.set(-w / 2 + 0.06, h / 2, 0); g.add(backWall);
    const moboTray = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, h - 0.2, 0.08), mats.darkMetal);
    moboTray.position.set(0, h / 2, -d / 2 + 0.08); g.add(moboTray);
    const psuShroud = new THREE.Mesh(new RoundedBoxGeometry(w - 0.18, 0.85, d - 0.18, 2, 0.02), mats.anodizedGunmetal);
    psuShroud.position.set(0, 0.56, 0); g.add(psuShroud);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.18, h - 0.24), mats.glassDark);
    glass.position.set(0, h / 2, d / 2 - 0.02); g.add(glass);

    // 4 根前柱边框
    for (const y of [0.1, h - 0.1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, d), mats.anodizedGunmetal);
      bar.position.set(w / 2 - 0.05, y, 0); g.add(bar);
    }
    const postF = new THREE.Mesh(new THREE.BoxGeometry(0.10, h, 0.10), mats.anodizedGunmetal);
    postF.position.set(w / 2 - 0.05, h / 2, d / 2 - 0.05);
    const postB = postF.clone(); postB.position.z = -d / 2 + 0.05;
    g.add(postF, postB);

    // 前置 3 把青色进风风扇 + 后置 1 把橙色排风风扇 + 顶部 2 把排风风扇
    const fans = [];
    const addCaseFan = (px, py, pz, ry, rz, mat) => {
      const fg = new THREE.Group();
      fg.position.set(px, py, pz); fg.rotation.set(0, ry, rz);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 8, 24), mat);
      fg.add(r);
      for (let b = 0; b < 5; b++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 0.025), mats.darkMetal);
        const a = (b / 5) * Math.PI * 2;
        bl.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0); bl.rotation.z = a + 0.4;
        fg.add(bl);
      }
      g.add(fg); fans.push(fg);
    };
    addCaseFan(w / 2 - 0.12, 1.35, 0, Math.PI / 2, 0, mats.glowCyan);
    addCaseFan(w / 2 - 0.12, 2.25, 0, Math.PI / 2, 0, mats.glowCyan);
    addCaseFan(w / 2 - 0.12, 3.15, 0, Math.PI / 2, 0, mats.glowCyan);
    addCaseFan(-w / 2 + 0.16, 2.95, 0, Math.PI / 2, 0, mats.glowGold);
    addCaseFan(-0.55, h - 0.18, 0, 0, Math.PI / 2, mats.glowGold);
    addCaseFan(0.45, h - 0.18, 0, 0, Math.PI / 2, mats.glowGold);

    // 动态风道粒子箭头组
    const airflow = [];
    const arrowGeo = new THREE.ConeGeometry(0.11, 0.30, 10);
    arrowGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(arrowGeo, i < 3 ? mats.glowCyan : mats.glowGold);
      g.add(m); airflow.push(m);
    }
    g.userData.fans = fans;
    g.userData.airflow = airflow;
    return g;
  },

  // I) 装机极简工具套件（PH2 磁吸螺丝刀、PH1 小螺丝刀、硅脂针管、扎带、Win11 金属 U 盘）
  buildToolsKit(mats) {
    const g = new THREE.Group();
    const makeDriver = (len, rad, gripHex, x, z) => {
      const d = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.92, len * 0.45, 20), new THREE.MeshStandardMaterial({ color: gripHex, roughness: 0.45, metalness: 0.15 }));
      handle.rotation.z = Math.PI / 2; handle.position.x = -len * 0.25; handle.castShadow = true; d.add(handle);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.22, rad * 0.22, len * 0.62, 16), mats.chrome);
      shaft.rotation.z = Math.PI / 2; shaft.position.x = len * 0.26; shaft.castShadow = true; d.add(shaft);
      d.position.set(x, rad + 0.02, z);
      return d;
    };
    g.add(makeDriver(2.6, 0.16, 0x0284c7, -0.4, -0.65)); // PH2
    g.add(makeDriver(2.0, 0.11, 0xf59e0b, -0.6, 0.0));   // PH1
    // 硅脂针管
    const paste = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 16), mats.brushedNickel);
    paste.rotation.z = Math.PI / 2; paste.position.set(-0.3, 0.12, 0.58); paste.castShadow = true; g.add(paste);
    // 扎带圈
    for (let i = 0; i < 3; i++) {
      const zt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 28), mats.darkPlastic);
      zt.rotation.x = Math.PI / 2; zt.position.set(1.25 + i * 0.14, 0.04, 0.35); g.add(zt);
    }
    // 16GB+ Win11 金属 U 盘
    const usb = new THREE.Group();
    const uBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.14, 0.34, 2, 0.025), mats.brushedNickel);
    uBody.castShadow = true; usb.add(uBody);
    const uPlug = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.09, 0.24, 2, 0.01), mats.chrome);
    uPlug.position.x = 0.58; usb.add(uPlug);
    const uLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.10), mats.glowCyan);
    uLed.position.set(-0.28, 0.08, 0); usb.add(uLed);
    usb.position.set(1.55, 0.08, -0.05);
    g.add(usb);
    return g;
  },

  // J) CPU 4+4Pin vs PCIe 6+2Pin 防呆线头对比模型（EP01 铁律③）
  buildKeyedCablePair(mats) {
    const g = new THREE.Group();
    const makePlug = (labelHex, xPos, isCpu) => {
      const p = new THREE.Group();
      const head = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.72, 1.05, 3, 0.04), mats.anodizedGunmetal);
      head.castShadow = true; p.add(head);
      const facePlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.66, 0.04), mats.darkMetal);
      facePlate.position.z = 0.51; p.add(facePlate);
      const stripe = new THREE.Mesh(new RoundedBoxGeometry(1.20, 0.12, 0.28, 2, 0.015), new THREE.MeshStandardMaterial({ color: labelHex, emissive: labelHex, emissiveIntensity: 1.4 }));
      stripe.position.set(0, 0.37, 0.05); p.add(stripe);
      const rimMat = new THREE.MeshBasicMaterial({ color: labelHex, transparent: true, opacity: 0.7 });
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const isSquare = isCpu ? ((r + c) % 2 === 0) : ((c === 0 && r === 0) || (c === 3 && r === 1));
          const hole = new THREE.Mesh(
            isSquare ? new THREE.BoxGeometry(0.18, 0.18, 0.12) : new THREE.CylinderGeometry(0.105, 0.105, 0.12, 6),
            mats.cavityBlack
          );
          if (!isSquare) hole.rotation.x = Math.PI / 2;
          hole.position.set(-0.36 + c * 0.24, -0.14 + r * 0.28, 0.515);
          p.add(hole);
          const rim = new THREE.Mesh(
            isSquare ? new THREE.BoxGeometry(0.21, 0.21, 0.02) : new THREE.CylinderGeometry(0.125, 0.125, 0.02, 6),
            rimMat
          );
          if (!isSquare) rim.rotation.x = Math.PI / 2;
          rim.position.set(-0.36 + c * 0.24, -0.14 + r * 0.28, 0.535);
          p.add(rim);
          // 黑色内孔前盖突出形成清晰高对比度键槽环！
          const inner = new THREE.Mesh(
            isSquare ? new THREE.BoxGeometry(0.155, 0.155, 0.025) : new THREE.CylinderGeometry(0.09, 0.09, 0.025, 6),
            mats.cavityBlack
          );
          if (!isSquare) inner.rotation.x = Math.PI / 2;
          inner.position.set(-0.36 + c * 0.24, -0.14 + r * 0.28, 0.542);
          p.add(inner);
        }
      }
      // 编织线束
      for (let i = 0; i < 4; i++) {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 10), mats.darkMetal);
        wire.rotation.x = Math.PI / 2;
        wire.position.set(-0.30 + i * 0.20, 0, -1.08);
        p.add(wire);
      }
      p.position.x = xPos;
      return p;
    };
    g.add(makePlug(0xfbbf24, -1.05, true));  // CPU 4+4Pin (琥珀金)
    g.add(makePlug(0x38bdf8, 1.05, false));  // PCIe 6+2Pin (电青)
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.04), mats.glowRed);
    divider.position.set(0, 0.1, 0.45);
    g.add(divider);
    return g;
  },

  // K) 旗舰零售彩盒（EP00 渠道防坑 & 开箱验货）
  buildRetailBox(mats, { w = 1.4, h = 1.85, d = 0.52, tex, accent = 0x38bdf8 } = {}) {
    const g = new THREE.Group();
    const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.12 });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x151d2b, roughness: 0.55, metalness: 0.10 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat]);
    box.position.y = h / 2; box.castShadow = true; box.receiveShadow = true; g.add(box);
    const seal = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.42, 0.09, d + 0.03),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.5 })
    );
    seal.position.set(0, h - 0.12, 0);
    g.add(seal);
    g.userData.seal = seal;
    return g;
  }
};

/* ==================== 4. 统一广播级 2D HUD 合成器 ==================== */
export function createBroadcastHud(hudCanvas, timeline, { totalEpisodes = 11, badgeColor } = {}) {
  const ctx = hudCanvas.getContext('2d');
  const K = window.HW_KIT;
  const scenes = timeline.scenes || [];
  const cues = timeline.cues || [];
  const duration = timeline.totalDuration || 120;
  const tmpV = new THREE.Vector3();

  return function renderHud(t, camera, { card = null, callouts = [], sceneIndex = 0 } = {}) {
    ctx.clearRect(0, 0, W, H);
    const sc = scenes[sceneIndex] || scenes[0];
    const localP = inv(sc.start, sc.end, t);

    // 1) 顶部 76px 统一章节进度条
    ctx.save();
    ctx.fillStyle = 'rgba(6,10,18,0.82)'; ctx.fillRect(0, 0, W, 76);
    ctx.fillStyle = 'rgba(56,189,248,0.24)'; ctx.fillRect(0, 75, W, 1.5);
    K.rrect(ctx, 36, 18, 128, 40, 8);
    ctx.fillStyle = badgeColor || K.PAL.cyan; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `800 20px ${K.FONT_MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${timeline.episodeCode} / ${totalEpisodes}`, 100, 45);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 21px ${K.FONT_CN}`;
    ctx.textAlign = 'left'; ctx.fillText('零基础装机必修课 · PBR 2.0', 180, 46);

    const x0 = 490, x1 = W - 210, gap = 10;
    const segW = (x1 - x0 - gap * (scenes.length - 1)) / Math.max(1, scenes.length);
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      const sx = x0 + i * (segW + gap);
      const done = i < sceneIndex, act = i === sceneIndex;
      ctx.fillStyle = act ? '#F8FAFC' : (done ? '#94A3B8' : '#475569');
      ctx.font = `${act ? 700 : 600} 15px ${K.FONT_CN}`;
      ctx.textAlign = 'center'; ctx.fillText(s.shortTitle, sx + segW / 2, 34);
      K.rrect(ctx, sx, 46, segW, 8, 4); ctx.fillStyle = 'rgba(148,163,184,0.16)'; ctx.fill();
      const fill = done ? 1 : (act ? inv(s.start, s.end, t) : 0);
      if (fill > 0) {
        K.rrect(ctx, sx, 46, Math.max(8, segW * fill), 8, 4);
        ctx.fillStyle = act ? K.PAL.cyanBright : 'rgba(56,189,248,0.52)'; ctx.fill();
      }
    }
    const fmt = sec => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, sec)) % 60).padStart(2, '0')}`;
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 18px ${K.FONT_MONO}`;
    ctx.textAlign = 'right'; ctx.fillText(`${fmt(t)} / ${fmt(duration)}`, W - 36, 45);
    ctx.restore();

    // 2) 左上场景标题
    ctx.save();
    ctx.globalAlpha = easeOut(inv(0, 0.04, localP));
    ctx.textAlign = 'left'; ctx.fillStyle = '#FBBF24'; ctx.font = `800 16px ${K.FONT_MONO}`;
    ctx.fillText(`SCENE ${sc.shortTitle.slice(0, 2)} · THREE.JS PBR 2.0`, 48, 118);
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#F8FAFC'; ctx.font = `900 38px ${K.FONT_CN}`;
    ctx.fillText(sc.title, 48, 162);
    ctx.restore();

    // 3) 场景切换扫描转场
    for (let i = 1; i < scenes.length; i++) {
      const dt = t - scenes[i].start;
      if (Math.abs(dt) < 0.24) {
        const u = 1 - Math.abs(dt) / 0.24;
        const sx = ((dt + 0.24) / 0.48) * (W + 240) - 120;
        const grad = ctx.createLinearGradient(sx - 100, 0, sx + 100, 0);
        grad.addColorStop(0, 'rgba(56,189,248,0)'); grad.addColorStop(0.5, `rgba(56,189,248,${0.22 * u})`); grad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = grad; ctx.fillRect(sx - 100, 76, 200, H - 76);
      }
    }

    // 4) 右侧要点玻璃卡（手工排版 l1/l2）
    if (card) {
      const x = 1408, y = 114, w = 468, lineH = 74;
      const h = 88 + card.items.length * lineH + 14;
      ctx.save();
      K.rrect(ctx, x, y, w, h, 16);
      ctx.fillStyle = 'rgba(7,12,22,0.82)'; ctx.fill();
      ctx.strokeStyle = card.accent || 'rgba(56,189,248,0.42)'; ctx.lineWidth = 1.6; ctx.stroke();
      K.rrect(ctx, x + 22, y + 18, 46, 4, 2); ctx.fillStyle = card.accent || K.PAL.cyan; ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = card.accent || K.PAL.cyan; ctx.font = `800 15px ${K.FONT_MONO}`;
      ctx.fillText(card.kicker, x + 22, y + 48);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 24px ${K.FONT_CN}`;
      ctx.fillText(card.title, x + 22, y + 80);
      card.items.forEach((it, idx) => {
        const iy = y + 108 + idx * lineH;
        K.rrect(ctx, x + 22, iy, 36, 36, 8);
        ctx.fillStyle = it.danger ? 'rgba(239,68,68,0.22)' : (it.ok ? 'rgba(16,185,129,0.22)' : 'rgba(56,189,248,0.16)');
        ctx.fill();
        ctx.strokeStyle = it.danger ? 'rgba(251,113,133,0.6)' : (it.ok ? 'rgba(52,211,153,0.6)' : 'rgba(56,189,248,0.45)');
        ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = it.danger ? '#FB7185' : (it.ok ? '#34D399' : '#38BDF8');
        ctx.font = `800 18px ${K.FONT_MONO}`; ctx.textAlign = 'center';
        ctx.fillText(it.badge || String(idx + 1), x + 40, iy + 25);
        ctx.textAlign = 'left'; ctx.fillStyle = it.danger ? '#FECDD3' : '#F1F5F9';
        ctx.font = `700 19px ${K.FONT_CN}`; ctx.fillText(it.l1, x + 72, iy + 18);
        ctx.fillStyle = '#94A3B8'; ctx.font = `500 16px ${K.FONT_CN}`; ctx.fillText(it.l2, x + 72, iy + 43);
      });
      ctx.restore();
    }

    // 5) 3D 空间投影胶囊标签
    for (const co of callouts) {
      if (!co || (co.alpha ?? 1) <= 0.02) continue;
      tmpV.copy(co.pos).project(camera);
      if (tmpV.z > 1 || tmpV.z < -1) continue;
      const px = (tmpV.x * 0.5 + 0.5) * W, py = (-tmpV.y * 0.5 + 0.5) * H;
      ctx.save();
      ctx.globalAlpha = co.alpha ?? 1;
      ctx.font = `700 18px ${K.FONT_CN}`;
      const pw = ctx.measureText(co.label).width + 28, ph = 38;
      const cx = Math.max(48 + pw / 2, Math.min(1360 - pw / 2, px + (co.offX || 0)));
      const cy = Math.max(198 + ph / 2, Math.min(890 - ph / 2, py + (co.offY || 0)));
      ctx.strokeStyle = co.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = co.accent; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
      K.rrect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 999);
      ctx.fillStyle = 'rgba(6,11,22,0.88)'; ctx.fill();
      ctx.strokeStyle = co.accent; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(co.label, cx, cy + 1);
      ctx.restore();
    }

    // 6) 底部广播级同步高亮字幕
    const cue = cues.find(c => t >= c.start - 0.05 && t <= c.end + 0.12);
    if (cue) {
      const text = cue.subtitle || cue.ttsText;
      const keywords = cue.keywords || [];
      const alpha = Math.min(clamp01((t - (cue.start - 0.05)) / 0.14), clamp01(((cue.end + 0.12) - t) / 0.16));
      if (alpha > 0.01) {
        let tokens = [{ str: text, hi: false, danger: false }];
        for (const kw of keywords) {
          if (!kw) continue;
          const isDanger = typeof kw === 'object' ? Boolean(kw.danger) : false;
          const word = typeof kw === 'object' ? kw.word : kw;
          const next = [];
          for (const tk of tokens) {
            if (tk.hi || !tk.str.includes(word)) next.push(tk);
            else {
              const parts = tk.str.split(word);
              parts.forEach((p, i) => {
                if (p) next.push({ str: p, hi: false, danger: false });
                if (i < parts.length - 1) next.push({ str: word, hi: true, danger: isDanger });
              });
            }
          }
          tokens = next;
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `700 32px ${K.FONT_CN}`;
        const lines = [];
        if (ctx.measureText(text).width <= 1520) lines.push(tokens);
        else {
          const mid = Math.floor(text.length * 0.5);
          let splitAt = -1;
          for (let off = 0; off < 12 && splitAt < 0; off++) {
            for (const d of [off, -off]) {
              const idx = mid + d;
              if (idx > 6 && idx < text.length - 6 && '，。、；：！？ '.includes(text[idx])) { splitAt = idx + 1; break; }
            }
          }
          if (splitAt < 0) splitAt = mid;
          const l1 = [], l2 = []; let cur = 0;
          for (const tk of tokens) {
            const end = cur + tk.str.length;
            if (end <= splitAt) l1.push(tk);
            else if (cur >= splitAt) l2.push(tk);
            else { const cut = splitAt - cur; l1.push({ ...tk, str: tk.str.slice(0, cut) }); l2.push({ ...tk, str: tk.str.slice(cut) }); }
            cur = end;
          }
          lines.push(l1, l2);
        }
        const lineH = 44;
        const widths = lines.map(ln => ln.reduce((a, tk) => a + ctx.measureText(tk.str).width, 0));
        const boxW = Math.min(1640, Math.max(...widths) + 64);
        const boxH = lines.length * lineH + 24;
        const boxX = (W - boxW) / 2, boxY = H - boxH - 26;
        K.rrect(ctx, boxX, boxY, boxW, boxH, 14);
        ctx.fillStyle = 'rgba(6,10,18,0.86)'; ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.24)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        lines.forEach((ln, li) => {
          let cx = (W - widths[li]) / 2;
          const cy = boxY + 14 + li * lineH + lineH / 2;
          for (const tk of ln) {
            ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,8,15,0.9)'; ctx.strokeText(tk.str, cx, cy);
            ctx.fillStyle = tk.hi ? (tk.danger ? '#FB7185' : '#FACC15') : '#F8FAFC';
            ctx.fillText(tk.str, cx, cy);
            cx += ctx.measureText(tk.str).width;
          }
        });
        ctx.restore();
      }
    }
  };
}
