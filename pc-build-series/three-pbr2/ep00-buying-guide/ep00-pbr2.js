/* =========================================================================
   three-pbr2/ep00-buying-guide/ep00-pbr2.js —— EP00《装机物料采购指南》Three.js PBR 2.0
   - 全 7 场动态读取 window.EPISODE_TIMELINE（真实百炼配音时长零硬编码！）
   - 7 大独立摄影棚 3D 舞台：
       01 intro:          8 大核心配件 + 旗舰彩盒扇形全景陈列
       02 budget_ratio:   4 阶发光预算比例展台（显卡 40% / U+板 28% / 内存固态 14% / 后勤 18%）
       03 platform_match: Intel/AMD LGA 主板 + CPU + DDR5 + M.2 兼容激光矩阵
       04 power_size:     中塔机箱 + 显卡/散热器 3D 限长限高激光标尺 + ATX 3.1 金牌电源
       05 channel_tips:   官方自营正品封印彩盒 vs 红色警戒「矿卡/虚标/翻新」黑名单
       06 tools_checklist:PH2/PH1 磁吸螺丝刀、硅脂、扎带与 Win11 16GB+ 金属 U 盘特写
       07 inspect_outro:  8 大彩盒防伪扫描验货 + 下集 EP01 全景预告
   ========================================================================= */
import * as THREE from 'three';
import {
  clamp01, inv, easeInOut, easeOut, lerp, smooth, pulse01,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures, createNvmeLabelTexture, createPsuLabelTexture, createRetailBoxTexture,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP00 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const scAt = id => SCENES.find(s => s.id === id) || SCENES[0];
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#F59E0B' });

const boxTex = createMoboBoxTextures();
const nvmeTex = createNvmeLabelTexture();
const psuTex = createPsuLabelTexture();

// ---------- Scene 01: 采购总览 8 大件扇形阵 ----------
const gIntro = new THREE.Group();
const iMobo = HW3D.buildFullMotherboard(mats, boxTex); iMobo.root.scale.setScalar(0.55); iMobo.root.position.set(-1.3, 1.35, -1.6); iMobo.root.rotation.x = 1.05; gIntro.add(iMobo.root);
const iGpu = HW3D.buildGpuTripleFan(mats); iGpu.scale.setScalar(0.68); iGpu.position.set(1.2, 0.95, 0.8); iGpu.rotation.set(0.32, -0.45, 0); gIntro.add(iGpu);
const iCpu = HW3D.buildCpu(mats); iCpu.scale.setScalar(0.95); iCpu.position.set(-0.2, 1.55, 0.3); gIntro.add(iCpu);
const iRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); iRam1.scale.setScalar(0.75); iRam1.position.set(1.35, 1.2, -1.1); iRam1.rotation.y = -0.5; gIntro.add(iRam1);
const iRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); iRam2.scale.setScalar(0.75); iRam2.position.set(1.65, 1.2, -0.65); iRam2.rotation.y = -0.5; gIntro.add(iRam2);
const iSsd = HW3D.buildNvmeSsd(mats, nvmeTex); iSsd.scale.setScalar(0.92); iSsd.position.set(-0.8, 0.45, 1.7); iSsd.rotation.set(0.25, 0.35, 0); gIntro.add(iSsd);
const iCooler = HW3D.buildTowerCooler(mats); iCooler.scale.setScalar(0.78); iCooler.position.set(-2.9, 0.0, 0.25); iCooler.rotation.y = 0.55; gIntro.add(iCooler);
const iPsu = HW3D.buildModularPsu(mats, psuTex); iPsu.scale.setScalar(0.72); iPsu.position.set(0.4, 0.0, -0.55); iPsu.rotation.y = -0.25; gIntro.add(iPsu);
const iCase = HW3D.buildMidTowerCase(mats); iCase.scale.setScalar(0.72); iCase.position.set(-3.3, 0.0, -1.9); iCase.rotation.y = 0.55; gIntro.add(iCase);
scene.add(gIntro);

