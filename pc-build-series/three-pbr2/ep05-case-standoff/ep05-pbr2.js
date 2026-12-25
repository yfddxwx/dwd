/* =========================================================================
   three-pbr2/ep05-case-standoff/ep05-pbr2.js —— EP05《机箱与铜柱安装实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（153.491s，零重配音）
   - 7 大专属写实机械舞台：
       01 intro:          核心平台总成（主板+CPU+双DDR5+M.2+塔式风冷）悬停在敞开平躺机箱上方
       02 case_prep:      拆左右侧板平躺机箱+理顺背线 → 微距对比 M3 主板细牙螺丝 vs 6-32 粗牙六角螺丝
       03 standoff_audit: 主板托盘 9 颗 ATX 黄铜铜柱逐一亮检 + 多余红闪铜柱用六角套筒拧除防短路！
       04 io_shield:      机箱后壁开口分体式金属 I/O 挡板由内向外咔哒按入 + 内侧金属弹片防戳孔特写
       05 mobo_entry:     双手托散热塔斜插入箱先贴合后置 I/O 口 → 再平稳垂直落座 9 颗黄铜铜柱
       06 screw_torque:   先锁最中央定位孔 → 对角星型顺序依次锁紧 9 颗 M3 细牙螺丝（刚紧即停）
       07 outro:          主板稳固入箱四步复盘 + 全模组电源 EP06 预告
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  inv, easeInOut, easeOut, lerp,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures, createNvmeLabelTexture, createPsuLabelTexture,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP05 EPISODE_TIMELINE');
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

function makeLabelPlane(text, sub, accentHex, w = 2.0, h = 0.62) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e172a'; ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentHex; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 148);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 18, 160);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '800 44px "Microsoft YaHei","Segoe UI",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(text, 36, 72);
  ctx.fillStyle = '#CBD5E1'; ctx.font = '600 28px Consolas,"Microsoft YaHei",sans-serif';
  ctx.fillText(sub, 36, 126);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.08 })
  );
}

function makeTraySilkscreenTex() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#253247'; ctx.fillRect(0, 0, 1024, 768);
  ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 2;
  for (let x = 64; x < 1024; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 768); ctx.stroke(); }
  for (let y = 64; y < 768; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(56,189,248,0.55)'; ctx.lineWidth = 5;
  ctx.strokeRect(110, 80, 620, 580);
  ctx.fillStyle = 'rgba(226,232,240,0.8)'; ctx.font = '800 32px Consolas,monospace';
  ctx.fillText('ATX 9-STANDOFF LAYOUT', 135, 130);
  ctx.fillStyle = 'rgba(251,191,36,0.85)'; ctx.font = '700 26px Consolas,monospace';
  ctx.fillText('A = ATX   M = mATX   I = ITX', 135, 635);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ==================== 1) 平躺敞开式中塔机箱主舞台 (gCaseStage) ==================== */
const gCaseStage = new THREE.Group();
scene.add(gCaseStage);

const caseBody = new THREE.Group();
gCaseStage.add(caseBody);

// 机箱尺寸：X 左右(-2.85=后壁I/O, +2.95=前板进风)，Z 前后(-2.55=顶盖, +2.65=底板电源仓)，Y 上下(0=托盘底, 1.95=开口顶边)
const trayMesh = new THREE.Mesh(
  new RoundedBoxGeometry(5.8, 0.14, 5.2, 2, 0.02),
  new THREE.MeshStandardMaterial({ map: makeTraySilkscreenTex(), metalness: 0.52, roughness: 0.42 })
);
trayMesh.position.set(0.05, 0.0, 0.05);
trayMesh.receiveShadow = true; trayMesh.castShadow = true;
caseBody.add(trayMesh);

// 托盘下方的背线暗舱框架
const backChamber = new THREE.Mesh(new RoundedBoxGeometry(5.82, 0.34, 5.22, 2, 0.02), mats.anodizedDark);
backChamber.position.set(0.05, -0.24, 0.05);
backChamber.receiveShadow = true;
caseBody.add(backChamber);

// 左侧后壁（含矩形 I/O 窗口缺口！）
const rearWallTop = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.85, 1.35, 2, 0.02), mats.anodizedGunmetal);
rearWallTop.position.set(-2.78, 0.92, -1.88); rearWallTop.castShadow = true;
const rearWallBot = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.85, 2.35, 2, 0.02), mats.anodizedGunmetal);
rearWallBot.position.set(-2.78, 0.92, 1.48); rearWallBot.castShadow = true;
const rearWallRimHi = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.72, 1.62, 2, 0.02), mats.anodizedGunmetal);
rearWallRimHi.position.set(-2.78, 1.48, -0.42);
const rearWallRimLo = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.20, 1.62, 2, 0.02), mats.anodizedGunmetal);
rearWallRimLo.position.set(-2.78, 0.10, -0.42);
caseBody.add(rearWallTop, rearWallBot, rearWallRimHi, rearWallRimLo);

