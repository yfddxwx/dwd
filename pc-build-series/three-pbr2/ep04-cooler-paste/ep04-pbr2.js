/* =========================================================================
   three-pbr2/ep04-cooler-paste/ep04-pbr2.js —— EP04《散热器与硅脂安装实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（150.347s，零重配音）
   - 7 大专属写实机械舞台：
       01 intro:             主板（已装 CPU/双通道 DDR5/M.2）+ 塔式风冷 + 硅脂针管 + 扣具全景
       02 backplate_bracket: Intel X 背板/隔离柱/钢桥 vs AM5 原厂背板拆双黑卡扣
       03 thermal_paste:     金属硅脂针管依次点出「五点梅花」+ 玻璃压板自然摊匀演示
       04 peel_and_mount:    铜底翻转直面镜头撕除红色警告保护膜！+ 左右弹簧螺丝交替 2 圈拧紧
       05 fan_airflow:       独立中空 4 边框 PWM 风扇（光面进风 vs 十字支架出风）+ 内存侧安装与 CPU_FAN 接线
       06 aio_guide:         360 一体水冷顶置冷排 + 双编织水管 + 水平基准线 + 上浮气泡防气阻动画
       07 outro:             EP05 机箱 9 颗黄铜铜柱核对与主板入箱预告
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
if (!TL) throw new Error('缺少 EP04 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#F59E0B' });

const boxTex = createMoboBoxTextures();
const nvmeTex = createNvmeLabelTexture();

function createWarningFilmTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(220, 38, 38, 0.88)';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 56px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARNING!', 256, 178);
  ctx.font = '800 40px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PEEL OFF BEFORE', 256, 256);
  ctx.fillText('INSTALLATION', 256, 308);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('安装前务必撕除保护膜!', 256, 396);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- 1) 主板工作台（已装 CPU + 双通道 DDR5 + M.2 装甲 + CPU_FAN 4Pin 座） ----------
const gWork = new THREE.Group();
scene.add(gWork);

const boxSideMat = new THREE.MeshStandardMaterial({ map: boxTex.side, roughness: 0.78, metalness: 0.04 });
const boxTopMat = new THREE.MeshStandardMaterial({ map: boxTex.top, roughness: 0.80, metalness: 0.03 });
const boxPlainMat = new THREE.MeshStandardMaterial({ color: 0x222f44, roughness: 0.82, metalness: 0.04 });
const moboBox = new THREE.Mesh(
  new THREE.BoxGeometry(6.4, 0.44, 6.8),
  [boxSideMat, boxSideMat, boxTopMat, boxPlainMat, boxSideMat, boxSideMat]
);
moboBox.position.set(0.15, -0.34, 0.0);
moboBox.receiveShadow = true; moboBox.castShadow = true; gWork.add(moboBox);

const pcb = new THREE.Mesh(new RoundedBoxGeometry(5.5, 0.14, 5.9, 3, 0.03), mats.pcb);
pcb.position.set(0.15, -0.07, 0.0);
pcb.receiveShadow = true; pcb.castShadow = true; gWork.add(pcb);

const vrmL = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.50, 2.7, 3, 0.035), mats.anodizedDark);
vrmL.position.set(-1.92, 0.25, -1.1); vrmL.castShadow = true; gWork.add(vrmL);
const vrmT = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.40, 0.56, 3, 0.03), mats.anodizedDark);
vrmT.position.set(-0.35, 0.20, -2.35); vrmT.castShadow = true; gWork.add(vrmT);
const pcie16 = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.20, 0.18, 2, 0.015), mats.stainless);
pcie16.position.set(-0.3, 0.10, 1.55); gWork.add(pcie16);
const m2Armor = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.14, 0.68, 2, 0.02), mats.anodizedGunmetal);
m2Armor.position.set(-0.22, 0.12, 0.52); gWork.add(m2Armor);

// CPU + 双通道 DDR5
const cpuCenter = new THREE.Vector3(-0.35, 0.14, -1.02);
const sockFrame = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.13, 1.66, 2, 0.02), mats.stainless);
sockFrame.position.set(cpuCenter.x, 0.065, cpuCenter.z); gWork.add(sockFrame);
const cpu = HW3D.buildCpu(mats);
cpu.position.copy(cpuCenter); gWork.add(cpu);

const ram1 = HW3D.buildRamStick(mats, { hue: 0.54 }); ram1.rotation.y = Math.PI / 2; ram1.position.set(1.22, 0.18, -0.92); gWork.add(ram1);
const ram2 = HW3D.buildRamStick(mats, { hue: 0.11 }); ram2.rotation.y = Math.PI / 2; ram2.position.set(1.62, 0.18, -0.92); gWork.add(ram2);

// 顶部 CPU_FAN 4-Pin 插针座（发光提示！）
const cpuFanHdr = new THREE.Group();
cpuFanHdr.position.set(0.92, 0.10, -2.35);
const hdrBase = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, 0.18, 2, 0.015), mats.darkPlastic);
cpuFanHdr.add(hdrBase);
for (let i = 0; i < 4; i++) {
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.20, 8), mats.chrome);
  pin.position.set(-0.12 + i * 0.08, 0.10, 0); cpuFanHdr.add(pin);
}
const hdrGlow = new THREE.Mesh(
  new THREE.BoxGeometry(0.56, 0.05, 0.28),
  new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
hdrGlow.position.y = 0.22; cpuFanHdr.add(hdrGlow);
gWork.add(cpuFanHdr);

// ---------- 2) 背板与扣具桥 (Intel X 背板 / 隔离柱 / 双钢桥 / AM5 塑料卡扣) ----------
const bracketGroup = new THREE.Group();
bracketGroup.position.set(cpuCenter.x, 0, cpuCenter.z);
gWork.add(bracketGroup);

const backplate = new THREE.Group();
const bpA = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.06, 0.26, 2, 0.01), mats.anodizedGunmetal);
bpA.rotation.y = Math.PI / 4;
const bpB = bpA.clone(); bpB.rotation.y = -Math.PI / 4;
backplate.add(bpA, bpB);
backplate.position.y = -0.35;
bracketGroup.add(backplate);

const standoffs = [];
for (const [sx, sz] of [[-0.86, -0.92], [0.86, -0.92], [-0.86, 0.92], [0.86, 0.92]]) {
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 16), mats.lgaGold);
  st.position.set(sx, 0.48, sz); st.castShadow = true; bracketGroup.add(st); standoffs.push(st);
}
const bridgeL = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.09, 2.15, 2, 0.015), mats.brushedNickel);
bridgeL.position.set(-0.86, 0.65, 0); bridgeL.castShadow = true;
const bridgeR = bridgeL.clone(); bridgeR.position.x = 0.86;
bracketGroup.add(bridgeL, bridgeR);

// AM5 可拆卸黑色塑料原厂卡扣
const am5ClipL = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 1.85, 2, 0.02), mats.darkPlastic);
am5ClipL.position.set(-0.86, 0.14, 0);
const am5ClipR = am5ClipL.clone(); am5ClipR.position.x = 0.86;
bracketGroup.add(am5ClipL, am5ClipR);

// ---------- 3) 五点梅花导热硅脂系统 + 硅脂针管 + 玻璃压匀板 ----------
const pasteGroup = new THREE.Group();
pasteGroup.position.set(cpuCenter.x, 0.278, cpuCenter.z);
gWork.add(pasteGroup);
const pasteMat = new THREE.MeshStandardMaterial({ color: 0xbac6d6, metalness: 0.48, roughness: 0.22 });
const pasteDotCoords = [[0, 0, 0.105], [-0.24, -0.26, 0.068], [0.24, -0.26, 0.068], [-0.24, 0.26, 0.068], [0.24, 0.26, 0.068]];
const pasteDots = pasteDotCoords.map(([dx, dz, rad]) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), pasteMat);
  m.scale.set(1, 0.45, 1); m.position.set(dx, 0.01, dz); m.visible = false;
  pasteGroup.add(m); return m;
});
const spreadFilm = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.46, 0.025, 32),
  new THREE.MeshStandardMaterial({ color: 0xb0bccd, metalness: 0.45, roughness: 0.25, transparent: true, opacity: 0.0 })
);
spreadFilm.position.y = 0.015; pasteGroup.add(spreadFilm);

const glassPlate = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.04, 1.05),
  new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.32, roughness: 0.06, depthWrite: false })
);
glassPlate.position.set(0, 0.55, 0); glassPlate.visible = false; pasteGroup.add(glassPlate);

// 硅脂针管
const syringe = new THREE.Group();
const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 1.25, 16), mats.brushedNickel);
sBody.position.y = 0.72;
const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 12), mats.darkMetal);
sTip.rotation.x = Math.PI; sTip.position.y = 0.08;
const sPlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 12), mats.glowCyan);
sPlunger.position.y = 1.52;
syringe.add(sBody, sTip, sPlunger);
syringe.rotation.z = -0.25;
syringe.visible = false;
pasteGroup.add(syringe);

// ---------- 4) 精密塔式风冷（带铜底 + 可撕离红色警告保护膜 + 左右弹簧螺丝） ----------
const coolerGroup = new THREE.Group();
coolerGroup.position.set(cpuCenter.x, 1.25, cpuCenter.z);
gWork.add(coolerGroup);

const coldplate = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.16, 1.12, 2, 0.02), mats.copper);
coldplate.position.y = 0.08; coldplate.castShadow = true; coolerGroup.add(coldplate);

// ★ 铜底红色警告保护膜（-Y 面，rotation.x = -1.18 时直面镜头！）
const redFilmMat = new THREE.MeshStandardMaterial({
  map: createWarningFilmTexture(), transparent: true, opacity: 0.94,
  roughness: 0.20, metalness: 0.05, side: THREE.DoubleSide
});
const redFilm = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.08), redFilmMat);
redFilm.rotation.x = Math.PI / 2;
redFilm.position.set(0, -0.015, 0);
coolerGroup.add(redFilm);

for (let x = -1.5; x <= 1.5; x++) {
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.92, 12), mats.copper);
  p1.position.set(x * 0.18, 1.06, -0.24); coolerGroup.add(p1);
  const p2 = p1.clone(); p2.position.z = 0.24; coolerGroup.add(p2);
}
for (let i = 0; i < 12; i++) {
  const fin = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.032, 1.16, 2, 0.006), mats.brushedNickel);
  fin.position.set(0, 0.56 + i * 0.12, 0); fin.castShadow = true; coolerGroup.add(fin);
}
const topCap = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.08, 1.18, 3, 0.02), mats.anodizedDark);
topCap.position.y = 2.02; coolerGroup.add(topCap);

// 左右弹簧锁紧螺丝
const makeSpringScrew = (sx) => {
  const sg = new THREE.Group();
  sg.position.set(sx, 0.58, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 18), mats.chrome);
  sg.add(head);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.022), mats.cavityBlack); s1.position.y = 0.065;
  const s2 = s1.clone(); s2.rotation.y = Math.PI / 2;
  sg.add(s1, s2);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.13, 0.21, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09;
  sg.add(ring); sg.userData.ring = ring;
  return sg;
};
const spScrewL = makeSpringScrew(-0.86);
const spScrewR = makeSpringScrew(0.86);
coolerGroup.add(spScrewL, spScrewR);

// 中空 4 边框真 3D PWM 风扇构建器（绝对不用实心方块挡扇叶！）
function buildHollowPwmFan(size = 1.24) {
  const fg = new THREE.Group();
  const rail = 0.09, dep = 0.22;
  const hBar = new THREE.Mesh(new RoundedBoxGeometry(size, rail, dep, 2, 0.015), mats.anodizedDark);
  const vBar = new THREE.Mesh(new RoundedBoxGeometry(rail, size - rail * 2, dep, 2, 0.015), mats.anodizedDark);
  const t = hBar.clone(); t.position.y = size / 2 - rail / 2;
  const b = hBar.clone(); b.position.y = -size / 2 + rail / 2;
  const l = vBar.clone(); l.position.x = -size / 2 + rail / 2;
  const r = vBar.clone(); r.position.x = size / 2 - rail / 2;
  fg.add(t, b, l, r);

  // 进风侧青环（+Z）vs 出风侧十字塑料支架 & 琥珀环（-Z）
  const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(size * 0.42, 0.022, 8, 32), mats.glowCyan);
  intakeRing.position.z = dep / 2 + 0.01;
  fg.add(intakeRing);

  const exhaustStruts = new THREE.Group();
  exhaustStruts.position.z = -dep / 2 - 0.005;
  for (let i = 0; i < 4; i++) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(size * 0.88, 0.068, 0.032), mats.brushedNickel);
    strut.rotation.z = (i * Math.PI) / 4 + Math.PI / 8;
    exhaustStruts.add(strut);
  }
  const exhaustRing = new THREE.Mesh(new THREE.TorusGeometry(size * 0.42, 0.024, 8, 32), mats.glowGold);
  exhaustRing.position.z = -0.012;
  exhaustStruts.add(exhaustRing);
  fg.add(exhaustStruts);

  // 旋转扇叶组（使用拉丝金属保证暗棚内清晰立体！）
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 20), mats.brushedNickel);
  hub.rotation.x = Math.PI / 2; rotor.add(hub);
  for (let i = 0; i < 7; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.032), mats.brushedSteel);
    const a = (i / 7) * Math.PI * 2;
    bl.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
    bl.rotation.set(0.45, 0, a + 0.25);
    rotor.add(bl);
  }
  fg.add(rotor);
  fg.userData.rotor = rotor;
  return fg;
}

// 挂载在塔体内存侧 (+X) 的 PWM 风扇
const mountedFan = buildHollowPwmFan(1.18);
mountedFan.rotation.y = Math.PI / 2;
mountedFan.position.set(0.76, 1.24, 0);
coolerGroup.add(mountedFan);

// 吹向 I/O 尾部的 3D 风道箭头（内存侧 +X -> 尾排 -X）
const airArrows = [];
const arrGeo = new THREE.ConeGeometry(0.10, 0.28, 10);
arrGeo.rotateZ(Math.PI / 2);
for (let i = 0; i < 3; i++) {
  const a = new THREE.Mesh(arrGeo, i === 0 ? mats.glowCyan : mats.glowGold);
  a.position.set(0.4 - i * 0.7, 1.1 + (i - 1) * 0.28, 0.05);
  a.visible = false;
  coolerGroup.add(a);
  airArrows.push(a);
}

// CPU_FAN 4-Pin 编织供电线
const fanCableCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.42, 0.92, -1.02),
  new THREE.Vector3(0.85, 0.85, -1.65),
  new THREE.Vector3(0.92, 0.35, -2.18),
  new THREE.Vector3(0.92, 0.20, -2.35)
]);
const fanCable = new THREE.Mesh(new THREE.TubeGeometry(fanCableCurve, 32, 0.024, 8, false), mats.glowEmerald);
fanCable.visible = false;
gWork.add(fanCable);

// ---------- 5) 独立 PWM 风扇正反进出风演示组 (vo_09) ----------
const gFanDemo = new THREE.Group();
const demoFan = buildHollowPwmFan(2.35);
demoFan.position.set(0, 1.35, 0);
gFanDemo.add(demoFan);
gFanDemo.visible = false;
scene.add(gFanDemo);

// ---------- 6) 360mm 一体水冷顶置防气阻演示组 (vo_11..12) ----------
const gAio = new THREE.Group();
const aioCase = HW3D.buildMidTowerCase(mats);
aioCase.position.set(-0.35, -0.16, 0);
gAio.add(aioCase);

// 顶部 360mm 冷排核心
const rad = new THREE.Mesh(new RoundedBoxGeometry(2.75, 0.24, 1.15, 2, 0.02), mats.anodizedGunmetal);
rad.position.set(-0.35, 3.68, 0); gAio.add(rad);
// 水冷头泵体
const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 24), mats.anodizedDark);
pump.rotation.x = Math.PI / 2; pump.position.set(-0.55, 2.02, -0.35); gAio.add(pump);
const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 28), mats.glowCyan);
pumpRing.position.set(-0.55, 2.02, -0.22); gAio.add(pumpRing);

// 双根编织水冷管
const hoseCurve1 = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.22, 2.08, -0.28),
  new THREE.Vector3(0.45, 2.45, 0.05),
  new THREE.Vector3(0.85, 3.15, 0.12),
  new THREE.Vector3(0.68, 3.62, 0.12)
]);
const hoseCurve2 = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.22, 1.92, -0.32),
  new THREE.Vector3(0.55, 2.28, -0.12),
  new THREE.Vector3(0.95, 3.05, -0.12),
  new THREE.Vector3(0.82, 3.62, -0.12)
]);
gAio.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve1, 36, 0.048, 10, false), mats.darkPlastic));
gAio.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve2, 36, 0.048, 10, false), mats.darkPlastic));

// 水平高差参考激光线（冷排最高点 > 水冷头）
const lvlLineTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.03, 0.03), mats.glowEmerald);
lvlLineTop.position.set(-0.35, 3.80, 0.96);
const lvlLinePump = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.03, 0.03), mats.glowGold);
lvlLinePump.position.set(-0.35, 2.02, 0.96);
gAio.add(lvlLineTop, lvlLinePump);

// 上浮气泡（沿管路汇聚至冷排最高处）
const bubbles = [];
for (let i = 0; i < 6; i++) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mats.glowCyan);
  gAio.add(b); bubbles.push(b);
}
gAio.visible = false;
scene.add(gAio);

// ---------- 7) 片尾 EP05 机箱 9 颗铜柱预告 ----------
const gOutroCase = new THREE.Group();
const tray = new THREE.Mesh(new RoundedBoxGeometry(3.0, 3.6, 0.14, 2, 0.02), mats.anodizedGunmetal);
tray.position.set(3.45, 1.80, -1.65);
tray.rotation.y = -0.45;
gOutroCase.add(tray);
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 3; c++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 6), mats.glowGold);
    post.rotation.x = Math.PI / 2;
    post.position.set(-0.95 + c * 0.95, -1.25 + r * 1.25, 0.16);
    tray.add(post);
  }
}
gOutroCase.visible = false;
scene.add(gOutroCase);

// ---------- 右侧要点玻璃卡 ----------
const CARDS = [
  {
    kicker: 'OVERVIEW · COOLER & PASTE', title: '散热器与硅脂全流程', accent: '#F59E0B',
    items: [
      { badge: '1', l1: '安装平台对应扣具', l2: 'Intel 装金属背板 · AM5 保留原背板' },
      { badge: '2', l1: '五点梅花涂导热硅脂', l2: '中央绿豆 + 四角米粒自然压匀' },
      { badge: '!', danger: true, l1: '撕除铜底红膜 + 交替锁固', l2: '风吹后部并插进 CPU_FAN 接口' }
    ]
  },
  {
    kicker: 'BRACKET · INTEL / AM5', title: '背板与扣具桥安装', accent: '#38BDF8',
    items: [
      { badge: '1', l1: 'Intel 平台四孔背板', l2: '背面穿入背板 → 隔离柱 → 双钢桥' },
      { badge: '2', l1: 'AMD AM5 保留原背板', l2: '拆下正面双黑塑料卡扣即可直装' },
      { badge: '✓', ok: true, l1: '核对钢桥方向无松动', l2: '确保螺丝孔与散热塔体精准对齐' }
    ]
  },
  {
    kicker: 'PASTE · 5-DOT METHOD', title: '经典五点梅花硅脂涂法', accent: '#34D399',
    items: [
      { badge: '1', l1: '中央 1 颗绿豆大小', l2: '主要发热点核心区域优先覆盖' },
      { badge: '2', l1: '四角 4 颗小米粒', l2: '压紧后自动向边缘均匀铺开' },
      { badge: '!', danger: true, l1: '无需刮板 · 切忌狂挤', l2: '过量硅脂会溢入 CPU 底座极难清' }
    ]
  },
  {
    kicker: 'RED LINE · PEEL FILM', title: '撕红膜 + 左右交替拧紧', accent: '#FB7185',
    items: [
      { badge: '!', danger: true, l1: '铜底保护膜必须撕掉!', l2: '忘撕开机烤机瞬间直冲 100°C' },
      { badge: '2', l1: '左右弹簧螺丝交替拧', l2: '各拧 2 圈直至拧死，受力更均匀' },
      { badge: '✓', ok: true, l1: '硅脂均匀贴合零气泡', l2: '有效导热大幅压低满载温度' }
    ]
  },
  {
    kicker: 'AIRFLOW · CPU_FAN', title: '风扇吹向与 4Pin 接线', accent: '#38BDF8',
    items: [
      { badge: '1', l1: '光面无支架 = 进风面', l2: '塑料十字支架面 = 出风面' },
      { badge: '2', l1: '挂内存侧吹向 I/O 尾部', l2: '完美衔接机箱前进后出主风道' },
      { badge: '✓', ok: true, l1: '插入主板 CPU_FAN 接口', l2: '否则开机可能提示 Fan Error' }
    ]
  },
  {
    kicker: 'AIO 360 · PHYSICS RULE', title: '水冷冷排高于冷头铁律', accent: '#38BDF8',
    items: [
      { badge: '1', ok: true, l1: '冷排最高点高于水冷头', l2: '首选机箱顶部安装 360mm 冷排' },
      { badge: '2', l1: '气泡自然停在冷排顶端', l2: '物理隔绝水泵空转与水流异响' },
      { badge: '!', danger: true, l1: '严禁把冷排放于机箱底', l2: '气泡积聚泵头会加速老化烧毁' }
    ]
  },
  {
    kicker: 'NEXT · EP05 PREVIEW', title: '复盘与下集入箱预告', accent: '#FBBF24',
    items: [
      { badge: '✓', ok: true, l1: '背板 · 五点 · 撕红膜', l2: '风吹后排并已插紧 CPU_FAN' },
      { badge: '5', l1: 'EP05 机箱铜柱与入箱', l2: '清查多余铜柱防短路 + 对角锁固' },
      { badge: '★', l1: '收藏合集继续推进装机', l2: '下一步：将整套主板请进机箱' }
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

  const c03 = cueAt('vo_03'), c04 = cueAt('vo_04'), c05 = cueAt('vo_05'), c06 = cueAt('vo_06');
  const c07 = cueAt('vo_07'), c08 = cueAt('vo_08'), c09 = cueAt('vo_09'), c10 = cueAt('vo_10');
  const c11 = cueAt('vo_11');

  gWork.visible = (idx <= 3 || (idx === 4 && t >= c10.start) || idx === 6);
  gFanDemo.visible = (idx === 4 && t < c10.start);
  gAio.visible = (idx === 5);
  gOutroCase.visible = (idx === 6);

  // ---------- A) 扣具背板 (02) ----------
  const showBrk = idx >= 1 && idx !== 5;
  bracketGroup.visible = showBrk;
  if (idx === 1) {
    const bpP = easeOut(inv(c03.start, c03.start + 3.0, t));
    const stP = easeOut(inv(c03.start + 2.8, c03.start + 5.2, t));
    const am5P = easeInOut(inv(c04.start, c04.start + 3.0, t));
    backplate.position.y = lerp(-0.85, -0.18, bpP);
    standoffs.forEach(s => { s.position.y = lerp(0.95, 0.16, stP); });
    bridgeL.position.y = bridgeR.position.y = lerp(1.15, 0.30, stP);
    am5ClipL.visible = am5ClipR.visible = (t >= c04.start - 0.2);
    am5ClipL.position.y = am5ClipR.position.y = lerp(0.14, 1.35, am5P);
    am5ClipL.position.x = lerp(-0.86, -1.65, am5P);
    am5ClipR.position.x = lerp(0.86, 1.65, am5P);
  } else {
    backplate.position.y = -0.18;
    standoffs.forEach(s => { s.position.y = 0.16; });
    bridgeL.position.y = bridgeR.position.y = 0.30;
    am5ClipL.visible = am5ClipR.visible = false;
  }

  // ---------- B) 五点梅花硅脂与玻璃压板 (03) ----------
  pasteGroup.visible = (idx >= 2 && idx <= 3) || idx === 6;
  if (idx === 2) {
    pasteDots.forEach((d, i) => {
      const st = c05.start + 1.2 + i * 1.4;
      d.visible = t >= st;
      if (d.visible) {
        const scP = easeOut(inv(st, st + 0.6, t));
        d.scale.set(scP, scP * 0.45, scP);
      }
    });
    const showSyr = t >= c05.start + 0.6 && t < c06.start;
    syringe.visible = showSyr;
    if (showSyr) {
      const cur = Math.min(4, Math.floor((t - (c05.start + 1.2)) / 1.4));
      const coord = pasteDotCoords[Math.max(0, cur)];
      syringe.position.set(coord[0] + 0.18, 0.22 + Math.abs(Math.sin(t * 2.5)) * 0.16, coord[1]);
    }
    const comp = easeInOut(inv(c06.start + 1.0, c06.start + 4.8, t));
    glassPlate.visible = t >= c06.start + 0.5;
    glassPlate.position.y = lerp(0.75, 0.06, comp);
    spreadFilm.material.opacity = comp * 0.85;
  } else {
    syringe.visible = false;
    glassPlate.visible = false;
    pasteDots.forEach(d => { d.visible = true; d.scale.set(1, 0.45, 1); });
    spreadFilm.material.opacity = (idx === 3) ? 0.55 : 0;
  }

  // ---------- C) 塔式风冷（红膜翻转撕除 + 交替拧螺丝 + 风扇接线） ----------
  coolerGroup.visible = (idx === 0 || idx === 3 || (idx === 4 && t >= c10.start) || idx === 6);
  airArrows.forEach(a => { a.visible = false; });
  fanCable.visible = false;
  hdrGlow.material.opacity = 0;
  spScrewL.userData.ring.material.opacity = spScrewR.userData.ring.material.opacity = 0;
  mountedFan.userData.rotor.rotation.z = t * 7.5;

  if (idx === 0) {
    coolerGroup.position.set(cpuCenter.x, 1.15 + Math.sin(t * 2) * 0.08, cpuCenter.z);
    coolerGroup.rotation.set(0, 0, 0);
    redFilm.visible = true; redFilm.position.set(0, -0.015, 0); redFilm.rotation.set(Math.PI / 2, 0, 0);
  } else if (idx === 3) {
    if (t < c08.start) {
      // ★ vo_07 铜底翻转直面镜头（-X 轴旋转 -1.18），撕除红色警告保护膜！
      const flip = easeInOut(inv(c07.start, c07.start + 1.6, t));
      const peel = easeInOut(inv(c07.start + 2.6, c07.end - 0.8, t));
      coolerGroup.position.set(cpuCenter.x, lerp(1.05, 1.38, flip), lerp(cpuCenter.z, cpuCenter.z + 0.55, flip));
      coolerGroup.rotation.set(-flip * 1.18, flip * 0.10, 0);
      redFilm.visible = true;
      redFilm.position.set(lerp(0, 0.35, peel), lerp(-0.015, -0.68, peel), lerp(0, 0.28, peel));
      redFilm.rotation.set(Math.PI / 2 + peel * 0.45, 0, peel * -0.35);
    } else {
      // ★ vo_08 落座并左右交替各拧 2 圈弹簧螺丝！
      const drop = easeInOut(inv(c08.start, c08.start + 2.2, t));
      coolerGroup.position.set(cpuCenter.x, lerp(1.38, 0.28, drop), cpuCenter.z);
      coolerGroup.rotation.set(lerp(-1.18, 0, drop), 0, 0);
      redFilm.visible = false;
      const turnP = inv(c08.start + 2.2, c08.end - 0.6, t);
      const isLeft = Math.floor(turnP * 4) % 2 === 0;
      spScrewL.rotation.y = isLeft ? turnP * Math.PI * 10 : spScrewL.rotation.y;
      spScrewR.rotation.y = !isLeft ? turnP * Math.PI * 10 : spScrewR.rotation.y;
      if (turnP > 0 && turnP < 1) {
        spScrewL.userData.ring.material.opacity = isLeft ? 0.9 : 0.15;
        spScrewR.userData.ring.material.opacity = !isLeft ? 0.9 : 0.15;
      }
    }
  } else if (idx === 4 && t >= c10.start) {
    coolerGroup.position.set(cpuCenter.x, 0.28, cpuCenter.z);
    coolerGroup.rotation.set(0, 0, 0);
    redFilm.visible = false;
    airArrows.forEach((a, i) => {
      a.visible = true;
      const u = ((t * 1.1 + i * 0.33) % 1);
      a.position.set(lerp(1.45, -1.45, u), 1.05 + (i - 1) * 0.32, 0.08);
    });
    fanCable.visible = t >= c10.start + 3.0;
    hdrGlow.material.opacity = fanCable.visible ? (0.55 + 0.35 * Math.sin(t * 7)) : 0;
  } else if (idx === 6) {
    coolerGroup.position.set(cpuCenter.x, 0.28, cpuCenter.z);
    coolerGroup.rotation.set(0, 0, 0);
    redFilm.visible = false;
  }

  // ---------- D) 独立 PWM 风扇正反进出风演示 (vo_09) ----------
  if (gFanDemo.visible) {
    const fp = inv(c09.start, c09.end, t);
    demoFan.rotation.y = lerp(-0.28, Math.PI - 0.32, easeInOut(inv(0.28, 0.72, fp)));
    demoFan.userData.rotor.rotation.z = t * 6.5;
  }

  // ---------- E) 360mm 水冷顶置防气阻演示 (06) ----------
  if (gAio.visible) {
    aioCase.userData.fans.forEach(f => { f.rotation.z = t * 4.5; });
    pumpRing.rotation.z = t * 3.0;
    bubbles.forEach((b, i) => {
      const u = ((t * 0.42 + i / bubbles.length) % 1);
      const pt = hoseCurve1.getPoint(u);
      b.position.copy(pt).add(new THREE.Vector3(0, 0.02, 0.05));
    });
  }

  // ---------- F) 7 场平滑机位运镜（严格避开右侧玻璃卡！） ----------
  let yaw = -0.35, dist = 8.0, elev = 3.5, tx = 0.65, ty = 0.75, tz = -0.25;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.42, 0.28, lp); dist = 10.2; elev = 3.9; tx = 0.75; ty = 1.28; tz = -0.35;
    callouts.push(
      { pos: new THREE.Vector3(cpuCenter.x, 2.35, cpuCenter.z), label: '塔式风冷 + 铜底撕膜', accent: '#FBBF24', offX: -120, offY: -55 },
      { pos: new THREE.Vector3(1.42, 1.05, -0.92), label: 'A2/B2 已就位', accent: '#38BDF8', offX: 15, offY: -55 }
    );
  } else if (idx === 1) {
    yaw = lerp(-0.35, 0.32, lp); dist = 6.9; elev = 3.2; tx = 0.35; ty = 0.38; tz = -0.85;
    callouts.push(
      t < c04.start
        ? { pos: new THREE.Vector3(-0.35, 0.42, -1.02), label: 'Intel 背板 → 隔离柱 → 钢桥', accent: '#FBBF24', offX: -115, offY: -95 }
        : { pos: new THREE.Vector3(-1.25, 1.25, -1.02), label: 'AM5 拆下双黑卡扣即可', accent: '#38BDF8', offX: -120, offY: -65 }
    );
  } else if (idx === 2) {
    yaw = lerp(-0.32, 0.24, lp); dist = 5.4; elev = 2.85; tx = 0.22; ty = 0.42; tz = -0.92;
    callouts.push({ pos: new THREE.Vector3(cpuCenter.x, 0.55, cpuCenter.z), label: t < c06.start ? '中央绿豆 + 四角米粒' : '自然压匀 · 切忌狂挤!', accent: '#34D399', offX: -125, offY: -88 });
  } else if (idx === 3) {
    yaw = lerp(-0.24, 0.20, lp); dist = 6.6; elev = 2.55; tx = 0.45; ty = 1.25; tz = -0.55;
    callouts.push(
      t < c08.start
        ? { pos: new THREE.Vector3(cpuCenter.x, 0.95, cpuCenter.z + 0.85), label: '铜底红膜必须撕掉!', accent: '#FB7185', offX: -155, offY: -95 }
        : { pos: new THREE.Vector3(cpuCenter.x, 0.95, cpuCenter.z), label: '左右弹簧螺丝交替各 2 圈', accent: '#34D399', offX: -135, offY: -95 }
    );
  } else if (idx === 4) {
    if (t < c10.start) {
      lights.frontFill.intensity = 2.0;
      yaw = 0; dist = 6.4; elev = 1.65; tx = 0.72; ty = 1.35; tz = 0;
      const isBack = inv(c09.start, c09.end, t) > 0.5;
      callouts.push({ pos: new THREE.Vector3(0, 2.55, 0), label: isBack ? '塑料十字支架面 = 出风面' : '光面无支架 = 进风面', accent: isBack ? '#FBBF24' : '#38BDF8', offX: -10, offY: -45 });
    } else {
      yaw = lerp(0.32, -0.25, inv(c10.start, c10.end, t)); dist = 7.8; elev = 3.25; tx = 0.45; ty = 1.15; tz = -1.0;
      callouts.push(
        { pos: new THREE.Vector3(0.4, 1.35, -1.0), label: '内存侧进风 → I/O 排热', accent: '#38BDF8', offX: -135, offY: -85 },
        { pos: new THREE.Vector3(0.92, 0.35, -2.35), label: '插入 CPU_FAN 4Pin!', accent: '#34D399', offX: 25, offY: -75 }
      );
    }
  } else if (idx === 5) {
    yaw = lerp(-0.22, 0.24, lp); dist = 10.6; elev = 2.95; tx = 0.65; ty = 2.05; tz = 0;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 3.85, 0.96), label: '冷排最高点（气泡聚集区）', accent: '#34D399', offX: -10, offY: -52 },
      { pos: new THREE.Vector3(-0.55, 2.02, -0.2), label: 'CPU 水冷头（低于冷排 ✓）', accent: '#FBBF24', offX: -145, offY: 55 }
    );
  } else {
    yaw = lerp(-0.28, 0.18, lp); dist = 11.4; elev = 3.45; tx = 1.55; ty = 1.55; tz = -0.65;
    callouts.push({ pos: new THREE.Vector3(3.45, 2.55, -1.65), label: '下集 EP05 · 9 颗铜柱防短路', accent: '#FBBF24', offX: -125, offY: -65 });
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_backplate_bracket', Number((cueAt('vo_03').start + 5.8).toFixed(2))],
  ['03_thermal_paste', Number((cueAt('vo_05').start + 8.8).toFixed(2))],
  ['04_peel_and_mount', Number((cueAt('vo_07').start + 5.5).toFixed(2))],
  ['05_fan_airflow', Number((cueAt('vo_09').start + 6.5).toFixed(2))],
  ['06_aio_guide', Number((cueAt('vo_11').start + 5.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