// ---------- Scene 02: 预算分配 4 阶发光比例展台 ----------
const gBudget = new THREE.Group();
const addPedestal = (x, h, colorHex, labelObj, yOff = 0.35) => {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, h, 1.52),
    new THREE.MeshStandardMaterial({ color: 0x101827, roughness: 0.38, metalness: 0.72 })
  );
  base.position.y = h / 2 - 0.16; base.castShadow = true; base.receiveShadow = true; grp.add(base);
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.06, 1.56),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.7 })
  );
  rim.position.y = h - 0.16; grp.add(rim);
  labelObj.position.set(0, h - 0.12 + yOff, 0);
  grp.add(labelObj);
  grp.position.x = x;
  return grp;
};
const bGpu = HW3D.buildGpuTripleFan(mats); bGpu.scale.setScalar(0.46); bGpu.rotation.set(0.28, 0.25, 0);
const bCpu = HW3D.buildCpu(mats); bCpu.scale.setScalar(0.95);
const bRam = HW3D.buildRamStick(mats, { hue: 0.54 }); bRam.scale.setScalar(0.56);
const bPsu = HW3D.buildModularPsu(mats, psuTex); bPsu.scale.setScalar(0.56);
const ped1 = addPedestal(-2.65, 2.35, 0x38bdf8, bGpu, 0.20);   // GPU 40%
const ped2 = addPedestal(-0.88, 1.65, 0xfbbf24, bCpu, 0.18);   // CPU+Mobo 28%
const ped3 = addPedestal(0.88, 0.92, 0x34d399, bRam, 0.05);    // RAM+SSD 14%
const ped4 = addPedestal(2.65, 1.18, 0xa78bfa, bPsu, 0.0);     // PSU+Case+Cooler 18%
const bSsdMini = HW3D.buildNvmeSsd(mats, nvmeTex); bSsdMini.scale.setScalar(0.62); bSsdMini.position.set(0, 0.85, 0.42); ped3.add(bSsdMini);
const psuWarnRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.96, 0.035, 10, 48),
  new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.0 })
);
psuWarnRing.rotation.x = Math.PI / 2; psuWarnRing.position.set(2.65, 1.12, 0);
gBudget.add(ped1, ped2, ped3, ped4, psuWarnRing);
scene.add(gBudget);

// ---------- Scene 03: 平台兼容激光矩阵 ----------
const gMatch = new THREE.Group();
const mBoard = HW3D.buildFullMotherboard(mats, boxTex);
mBoard.root.position.set(0, 0, 0);
gMatch.add(mBoard.root);
const mCpu = HW3D.buildCpu(mats); mCpu.position.set(-0.35, 1.2, -1.05); gMatch.add(mCpu);
const mRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); mRam1.rotation.y = Math.PI / 2; mRam1.position.set(1.11, 1.15, -0.88); gMatch.add(mRam1);
const mRam2 = HW3D.buildRamStick(mats, { hue: 0.54 }); mRam2.rotation.y = Math.PI / 2; mRam2.position.set(1.61, 1.15, -0.88); gMatch.add(mRam2);
const mSsd = HW3D.buildNvmeSsd(mats, nvmeTex); mSsd.position.set(-0.22, 0.95, 0.34); gMatch.add(mSsd);
const mkBeam = (hex, x, z) => {
  const b = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.0, 12),
    new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  b.position.set(x, 0.65, z);
  return b;
};
const beamCpu = mkBeam(0xfbbf24, -0.35, -1.05);
const beamRam = mkBeam(0x38bdf8, 1.36, -0.88);
const beamM2 = mkBeam(0x34d399, -0.22, 0.34);
gMatch.add(beamCpu, beamRam, beamM2);
scene.add(gMatch);

// ---------- Scene 04: 机箱限高限长 + 电源公式 ----------
const gSize = new THREE.Group();
const sCase = HW3D.buildMidTowerCase(mats); sCase.position.set(-1.35, -0.16, 0); gSize.add(sCase);
const sGpu = HW3D.buildGpuTripleFan(mats); sGpu.scale.setScalar(0.62); sGpu.position.set(-1.35, 1.48, 0); gSize.add(sGpu);
const sCooler = HW3D.buildTowerCooler(mats); sCooler.scale.setScalar(0.72); sCooler.position.set(-1.7, 2.02, -0.15); gSize.add(sCooler);
const sPsu = HW3D.buildModularPsu(mats, psuTex); sPsu.scale.setScalar(0.95); sPsu.position.set(2.05, -0.16, 0.35); sPsu.rotation.y = -0.38; gSize.add(sPsu);
// 3D 尺寸标尺激光条（限长青线 + 限高金线）
const lenRuler = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.045, 0.045), mats.glowCyan);
lenRuler.position.set(-1.35, 1.05, 1.15);
const hRuler = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.65, 0.045), mats.glowGold);
hRuler.position.set(-0.08, 2.75, 1.15);
gSize.add(lenRuler, hRuler);
scene.add(gSize);