// 发光青框标出后置 I/O 挡板窗口
const ioCutoutGlow = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(0.20, 0.88, 1.56)),
  new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
);
ioCutoutGlow.position.set(-2.78, 0.65, -0.42);
caseBody.add(ioCutoutGlow);

// 前壁 & 顶壁 & 面向镜头侧低剖视边沿（保证托盘 9 颗铜柱与 I/O 挡板 100% 无遮挡！）
const frontWall = new THREE.Mesh(new RoundedBoxGeometry(0.16, 1.85, 5.2, 2, 0.02), mats.anodizedDark);
frontWall.position.set(2.88, 0.92, 0.05); frontWall.castShadow = true;
const topWall = new THREE.Mesh(new RoundedBoxGeometry(5.8, 1.85, 0.14, 2, 0.02), mats.anodizedDark);
topWall.position.set(0.05, 0.92, -2.50); topWall.castShadow = true;
const botWall = new THREE.Mesh(new RoundedBoxGeometry(5.8, 0.28, 0.14, 2, 0.02), mats.anodizedGunmetal);
botWall.position.set(0.05, 0.14, 2.58); botWall.castShadow = true;
const psuShroud = new THREE.Mesh(
  new RoundedBoxGeometry(5.48, 0.46, 0.92, 2, 0.03),
  new THREE.MeshPhysicalMaterial({ color: 0x334155, transparent: true, opacity: 0.42, roughness: 0.25, metalness: 0.4, depthWrite: false })
);
psuShroud.position.set(0.05, 0.24, 2.04);
const psuShroudEdge = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(5.48, 0.46, 0.92)),
  new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
);
psuShroudEdge.position.copy(psuShroud.position);
caseBody.add(frontWall, topWall, botWall, psuShroud, psuShroudEdge);

// 2 个机箱橡胶过线孔（主板右侧）
for (const gz of [-1.2, 0.15]) {
  const grommet = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.18, 0.85, 2, 0.04), mats.cavityBlack);
  grommet.position.set(1.85, 0.02, gz);
  caseBody.add(grommet);
}

// 机箱自带杂乱线材（vo_03 演示拨到背面腾空主舱！）
const looseCables = new THREE.Group();
const cabCols = [0x38bdf8, 0xfbbf24, 0x94a3b8, 0x34d399];
for (let i = 0; i < 4; i++) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.4, 0.22, -1.6 + i * 0.55),
    new THREE.Vector3(1.1, 0.36 + (i % 2) * 0.12, -0.9 + i * 0.45),
    new THREE.Vector3(0.2, 0.25, -0.4 + i * 0.42),
    new THREE.Vector3(1.85, 0.10, -0.9 + i * 0.35)
  ]);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 22, 0.045, 8, false),
    new THREE.MeshStandardMaterial({ color: cabCols[i], roughness: 0.45, metalness: 0.2 })
  );
  looseCables.add(wire);
}
caseBody.add(looseCables);

// 可拆卸钢化玻璃前侧板 + 金属背侧板（vo_03 拆板演示）
const glassSidePanel = new THREE.Mesh(
  new RoundedBoxGeometry(5.68, 0.06, 5.05, 2, 0.015),
  new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.15 })
);
glassSidePanel.position.set(0.05, 1.88, 0.05);
const glassRim = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(5.68, 0.07, 5.05)),
  new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 })
);
glassSidePanel.add(glassRim);
caseBody.add(glassSidePanel);

const steelBackPanel = new THREE.Mesh(new RoundedBoxGeometry(5.68, 0.06, 5.05, 2, 0.015), mats.anodizedGunmetal);
steelBackPanel.position.set(0.05, -0.44, 0.05);
caseBody.add(steelBackPanel);

// ---------- 9 颗标准 ATX 黄铜铜柱（3×3 阵列） + 1 颗红闪多余铜柱 + 六角套筒 ----------
// 坐标对齐主板水平放置时的 9 个孔位 (主板旋转 90° 后 X: -2.25..+1.35, Z: -1.95..+1.25)
const standoffCoords = [
  [-0.45, -0.35], // #0 最中央定位孔（先拧！）
  [-2.05, -1.75], // #1 左上
  [1.15, 1.05],   // #2 右下
  [1.15, -1.75],  // #3 右上
  [-2.05, 1.05],  // #4 左下
  [-0.45, -1.75], // #5 中上
  [-0.45, 1.05],  // #6 中下
  [-2.05, -0.35], // #7 左中
  [1.15, -0.35]   // #8 右中
];

const standoffs = [];
const standoffRings = [];
for (const [sx, sz] of standoffCoords) {
  const sg = new THREE.Group();
  sg.position.set(sx, 0.07, sz);
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 6), mats.lgaGold);
  hex.position.y = 0.17; hex.castShadow = true; sg.add(hex);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.36, 12), mats.cavityBlack);
  hole.position.y = 0.17; sg.add(hole);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.13, 0.22, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.35; sg.add(ring);
  caseBody.add(sg);
  standoffs.push(sg);
  standoffRings.push(ring);
}

