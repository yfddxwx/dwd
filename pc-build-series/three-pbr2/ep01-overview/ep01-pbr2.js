/* =========================================================================
   three-pbr2/ep01-overview/ep01-pbr2.js —— EP01《装机全景图》Three.js PBR 2.0 重构版
   - 完整复用既有的 16 句真实百炼 CLI 配音时间轴与 master.wav（零重配音！）
   - 7 大全 3D 写实分镜：
       01 intro:         8 大核心硬件拓扑陈列
       02 motherboard:   主板四大核心区依次发光（CPU / DDR5 / M.2 / PCIe×16）
       03 core4:         算力四大件悬停总线协同动画
       04 cooling_power: 塔式风冷 + 850W 全模组电源 + 侧透机箱前进后出风道箭头
       05 tools_prep:    PH2/PH1 工具 + 主板纸盒防静电工作台
       06 five_rules:    5 条防翻车铁律独立 3D 特写（防呆口 / 撕保护膜 / CPU vs PCIe 线头 / A2B2 / 裸机点亮）
       07 outro:         EP02 LGA 插槽与金三角微距预告
   ========================================================================= */
import * as THREE from 'three';
import {
  inv, easeInOut, lerp, smooth, pulse01,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures, createNvmeLabelTexture, createPsuLabelTexture,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP01 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#38BDF8' });

const boxTex = createMoboBoxTextures();
const nvmeTex = createNvmeLabelTexture();
const psuTex = createPsuLabelTexture();

// ---------- 01 全景导览 ----------
const gIntro = new THREE.Group();
const pMobo = HW3D.buildFullMotherboard(mats, boxTex); pMobo.root.scale.setScalar(0.58); pMobo.root.position.set(-0.3, 1.35, -1.65); pMobo.root.rotation.x = 1.1; gIntro.add(pMobo.root);
const pGpu = HW3D.buildGpuTripleFan(mats); pGpu.scale.setScalar(0.68); pGpu.position.set(0.85, 0.72, 1.1); pGpu.rotation.set(0.26, -0.35, 0); gIntro.add(pGpu);
const pCpu = HW3D.buildCpu(mats); pCpu.scale.setScalar(0.95); pCpu.position.set(-0.4, 1.55, 0.45); gIntro.add(pCpu);
const pRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); pRam1.scale.setScalar(0.72); pRam1.position.set(1.55, 1.15, -0.6); pRam1.rotation.y = -0.45; gIntro.add(pRam1);
const pRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); pRam2.scale.setScalar(0.72); pRam2.position.set(1.85, 1.15, -0.18); pRam2.rotation.y = -0.45; gIntro.add(pRam2);
const pSsd = HW3D.buildNvmeSsd(mats, nvmeTex); pSsd.scale.setScalar(0.9); pSsd.position.set(-1.35, 0.55, 1.55); pSsd.rotation.set(0.22, 0.35, 0); gIntro.add(pSsd);
const pCooler = HW3D.buildTowerCooler(mats); pCooler.scale.setScalar(0.75); pCooler.position.set(-2.55, -0.12, 0.3); pCooler.rotation.y = 0.55; gIntro.add(pCooler);
const pPsu = HW3D.buildModularPsu(mats, psuTex); pPsu.scale.setScalar(0.68); pPsu.position.set(0.95, -0.12, -0.8); pPsu.rotation.y = -0.2; gIntro.add(pPsu);
const pCase = HW3D.buildMidTowerCase(mats); pCase.scale.setScalar(0.70); pCase.position.set(-3.15, -0.12, -1.75); pCase.rotation.y = 0.55; gIntro.add(pCase);
scene.add(gIntro);