// ---------- Scene 05: 官方正品彩盒 vs 红色黑名单 ----------
const gChan = new THREE.Group();
const officialConfigs = [
  { badge: 'OFFICIAL', title: 'MOTHERBOARD', sub: '京东自营 · 3 年个人送保', accent: '#38BDF8', x: -2.9, hex: 0x34d399 },
  { badge: 'FLAGSHIP', title: 'RTX GPU', sub: '原封防伪 · 拒绝矿卡', accent: '#10B981', x: -1.15, hex: 0x34d399 },
  { badge: 'ATX 3.1', title: 'GOLD PSU', sub: '10 年质保 · 安心供电', accent: '#FBBF24', x: 0.6, hex: 0x34d399 }
];
const officialBoxes = officialConfigs.map(cfg => {
  const bx = HW3D.buildRetailBox(mats, { w: 1.38, h: 1.95, d: 0.56, tex: createRetailBoxTexture(cfg), accent: cfg.hex });
  bx.position.set(cfg.x, -0.16, 0.1);
  bx.rotation.y = 0.12;
  gChan.add(bx);
  return bx;
});
const shadyBox = HW3D.buildRetailBox(mats, {
  w: 1.48, h: 1.85, d: 0.58,
  tex: createRetailBoxTexture({ badge: 'WARNING', title: '避雷黑名单', sub: '矿卡 / 虚标电源 / 翻新盘', accent: '#EF4444', dark: '#240C14' }),
  accent: 0xef4444
});
shadyBox.position.set(2.55, -0.16, 0.25);
shadyBox.rotation.y = -0.22;
const dangerFrame = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.75, 2.15, 0.85)),
  new THREE.LineBasicMaterial({ color: 0xfb7185 })
);
dangerFrame.position.set(2.55, 0.86, 0.25);
dangerFrame.rotation.y = -0.22;
gChan.add(shadyBox, dangerFrame);
scene.add(gChan);

// ---------- Scene 06: 工具耗材工作台 ----------
const gTools = new THREE.Group();
const bench = new THREE.Mesh(
  new THREE.BoxGeometry(5.6, 0.26, 3.6),
  new THREE.MeshStandardMaterial({ map: boxTex.top, roughness: 0.78 })
);
bench.position.set(0, -0.05, 0); bench.receiveShadow = true; bench.castShadow = true; gTools.add(bench);
const toolsKit = HW3D.buildToolsKit(mats);
toolsKit.scale.setScalar(1.32);
toolsKit.position.set(0, 0.08, 0);
gTools.add(toolsKit);
scene.add(gTools);

// ---------- Scene 07: 到货验货扫描 & EP01 预告 ----------
const gInspect = new THREE.Group();
const boxSpecs = [
  ['CPU', '#FBBF24'], ['MOBO', '#38BDF8'], ['RAM', '#A78BFA'], ['NVMe', '#34D399'],
  ['GPU', '#0EA5E9'], ['COOLER', '#94A3B8'], ['PSU', '#F59E0B'], ['CASE', '#64748B']
];
boxSpecs.forEach(([title, accent], i) => {
  const row = Math.floor(i / 4), col = i % 4;
  const bx = HW3D.buildRetailBox(mats, {
    w: 1.05, h: 1.45, d: 0.44,
    tex: createRetailBoxTexture({ badge: 'SEALED ✓', title, sub: '录屏验封条 · SN 核对', accent }),
    accent: 0x34d399
  });
  bx.position.set(-1.95 + col * 1.32, -0.16, -0.85 + row * 1.15);
  bx.rotation.y = (col - 1.5) * -0.08;
  gInspect.add(bx);
});
const scanBar = new THREE.Mesh(
  new THREE.BoxGeometry(5.4, 0.045, 0.08),
  new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
);
scanBar.position.set(0, 0.9, 0);
gInspect.add(scanBar);
scene.add(gInspect);