// 致命多余铜柱（位于 ATX 无孔位处，红闪报警！）
const extraStandoff = new THREE.Group();
extraStandoff.position.set(0.35, 0.07, 0.42);
const exHex = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.36, 6), mats.glowRed);
exHex.position.y = 0.18; exHex.castShadow = true; extraStandoff.add(exHex);
const exRing = new THREE.Mesh(
  new THREE.RingGeometry(0.16, 0.34, 24),
  new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
exRing.rotation.x = -Math.PI / 2; exRing.position.y = 0.38; extraStandoff.add(exRing);
caseBody.add(extraStandoff);

// 六角套筒拆卸工具
const nutDriver = new THREE.Group();
const ndSock = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 6), mats.chrome);
ndSock.position.y = 0.21;
const ndShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.1, 16), mats.brushedNickel);
ndShaft.position.y = 0.92;
const ndHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.92, 18), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 }));
ndHandle.position.y = 1.88;
nutDriver.add(ndSock, ndShaft, ndHandle);
nutDriver.visible = false;
caseBody.add(nutDriver);

// ---------- 分体式金属 I/O 挡板（含 USB/网口镂空 + 金属防静电小弹片！） ----------
const ioShield = new THREE.Group();
const ioPlate = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.78, 1.48, 2, 0.01), mats.brushedNickel);
ioPlate.castShadow = true; ioShield.add(ioPlate);
// 镂空接口黑洞（USB、HDMI、RJ45 网口、音频孔）
for (let i = 0; i < 4; i++) {
  const portHole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), mats.cavityBlack);
  portHole.position.set(0, 0.14 - (i % 2) * 0.30, -0.45 + i * 0.30);
  ioShield.add(portHole);
}
// 内侧金属小弹片（琥珀高光提醒切勿戳进接口！）
const ioTabs = [];
for (let i = 0; i < 3; i++) {
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.09), mats.glowGold);
  tab.position.set(0.10, 0.18, -0.35 + i * 0.35);
  tab.rotation.z = 0.42;
  ioShield.add(tab);
  ioTabs.push(tab);
}
const ioSnapRing = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.72, 32),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
ioSnapRing.rotation.y = Math.PI / 2;
ioSnapRing.position.set(-0.08, 0, 0);
ioShield.add(ioSnapRing);
ioShield.position.set(-1.75, 0.65, -0.42);
caseBody.add(ioShield);

// ---------- 完整核心平台总成（主板+CPU+双DDR5+M.2+塔式风冷） ----------
const moboAssembly = new THREE.Group();
const mbRig = HW3D.buildFullMotherboard(mats, boxTex);
// 让主板宽 3.85 × 3.25 贴合 ATX 9 铜柱区（横放旋转使 I/O 装甲朝左侧 -X 后壁！）
const mbInner = new THREE.Group();
mbInner.scale.set(0.68, 0.68, 0.64);
mbInner.add(mbRig.root);
const cpuM = HW3D.buildCpu(mats); cpuM.position.copy(mbRig.sockPos).add(new THREE.Vector3(0, 0.05, 0)); mbInner.add(cpuM);
const ramA = HW3D.buildRamStick(mats, { hue: 0.54 }); ramA.rotation.y = Math.PI / 2; ramA.position.set(1.11, 0.22, -0.88); mbInner.add(ramA);
const ramB = HW3D.buildRamStick(mats, { hue: 0.12 }); ramB.rotation.y = Math.PI / 2; ramB.position.set(1.61, 0.22, -0.88); mbInner.add(ramB);
const ssdM = HW3D.buildNvmeSsd(mats, nvmeTex); ssdM.position.copy(mbRig.m2Pos).add(new THREE.Vector3(0, 0.02, 0)); mbInner.add(ssdM);
const coolerM = HW3D.buildTowerCooler(mats);
coolerM.position.copy(mbRig.sockPos).add(new THREE.Vector3(0, 0.15, 0));
coolerM.userData.peelFilm.visible = false;
mbInner.add(coolerM);
moboAssembly.add(mbInner);
moboAssembly.position.set(-0.45, 0.48, -0.35);
caseBody.add(moboAssembly);

// ---------- 9 颗 M3 主板细牙锁紧螺丝 + 编号脉冲光环 + PH2 磁吸螺丝刀 ----------
const moboScrews = [];
for (let i = 0; i < standoffCoords.length; i++) {
  const [sx, sz] = standoffCoords[i];
  const sc = new THREE.Group();
  sc.position.set(sx, 0.85, sz);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 18), mats.chrome);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.06, 18), mats.chrome);
  head.position.y = 0.04;
  const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.018), mats.cavityBlack); slot1.position.y = 0.072;
  const slot2 = slot1.clone(); slot2.rotation.y = Math.PI / 2;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 12), mats.brushedNickel);
  shaft.position.y = -0.07;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.13, 0.23, 24),
    new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfbbf24 : 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
  sc.add(flange, head, slot1, slot2, shaft, ring);
  sc.visible = false;
  sc.userData.ring = ring;
  caseBody.add(sc);
  moboScrews.push(sc);
}