// ---------- 02 & 03 & 06d/e 共用 主板与四大件 ----------
const gMobo = new THREE.Group();
const mBoard = HW3D.buildFullMotherboard(mats, boxTex);
gMobo.add(mBoard.root);
const mCpu = HW3D.buildCpu(mats); mCpu.position.copy(mBoard.sockPos).setY(1.15); gMobo.add(mCpu);
const mRamA2 = HW3D.buildRamStick(mats, { hue: 0.54 }); mRamA2.rotation.y = Math.PI / 2; mRamA2.scale.setScalar(0.96); mRamA2.position.set(1.11, 1.2, -0.88); gMobo.add(mRamA2);
const mRamB2 = HW3D.buildRamStick(mats, { hue: 0.54 }); mRamB2.rotation.y = Math.PI / 2; mRamB2.scale.setScalar(0.96); mRamB2.position.set(1.61, 1.2, -0.88); gMobo.add(mRamB2);
const mSsd = HW3D.buildNvmeSsd(mats, nvmeTex); mSsd.position.set(-0.22, 0.95, 0.34); gMobo.add(mSsd);
const mGpu = HW3D.buildGpuTripleFan(mats); mGpu.scale.setScalar(0.66); mGpu.position.set(-0.35, 1.25, 1.05); gMobo.add(mGpu);
// 裸机点亮翡翠确认光环
const benchGlow = new THREE.Mesh(
  new THREE.RingGeometry(2.65, 2.86, 64),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
benchGlow.rotation.x = -Math.PI / 2; benchGlow.position.y = 0.05;
gMobo.add(benchGlow);
// 数据总线光柱（core4 展示）
const busMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
const mkBus = (x1, z1, x2, z2) => {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.06), busMat);
  mesh.position.set((x1 + x2) / 2, 0.16, (z1 + z2) / 2);
  mesh.rotation.y = -Math.atan2(dz, dx);
  return mesh;
};
const busGroup = new THREE.Group();
busGroup.add(mkBus(-0.35, -1.05, 1.25, -0.88), mkBus(-0.35, -1.05, -0.22, 0.34), mkBus(-0.35, -1.05, -0.35, 1.05));
gMobo.add(busGroup);
scene.add(gMobo);

// ---------- 04 散热器 + 电源 + 风道机箱 ----------
const gCool = new THREE.Group();
const cCase = HW3D.buildMidTowerCase(mats); cCase.position.set(-1.35, -0.16, -0.2); gCool.add(cCase);
const cCooler = HW3D.buildTowerCooler(mats); cCooler.position.set(1.55, 0.0, -0.85); cCooler.rotation.y = -0.35; gCool.add(cCooler);
const cPsu = HW3D.buildModularPsu(mats, psuTex); cPsu.position.set(1.65, -0.16, 1.05); cPsu.rotation.y = -0.42; gCool.add(cPsu);
scene.add(gCool);

// ---------- 05 工具与防静电工作台 ----------
const gTools = new THREE.Group();
const tBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.6), new THREE.MeshStandardMaterial({ map: boxTex.top, roughness: 0.78 }));
tBox.position.y = -0.04; tBox.receiveShadow = true; tBox.castShadow = true; gTools.add(tBox);
const tKit = HW3D.buildToolsKit(mats); tKit.scale.setScalar(1.32); tKit.position.y = 0.10; gTools.add(tKit);
const esdRing = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.65, 32),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
esdRing.rotation.x = -Math.PI / 2; esdRing.position.set(-1.2, 0.14, -0.5); gTools.add(esdRing);
scene.add(gTools);

// ---------- 06b 散热器铜底保护膜撕除特写 ----------
const gPeel = new THREE.Group();
const peelCooler = HW3D.buildTowerCooler(mats);
peelCooler.scale.setScalar(1.45);
peelCooler.rotation.set(Math.PI * 0.78, 0.35, -0.2); // 倒置露出铜底！
peelCooler.position.set(0, 1.85, 0);
gPeel.add(peelCooler);
scene.add(gPeel);

// ---------- 06c CPU 4+4Pin vs PCIe 6+2Pin 防呆对比 ----------
const gCables = new THREE.Group();
const cablePair = HW3D.buildKeyedCablePair(mats);
cablePair.scale.setScalar(1.35);
cablePair.position.set(0, 0.95, 0);
gCables.add(cablePair);
scene.add(gCables);