const allGroups = [gIntro, gBudget, gMatch, gSize, gChan, gTools, gInspect];

const CARDS = [
  {
    kicker: 'BUYING GUIDE · 4 PILLARS', title: '新手配单四大维度', accent: '#F59E0B',
    items: [
      { badge: '1', l1: '预算比例分配', l2: '游戏优先显卡，生产力重 CPU/内存' },
      { badge: '2', l1: '平台严格兼容', l2: '接口/内存代数/限高限长一次核对' },
      { badge: '3', l1: '官方靠谱渠道', l2: '拒绝矿卡、虚标电源、翻新固态' },
      { badge: '4', l1: '工具与录屏验货', l2: '带磁螺丝刀 + 16GB U 盘 + 开箱视频' }
    ]
  },
  {
    kicker: 'BUDGET · RATIO RULE', title: '预算黄金分配比例', accent: '#38BDF8',
    items: [
      { badge: '40%', l1: '独立显卡（游戏主力）', l2: '占比 35%–45%，决定帧率上限' },
      { badge: '28%', l1: 'CPU + 主板套装', l2: '占比 25%–30%，供电稳才能跑满' },
      { badge: '14%', l1: 'DDR5 内存 + M.2 固态', l2: '主流 32GB 双通道 + 1~2TB PCIe 4.0' },
      { badge: '!', danger: true, l1: '电源/主板绝不买杂牌', l2: '省两百块可能毁掉整机核心硬件' }
    ]
  },
  {
    kicker: 'COMPATIBILITY · MATCH', title: '核心平台防买错清单', accent: '#FACC15',
    items: [
      { badge: '1', l1: 'CPU 与主板接口对应', l2: 'LGA1700/1851 ↔ B760/Z890 · AM5 ↔ B650+' },
      { badge: '!', danger: true, l1: 'DDR5 / DDR4 防呆不同', l2: '物理缺口完全不同，看准主板规格' },
      { badge: '3', l1: 'M.2 NVMe 协议优先', l2: '首选 PCIe 4.0，高预算再上 PCIe 5.0' }
    ]
  },
  {
    kicker: 'CLEARANCE · WATTAGE', title: '机箱尺寸与电源公式', accent: '#34D399',
    items: [
      { badge: '1', l1: '板型支持核对', l2: 'ATX / M-ATX / ITX 需小于机箱规格' },
      { badge: '2', l1: '显卡限长 & 散热限高', l2: '查参数表避免盖不上侧板玻璃' },
      { badge: 'W', l1: '(CPU + GPU 功耗) × 1.5', l2: '优先 ATX 3.1 金牌全模组电源' }
    ]
  },
  {
    kicker: 'CHANNEL · ANTI-SCAM', title: '购买渠道与三大避雷', accent: '#FB7185',
    items: [
      { badge: '✓', ok: true, l1: '主板/显卡/电源/固态', l2: '首选官方旗舰店或自营，售后稳' },
      { badge: '2', l1: 'CPU 盒装 vs 散片', l2: '新手求三年质保直接选原封盒装' },
      { badge: '×', danger: true, l1: '避雷三大黑名单', l2: '低价二手矿卡 · 虚标电源 · 翻新盘' }
    ]
  },
  {
    kicker: 'TOOLS · ACCESSORIES', title: '下单顺手带齐 4 样小物', accent: '#38BDF8',
    items: [
      { badge: '1', l1: '带磁 PH2 十字螺丝刀', l2: '拧主板、电源、机箱绝大部分螺丝' },
      { badge: '2', l1: 'PH1 小螺丝刀 + 扎带', l2: '专攻 M.2 固态细螺丝与背部理线' },
      { badge: '3', l1: '硅脂 + 16GB+ 空 U 盘', l2: '确认散热附带硅脂，U 盘装 Win11' }
    ]
  },
  {
    kicker: 'UNBOXING · NEXT EP01', title: '到货验货与开装衔接', accent: '#34D399',
    items: [
      { badge: '✓', ok: true, l1: '一镜到底录开箱视频', l2: '维权凭证，核对封条与 SN 码一致' },
      { badge: '✓', ok: true, l1: '确认无损再撕保护膜', l2: '保留主板盒、黑盖与全部配件盒' },
      { badge: '1', l1: '下集 EP01 全新 PBR 2.0', l2: '八大核心硬件拆解与 5 条防翻车铁律' }
    ]
  }
];