// PH2 十字磁吸螺丝刀
const ph2Driver = new THREE.Group();
const dBit = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 1.35, 16), mats.chrome);
dBit.position.y = 0.68;
const dHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 1.05, 18), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 }));
dHandle.position.y = 1.85;
ph2Driver.add(dBit, dHandle);
ph2Driver.visible = false;
caseBody.add(ph2Driver);

// EP06 电源预告模型
const psuPreview = HW3D.buildModularPsu(mats, psuTex);
psuPreview.position.set(2.3, 0.0, 2.45);
psuPreview.rotation.y = -0.55;
psuPreview.visible = false;
gCaseStage.add(psuPreview);

/* ==================== 2) 微距细牙 M3 vs 粗牙 6-32 螺丝对比舞台 (gScrewCompare) ==================== */
const gScrewCompare = new THREE.Group();
gScrewCompare.visible = false;
scene.add(gScrewCompare);

const ped = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.22, 3.4, 3, 0.04), mats.anodizedDark);
ped.position.set(0, -0.08, 0); ped.receiveShadow = true; gScrewCompare.add(ped);

// 左侧：M3 主板细牙圆头带垫片螺丝（12 圈密螺纹）
const macroM3 = new THREE.Group();
macroM3.position.set(-1.65, 1.48, 0);
const m3Flange = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 32), mats.chrome);
m3Flange.position.y = 0.64; m3Flange.castShadow = true;
const m3Dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.chrome);
m3Dome.position.y = 0.70; m3Dome.castShadow = true;
const m3Shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.45, 24), mats.brushedNickel);
m3Shaft.position.y = -0.14; m3Shaft.castShadow = true;
macroM3.add(m3Flange, m3Dome, m3Shaft);
for (let i = 0; i < 12; i++) {
  const th = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 10, 28), mats.glowCyan);
  th.rotation.x = Math.PI / 2 + 0.06;
  th.position.y = 0.45 - i * 0.11;
  macroM3.add(th);
}
const m3Lbl = makeLabelPlane('M3 细牙圆头带垫片', '螺纹细密 · 专锁主板铜柱 ✓', '#38BDF8', 2.4, 0.72);
m3Lbl.position.set(-1.65, 0.36, 1.25); m3Lbl.rotation.x = -0.45;
gScrewCompare.add(macroM3, m3Lbl);

// 右侧：6-32 粗牙六角电源/显卡螺丝（5 圈稀螺纹）
const macro632 = new THREE.Group();
macro632.position.set(1.65, 1.48, 0);
const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.44, 6), mats.anodizedGunmetal);
hexHead.position.y = 0.80; hexHead.castShadow = true;
const hexFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.10, 28), mats.brushedNickel);
hexFlange.position.y = 0.56;
const cShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 1.45, 24), mats.brushedSteel);
cShaft.position.y = -0.18; cShaft.castShadow = true;
macro632.add(hexHead, hexFlange, cShaft);
for (let i = 0; i < 5; i++) {
  const th = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.058, 10, 28), mats.glowGold);
  th.rotation.x = Math.PI / 2 + 0.12;
  th.position.y = 0.36 - i * 0.25;
  macro632.add(th);
}
const cLbl = makeLabelPlane('6-32 粗牙六角大头', '螺纹稀疏 · 专锁电源/显卡', '#FBBF24', 2.4, 0.72);
cLbl.position.set(1.65, 0.36, 1.25); cLbl.rotation.x = -0.45;
gScrewCompare.add(macro632, cLbl);