const CARDS = [
  {
    kicker: 'OVERVIEW · 8 PARTS', title: '八大核心硬件全景', accent: '#38BDF8',
    items: [
      { badge: '4', l1: '核心算力四大件', l2: 'CPU · 内存 · M.2 固态 · 独立显卡' },
      { badge: '1', l1: '整机骨架高速公路', l2: 'ATX / M-ATX 主板连接所有设备' },
      { badge: '3', l1: '后勤保障三大件', l2: '散热器 · 全模组电源 · 风道机箱' }
    ]
  },
  {
    kicker: 'MOTHERBOARD · 4 ZONES', title: '主板核心接口分区', accent: '#FBBF24',
    items: [
      { badge: '1', l1: 'CPU 插槽区', l2: '上方金针阵列，切勿触碰' },
      { badge: '2', l1: 'DDR5 内存通道', l2: '右侧 4 槽，双根优先 2/4 槽' },
      { badge: '3', l1: 'M.2 固态高速位', l2: '紧贴 CPU 走直连 PCIe 通道' },
      { badge: '4', l1: 'PCIe×16 显卡主槽', l2: '金属装甲加固，尾端有锁扣' }
    ]
  },
  {
    kicker: 'CORE 4 · DATA FLOW', title: '核心四大件高速协同', accent: '#38BDF8',
    items: [
      { badge: 'C', l1: 'CPU 处理器', l2: '执行指令与核心逻辑计算' },
      { badge: 'R', l1: 'DDR5 内存', l2: '高速暂存当前运行程序数据' },
      { badge: 'S', l1: 'M.2 NVMe 固态', l2: '永久存储系统与大型游戏' },
      { badge: 'G', l1: '独立显卡 GPU', l2: '画面渲染与 AI 算力加速' }
    ]
  },
  {
    kicker: 'COOLING · POWER · FLOW', title: '散热供电与风道闭环', accent: '#34D399',
    items: [
      { badge: '1', l1: '散热器压制发热', l2: '热管导热 + 风扇吹向机箱尾部' },
      { badge: '2', l1: '全模组金牌电源', l2: '市电转稳定各路直流供电' },
      { badge: '3', l1: '前进后出黄金风道', l2: '前置进冷风，尾/顶排热风' }
    ]
  },
  {
    kicker: 'PREP · ESD & TOOLS', title: '动手前工具与防静电', accent: '#FBBF24',
    items: [
      { badge: '1', l1: 'PH2 磁性十字螺丝刀', l2: '主力工具，防滑丝防掉螺丝' },
      { badge: '2', l1: 'PH1 小螺丝刀 + 扎带', l2: '拧 M.2 细螺丝与背部理线' },
      { badge: '✓', ok: true, l1: '摸金属放静电 + 纸盒台', l2: '主板盒天然防刮又绝缘' }
    ]
  },
  {
    kicker: 'SAFETY · 5 RULES', title: '新手必背 5 条避坑红线', accent: '#FB7185',
    items: [
      { badge: '①', danger: true, l1: '对准防呆口严禁蛮力', l2: '插不进说明方向反了' },
      { badge: '②', danger: true, l1: '散热底座保护膜必撕', l2: '忘撕开机满载秒撞 100°C' },
      { badge: '③', danger: true, l1: 'CPU / PCIe 线绝不混插', l2: '4+4Pin 与 6+2Pin 防呆不同' },
      { badge: '④', l1: '内存插 A2/B2 · 先亮机', l2: '2/4 槽双通道 + 裸机点亮再入箱' }
    ]
  },
  {
    kicker: 'NEXT · EP02 PREVIEW', title: '实战开篇：CPU 与主板', accent: '#FBBF24',
    items: [
      { badge: '✓', ok: true, l1: '全景知识已全部打通', l2: '8 大硬件 + 4 区 + 5 条红线' },
      { badge: '2', l1: 'EP02 PBR 2.0 写实微距', l2: 'LGA 针脚防歪指南与金三角对齐' },
      { badge: '★', l1: '记得收藏合集持续跟进', l2: '下一步：零焦虑一次装好 CPU' }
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

  gIntro.visible = (idx === 0);
  gCool.visible = (idx === 3);
  gTools.visible = (idx === 4);
  gPeel.visible = false;
  gCables.visible = false;
  gMobo.visible = (idx === 1 || idx === 2 || idx === 6);

  // 重置主板辅助状态
  mBoard.moboBox.visible = false;
  mBoard.root.position.y = 0;
  mBoard.zones.cpu.material.opacity = 0;
  mBoard.zones.ram.material.opacity = 0;
  mBoard.zones.m2.material.opacity = 0;
  mBoard.zones.pcie.material.opacity = 0;
  mBoard.slotHighlights.forEach(s => { s.material.opacity = 0; });
  busMat.opacity = 0;
  benchGlow.material.opacity = 0;
  mCpu.visible = mRamA2.visible = mRamB2.visible = mSsd.visible = mGpu.visible = false;

  let yaw = 0, dist = 8.0, elev = 3.4, tx = -0.65, ty = 0.85, tz = 0;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.38, 0.32, lp); dist = 10.6; elev = 3.85; tx = 0.72; ty = 1.25;
    pGpu.userData.fans.forEach(f => { f.rotation.y = t * 2.4; });
    pCpu.position.y = 1.55 + Math.sin(t * 2) * 0.08;
    callouts.push(
      { pos: new THREE.Vector3(-0.3, 1.85, -1.65), label: '主板骨架', accent: '#38BDF8', offX: -120, offY: -45 },
      { pos: new THREE.Vector3(0.85, 1.15, 1.1), label: '独立显卡', accent: '#A78BFA', offX: 25, offY: 65 },
      { pos: new THREE.Vector3(-2.55, 1.65, 0.3), label: '散热器 & 机箱', accent: '#34D399', offX: -55, offY: -65 }
    );
  } else if (idx === 1) {
    yaw = lerp(-0.38, 0.32, lp); dist = 7.4; elev = 4.4; tx = 0.55; ty = 0.25;
    const t3 = cueAt('vo_03').start, t4 = cueAt('vo_04').start;
    mBoard.zones.cpu.material.opacity = smooth(t3, t3 + 0.5, t);
    mBoard.zones.ram.material.opacity = smooth(t3 + 3.2, t3 + 3.7, t);
    mBoard.zones.m2.material.opacity = smooth(t4, t4 + 0.5, t);
    mBoard.zones.pcie.material.opacity = smooth(t4 + 3.6, t4 + 4.1, t);
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 0.28, -1.05), label: '① CPU 插槽', accent: '#FBBF24', offX: -135, offY: -65, alpha: mBoard.zones.cpu.material.opacity },
      { pos: new THREE.Vector3(1.25, 0.35, -0.88), label: '② DDR5 四槽', accent: '#38BDF8', offX: 25, offY: -70, alpha: mBoard.zones.ram.material.opacity },
      { pos: new THREE.Vector3(-0.22, 0.22, 0.34), label: '③ M.2 固态位', accent: '#34D399', offX: -165, offY: 5, alpha: mBoard.zones.m2.material.opacity },
      { pos: new THREE.Vector3(-0.35, 0.28, 1.05), label: '④ PCIe×16 显卡槽', accent: '#A78BFA', offX: -85, offY: 80, alpha: mBoard.zones.pcie.material.opacity }
    );
  } else if (idx === 2) {
    yaw = lerp(-0.36, 0.28, lp); dist = 8.6; elev = 4.25; tx = 0.72; ty = 0.78;
    mCpu.visible = mRamA2.visible = mRamB2.visible = mSsd.visible = mGpu.visible = true;
    mGpu.userData.fans.forEach(f => { f.rotation.y = t * 3.0; });
    const bob = Math.sin(t * 2.2) * 0.06;
    mCpu.position.y = 1.25 + bob;
    mRamA2.position.y = 1.22 - bob * 0.7;
    mRamB2.position.y = 1.22 + bob * 0.7;
    mSsd.position.set(-0.22, 0.92 + bob * 0.6, 0.12);
    mGpu.position.set(-0.35, 0.88 - bob * 0.4, 2.08);
    busMat.opacity = 0.45 + 0.35 * Math.sin(t * 6);
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 1.48, -1.05), label: 'CPU 核心运算', accent: '#FBBF24', offX: -145, offY: -60 },
      { pos: new THREE.Vector3(1.36, 1.85, -0.88), label: '内存暂存', accent: '#38BDF8', offX: -20, offY: -75 },
      { pos: new THREE.Vector3(-0.22, 1.02, 0.12), label: 'M.2 永久存储', accent: '#34D399', offX: -240, offY: -25 },
      { pos: new THREE.Vector3(-0.35, 1.18, 2.08), label: '显卡渲染 / AI', accent: '#A78BFA', offX: 95, offY: 68 }
    );
  } else if (idx === 3) {
    yaw = lerp(-0.32, 0.32, lp); dist = 10.6; elev = 3.35; tx = 0.65; ty = 1.95;
    cCase.userData.fans.forEach(f => { f.rotation.z = t * 4.8; });
    cCooler.userData.fan.rotation.y = t * 6.0;
    cCase.userData.airflow.forEach((a, i) => {
      const u = ((t * 0.75 + i * 0.33) % 1);
      if (i < 3) a.position.set(lerp(1.4, -1.2, u), 1.3 + i * 0.85, 0.1);
      else a.position.set(lerp(-0.5, -1.4, u), 2.8 + (i - 3) * 0.55, 0.1);
    });
    callouts.push(
      { pos: new THREE.Vector3(-1.35, 2.25, 0.5), label: '前进冷风 → 后顶排热', accent: '#38BDF8', offX: -85, offY: -95 },
      { pos: new THREE.Vector3(1.55, 1.95, -0.85), label: '散热器压制 CPU', accent: '#FBBF24', offX: -30, offY: -55 },
      { pos: new THREE.Vector3(1.65, 1.15, 1.05), label: '全模组稳定直流供电', accent: '#34D399', offX: -55, offY: 65 }
    );
  } else if (idx === 4) {
    yaw = lerp(-0.42, 0.32, lp); dist = 6.9; elev = 3.55; tx = 0.45; ty = 0.35;
    esdRing.material.opacity = pulse01(cueAt('vo_10').start, cueAt('vo_10').start + 0.6, sc.end - 0.5, sc.end, t) * (0.55 + 0.35 * Math.sin(t * 6));
    callouts.push(
      { pos: new THREE.Vector3(-0.6, 0.38, -0.82), label: 'PH2 磁吸螺丝刀', accent: '#38BDF8', offX: -125, offY: -65 },
      { pos: new THREE.Vector3(-0.8, 0.30, 0.0), label: 'PH1 固态螺丝刀', accent: '#FBBF24', offX: -155, offY: 25 },
      { pos: new THREE.Vector3(1.2, 0.15, 0.55), label: '主板盒当防静电工作台', accent: '#34D399', offX: -65, offY: 65 }
    );
  } else if (idx === 5) {
    // 5 条防翻车铁律独立 3D 镜头！
    const c11 = cueAt('vo_11'), c12 = cueAt('vo_12'), c13 = cueAt('vo_13'), c14 = cueAt('vo_14'), c15 = cueAt('vo_15');
    if (t < c12.start) {
      // 铁律①：防呆缺口与金三角
      gMobo.visible = true; mCpu.visible = true;
      mBoard.zones.cpu.material.opacity = 1;
      mCpu.position.set(-0.35, 0.85 + Math.sin(t * 2.5) * 0.04, -1.05);
      yaw = -0.35; dist = 5.4; elev = 2.85; tx = 0.15; ty = 0.65; tz = -0.75;
      callouts.push({ pos: new THREE.Vector3(-0.82, 0.88, -0.52), label: '① 防呆三角对齐 · 严禁蛮力', accent: '#FB7185', offX: -95, offY: -75 });
    } else if (t < c13.start) {
      // 铁律②：铜底透明保护膜撕离特写！
      gPeel.visible = true;
      const p = inv(c12.start, c12.end, t);
      peelCooler.userData.peelFilm.position.set(lerp(0, 0.95, easeInOut(inv(0.25, 0.85, p))), lerp(-0.012, -0.75, easeInOut(inv(0.25, 0.85, p))), 0);
      peelCooler.userData.peelFilm.rotation.z = lerp(0, 0.55, easeInOut(inv(0.25, 0.85, p)));
      yaw = lerp(-0.35, 0.25, p); dist = 5.8; elev = 2.05; tx = 0.55; ty = 1.65;
      callouts.push({ pos: new THREE.Vector3(0.35, 2.35, 0.35), label: '② 铜底保护膜必须撕掉!', accent: '#FB7185', offX: -120, offY: -65 });
    } else if (t < c14.start) {
      // 铁律③：CPU 4+4Pin vs PCIe 6+2Pin 对比
      gCables.visible = true;
      const p = inv(c13.start, c13.end, t);
      yaw = lerp(-0.24, 0.24, p); dist = 7.6; elev = 2.15; tx = 0.92; ty = 0.95;
      callouts.push(
        { pos: new THREE.Vector3(-1.42, 1.48, 0.08), label: 'CPU 4+4Pin（琥珀）', accent: '#FBBF24', offX: -35, offY: -72 },
        { pos: new THREE.Vector3(1.42, 1.48, 0.08), label: 'PCIe 6+2Pin（电青）', accent: '#38BDF8', offX: -45, offY: -72 },
        { pos: new THREE.Vector3(0, 0.95, 0.65), label: '③ 防呆不同 · 严禁混插!', accent: '#FB7185', offX: 0, offY: 135 }
      );
    } else if (t < c15.start) {
      // 铁律④：DDR5 优先插第 2、4 槽 (A2/B2)
      gMobo.visible = true; mRamA2.visible = true; mRamB2.visible = true;
      const p = inv(c14.start, c14.end, t);
      const drop = easeInOut(inv(0.25, 0.72, p));
      mRamA2.position.set(1.11, lerp(1.45, 0.36, drop), -0.88);
      mRamB2.position.set(1.61, lerp(1.45, 0.36, drop), -0.88);
      mBoard.slotHighlights[1].material.opacity = 0.85;
      mBoard.slotHighlights[3].material.opacity = 0.85;
      yaw = 0.38; dist = 5.9; elev = 3.3; tx = 1.15; ty = 0.55; tz = -0.7;
      callouts.push({ pos: new THREE.Vector3(1.36, 1.05, -0.88), label: '④ 第 2/4 槽 (A2/B2) 双通道', accent: '#34D399', offX: -120, offY: -75 });
    } else {
      // 铁律⑤：纸盒裸机点亮测试
      gMobo.visible = true; mBoard.moboBox.visible = true;
      mCpu.visible = mRamA2.visible = mRamB2.visible = mSsd.visible = mGpu.visible = true;
      mCpu.position.set(-0.35, 0.22, -1.05);
      mRamA2.position.set(1.11, 0.36, -0.88); mRamB2.position.set(1.61, 0.36, -0.88);
      mSsd.position.set(-0.22, 0.14, 0.34); mGpu.position.set(-0.35, 0.52, 1.05);
      benchGlow.material.opacity = 0.55 + 0.35 * Math.sin(t * 5);
      yaw = lerp(-0.35, 0.35, inv(c15.start, c15.end, t)); dist = 8.4; elev = 3.9; tx = 0.45; ty = 0.45;
      callouts.push({ pos: new THREE.Vector3(-0.35, 0.85, 1.05), label: '⑤ 纸盒裸机点亮再入箱 ✓', accent: '#34D399', offX: -85, offY: -90 });
    }
  } else {
    // 07 outro: EP02 LGA 微距预告
    mCpu.visible = true; mBoard.zones.cpu.material.opacity = 1;
    mCpu.position.set(-0.35, 0.72 + Math.sin(t * 2) * 0.05, -1.05);
    yaw = lerp(-0.45, 0.22, lp); dist = 5.2; elev = 2.65; tx = 0.15; ty = 0.55; tz = -0.78;
    callouts.push({ pos: new THREE.Vector3(-0.82, 0.72, -0.52), label: '下集 EP02 · 金三角微距实战', accent: '#FBBF24', offX: -85, offY: -75 });
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.55).toFixed(2))],
  ['02_motherboard', Number((cueAt('vo_04').start + 4.5).toFixed(2))],
  ['03_core4', Number(((SCENES[2].start + SCENES[2].end) * 0.5).toFixed(2))],
  ['04_cooling_power', Number(((SCENES[3].start + SCENES[3].end) * 0.5).toFixed(2))],
  ['05_tools_prep', Number(((SCENES[4].start + SCENES[4].end) * 0.5).toFixed(2))],
  ['06_rule3_cables', Number((cueAt('vo_13').start + 4.0).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