function getSceneIndex(t) {
  for (let i = SCENES.length - 1; i >= 0; i--) if (t >= SCENES[i].start) return i;
  return 0;
}

function seek(rawT) {
  const t = Math.max(0, Math.min(DURATION, rawT));
  const idx = getSceneIndex(t);
  const sc = SCENES[idx];
  const lp = inv(sc.start, sc.end, t);
  allGroups.forEach((g, i) => { g.visible = (i === idx); });

  let yaw = 0, dist = 7.8, elev = 3.2, tx = -0.75, ty = 1.0, tz = 0;
  const callouts = [];
  lights.frontFill.intensity = 0.72;

  if (idx === 0) {
    yaw = lerp(-0.38, 0.32, lp); dist = 10.6; elev = 3.85; tx = 0.72; ty = 1.25;
    iGpu.userData.fans.forEach(f => { f.rotation.y = t * 2.5; });
    iCpu.position.y = 1.55 + Math.sin(t * 2.1) * 0.08;
    iSsd.position.y = 0.45 + Math.sin(t * 2.4 + 1) * 0.05;
    callouts.push(
      { pos: new THREE.Vector3(1.2, 1.35, 0.8), label: '显卡决定游戏帧率', accent: '#38BDF8', offX: -40, offY: -90 },
      { pos: new THREE.Vector3(-0.2, 1.75, 0.3), label: 'CPU + 主板核心平台', accent: '#FBBF24', offX: -120, offY: -80 }
    );
  } else if (idx === 1) {
    yaw = lerp(-0.24, 0.24, lp); dist = 10.4; elev = 3.5; tx = 1.05; ty = 1.28;
    const pWarn = smooth(cueAt('vo_04').start, cueAt('vo_04').start + 0.8, t);
    psuWarnRing.material.opacity = pWarn * (0.55 + 0.35 * Math.sin(t * 7));
    callouts.push(
      { pos: new THREE.Vector3(-2.65, 2.65, 0), label: '显卡 35%–45%', accent: '#38BDF8', offX: 0, offY: -55 },
      { pos: new THREE.Vector3(-0.88, 1.95, 0), label: 'CPU+主板 25%–30%', accent: '#FBBF24', offX: 0, offY: -45 },
      { pos: new THREE.Vector3(0.88, 1.45, 0), label: '内存+固态 ~15%', accent: '#34D399', offX: 0, offY: -45 },
      { pos: new THREE.Vector3(2.65, 1.65, 0), label: '电源绝不买杂牌!', accent: '#FB7185', offX: -25, offY: -78, alpha: pWarn }
    );
  } else if (idx === 2) {
    yaw = lerp(-0.42, 0.26, lp); dist = 7.4; elev = 3.8; tx = 0.45; ty = 0.55;
    mBoard.zones.cpu.material.opacity = pulse01(cueAt('vo_05').start - 0.1, cueAt('vo_05').start + 0.5, cueAt('vo_07').end, cueAt('vo_07').end + 0.2, t);
    mBoard.zones.ram.material.opacity = pulse01(cueAt('vo_06').start - 0.1, cueAt('vo_06').start + 0.5, cueAt('vo_07').end, cueAt('vo_07').end + 0.2, t);
    mBoard.zones.m2.material.opacity = pulse01(cueAt('vo_07').start - 0.1, cueAt('vo_07').start + 0.5, cueAt('vo_07').end, cueAt('vo_07').end + 0.2, t);
    beamCpu.material.opacity = mBoard.zones.cpu.material.opacity * 0.72;
    beamRam.material.opacity = mBoard.zones.ram.material.opacity * 0.72;
    beamM2.material.opacity = mBoard.zones.m2.material.opacity * 0.72;
    mCpu.position.y = 1.15 + Math.sin(t * 2) * 0.06;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 1.25, -1.05), label: 'LGA1700/1851 ↔ AM5', accent: '#FBBF24', offX: -120, offY: -65 },
      { pos: new THREE.Vector3(1.36, 1.55, -0.88), label: 'DDR5 ≠ DDR4 防呆口', accent: '#38BDF8', offX: -30, offY: -75, alpha: beamRam.material.opacity > 0.05 ? 1 : 0 },
      { pos: new THREE.Vector3(-0.22, 1.05, 0.34), label: 'M.2 NVMe PCIe 4.0', accent: '#34D399', offX: -115, offY: 60, alpha: beamM2.material.opacity > 0.05 ? 1 : 0 }
    );
  } else if (idx === 3) {
    yaw = lerp(-0.32, 0.28, lp); dist = 10.6; elev = 3.4; tx = 0.65; ty = 1.95;
    sCase.userData.fans.forEach(f => { f.rotation.z = t * 4.5; });
    sCase.userData.airflow.forEach((a, i) => {
      const u = ((t * 0.7 + i * 0.33) % 1);
      if (i < 3) a.position.set(lerp(1.4, -1.2, u), 1.3 + i * 0.85, 0.1);
      else a.position.set(lerp(-0.5, -1.4, u), 2.8 + (i - 3) * 0.55, 0.1);
    });
    callouts.push(
      { pos: new THREE.Vector3(-1.35, 1.05, 1.15), label: '核对显卡限长', accent: '#38BDF8', offX: -65, offY: 60 },
      { pos: new THREE.Vector3(-0.08, 3.2, 1.15), label: '核对散热器限高', accent: '#FBBF24', offX: 45, offY: -55 },
      { pos: new THREE.Vector3(2.05, 1.15, 0.35), label: 'ATX 3.1 金牌 × 1.5 余量', accent: '#34D399', offX: -95, offY: -85 }
    );
  } else if (idx === 4) {
    yaw = lerp(-0.22, 0.22, lp); dist = 10.4; elev = 2.75; tx = 1.05; ty = 1.05;
    const wPulse = 0.5 + 0.5 * Math.sin(t * 7);
    dangerFrame.material.color.setHSL(0.98, 0.9, 0.55 + wPulse * 0.15);
    callouts.push(
      { pos: new THREE.Vector3(-1.15, 2.05, 0.1), label: '官方旗舰 / 自营原封 ✓', accent: '#34D399', offX: -30, offY: -55 },
      { pos: new THREE.Vector3(2.55, 1.95, 0.25), label: '拒绝矿卡 / 虚标 / 翻新!', accent: '#FB7185', offX: -30, offY: -65 }
    );
  } else if (idx === 5) {
    yaw = lerp(-0.45, 0.38, lp); dist = 6.9; elev = 3.6; tx = 0.45; ty = 0.35;
    callouts.push(
      { pos: new THREE.Vector3(-0.6, 0.38, -0.82), label: 'PH2 磁吸大十字', accent: '#38BDF8', offX: -125, offY: -65 },
      { pos: new THREE.Vector3(-0.8, 0.30, 0.0), label: 'PH1 M.2 小螺丝刀', accent: '#FBBF24', offX: -155, offY: 20 },
      { pos: new THREE.Vector3(2.05, 0.28, -0.05), label: '16GB+ Win11 U 盘', accent: '#34D399', offX: -20, offY: -95 }
    );
  } else {
    yaw = lerp(-0.35, 0.35, lp); dist = 8.4; elev = 3.15; tx = 0.35; ty = 0.85;
    scanBar.position.z = Math.sin(t * 1.4) * 1.55;
    callouts.push(
      { pos: new THREE.Vector3(-0.6, 1.52, -0.6), label: '一镜到底录开箱 · 查封条', accent: '#34D399', offX: -55, offY: -65 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = SCENES.map(s => {
  const safeName = s.id.replace(/[^a-z0-9_]/gi, '_');
  const mid = Number(((s.start + s.end) * 0.52).toFixed(2));
  return [`${String(SCENES.indexOf(s) + 1).padStart(2, '0')}_${safeName}`, mid];
});

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
