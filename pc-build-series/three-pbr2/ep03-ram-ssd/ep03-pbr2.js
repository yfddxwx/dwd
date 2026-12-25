/* =========================================================================
   three-pbr2/ep03-ram-ssd/ep03-pbr2.js —— EP03《内存与 M.2 固态安装实战》Three.js PBR 2.0
   - 完整复用既有 15 句真实百炼 CLI 配音时间轴与 master.wav（148.525s，零重配音）
   - 专属高精度机械机构：
       * 4 条可联动 DDR5 内存插槽 (A1/A2/B1/B2)，含偏心防呆隔断、双端可掰开白色锁止卡扣、菊花链走线动画
       * 双通道 RGB DDR5 内存条 + 偏心金手指缺口垂直激光对位 + 双手下按箭头 + 卡扣咔哒翡翠确认环
       * CPU 直连第一条 M.2_1 插槽 + 2280 黄铜螺柱 + 90° 可旋转免工具 Q-Latch 快拆卡扣
       * M.2 2280 NVMe 固态硬盘（绕金手指轴精确 30° 斜插 → 压平贴合 → 锁止）
       * CNC 铝合金 M.2 散热装甲 + 2 颗旋转拧出/拧入 PH1 螺丝 + 背面导热硅胶垫与可撕离天蓝色保护膜！
       * 片尾 EP04 塔式双塔风冷 + CPU 顶盖五点式硅脂预告
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  inv, easeInOut, easeOut, lerp, smooth, pulse01,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures, createNvmeLabelTexture,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP03 EPISODE_TIMELINE');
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

// ---------- 1) 主板基底（垫在原装防静电纸盒上，CPU 已锁入 LGA 插槽） ----------
const rig = new THREE.Group();
scene.add(rig);

const boxSideMat = new THREE.MeshStandardMaterial({ map: boxTex.side, roughness: 0.78, metalness: 0.04 });
const boxTopMat = new THREE.MeshStandardMaterial({ map: boxTex.top, roughness: 0.80, metalness: 0.03 });
const boxPlainMat = new THREE.MeshStandardMaterial({ color: 0x222f44, roughness: 0.82, metalness: 0.04 });
const moboBox = new THREE.Mesh(
  new THREE.BoxGeometry(6.6, 0.44, 7.0),
  [boxSideMat, boxSideMat, boxTopMat, boxPlainMat, boxSideMat, boxSideMat]
);
moboBox.position.set(0.15, -0.34, 0.0);
moboBox.receiveShadow = true; moboBox.castShadow = true;
rig.add(moboBox);

const pcb = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.14, 6.0, 3, 0.03), mats.pcb);
pcb.position.set(0.15, -0.07, 0.0);
pcb.receiveShadow = true; pcb.castShadow = true;
rig.add(pcb);

// 左侧 & 顶部 VRM 装甲 + 8-Pin EPS + PCIe×16 槽 + 芯片组
const vrmL = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.52, 2.75, 3, 0.035), mats.anodizedDark);
vrmL.position.set(-1.95, 0.26, -1.15); vrmL.castShadow = true; rig.add(vrmL);
for (let i = 0; i < 6; i++) {
  const fin = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.12, 0.12, 2, 0.015), mats.anodizedGunmetal);
  fin.position.set(-1.92, 0.54, -2.18 + i * 0.39); rig.add(fin);
}
const vrmT = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.42, 0.58, 3, 0.03), mats.anodizedDark);
vrmT.position.set(-0.35, 0.21, -2.35); vrmT.castShadow = true; rig.add(vrmT);
const pcie16 = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.20, 0.18, 2, 0.015), mats.stainless);
pcie16.position.set(-0.32, 0.10, 1.55); pcie16.castShadow = true; rig.add(pcie16);
const pch = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.24, 1.52, 3, 0.03), mats.anodizedDark);
pch.position.set(1.65, 0.12, 1.72); pch.castShadow = true; rig.add(pch);
const pchBar = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.04, 0.10, 2, 0.01), mats.glowCyan);
pchBar.position.set(1.65, 0.25, 1.32); rig.add(pchBar);

// 已安装的 CPU（含不锈钢扣具外框）
const socketFrame = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.13, 1.66, 2, 0.02), mats.stainless);
socketFrame.position.set(-0.35, 0.065, -1.05); socketFrame.castShadow = true; rig.add(socketFrame);
const seatedCpu = HW3D.buildCpu(mats);
seatedCpu.position.set(-0.35, 0.135, -1.05);
rig.add(seatedCpu);

// 五点式导热硅脂（仅在 EP04 outro 预告时亮起展示！）
const pasteGroup = new THREE.Group();
pasteGroup.position.set(-0.35, 0.278, -1.05);
const pasteMat = new THREE.MeshStandardMaterial({ color: 0xbec8d6, metalness: 0.45, roughness: 0.22 });
const dotGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.028, 16);
const centerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.102, 0.032, 16), pasteMat);
pasteGroup.add(centerDot);
for (const [dx, dz] of [[-0.22, -0.24], [0.22, -0.24], [-0.22, 0.24], [0.22, 0.24]]) {
  const d = new THREE.Mesh(dotGeo, pasteMat);
  d.position.set(dx, 0, dz); pasteGroup.add(d);
}
pasteGroup.visible = false;
rig.add(pasteGroup);

// ---------- 2) 4 条精细可联动 DDR5 内存插槽 (A1/A2/B1/B2) ----------
const latchWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.08 });
const dimmSlots = [];
const slotXs = [0.95, 1.32, 1.69, 2.06]; // A1, A2, B1, B2（从近 CPU 向外）
const slotCenterZ = -0.92;
const slotLen = 2.86;

slotXs.forEach((sx, idx) => {
  const g = new THREE.Group();
  g.position.set(sx, 0, slotCenterZ);

  // 左右侧墙 + 槽底
  const wL = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.28, slotLen, 2, 0.008), mats.darkPlastic);
  wL.position.set(-0.065, 0.14, 0); wL.castShadow = true;
  const wR = wL.clone(); wR.position.x = 0.065;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, slotLen), mats.cavityBlack);
  floor.position.y = 0.03;
  // 偏心物理防呆隔断（位于 z = +0.20，匹配 DDR5 缺口！）
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.10), mats.anodizedGunmetal);
  bridge.position.set(0, 0.13, 0.20);
  g.add(wL, wR, floor, bridge);

  // 双端可掰开白色锁止卡扣（A2/B2 会在 vo_05 向外张开，vo_07/08 咔哒扣紧！）
  const latchTop = new THREE.Group();
  latchTop.position.set(0, 0.16, -slotLen / 2 - 0.03);
  const ltMesh = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.28, 0.14, 2, 0.015), latchWhiteMat);
  ltMesh.position.set(0, 0.10, -0.04); ltMesh.castShadow = true;
  latchTop.add(ltMesh);

  const latchBot = new THREE.Group();
  latchBot.position.set(0, 0.16, slotLen / 2 + 0.03);
  const lbMesh = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.28, 0.14, 2, 0.015), latchWhiteMat);
  lbMesh.position.set(0, 0.10, 0.04); lbMesh.castShadow = true;
  latchBot.add(lbMesh);

  // 槽位高亮灯条（绿色：A2/B2 推荐；暗红：A1/B1 空置）
  const hiColor = (idx === 1 || idx === 3) ? 0x34d399 : 0x64748b;
  const hiBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.035, slotLen + 0.36),
    new THREE.MeshBasicMaterial({ color: hiColor, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  hiBar.position.y = 0.30;

  // 卡扣咔哒确认光环
  const clickRingT = new THREE.Mesh(
    new THREE.RingGeometry(0.10, 0.19, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  clickRingT.rotation.x = -Math.PI / 2; clickRingT.position.set(0, 0.34, -slotLen / 2 - 0.04);
  const clickRingB = clickRingT.clone(); clickRingB.position.z = slotLen / 2 + 0.04;

  g.add(latchTop, latchBot, hiBar, clickRingT, clickRingB);
  rig.add(g);
  dimmSlots.push({ g, latchTop, latchBot, hiBar, clickRingT, clickRingB, x: sx });
});

// 菊花链布线信号光带（CPU → A1 → A2、CPU → B1 → B2）
const daisyMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
const daisyLineA = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.02, 0.055), daisyMat);
daisyLineA.position.set(0.76, 0.03, -0.58);
const daisyLineB = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.02, 0.055), daisyMat);
daisyLineB.position.set(1.13, 0.03, -1.26);
rig.add(daisyLineA, daisyLineB);

// ---------- 3) 两根高精度 DDR5 RGB 内存条（含明确偏心缺口与对位激光） ----------
const makeDetailedDdr5 = (hue) => {
  const m = HW3D.buildRamStick(mats, { hue });
  m.scale.set(1.08, 1.04, 1.08);
  m.rotation.y = Math.PI / 2; // 沿 Z 轴纵向插入插槽！
  return m;
};
const ramA2 = makeDetailedDdr5(0.54);
const ramB2 = makeDetailedDdr5(0.11);
ramA2.position.set(slotXs[1], 1.35, slotCenterZ);
ramB2.position.set(slotXs[3], 1.35, slotCenterZ);
rig.add(ramA2, ramB2);

// 防呆缺口对位激光 + 双手下按力箭头
const ramNotchLaser = new THREE.Mesh(
  new THREE.CylinderGeometry(0.018, 0.018, 1.25, 12),
  new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
ramNotchLaser.position.set(slotXs[1], 0.72, slotCenterZ + 0.20);
rig.add(ramNotchLaser);

const makeDownArrow = (x, z) => {
  const a = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 10), mats.glowEmerald);
  shaft.position.y = 0.22;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.20, 12), mats.glowEmerald);
  cone.rotation.x = Math.PI;
  a.add(shaft, cone);
  a.position.set(x, 1.85, z);
  a.visible = false;
  return a;
};
const forceArrowT = makeDownArrow(slotXs[1], slotCenterZ - 1.02);
const forceArrowB = makeDownArrow(slotXs[1], slotCenterZ + 1.02);
rig.add(forceArrowT, forceArrowB);

// ---------- 4) 第一条 CPU 直连 M.2_1 插槽 + 2280 黄铜螺柱 + Q-Latch 快拆卡扣 ----------
const m2Group = new THREE.Group();
m2Group.position.set(-0.22, 0.0, 0.56);
rig.add(m2Group);

// CPU → M.2_1 直连 PCIe 发光通道条
const pcieDirectLane = new THREE.Mesh(
  new THREE.BoxGeometry(0.09, 0.025, 0.88),
  new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
pcieDirectLane.position.set(-0.13, 0.025, -0.58);
m2Group.add(pcieDirectLane);

// 槽底深灰丝印座
const m2BasePad = new THREE.Mesh(new RoundedBoxGeometry(2.12, 0.03, 0.64, 2, 0.008), mats.darkMetal);
m2BasePad.position.set(0, 0.015, 0); m2Group.add(m2BasePad);

// 右侧 M-Key 黑色连接器座
const m2Socket = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.62, 2, 0.012), mats.darkPlastic);
m2Socket.position.set(1.02, 0.08, 0); m2Socket.castShadow = true; m2Group.add(m2Socket);
const m2Slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.52), mats.cavityBlack);
m2Slit.position.set(0.95, 0.10, 0); m2Group.add(m2Slit);

// 左侧 2280 黄铜六角螺柱
const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 6), mats.lgaGold);
standoff.position.set(-0.96, 0.07, 0); standoff.castShadow = true; m2Group.add(standoff);

// 旋转式免工具 Q-Latch 塑料快拆卡扣（绕 x = -1.04 旋转 90° 锁住尾部！）
const qLatchPivot = new THREE.Group();
qLatchPivot.position.set(-1.02, 0.15, 0);
const qTab = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.06, 0.08, 2, 0.01), mats.glowEmerald);
qTab.position.set(-0.07, 0, 0);
qLatchPivot.add(qTab);
m2Group.add(qLatchPivot);

// M.2 2280 NVMe 固态硬盘（枢轴精确设于金手指右端 x = +0.96，实现真实 30° 斜插压平！）
const m2SsdPivot = new THREE.Group();
m2SsdPivot.position.set(0.96, 0.10, 0);
const m2Ssd = HW3D.buildNvmeSsd(mats, nvmeTex);
m2Ssd.position.set(-0.96, 0, 0); // 左尾正好对准 x = -0.96 螺柱！
m2SsdPivot.add(m2Ssd);
m2Group.add(m2SsdPivot);

// ---------- 5) CNC M.2 散热装甲 + 2 颗 PH1 螺丝 + 导热垫与可撕离天蓝色保护膜！ ----------
const armorPivot = new THREE.Group();
armorPivot.position.set(0, 0.22, 0);
m2Group.add(armorPivot);

const armorPlate = new THREE.Mesh(new RoundedBoxGeometry(2.32, 0.12, 0.72, 3, 0.025), mats.anodizedGunmetal);
armorPlate.castShadow = true; armorPlate.receiveShadow = true;
armorPivot.add(armorPlate);
// 顶面 CNC 铣槽与装饰铭条
for (let i = -2; i <= 2; i++) {
  const rib = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.035, 0.055, 2, 0.008), mats.brushedSteel);
  rib.position.set(0, 0.072, i * 0.11);
  armorPivot.add(rib);
}
// 背面导热硅胶垫（软灰白色，翻面时朝向镜头！）
const thermalPad = new THREE.Mesh(
  new RoundedBoxGeometry(1.94, 0.045, 0.56, 2, 0.008),
  new THREE.MeshStandardMaterial({ color: 0x9aa6b6, roughness: 0.72, metalness: 0.04 })
);
thermalPad.position.set(0, -0.072, 0);
armorPivot.add(thermalPad);

// ★ 天蓝色透明保护膜（附着在导热垫底面，vo_13 翻面后丝滑撕离！）
const blueFilmMat = new THREE.MeshStandardMaterial({
  color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.85,
  transparent: true, opacity: 0.82, roughness: 0.14, metalness: 0.05
});
const blueFilm = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.022, 0.54, 2, 0.006), blueFilmMat);
blueFilm.position.set(0, -0.105, 0);
armorPivot.add(blueFilm);

// 2 颗可旋转升降 PH1 安装螺丝
const makeArmorScrew = (sx) => {
  const sg = new THREE.Group();
  sg.position.set(sx, 0.28, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.082, 0.06, 16), mats.chrome);
  head.castShadow = true; sg.add(head);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.018), mats.cavityBlack); s1.position.y = 0.032;
  const s2 = s1.clone(); s2.rotation.y = Math.PI / 2;
  sg.add(s1, s2);
  return sg;
};
const screwL = makeArmorScrew(-1.02);
const screwR = makeArmorScrew(1.02);
m2Group.add(screwL, screwR);

// 装甲散热完成后的冷青确认框
const coolingGlow = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.42, 0.20, 0.82)),
  new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
);
coolingGlow.position.set(0, 0.22, 0);
m2Group.add(coolingGlow);

// ---------- 6) 片尾 EP04 塔式双塔风冷预告 ----------
const outroCooler = HW3D.buildTowerCooler(mats);
outroCooler.scale.setScalar(0.92);
outroCooler.position.set(-0.35, 1.35, -1.05);
outroCooler.userData.peelFilm.visible = false;
outroCooler.visible = false;
rig.add(outroCooler);

// ---------- 右侧要点玻璃卡（手工排版 l1/l2） ----------
const CARDS = [
  {
    kicker: 'OVERVIEW · RAM & M.2', title: '内存与固态一步装好', accent: '#38BDF8',
    items: [
      { badge: '1', l1: 'A2 / B2 双通道选位', l2: '优先插第 2、4 槽跑满频率' },
      { badge: '2', l1: '按出清脆「咔哒」声', l2: '卡扣自动回弹，金手指不外露' },
      { badge: '3', l1: 'M.2 30° 斜插 + 撕蓝膜', l2: '装甲背面导热蓝膜必须撕净！' }
    ]
  },
  {
    kicker: 'DUAL CHANNEL · A2 / B2', title: '为什么必插第 2、4 槽', accent: '#34D399',
    items: [
      { badge: '1', l1: '靠近 CPU 依次 1-2-3-4', l2: '分别对应 A1 / A2 / B1 / B2' },
      { badge: '2', ok: true, l1: '菊花链末端抗反射', l2: '插末端 2/4 槽，XMP/EXPO 更稳' },
      { badge: '3', l1: '先向外掰开锁止卡扣', l2: '做好准备再垂直插入内存条' }
    ]
  },
  {
    kicker: 'DDR5 INSTALL · CLICK', title: '防呆对齐与按压手感', accent: '#FBBF24',
    items: [
      { badge: '1', l1: '金手指偏心缺口对齐', l2: '严丝合缝对准插槽内部隔断' },
      { badge: '2', l1: '拇指压两端垂直下按', l2: '果断施力听见「咔哒」两声' },
      { badge: '!', danger: true, l1: '没插到底必亮 DRAM 灯', l2: '确认卡扣扣死且金手指全隐' }
    ]
  },
  {
    kicker: 'M.2_1 · CPU DIRECT', title: '选槽与拆散热装甲', accent: '#38BDF8',
    items: [
      { badge: '1', ok: true, l1: '首选紧贴 CPU 的 M.2_1', l2: '直连 CPU 通道，读写满速' },
      { badge: '2', l1: 'PH1 小螺丝刀卸装甲', l2: '两侧螺丝平直拧出，防滑丝' },
      { badge: '3', l1: '核对 2280 黄铜螺柱', l2: '确认尾部孔位螺柱已锁就位' }
    ]
  },
  {
    kicker: '30° INSERT · Q-LATCH', title: 'M.2 固态 30° 斜插法', accent: '#34D399',
    items: [
      { badge: '1', l1: '金手指 30° 倾角斜插', l2: '顺滑滑入 M-Key 座，切忌平捅' },
      { badge: '2', l1: '自然翘起后轻压尾部', l2: '贴平 2280 黄铜螺柱水平位' },
      { badge: '✓', ok: true, l1: '旋紧快拆卡扣 / 细螺丝', l2: '轻触不弹起即锁定成功' }
    ]
  },
  {
    kicker: 'THERMAL PAD · RED LINE', title: '装甲导热垫必撕蓝膜！', accent: '#FB7185',
    items: [
      { badge: '!', danger: true, l1: '翻面撕净蓝色保护膜', l2: '塑料膜隔热会导致降速掉盘' },
      { badge: '2', l1: '扣回装甲并拧紧螺丝', l2: '硅胶垫紧密贴合主控与颗粒' },
      { badge: '✓', ok: true, l1: '降温 20°C+ 持久满速', l2: 'Gen4/Gen5 高负载稳定不掉速' }
    ]
  },
  {
    kicker: 'NEXT · EP04 PREVIEW', title: '复盘与下集散热预告', accent: '#FBBF24',
    items: [
      { badge: '✓', ok: true, l1: '2/4 槽咔哒 · 30° 斜插', l2: '装甲蓝膜撕净已全部达标' },
      { badge: '4', l1: 'EP04 散热器 & 五点硅脂', l2: '底座撕膜铁律与风道朝向解析' },
      { badge: '★', l1: '收藏合集继续推进装机', l2: '下一步：稳稳压住 CPU 满载温度' }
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

  const c04 = cueAt('vo_04'), c05 = cueAt('vo_05'), c06 = cueAt('vo_06'), c07 = cueAt('vo_07'), c08 = cueAt('vo_08');
  const c09 = cueAt('vo_09'), c10 = cueAt('vo_10'), c11 = cueAt('vo_11'), c12 = cueAt('vo_12');
  const c13 = cueAt('vo_13'), c14 = cueAt('vo_14');

  // ---------- A) DDR5 插槽卡扣与高亮 ----------
  const hiA2B2 = pulse01(c04.start - 0.1, c04.start + 0.5, c08.end - 0.2, c08.end + 0.4, t);
  const latchOpen = t < c05.start ? 0 : (t < c07.start ? easeOut(inv(c05.start, c05.start + 1.4, t)) : (1 - easeOut(inv(c07.start + 1.6, c07.start + 2.6, t))));
  dimmSlots.forEach((sl, i) => {
    const isTarget = (i === 1 || i === 3);
    sl.hiBar.material.opacity = isTarget ? hiA2B2 * (0.55 + 0.35 * Math.sin(t * 6)) : 0;
    const ang = isTarget ? latchOpen * 0.48 : 0;
    sl.latchTop.rotation.x = -ang;
    sl.latchBot.rotation.x = ang;
    const clickP = isTarget ? pulse01(c07.start + 2.4, c07.start + 2.9, c08.end - 0.3, c08.end + 0.3, t) : 0;
    sl.clickRingT.material.opacity = clickP * 0.85;
    sl.clickRingB.material.opacity = clickP * 0.85;
  });
  daisyMat.opacity = pulse01(c04.start, c04.start + 0.6, c04.end, c05.start + 0.4, t) * (0.55 + 0.35 * Math.sin(t * 8));

  // ---------- B) DDR5 内存条动画 ----------
  const bob = Math.sin(t * 2.1) * 0.05;
  if (t < c06.start) {
    ramA2.position.set(slotXs[1], 1.15 + bob, slotCenterZ);
    ramB2.position.set(slotXs[3], 1.15 - bob, slotCenterZ);
    ramA2.visible = ramB2.visible = (idx === 0);
  } else if (t < c07.start) {
    ramA2.visible = ramB2.visible = true;
    ramA2.position.set(slotXs[1], 0.92 + bob * 0.5, slotCenterZ);
    ramB2.position.set(slotXs[3], 1.08, slotCenterZ);
  } else {
    ramA2.visible = ramB2.visible = true;
    const pressA = easeInOut(inv(c07.start + 0.4, c07.start + 2.6, t));
    const pressB = easeInOut(inv(c07.start + 1.0, c07.start + 3.0, t));
    ramA2.position.set(slotXs[1], lerp(0.92, 0.14, pressA), slotCenterZ);
    ramB2.position.set(slotXs[3], lerp(1.08, 0.14, pressB), slotCenterZ);
  }
  ramNotchLaser.material.opacity = pulse01(c06.start, c06.start + 0.5, c07.start + 0.4, c07.start + 0.9, t) * 0.85;
  const showForce = (t >= c07.start && t < c07.start + 2.7);
  forceArrowT.visible = forceArrowB.visible = showForce;
  if (showForce) {
    const fBob = Math.sin(t * 9) * 0.08;
    forceArrowT.position.y = ramA2.position.y + 1.18 + fBob;
    forceArrowB.position.y = ramA2.position.y + 1.18 + fBob;
  }

  // ---------- C) M.2_1 直连通道 + M.2 固态 30° 斜插 + Q-Latch 锁止 ----------
  pcieDirectLane.material.opacity = pulse01(c09.start, c09.start + 0.5, c10.end, c11.start, t) * (0.6 + 0.35 * Math.sin(t * 6));
  if (t < c11.start) {
    m2SsdPivot.visible = (idx === 0);
    m2SsdPivot.position.set(0.96, 0.65 + bob, 0);
    m2SsdPivot.rotation.z = 0;
    qLatchPivot.rotation.y = 0;
  } else if (t < c12.start) {
    m2SsdPivot.visible = true;
    const slide = easeOut(inv(c11.start + 0.4, c11.start + 3.8, t));
    m2SsdPivot.position.set(lerp(0.25, 0.96, slide), lerp(0.46, 0.11, slide), 0);
    m2SsdPivot.rotation.z = -0.52; // 精确 30° 斜插角！
    qLatchPivot.rotation.y = 0;
  } else {
    m2SsdPivot.visible = true;
    const flat = easeInOut(inv(c12.start + 0.2, c12.start + 2.8, t));
    m2SsdPivot.position.set(0.96, 0.11, 0);
    m2SsdPivot.rotation.z = lerp(-0.52, 0.0, flat);
    qLatchPivot.rotation.y = easeOut(inv(c12.start + 2.6, c12.start + 4.0, t)) * (Math.PI / 2);
  }

  // ---------- D) M.2 散热装甲拆卸 / 翻转撕蓝膜 / 装回散热 ----------
  coolingGlow.material.opacity = 0;
  if (t < c10.start) {
    armorPivot.position.set(0, 0.22, 0);
    armorPivot.rotation.set(0, 0, 0);
    screwL.position.y = screwR.position.y = 0.28;
    screwL.rotation.y = screwR.rotation.y = 0;
    blueFilm.position.set(0, -0.105, 0);
    blueFilm.rotation.set(0, 0, 0);
    blueFilm.visible = true;
    armorPivot.visible = (idx !== 0); // intro 留出 M.2 槽位看清固态
  } else if (t < c13.start) {
    armorPivot.visible = true;
    const unScr = easeOut(inv(c10.start, c10.start + 2.2, t));
    const lift = easeInOut(inv(c10.start + 1.8, c10.start + 4.2, t));
    screwL.position.y = screwR.position.y = lerp(0.28, 0.92, unScr);
    screwL.rotation.y = screwR.rotation.y = unScr * Math.PI * 6;
    armorPivot.position.set(lerp(0, -0.35, lift), lerp(0.22, 1.52, lift), lerp(0, 1.25, lift));
    armorPivot.rotation.set(0, 0, 0);
    if (idx === 4) armorPivot.visible = false; // 05 30°斜插时完全隐藏腾出清晰视角！
  } else if (t < c14.start + 3.2) {
    // ★ vo_13 翻面（-X 轴旋转 -1.18 rad 使底面朝向镜头！）露出灰色导热硅胶垫 + 天蓝色保护膜朝镜头丝滑撕离！
    armorPivot.visible = true;
    const flipIn = easeInOut(inv(c13.start, c13.start + 1.8, t));
    const peel = easeInOut(inv(c13.start + 2.2, c13.end - 0.6, t));
    const flipBack = easeInOut(inv(c14.start + 1.0, c14.start + 3.0, t));
    const f = flipIn * (1 - flipBack);
    armorPivot.position.set(lerp(-0.35, 0.0, flipBack), lerp(1.32, 0.22, flipBack), lerp(0.65, 0.0, flipBack));
    armorPivot.rotation.set(-f * 1.18, f * 0.10, 0);
    blueFilm.position.set(lerp(0, 0.42, peel), lerp(-0.108, -0.58, peel), lerp(0, 0.28, peel));
    blueFilm.rotation.set(peel * 0.35, 0, peel * -0.45);
    blueFilm.visible = t < c14.start + 1.5;
    screwL.position.y = screwR.position.y = lerp(0.92, 0.28, flipBack);
  } else {
    armorPivot.visible = true;
    armorPivot.position.set(0, 0.22, 0);
    armorPivot.rotation.set(0, 0, 0);
    blueFilm.visible = false;
    const lockS = easeOut(inv(c14.start + 3.0, c14.start + 4.8, t));
    screwL.position.y = screwR.position.y = lerp(0.55, 0.28, lockS);
    screwL.rotation.y = screwR.rotation.y = lockS * Math.PI * 6;
    coolingGlow.material.opacity = pulse01(c14.start + 3.5, c14.start + 4.2, c14.end, c14.end + 0.5, t) * (0.55 + 0.35 * Math.sin(t * 5));
  }

  // ---------- E) EP04 片尾预告：塔式风冷 + 五点硅脂 ----------
  pasteGroup.visible = (idx === 6);
  outroCooler.visible = (idx === 6);
  if (idx === 6) {
    outroCooler.position.y = 1.15 + Math.sin(t * 2.1) * 0.07;
    outroCooler.userData.fan.rotation.y = t * 5.0;
  }

  // ---------- F) 7 场电影级机位运镜（严控右侧玻璃卡安全区！） ----------
  let yaw = -0.35, dist = 7.6, elev = 3.6, tx = 0.72, ty = 0.48, tz = -0.15;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.42, 0.26, lp); dist = 8.4; elev = 3.8; tx = 0.75; ty = 0.65; tz = -0.15;
    callouts.push(
      { pos: new THREE.Vector3(slotXs[1], 1.75, slotCenterZ), label: 'DDR5 A2/B2 双通道', accent: '#38BDF8', offX: -120, offY: -55 },
      { pos: new THREE.Vector3(-0.22, 0.85, 0.56), label: 'M.2 2280 NVMe 固态', accent: '#34D399', offX: -135, offY: 62 }
    );
  } else if (idx === 1) {
    yaw = lerp(0.45, 0.12, lp); dist = 6.9; elev = 3.9; tx = 1.45; ty = 0.35; tz = -0.82;
    callouts.push(
      { pos: new THREE.Vector3(slotXs[1], 0.35, slotCenterZ), label: '第 2 槽 · A2 ✓', accent: '#34D399', offX: -135, offY: -78 },
      { pos: new THREE.Vector3(slotXs[3], 0.35, slotCenterZ), label: '第 4 槽 · B2 ✓', accent: '#34D399', offX: 25, offY: -90 }
    );
  } else if (idx === 2) {
    yaw = lerp(0.48, 0.18, lp); dist = 6.8; elev = 3.1; tx = 1.55; ty = 0.72; tz = -0.78;
    if (t < c07.start) {
      callouts.push({ pos: new THREE.Vector3(slotXs[1], 0.75, slotCenterZ + 0.20), label: '防呆偏心缺口对齐!', accent: '#FBBF24', offX: -145, offY: 45 });
    } else {
      callouts.push({ pos: new THREE.Vector3(slotXs[1], 1.35, slotCenterZ - 0.9), label: '垂直下按 · 听见「咔哒」!', accent: '#34D399', offX: -145, offY: -65 });
    }
  } else if (idx === 3) {
    yaw = lerp(-0.35, 0.22, lp); dist = 6.95; elev = 3.95; tx = 0.45; ty = 0.42; tz = 0.38;
    callouts.push(
      { pos: new THREE.Vector3(-0.22, 0.35, 0.56), label: 'M.2_1 CPU 直连高速槽', accent: '#38BDF8', offX: -120, offY: -108 },
      { pos: new THREE.Vector3(-1.18, 0.35, 0.56), label: '2280 黄铜螺柱', accent: '#FBBF24', offX: -135, offY: 75, alpha: t >= c10.start ? 1 : 0 }
    );
  } else if (idx === 4) {
    // ★ M.2 30° 斜插经典侧仰微距！
    yaw = lerp(-0.22, 0.14, lp); dist = 5.4; elev = 2.05; tx = 0.45; ty = 0.42; tz = 0.56;
    callouts.push(
      t < c12.start
        ? { pos: new THREE.Vector3(-0.45, 0.75, 0.56), label: '30° 倾角顺滑斜插!', accent: '#34D399', offX: -145, offY: -132 }
        : { pos: new THREE.Vector3(-1.24, 0.28, 0.56), label: '轻压贴平 · 卡扣锁止 ✓', accent: '#34D399', offX: -105, offY: -85 }
    );
  } else if (idx === 5) {
    // ★ 装甲翻面撕除天蓝色导热保护膜特写！
    yaw = lerp(-0.26, 0.22, lp); dist = 6.1; elev = 2.55; tx = 0.45; ty = 0.92; tz = 0.65;
    callouts.push(
      t < c14.start + 1.5
        ? { pos: new THREE.Vector3(-0.25, 1.38, 0.95), label: '蓝色保护膜必须撕净!', accent: '#FB7185', offX: -165, offY: -108 }
        : { pos: new THREE.Vector3(-0.22, 0.42, 0.56), label: '装甲扣紧 · 降温 20°C+ ✓', accent: '#38BDF8', offX: -135, offY: -85 }
    );
  } else {
    // 07 outro: 塔式风冷 + 五点硅脂预告（留足顶部安全边距）
    yaw = lerp(-0.36, 0.28, lp); dist = 8.95; elev = 3.55; tx = 0.55; ty = 1.28; tz = -0.55;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 2.05, -1.05), label: '下集 EP04 · 散热器与硅脂', accent: '#FBBF24', offX: -145, offY: -78 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.52).toFixed(2))],
  ['02_ram_slots', Number((cueAt('vo_04').start + 4.5).toFixed(2))],
  ['03_ram_install', Number((cueAt('vo_07').start + 1.4).toFixed(2))],
  ['04_m2_armor', Number((cueAt('vo_10').start + 4.8).toFixed(2))],
  ['05_m2_install', Number((cueAt('vo_11').start + 4.5).toFixed(2))],
  ['06_thermal_film', Number((cueAt('vo_13').start + 5.8).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