// 中央禁止混用红柱
const midWarn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.06), mats.glowRed);
midWarn.position.set(0, 1.32, 0);
gScrewCompare.add(midWarn);

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP05 · CASE & STANDOFF', title: '主板安全入箱四步', accent: '#38BDF8',
    items: [
      { badge: '1', l1: '拆双侧板平躺机箱', l2: '线材拨背舱 · 分清细牙粗牙' },
      { badge: '2', l1: '核对 9 颗黄铜铜柱', l2: '拆除多余铜柱彻底防短路', danger: true },
      { badge: '3', l1: '装分体式 I/O 挡板', l2: '由内向外咔哒按死 · 防弹片' },
      { badge: '4', l1: '斜插对齐 → 对角拧固', l2: '先定中心孔 · 刚紧即停不滑丝', ok: true }
    ]
  },
  {
    kicker: 'STEP 01 · PREPARATION', title: '机箱平躺 & 螺丝分类', accent: '#FBBF24',
    items: [
      { badge: '✓', l1: '机箱必须平躺桌面', l2: '切勿立着装板 · 线材先拨背舱', ok: true },
      { badge: 'M3', l1: '主板细牙带垫圆头', l2: '螺纹细密 · 专配机箱黄铜铜柱' },
      { badge: '6#', l1: '6-32 粗牙六角大头', l2: '螺纹稀疏 · 专锁电源与显卡' },
      { badge: '!', l1: '严禁细牙粗牙混拧', l2: '硬拧瞬间滑丝或顶裂主板孔', danger: true }
    ]
  },
  {
    kicker: 'STEP 02 · CRITICAL SAFETY', title: '核对 9 颗铜柱防短路', accent: '#FB7185',
    items: [
      { badge: '9', l1: '标准 ATX = 9 颗铜柱', l2: '与主板 9 个金属圆孔 100% 对应', ok: true },
      { badge: '!', l1: '多余铜柱必须立刻拧除', l2: '顶破主板背面走线通电即烧板', danger: true },
      { badge: '🔧', l1: '用附赠六角套筒拧拆', l2: '小板(mATX)换位也要同步核对' }
    ]
  },
  {
    kicker: 'STEP 03 · I/O SHIELD', title: '后置 I/O 挡板防漏避坑', accent: '#38BDF8',
    items: [
      { badge: 'A', l1: '一体式预装免操心', l2: '中高端主板已直接焊死在主板边', ok: true },
      { badge: 'B', l1: '分体铁片必须先装!', l2: '从机箱内侧向外四边按出咔哒声' },
      { badge: '!', l1: '检查金属接地小弹片', l2: '切勿让弹片戳进 USB 或网口内', danger: true }
    ]
  },
  {
    kicker: 'STEP 04 · MOBO ENTRY', title: '斜插贴合 I/O → 平稳落座', accent: '#34D399',
    items: [
      { badge: '1', l1: '托稳散热塔与主板边', l2: '切勿单手只拎内存条或供电装甲' },
      { badge: '2', l1: '先微斜对准后置 I/O', l2: '确认音频/USB/网口无弹片遮挡', ok: true },
      { badge: '!', l1: '垂直落平 · 严禁拖刮', l2: '切勿压着铜柱来回摩擦刮断电容', danger: true }
    ]
  },
  {
    kicker: 'STEP 05 · STAR TORQUE', title: '中心定位 → 对角轻拧 9 颗', accent: '#FBBF24',
    items: [
      { badge: '1', l1: '先拧最中央定位孔', l2: '一键挂稳整板防止歪斜位移', ok: true },
      { badge: '2', l1: '按对角星型锁其余 8 颗', l2: '四角 → 四边受力最均匀不变形' },
      { badge: '!', l1: '拧到刚贴合微紧即停', l2: '严禁暴力猛拧压裂多层 PCB', danger: true }
    ]
  },
  {
    kicker: 'NEXT EPISODE · EP06', title: '主板入箱完工 · 电源预告', accent: '#38BDF8',
    items: [
      { badge: '✓', l1: '9 颗铜柱零短路隐患', l2: 'I/O 严丝合缝 · 9 颗螺丝到位', ok: true },
      { badge: '→', l1: '下集 EP06 全模组电源', l2: '原装模组线铁律与防呆 8Pin' },
      { badge: '→', l1: '背线黄金预穿顺序', l2: '风扇朝下独立进风 + 先穿 CPU 线' }
    ]
  }
];

/* ==================== 主帧求值 seek(t) ==================== */
function sceneIndexAt(t) {
  for (let i = SCENES.length - 1; i >= 0; i--) if (t >= SCENES[i].start) return i;
  return 0;
}

const c03 = cueAt('vo_03'), c04 = cueAt('vo_04');
const c05 = cueAt('vo_05'), c06 = cueAt('vo_06');
const c07 = cueAt('vo_07'), c08 = cueAt('vo_08');
const c09 = cueAt('vo_09'), c10 = cueAt('vo_10');
const c11 = cueAt('vo_11'), c12 = cueAt('vo_12');

function seek(tRaw) {
  const t = Math.max(0, Math.min(DURATION, tRaw));
  const idx = sceneIndexAt(t);
  const sc = SCENES[idx];
  const lp = inv(sc.start, sc.end, t);

  const showScrewMacro = (idx === 1 && t >= c04.start);
  gCaseStage.visible = !showScrewMacro;
  gScrewCompare.visible = showScrewMacro;

  // 默认状态重置
  glassSidePanel.visible = false;
  steelBackPanel.visible = false;
  looseCables.visible = false;
  nutDriver.visible = false;
  ph2Driver.visible = false;
  psuPreview.visible = false;
  ioCutoutGlow.material.opacity = 0;
  ioSnapRing.material.opacity = 0;
  exRing.material.opacity = 0;
  standoffRings.forEach(r => { r.material.opacity = 0; });
  moboScrews.forEach(s => { s.visible = false; s.userData.ring.material.opacity = 0; });
  caseBody.rotation.set(0, 0, 0);
  caseBody.position.set(0, 0.45, 0);

  // ---------- Scene 01: intro ----------
  if (idx === 0) {
    ioShield.visible = true;
    ioShield.position.set(-2.76, 0.65, -0.42);
    extraStandoff.visible = false;
    moboAssembly.visible = true;
    moboAssembly.position.set(-0.45, 1.55 + Math.sin(t * 2.2) * 0.10, -0.35);
    moboAssembly.rotation.set(0, 0, -0.06);
  }
  // ---------- Scene 02: case_prep (vo_03 拆板平躺 + vo_04 螺丝对比) ----------
  else if (idx === 1) {
    if (!showScrewMacro) {
      const p3 = inv(c03.start, c03.end, t);
      glassSidePanel.visible = true;
      steelBackPanel.visible = true;
      looseCables.visible = true;
      moboAssembly.visible = false;
      ioShield.visible = false;
      extraStandoff.visible = true;
      extraStandoff.position.set(0.35, 0.07, 0.42);

      // 拆走玻璃侧板与钢背板
      const openP = easeInOut(inv(0.10, 0.52, p3));
      glassSidePanel.position.set(0.05, lerp(1.88, 3.65, openP), lerp(0.05, 1.85, openP));
      glassSidePanel.material.opacity = lerp(0.34, 0.06, openP);
      steelBackPanel.position.set(0.05, lerp(-0.44, -1.65, openP), 0.05);
      // 拨走线材到背舱
      const cabP = easeInOut(inv(0.55, 0.92, p3));
      looseCables.position.set(lerp(0, 1.35, cabP), lerp(0, -0.32, cabP), 0);
    } else {
      const p4 = inv(c04.start, c04.end, t);
      macroM3.rotation.y = p4 * Math.PI * 2.5;
      macro632.rotation.y = -p4 * Math.PI * 2.5;
      macroM3.position.y = 1.55 + Math.sin(t * 2.8) * 0.06;
      macro632.position.y = 1.55 - Math.sin(t * 2.8) * 0.06;
    }
  }
  // ---------- Scene 03: standoff_audit (vo_05 9颗亮检 + vo_06 红闪多余铜柱拧除) ----------
  else if (idx === 2) {
    moboAssembly.visible = false;
    ioShield.visible = false;
    extraStandoff.visible = true;
    const p5 = inv(c05.start, c05.end, t);
    const p6 = inv(c06.start, c06.end, t);
    standoffRings.forEach((r, i) => {
      const hit = inv(i * 0.09, i * 0.09 + 0.14, p5);
      r.material.opacity = hit * (0.65 + 0.35 * Math.sin(t * 6 + i));
    });
    if (t < c06.start) {
      extraStandoff.position.set(0.35, 0.07, 0.42);
      exRing.material.opacity = 0.25 + 0.25 * Math.sin(t * 8);
    } else {
      exRing.material.opacity = (1 - easeOut(inv(0.55, 0.85, p6))) * (0.55 + 0.45 * Math.sin(t * 14));
      nutDriver.visible = true;
      const desc = easeInOut(inv(0.15, 0.38, p6));
      const unscrew = easeInOut(inv(0.38, 0.85, p6));
      const yLift = lerp(0.07, 2.35, unscrew);
      extraStandoff.position.set(0.35, yLift, 0.42);
      extraStandoff.rotation.y = unscrew * Math.PI * 8;
      nutDriver.position.set(0.35, lerp(2.55, 0.32, desc) + (yLift - 0.07), 0.42);
      nutDriver.rotation.y = unscrew * Math.PI * 8;
    }
  }
  // ---------- Scene 04: io_shield (vo_07 辨识 + vo_08 内向外咔哒按紧与弹片警示) ----------
  else if (idx === 3) {
    moboAssembly.visible = false;
    extraStandoff.visible = false;
    ioShield.visible = true;
    ioCutoutGlow.material.opacity = 0.55 + 0.35 * Math.sin(t * 6);
    if (t < c08.start) {
      const p7 = inv(c07.start, c07.end, t);
      ioShield.position.set(lerp(-1.25, -1.78, easeInOut(p7)), 0.72 + Math.sin(t * 2.5) * 0.06, -0.42);
    } else {
      const p8 = inv(c08.start, c08.end, t);
      const push = easeInOut(inv(0.08, 0.52, p8));
      ioShield.position.set(lerp(-1.78, -2.76, push), 0.65, -0.42);
      const snap = inv(0.48, 0.60, p8) * (1 - inv(0.60, 0.88, p8));
      ioSnapRing.material.opacity = snap * 0.95;
      ioSnapRing.scale.setScalar(0.85 + snap * 0.45);
      // 弹片脉冲高亮提醒勿戳入接口
      const tabPulse = easeInOut(inv(0.56, 0.95, p8));
      ioTabs.forEach((tb, i) => {
        tb.rotation.z = lerp(0.42, 0.78, tabPulse);
        tb.scale.setScalar(1 + 0.2 * Math.sin(t * 10 + i) * tabPulse);
      });
    }
  }
  // ---------- Scene 05: mobo_entry (vo_09 斜插对齐 I/O + vo_10 平稳落座 9 铜柱) ----------
  else if (idx === 4) {
    extraStandoff.visible = false;
    ioShield.visible = true;
    ioShield.position.set(-2.76, 0.65, -0.42);
    moboAssembly.visible = true;
    standoffRings.forEach((r, i) => { r.material.opacity = 0.42 + 0.25 * Math.sin(t * 5 + i); });

    if (t < c10.start) {
      const p9 = easeInOut(inv(c09.start, c09.end, t));
      moboAssembly.position.set(lerp(0.55, -0.42, p9), lerp(1.95, 0.72, p9), -0.35);
      moboAssembly.rotation.set(0, 0, lerp(-0.34, -0.22, p9));
      ioCutoutGlow.material.opacity = 0.65;
    } else {
      const p10 = easeInOut(inv(c10.start, c10.end - 1.2, t));
      moboAssembly.position.set(-0.45, lerp(0.72, 0.48, p10), -0.35);
      moboAssembly.rotation.set(0, 0, lerp(-0.22, 0, p10));
    }
  }
  // ---------- Scene 06: screw_torque (vo_11 中心→对角星型 + vo_12 刚紧即停) ----------
  else if (idx === 5) {
    extraStandoff.visible = false;
    ioShield.visible = true;
    ioShield.position.set(-2.76, 0.65, -0.42);
    moboAssembly.visible = true;
    moboAssembly.position.set(-0.45, 0.48, -0.35);
    moboAssembly.rotation.set(0, 0, 0);

    const totalP = inv(c11.start, c12.end - 0.8, t);
    const activeIdx = Math.min(8, Math.floor(totalP * 9));
    ph2Driver.visible = true;

    moboScrews.forEach((sc, i) => {
      const segStart = i / 9;
      const segEnd = (i + 1) / 9;
      const sp = inv(segStart, segEnd, totalP);
      if (totalP >= segStart) {
        sc.visible = true;
        const drop = easeInOut(inv(0, 0.45, sp));
        const turn = easeInOut(inv(0.45, 0.95, sp));
        sc.position.y = lerp(1.22, 0.56, drop) - turn * 0.04;
        sc.rotation.y = turn * Math.PI * 6;
        sc.userData.ring.material.opacity = (i === activeIdx) ? (0.65 + 0.35 * Math.sin(t * 10)) : 0.42;
      }
      if (i === activeIdx) {
        const [ax, az] = standoffCoords[i];
        ph2Driver.position.set(ax, sc.position.y + 0.08, az);
        ph2Driver.rotation.y = sc.rotation.y;
      }
    });
  }
  // ---------- Scene 07: outro ----------
  else {
    extraStandoff.visible = false;
    ioShield.visible = true;
    ioShield.position.set(-2.76, 0.65, -0.42);
    moboAssembly.visible = true;
    moboAssembly.position.set(-0.45, 0.48, -0.35);
    moboScrews.forEach(sc => { sc.visible = true; sc.position.y = 0.52; sc.userData.ring.material.opacity = 0.55; });
    // 机箱微仰展示 + 全模组电源预告登场（清晰分离无穿插）
    caseBody.rotation.x = lerp(0.0, 0.42, easeInOut(inv(0.05, 0.45, lp)));
    caseBody.position.set(-1.35, 0.72, -0.45);
    psuPreview.visible = true;
    psuPreview.position.set(2.75, 0.15 + Math.sin(t * 2.2) * 0.06, 0.85);
    psuPreview.rotation.y = -0.38 + lp * 0.35;
  }

  // 风扇轻转（场景 01/07）
  if (coolerM.userData.fan) coolerM.userData.fan.rotation.y = t * 3.5;

  // ---------- 7 场机位运镜（严格保留右侧玻璃卡净空 x < 1360） ----------
  let yaw = -0.35, dist = 9.4, elev = 5.4, tx = 0.85, ty = 0.65, tz = -0.15;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.36, 0.18, lp); dist = 10.6; elev = 6.2; tx = 0.85; ty = 0.65; tz = -0.15;
    callouts.push(
      { pos: new THREE.Vector3(-0.45, 2.65, -0.35), label: '核心平台总成待入箱', accent: '#38BDF8', offX: -120, offY: -55 },
      { pos: new THREE.Vector3(-2.78, 1.15, -0.42), label: '后置 I/O 窗口', accent: '#FBBF24', offX: -80, offY: -55 }
    );
  } else if (idx === 1) {
    if (!showScrewMacro) {
      yaw = lerp(-0.35, 0.22, inv(c03.start, c03.end, t)); dist = 10.8; elev = 6.2; tx = 0.90; ty = 0.95; tz = 0.10;
      callouts.push(
        { pos: new THREE.Vector3(0.05, 2.85, 0.6), label: '拆双侧板 + 机箱平躺桌面', accent: '#38BDF8', offX: -95, offY: -45 },
        { pos: new THREE.Vector3(1.5, 0.72, -0.35), label: '线材全拨背舱腾空主舱', accent: '#FBBF24', offX: 30, offY: 55 }
      );
    } else {
      lights.frontFill.intensity = 1.85;
      yaw = lerp(-0.18, 0.18, inv(c04.start, c04.end, t)); dist = 7.4; elev = 2.6; tx = 0.75; ty = 1.25; tz = 0.15;
      callouts.push(
        { pos: new THREE.Vector3(-1.65, 2.45, 0), label: 'M3 细牙 = 主板螺丝', accent: '#38BDF8', offX: -95, offY: -45 },
        { pos: new THREE.Vector3(1.65, 2.45, 0), label: '6-32 粗牙 = 电源/显卡', accent: '#FBBF24', offX: 35, offY: -45 }
      );
    }
  } else if (idx === 2) {
    yaw = lerp(-0.22, 0.20, lp); dist = 8.4; elev = 6.6; tx = 0.55; ty = 0.45; tz = -0.15;
    callouts.push(
      { pos: new THREE.Vector3(-2.05, 0.82, -1.75), label: 'ATX 标准 9 颗黄铜铜柱', accent: '#34D399', offX: -70, offY: -65 },
      { pos: new THREE.Vector3(0.35, 0.95, 0.42), label: t < c06.start ? '核对主板孔位一一对应' : '拆除多余铜柱防通电短路!', accent: '#FB7185', offX: 45, offY: 65 }
    );
  } else if (idx === 3) {
    yaw = lerp(0.68, 1.02, lp); dist = 5.6; elev = 3.1; tx = -1.65; ty = 0.85; tz = -0.32;
    callouts.push(
      { pos: new THREE.Vector3(-2.76, 1.28, -0.42), label: '从内侧向外咔哒按死', accent: '#38BDF8', offX: -65, offY: -78 },
      { pos: new THREE.Vector3(-2.48, 0.98, -0.15), label: '金属小弹片切勿戳入 USB!', accent: '#FBBF24', offX: 75, offY: 65 }
    );
  } else if (idx === 4) {
    yaw = lerp(-0.28, 0.22, lp); dist = 9.0; elev = 5.8; tx = 0.65; ty = 0.85; tz = -0.20;
    callouts.push(
      { pos: new THREE.Vector3(-2.65, 1.25, -0.42), label: '先微斜贴合后置 I/O', accent: '#38BDF8', offX: -80, offY: -65 },
      { pos: new THREE.Vector3(0.85, 0.85, 0.55), label: t < c10.start ? '双手托散热塔轻放' : '平稳落座 · 严禁拖刮!', accent: t < c10.start ? '#34D399' : '#FB7185', offX: 35, offY: 55 }
    );
  } else if (idx === 5) {
    yaw = lerp(-0.20, 0.20, lp); dist = 8.4; elev = 6.5; tx = 0.55; ty = 0.55; tz = -0.22;
    callouts.push(
      { pos: new THREE.Vector3(-0.45, 1.15, -0.35), label: '① 先拧最中央定位孔', accent: '#FBBF24', offX: -125, offY: -85 },
      { pos: new THREE.Vector3(1.15, 0.98, 1.05), label: '② 对角星型拧紧 · 刚紧即停', accent: '#34D399', offX: 25, offY: 62 }
    );
  } else {
    yaw = lerp(-0.26, 0.14, lp); dist = 11.4; elev = 4.6; tx = 1.15; ty = 1.05; tz = 0.05;
    callouts.push(
      { pos: new THREE.Vector3(-1.45, 2.05, -0.45), label: '主板 9 孔锁固 100% 完成', accent: '#34D399', offX: -95, offY: -60 },
      { pos: new THREE.Vector3(2.75, 1.55, 0.85), label: '下集 EP06 · 全模组电源走线', accent: '#FBBF24', offX: -10, offY: -68 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_case_prep', Number((cueAt('vo_04').start + 6.5).toFixed(2))],
  ['03_standoff_audit', Number((cueAt('vo_06').start + 6.8).toFixed(2))],
  ['04_io_shield', Number((cueAt('vo_08').start + 7.5).toFixed(2))],
  ['05_mobo_entry', Number((cueAt('vo_09').start + 6.5).toFixed(2))],
  ['06_screw_torque', Number((cueAt('vo_11').start + 7.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
