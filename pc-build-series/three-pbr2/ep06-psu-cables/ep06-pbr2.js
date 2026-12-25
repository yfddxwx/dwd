/* =========================================================================
   three-pbr2/ep06-psu-cables/ep06-pbr2.js —— EP06《全模组电源与模组线实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（177.777s，零重配音）
   - 7 大专属写实机械舞台：
       01 intro:          850W ATX 3.1 金牌全模组电源 + 三大核心供电线束全景舞台
       02 oem_cable_rule: 跨品牌电源背板针脚定义差异解剖（+12V 直连 GND 短路红闪警示！）
       03 plug_compare:   三联防呆线头微距对比：CPU 4+4Pin(对半拆) vs PCIe 6+2Pin vs 12V-2x6 原生线
       04 preplug_psu:    桌面机箱外预插 24Pin + CPU + 显卡线咔哒锁紧，冗余 SATA 线留盒内！
       05 fan_orient:     电源风扇朝下对准机箱底部防尘网独立进风 + 4 颗 6-32 粗牙六角螺丝后部锁紧
       06 back_routing:   背线黄金预穿顺序：① 左上角 CPU 4+4Pin → ② 右侧 24Pin → ③ 显卡供电待命
       07 outro:          三大供电主干完工 + 三风扇旗舰显卡 EP07 预告
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  inv, easeInOut, lerp,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures, createPsuLabelTexture,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP06 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#F59E0B' });

const boxTex = createMoboBoxTextures();
const psuTex = createPsuLabelTexture();

function makePlateTex(title, rows, accentHex, bgHex = '#101a2e') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = accentHex; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 304);
  ctx.fillStyle = accentHex; ctx.fillRect(8, 8, 496, 56);
  ctx.fillStyle = '#06101D'; ctx.font = '900 30px "Microsoft YaHei","Segoe UI",sans-serif';
  ctx.textAlign = 'center'; ctx.fillText(title, 256, 47);

  rows.forEach((row, r) => {
    row.forEach((cell, col) => {
      const x = 44 + col * 108, y = 92 + r * 98;
      ctx.fillStyle = cell.bg; ctx.fillRect(x, y, 92, 76);
      ctx.strokeStyle = cell.border; ctx.lineWidth = 4; ctx.strokeRect(x, y, 92, 76);
      ctx.fillStyle = '#F8FAFC'; ctx.font = '800 24px Consolas,monospace';
      ctx.textAlign = 'center'; ctx.fillText(cell.lbl, x + 46, y + 48);
    });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePlugTag(title, sub, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 148;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f182c'; ctx.fillRect(0, 0, 512, 148);
  ctx.strokeStyle = accentHex; ctx.lineWidth = 7; ctx.strokeRect(5, 5, 502, 138);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 16, 148);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 40px Consolas,"Microsoft YaHei",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(title, 34, 66);
  ctx.fillStyle = '#CBD5E1'; ctx.font = '700 26px "Microsoft YaHei",sans-serif';
  ctx.fillText(sub, 34, 116);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 0.56),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })
  );
}

/* ==================== 1) 桌面全模组预插舞台 (gDeskPsu: Scene 01 & 04) ==================== */
const gDeskPsu = new THREE.Group();
scene.add(gDeskPsu);

const deskMat = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.14, 4.8, 3, 0.04), mats.anodizedDark);
deskMat.position.set(0, -0.07, 0); deskMat.receiveShadow = true; gDeskPsu.add(deskMat);

const deskPsu = HW3D.buildModularPsu(mats, psuTex);
deskPsu.position.set(-1.35, 0.0, -0.15);
deskPsu.rotation.y = 0.28;
gDeskPsu.add(deskPsu);

// 电源右侧清晰丝印模组面板标牌
const modPanelTex = makePlateTex('PSU MODULAR SOCKETS', [
  [{ lbl: 'MB 24P', bg: '#0c4a6e', border: '#38bdf8' }, { lbl: 'CPU', bg: '#78350f', border: '#fbbf24' }, { lbl: '12V6', bg: '#064e3b', border: '#34d399' }, { lbl: 'SATA', bg: '#334155', border: '#94a3b8' }],
  [{ lbl: 'MB 24P', bg: '#0c4a6e', border: '#38bdf8' }, { lbl: 'PCIe', bg: '#1e3a5f', border: '#38bdf8' }, { lbl: 'PCIe', bg: '#1e3a5f', border: '#38bdf8' }, { lbl: 'SATA', bg: '#334155', border: '#94a3b8' }]
], '#38BDF8');
const modPanelPlate = new THREE.Mesh(
  new THREE.PlaneGeometry(1.75, 1.05),
  new THREE.MeshStandardMaterial({ map: modPanelTex, roughness: 0.32 })
);
modPanelPlate.rotation.y = Math.PI / 2;
modPanelPlate.position.set(1.045, 0.64, 0);
deskPsu.add(modPanelPlate);

// 三根核心预插模组线（24Pin 青、CPU 4+4 琥珀、12V-2x6 翠绿）
function makeCableBundle(headW, headH, colorHex, strands) {
  const g = new THREE.Group();
  const plug = new THREE.Mesh(new RoundedBoxGeometry(0.42, headH, headW, 2, 0.02), mats.anodizedGunmetal);
  plug.castShadow = true; g.add(plug);
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, headH + 0.02, headW + 0.02),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.25 })
  );
  band.position.x = 0.08; g.add(band);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.55, metalness: 0.15 });
  for (let i = 0; i < strands; i++) {
    const zOff = (i - (strands - 1) / 2) * (headW / Math.max(1, strands));
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0, zOff),
      new THREE.Vector3(0.95, 0.08, zOff * 0.9),
      new THREE.Vector3(1.85, -0.18, zOff * 1.15),
      new THREE.Vector3(2.45, -0.34, zOff * 1.05)
    ]);
    const w = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.036, 8, false), wMat);
    w.castShadow = true; g.add(w);
  }
  const clickRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.30, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  clickRing.rotation.y = Math.PI / 2; clickRing.position.x = -0.22;
  g.add(clickRing);
  g.userData.ring = clickRing;
  return g;
}

const cab24 = makeCableBundle(0.56, 0.24, 0x38bdf8, 6);
const cabCpu = makeCableBundle(0.32, 0.22, 0xfbbf24, 4);
const cabGpu = makeCableBundle(0.34, 0.20, 0x34d399, 4);
deskPsu.add(cab24, cabCpu, cabGpu);

// 闲置 SATA 配件盒（留盒内不插！）
const sataBox = new THREE.Group();
sataBox.position.set(2.15, 0.0, 1.32);
const sbBase = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.42, 1.15, 2, 0.03), mats.anodizedGunmetal);
sbBase.position.y = 0.21; sbBase.castShadow = true; sataBox.add(sbBase);
for (let i = 0; i < 3; i++) {
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 10, 24), mats.darkMetal);
  coil.rotation.x = Math.PI / 2; coil.position.set(-0.2 + i * 0.2, 0.48, 0); sataBox.add(coil);
}
const sbTag = makePlugTag('闲置 SATA 线', '无机械盘留盒内不插 ✓', '#94A3B8');
sbTag.scale.setScalar(0.75); sbTag.position.set(0, 0.72, 0.58); sbTag.rotation.x = -0.25;
sataBox.add(sbTag);
gDeskPsu.add(sataBox);

/* ==================== 2) 跨品牌严禁混线针脚解剖舞台 (gOemWarn: Scene 02) ==================== */
const gOemWarn = new THREE.Group();
gOemWarn.visible = false;
scene.add(gOemWarn);

const pinTexA = makePlateTex('品牌 A 原装电源端', [
  [{ lbl: '+12V', bg: '#b45309', border: '#fbbf24' }, { lbl: '+12V', bg: '#b45309', border: '#fbbf24' }, { lbl: '+12V', bg: '#b45309', border: '#fbbf24' }, { lbl: 'GND', bg: '#1e293b', border: '#64748b' }],
  [{ lbl: 'GND', bg: '#1e293b', border: '#64748b' }, { lbl: 'GND', bg: '#1e293b', border: '#64748b' }, { lbl: 'GND', bg: '#1e293b', border: '#64748b' }, { lbl: '+12V', bg: '#b45309', border: '#fbbf24' }]
], '#34D399');

const pinTexB = makePlateTex('品牌 B 异牌电源端（针脚相反!）', [
  [{ lbl: 'GND', bg: '#7f1d1d', border: '#ef4444' }, { lbl: 'GND', bg: '#7f1d1d', border: '#ef4444' }, { lbl: '+12V', bg: '#b45309', border: '#fbbf24' }, { lbl: '+12V', bg: '#b45309', border: '#fbbf24' }],
  [{ lbl: '+12V', bg: '#7f1d1d', border: '#ef4444' }, { lbl: '+12V', bg: '#7f1d1d', border: '#ef4444' }, { lbl: 'GND', bg: '#1e293b', border: '#64748b' }, { lbl: 'GND', bg: '#1e293b', border: '#64748b' }]
], '#FB7185');

const oemBoxA = new THREE.Mesh(new RoundedBoxGeometry(2.8, 1.85, 1.2, 3, 0.05), mats.anodizedDark);
oemBoxA.position.set(-2.05, 1.15, -0.35); oemBoxA.castShadow = true;
const oemFaceA = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.56), new THREE.MeshStandardMaterial({ map: pinTexA, roughness: 0.3 }));
oemFaceA.position.set(-2.05, 1.15, 0.27);
gOemWarn.add(oemBoxA, oemFaceA);

const oemBoxB = new THREE.Mesh(new RoundedBoxGeometry(2.8, 1.85, 1.2, 3, 0.05), mats.anodizedDark);
oemBoxB.position.set(2.05, 1.15, -0.35); oemBoxB.castShadow = true;
const oemFaceB = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.56), new THREE.MeshStandardMaterial({ map: pinTexB, roughness: 0.3 }));
oemFaceB.position.set(2.05, 1.15, 0.27);
gOemWarn.add(oemBoxB, oemFaceB);

// 试图把品牌 A 的 +12V 线强插品牌 B 负极的红闪短路连线 + 电弧球
const roguePlug = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.48, 0.55, 2, 0.03), mats.anodizedGunmetal);
const rogueStripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.10, 0.20), mats.glowGold);
rogueStripe.position.y = 0.24; roguePlug.add(rogueStripe);
roguePlug.position.set(-0.35, 1.22, 1.45);
gOemWarn.add(roguePlug);

const shortSpark = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.38, 1),
  new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
shortSpark.position.set(1.35, 1.25, 0.45);
gOemWarn.add(shortSpark);

const shortRing = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.68, 28),
  new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
shortRing.position.set(1.35, 1.25, 0.45);
gOemWarn.add(shortRing);

/* ==================== 3) 三联防呆插头微距对比 (gPlugTriple: Scene 03) ==================== */
const gPlugTriple = new THREE.Group();
gPlugTriple.visible = false;
scene.add(gPlugTriple);

function buildSplitConnector(leftCols, rightCols, accentHex, tagTitle, tagSub) {
  const wrap = new THREE.Group();
  const buildHalf = (cols, offsetCol) => {
    const h = new THREE.Group();
    const w = cols * 0.28 + 0.14;
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, 0.70, 0.96, 3, 0.035), mats.anodizedGunmetal);
    body.castShadow = true; h.add(body);
    const bar = new THREE.Mesh(
      new RoundedBoxGeometry(w + 0.02, 0.11, 0.30, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.3 })
    );
    bar.position.set(0, 0.37, 0.06); h.add(bar);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -((cols - 1) * 0.28) / 2 + c * 0.28;
        const isSq = ((r + c + offsetCol) % 2 === 0);
        const hole = new THREE.Mesh(
          isSq ? new THREE.BoxGeometry(0.16, 0.16, 0.06) : new THREE.CylinderGeometry(0.095, 0.095, 0.06, 6),
          mats.cavityBlack
        );
        if (!isSq) hole.rotation.x = Math.PI / 2;
        hole.position.set(cx, -0.14 + r * 0.28, 0.49);
        h.add(hole);
      }
    }
    for (let i = 0; i < cols; i++) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.15, 10), mats.darkMetal);
      wire.rotation.x = Math.PI / 2;
      wire.position.set(-((cols - 1) * 0.28) / 2 + i * 0.28, 0, -1.0);
      h.add(wire);
    }
    return h;
  };
  const partL = buildHalf(leftCols, 0);
  const partR = rightCols > 0 ? buildHalf(rightCols, leftCols) : null;
  wrap.add(partL);
  if (partR) wrap.add(partR);
  const tag = makePlugTag(tagTitle, tagSub, '#' + accentHex.toString(16).padStart(6, '0'));
  tag.position.set(0, -0.82, 0.38); tag.rotation.x = -0.22;
  wrap.add(tag);
  wrap.userData = { partL, partR, leftCols, rightCols };
  return wrap;
}

const plugCpu44 = buildSplitConnector(2, 2, 0xfbbf24, 'CPU 4+4Pin', '正中对半拆 · 插主板左上角');
plugCpu44.position.set(-2.35, 1.55, 0);
const plugPcie62 = buildSplitConnector(3, 1, 0x38bdf8, 'PCIe 6+2Pin', '6+2 偏拆 · 传统显卡供电');
plugPcie62.position.set(0.0, 1.55, 0);

// 第 3 个：原生 ATX 3.1 12V-2x6 单头 + 黄色防呆色环
const plug12v = new THREE.Group();
plug12v.position.set(2.35, 1.55, 0);
const p12Body = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.56, 1.02, 3, 0.035), mats.anodizedGunmetal);
p12Body.castShadow = true; plug12v.add(p12Body);
const p12Band = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.58, 0.18), mats.glowGold);
p12Band.position.z = 0.36; plug12v.add(p12Band);
const p12Top = new THREE.Mesh(new RoundedBoxGeometry(1.20, 0.10, 0.30, 2, 0.015), mats.glowEmerald);
p12Top.position.set(0, 0.31, -0.05); plug12v.add(p12Top);
for (let c = 0; c < 6; c++) {
  for (let r = 0; r < 2; r++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), mats.cavityBlack);
    h.position.set(-0.42 + c * 0.168, -0.10 + r * 0.20, 0.51);
    plug12v.add(h);
  }
}
const p12Tag = makePlugTag('12V-2x6 原生线', 'ATX 3.1 单线直连 RTX 显卡', '#34D399');
p12Tag.position.set(0, -0.82, 0.38); p12Tag.rotation.x = -0.22;
plug12v.add(p12Tag);
gPlugTriple.add(plugCpu44, plugPcie62, plug12v);

/* ==================== 4) 机箱电源入仓与背线预穿舞台 (gCasePsu: Scene 05, 06, 07) ==================== */
const gCasePsu = new THREE.Group();
gCasePsu.visible = false;
scene.add(gCasePsu);

// 透明剖视中塔机箱（底脚垫高 + 底部蜂窝防尘进风网！）
const cW = 4.6, cH = 5.0, cD = 2.2;
const caseShell = new THREE.Group();
caseShell.position.set(0, 0.42, 0);
gCasePsu.add(caseShell);

// 4 只高机箱脚垫
for (const [fx, fz] of [[-1.95, -0.82], [1.95, -0.82], [-1.95, 0.82], [1.95, 0.82]]) {
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.36, 18), mats.anodizedGunmetal);
  foot.position.set(fx, -0.22, fz); foot.castShadow = true; caseShell.add(foot);
}
const cBot = new THREE.Mesh(new RoundedBoxGeometry(cW, 0.12, cD, 2, 0.02), mats.anodizedDark);
cBot.position.y = 0.0; caseShell.add(cBot);
// 底部青光防尘网网格（电源进风区）
const dustMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.95, 0.14, 1.55),
  new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.5 })
);
dustMesh.position.set(-1.18, 0.01, 0); caseShell.add(dustMesh);

const cTop = new THREE.Mesh(new RoundedBoxGeometry(cW, 0.12, cD, 2, 0.02), mats.anodizedDark);
cTop.position.y = cH; caseShell.add(cTop);
const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.12, cH, cD, 2, 0.02), mats.anodizedDark);
cBack.position.set(-cW / 2, cH / 2, 0); caseShell.add(cBack);
const cTray = new THREE.Mesh(new THREE.BoxGeometry(cW - 0.16, cH - 0.16, 0.08), mats.darkMetal);
cTray.position.set(0, cH / 2, -0.45); caseShell.add(cTray);
const cShroud = new THREE.Mesh(
  new RoundedBoxGeometry(cW - 0.16, 1.32, cD - 0.14, 2, 0.02),
  new THREE.MeshPhysicalMaterial({ color: 0x1e293b, transparent: true, opacity: 0.34, roughness: 0.25, depthWrite: false })
);
cShroud.position.set(0, 0.72, 0); caseShell.add(cShroud);
const shroudEdge = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(cW - 0.16, 1.32, cD - 0.14)),
  new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
);
shroudEdge.position.copy(cShroud.position); caseShell.add(shroudEdge);

// 机箱内已装主板 + CPU + 双通道 DDR5 + 塔式风冷（承接 EP02–EP05 完整连续性！）
const mbInCase = HW3D.buildFullMotherboard(mats, boxTex);
const mbCpu = HW3D.buildCpu(mats); mbCpu.position.copy(mbInCase.sockPos).add(new THREE.Vector3(0, 0.05, 0)); mbInCase.root.add(mbCpu);
const mbRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); mbRam1.rotation.y = Math.PI / 2; mbRam1.position.set(1.11, 0.22, -0.88); mbInCase.root.add(mbRam1);
const mbRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); mbRam2.rotation.y = Math.PI / 2; mbRam2.position.set(1.61, 0.22, -0.88); mbInCase.root.add(mbRam2);
const mbCooler = HW3D.buildTowerCooler(mats); mbCooler.position.copy(mbInCase.sockPos).add(new THREE.Vector3(0, 0.14, 0)); mbCooler.userData.peelFilm.visible = false; mbCooler.scale.setScalar(0.86); mbInCase.root.add(mbCooler);
mbInCase.root.scale.setScalar(0.54);
mbInCase.root.rotation.x = Math.PI / 2;
mbInCase.root.position.set(-0.55, 3.15, -0.34);
caseShell.add(mbInCase.root);

// 电源（带可见朝下旋转风扇！）
const casePsu = HW3D.buildModularPsu(mats, psuTex);
casePsu.scale.setScalar(0.76);
casePsu.position.set(-1.18, 0.12, 0.0);
// 底部可视化中空旋转进风风扇（清晰标示风扇朝下！）
const downFan = new THREE.Group();
downFan.position.set(0, 0.04, 0);
const dfRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 10, 28), mats.glowCyan);
dfRing.rotation.x = Math.PI / 2; downFan.add(dfRing);
for (let b = 0; b < 7; b++) {
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.52), mats.anodizedGunmetal);
  const a = (b / 7) * Math.PI * 2;
  bl.position.set(Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36); bl.rotation.y = a + 0.45;
  downFan.add(bl);
}
casePsu.add(downFan);
caseShell.add(casePsu);

// 独立冷空气气流箭头（从机箱底部吸入 → 电源内部 → 后部排出）
const airInArrows = [];
const airOutArrows = [];
const arrowConeUp = new THREE.ConeGeometry(0.12, 0.32, 10);
for (let i = 0; i < 3; i++) {
  const a = new THREE.Mesh(arrowConeUp, mats.glowCyan);
  a.position.set(-1.55 + i * 0.36, -0.35, 0.35);
  caseShell.add(a); airInArrows.push(a);
}
const arrowConeLeft = new THREE.ConeGeometry(0.12, 0.32, 10);
arrowConeLeft.rotateZ(Math.PI / 2);
for (let i = 0; i < 3; i++) {
  const a = new THREE.Mesh(arrowConeLeft, mats.glowGold);
  a.position.set(-2.55 - i * 0.38, 0.62, 0.15);
  caseShell.add(a); airOutArrows.push(a);
}

// 4 颗后置 6-32 粗牙六角螺丝（vo_10 锁紧演示）
const psuRearScrews = [];
for (const [sy, sz] of [[0.24, -0.58], [0.24, 0.58], [0.95, -0.58], [0.95, 0.58]]) {
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 6), mats.glowGold);
  s.rotation.z = Math.PI / 2;
  s.position.set(-2.85, sy, sz);
  s.visible = false;
  caseShell.add(s); psuRearScrews.push(s);
}

// ---------- Scene 06 背线三主干预穿路径（① CPU 左上角、② 24Pin 右侧、③ GPU 电源仓顶） ----------
function makeGlowingRoute(pts, radius, colorHex) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 36, radius, 10, false),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.95, roughness: 0.32 })
  );
  tube.visible = false;
  caseShell.add(tube);
  return { tube, curve };
}

const routeCpu = makeGlowingRoute([
  [-0.35, 0.65, -0.32], [-0.35, 0.65, -0.78], [-1.72, 1.85, -0.78],
  [-1.72, 4.65, -0.78], [-1.62, 4.65, -0.22], [-1.32, 4.42, -0.18]
], 0.055, 0xfbbf24);

const route24 = makeGlowingRoute([
  [-0.35, 0.52, -0.15], [0.65, 0.52, -0.78], [1.28, 2.55, -0.78],
  [1.28, 3.45, -0.18], [0.62, 3.45, -0.18]
], 0.088, 0x38bdf8);

const routeGpu = makeGlowingRoute([
  [-0.35, 0.55, 0.15], [0.45, 0.55, 0.15], [0.45, 1.48, 0.25], [0.15, 1.82, 0.36]
], 0.062, 0x34d399);

// EP07 三风扇显卡预告模型
const gpuPreview = HW3D.buildGpuTripleFan(mats);
gpuPreview.scale.setScalar(0.75);
gpuPreview.position.set(1.35, 2.35, 1.75);
gpuPreview.visible = false;
caseShell.add(gpuPreview);

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP06 · MODULAR PSU', title: '电源安装与背线四铁律', accent: '#F59E0B',
    items: [
      { badge: '!', l1: '严禁跨品牌/跨系列混线', l2: '只用本台电源原装模组线', danger: true },
      { badge: '2', l1: '分清 4+4 与 6+2 防呆', l2: 'CPU 对半拆 · 显卡 6+2 / 12V-2x6' },
      { badge: '3', l1: '机箱外桌面提前插齐线', l2: '风扇朝下对准防尘网独立进风', ok: true },
      { badge: '4', l1: '先穿 CPU → 24Pin → 显卡线', l2: '趁装顶扇前走完左上角 CPU 线' }
    ]
  },
  {
    kicker: 'STEP 01 · ZERO-MIX RULE', title: '致命红线：严禁混用模组线', accent: '#FB7185',
    items: [
      { badge: '!', l1: '电源端针脚定义各家不同', l2: '外观一样不代表针脚定义一致', danger: true },
      { badge: '⚡', l1: '混线 = +12V 直连地线', l2: '通电瞬间烧毁固态/硬盘与主板', danger: true },
      { badge: '✓', l1: '换电源务必整套换原装线', l2: '多出来的原装线连盒收好备查', ok: true }
    ]
  },
  {
    kicker: 'STEP 02 · PLUG ID', title: '1 秒区分三大核心供电头', accent: '#38BDF8',
    items: [
      { badge: 'CPU', l1: '4+4Pin（正中对半拆分）', l2: '插主板最左上角 CPU 供电口' },
      { badge: 'GPU', l1: 'PCIe 6+2Pin（六加二拆分）', l2: '传统显卡供电 · 严禁插主板' },
      { badge: '3.1', l1: '原生 12V-2x6 单头供电线', l2: '单线 600W 直连 RTX 40/50 系', ok: true }
    ]
  },
  {
    kicker: 'STEP 03 · DESK PRE-PLUG', title: '桌面预插必需线最省力', accent: '#34D399',
    items: [
      { badge: '1', l1: '先在宽敞桌面插好 3 根线', l2: '24Pin + CPU 8Pin + 显卡线', ok: true },
      { badge: '2', l1: '听清卡扣咔哒声彻底锁紧', l2: '避免塞进狭小电源仓摸黑盲插' },
      { badge: '3', l1: '用不到的 SATA 线留盒内', l2: '少塞废线背舱瞬间清爽好盖板' }
    ]
  },
  {
    kicker: 'STEP 04 · AIRFLOW', title: '风扇朝下独立进风 + 锁 4 颗', accent: '#38BDF8',
    items: [
      { badge: '↓', l1: '底部有防尘网 → 风扇朝下', l2: '直接从机箱外吸入冰冷空气', ok: true },
      { badge: '→', l1: '下进后出独立风道', l2: '完全不和机箱内显卡抢冷风' },
      { badge: '4', l1: '后壁拧紧 4 颗 6-32 粗牙', l2: '六角大头粗牙螺丝牢牢承重' }
    ]
  },
  {
    kicker: 'STEP 05 · ROUTING ORDER', title: '黄金背线预穿三步顺序', accent: '#FBBF24',
    items: [
      { badge: '①', l1: '最先穿左上角 CPU 4+4Pin', l2: '趁没装顶扇/水冷先插紧防伸手难', ok: true },
      { badge: '②', l1: '次穿主板右侧 24Pin 主干', l2: '穿橡胶孔插到底确认卡扣扣死' },
      { badge: '③', l1: '显卡线从仓顶穿出待命', l2: '留好自然弧度零拉扯等上显卡' }
    ]
  },
  {
    kicker: 'NEXT EPISODE · EP07', title: '电源完工 · 显卡防烧预告', accent: '#34D399',
    items: [
      { badge: '✓', l1: '三大核心供电主干全就位', l2: '零混线 · 独立风道 · 背线顺畅', ok: true },
      { badge: '→', l1: '下集 EP07 独立显卡实战', l2: '12V-2x6 零缝隙插到底防融毁' },
      { badge: '→', l1: '大显卡必装防弯支撑架', l2: '顶实心外框调水平远离扇叶' }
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

  gDeskPsu.visible = (idx === 0 || idx === 3);
  gOemWarn.visible = (idx === 1);
  gPlugTriple.visible = (idx === 2);
  gCasePsu.visible = (idx >= 4);

  // ---------- Scene 01 & 04: Desk Pre-plug ----------
  if (gDeskPsu.visible) {
    if (idx === 0) {
      cab24.position.set(1.22, 0.84, -0.52);
      cabCpu.position.set(1.22, 0.84, -0.05);
      cabGpu.position.set(1.22, 0.84, 0.42);
      [cab24, cabCpu, cabGpu].forEach(c => { c.userData.ring.material.opacity = 0; });
      sataBox.visible = true;
    } else {
      const p8 = inv(c08.start, c08.end - 1.2, t);
      const in1 = easeInOut(inv(0.02, 0.34, p8));
      const in2 = easeInOut(inv(0.30, 0.62, p8));
      const in3 = easeInOut(inv(0.58, 0.90, p8));
      cab24.position.set(lerp(2.45, 1.18, in1), 0.84, -0.52);
      cabCpu.position.set(lerp(2.45, 1.18, in2), 0.84, -0.05);
      cabGpu.position.set(lerp(2.45, 1.18, in3), 0.84, 0.42);
      cab24.userData.ring.material.opacity = in1 > 0.9 ? 0.85 : 0;
      cabCpu.userData.ring.material.opacity = in2 > 0.9 ? 0.85 : 0;
      cabGpu.userData.ring.material.opacity = in3 > 0.9 ? 0.85 : 0;
      sataBox.visible = true;
    }
  }

  // ---------- Scene 02: OEM Zero-Mix Warning ----------
  if (gOemWarn.visible) {
    const p4 = inv(c04.start, c04.end, t);
    const approach = easeInOut(inv(0.05, 0.55, p4));
    roguePlug.position.set(lerp(-1.45, 1.15, approach), lerp(0.45, 0.62, approach), lerp(1.55, 0.58, approach));
    const sparking = approach > 0.78;
    shortSpark.position.set(1.25, 0.92, 0.45);
    shortRing.position.set(1.25, 0.92, 0.45);
    shortSpark.material.opacity = sparking ? (0.55 + 0.45 * Math.sin(t * 22)) : 0;
    shortSpark.rotation.set(t * 5, t * 7, 0);
    shortSpark.scale.setScalar(0.85 + 0.35 * Math.sin(t * 18));
    shortRing.material.opacity = sparking ? (0.5 + 0.5 * Math.sin(t * 14)) : 0;
  }

  // ---------- Scene 03: Three-Way Keyed Plug Comparison ----------
  if (gPlugTriple.visible) {
    const p6 = inv(c06.start, c06.end, t);
    // CPU 4+4 正中对半拆开演示
    const splitCpu = easeInOut(inv(0.05, 0.32, p6));
    plugCpu44.userData.partL.position.x = -0.35 - splitCpu * 0.24;
    plugCpu44.userData.partR.position.x = 0.35 + splitCpu * 0.24;
    // PCIe 6+2 偏拆演示
    const splitPcie = easeInOut(inv(0.32, 0.60, p6));
    plugPcie62.userData.partL.position.x = -0.18 - splitPcie * 0.14;
    plugPcie62.userData.partR.position.x = 0.48 + splitPcie * 0.28;
    // 轻微展示角度
    const wobble = Math.sin(t * 1.4) * 0.14;
    plugCpu44.rotation.y = 0.18 + wobble;
    plugPcie62.rotation.y = wobble;
    plug12v.rotation.y = -0.18 + wobble;
  }

  // ---------- Scene 05, 06, 07: Case PSU Airflow & Back Routing ----------
  if (gCasePsu.visible) {
    downFan.rotation.y = t * 5.8;
    routeCpu.tube.visible = false;
    route24.tube.visible = false;
    routeGpu.tube.visible = false;
    gpuPreview.visible = false;
    psuRearScrews.forEach(s => { s.visible = false; });

    if (idx === 4) {
      const p9 = easeInOut(inv(c09.start, c09.end - 1.5, t));
      const p10 = inv(c10.start, c10.end, t);
      casePsu.position.set(lerp(0.85, -1.18, p9), 0.12, 0.0);
      airInArrows.forEach((a, i) => {
        a.visible = true;
        const u = ((t * 1.2 + i * 0.33) % 1);
        a.position.y = lerp(-0.55, 0.16, u);
      });
      airOutArrows.forEach((a, i) => {
        a.visible = true;
        const u = ((t * 1.2 + i * 0.33) % 1);
        a.position.x = lerp(-2.25, -3.55, u);
      });
      if (t >= c10.start + 3.5) {
        const scP = easeInOut(inv(c10.start + 3.5, c10.end - 0.8, t));
        psuRearScrews.forEach(s => {
          s.visible = true;
          s.position.x = lerp(-3.15, -2.38, scP);
          s.rotation.x = scP * Math.PI * 6;
        });
      }
    } else if (idx === 5) {
      casePsu.position.set(-1.18, 0.12, 0.0);
      airInArrows.forEach(a => { a.visible = false; });
      airOutArrows.forEach(a => { a.visible = false; });
      psuRearScrews.forEach(s => { s.visible = true; s.position.x = -2.38; });

      routeCpu.tube.visible = t >= c11.start + 1.2;
      route24.tube.visible = t >= c12.start + 0.6;
      routeGpu.tube.visible = t >= c12.start + 6.0;
    } else {
      casePsu.position.set(-1.18, 0.12, 0.0);
      airInArrows.forEach(a => { a.visible = false; });
      airOutArrows.forEach(a => { a.visible = false; });
      routeCpu.tube.visible = true;
      route24.tube.visible = true;
      routeGpu.tube.visible = true;
      gpuPreview.visible = true;
      gpuPreview.position.set(1.45, 2.35 + Math.sin(t * 2.2) * 0.08, 1.55);
      gpuPreview.rotation.y = -0.45 + lp * 0.4;
      gpuPreview.userData.fans.forEach(f => { f.rotation.y = t * 6; });
    }
  }

  // ---------- 7 场机位运镜（严格避开右侧玻璃卡 x < 1360） ----------
  let yaw = -0.32, dist = 8.8, elev = 3.6, tx = 0.85, ty = 1.0, tz = 0;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.35, 0.25, lp); dist = 9.2; elev = 3.8; tx = 0.85; ty = 0.95; tz = 0.1;
    callouts.push(
      { pos: new THREE.Vector3(-1.35, 1.55, -0.15), label: 'ATX 3.1 850W 全模组电源', accent: '#FBBF24', offX: -95, offY: -65 },
      { pos: new THREE.Vector3(1.15, 0.95, 0.15), label: '三大核心模组供电线', accent: '#38BDF8', offX: 35, offY: -55 }
    );
  } else if (idx === 1) {
    lights.frontFill.intensity = 1.85;
    yaw = lerp(-0.12, 0.12, lp); dist = 9.8; elev = 2.05; tx = 1.35; ty = 1.25; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-2.05, 2.25, 0.25), label: '仅用本机原装模组线 ✓', accent: '#34D399', offX: -45, offY: -42 },
      { pos: new THREE.Vector3(1.85, 2.25, 0.25), label: '异牌针脚相反 · 混线即短路!', accent: '#FB7185', offX: -25, offY: -42 }
    );
  } else if (idx === 2) {
    lights.frontFill.intensity = 1.95;
    yaw = lerp(-0.12, 0.12, lp); dist = 8.6; elev = 2.15; tx = 0.92; ty = 1.35; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-2.35, 2.30, 0), label: 'CPU 4+4Pin（正中拆）', accent: '#FBBF24', offX: -65, offY: -45 },
      { pos: new THREE.Vector3(0.0, 2.30, 0), label: 'PCIe 6+2Pin（显卡）', accent: '#38BDF8', offX: 0, offY: -45 },
      { pos: new THREE.Vector3(2.35, 2.30, 0), label: '12V-2x6 原生 600W', accent: '#34D399', offX: 35, offY: -45 }
    );
  } else if (idx === 3) {
    yaw = lerp(0.18, 0.58, lp); dist = 7.8; elev = 3.25; tx = 0.95; ty = 0.85; tz = 0.25;
    callouts.push(
      { pos: new THREE.Vector3(0.35, 1.35, 0.05), label: '机箱外桌面一次性插齐 3 根线', accent: '#34D399', offX: -55, offY: -75 },
      { pos: new THREE.Vector3(2.15, 0.95, 1.32), label: '多余 SATA 线留盒内', accent: '#94A3B8', offX: 40, offY: 55 }
    );
  } else if (idx === 4) {
    yaw = lerp(-0.45, -0.15, lp); dist = 9.4; elev = 2.45; tx = -0.15; ty = 1.45; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.18, 0.25, 0.55), label: '风扇朝下吸冷风（独立风道）', accent: '#38BDF8', offX: 45, offY: 62 },
      { pos: new THREE.Vector3(-2.65, 1.15, 0.0), label: '后壁锁紧 4 颗 6-32 粗牙', accent: '#FBBF24', offX: -85, offY: -72 }
    );
  } else if (idx === 5) {
    yaw = lerp(-0.28, 0.24, lp); dist = 10.8; elev = 3.25; tx = 0.75; ty = 2.75; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.55, 4.95, -0.2), label: '① 先穿左上角 CPU 4+4Pin', accent: '#FBBF24', offX: -65, offY: -42 },
      { pos: new THREE.Vector3(1.25, 3.65, -0.18), label: '② 右侧 24Pin 卡死', accent: '#38BDF8', offX: 50, offY: -30 },
      { pos: new THREE.Vector3(0.25, 2.05, 0.45), label: '③ 显卡供电线提前待命', accent: '#34D399', offX: 40, offY: 58 }
    );
  } else {
    yaw = lerp(-0.28, 0.20, lp); dist = 10.6; elev = 3.35; tx = 1.05; ty = 2.55; tz = 0.25;
    callouts.push(
      { pos: new THREE.Vector3(-1.18, 1.15, 0.35), label: '三大核心供电主干就位 ✓', accent: '#34D399', offX: -105, offY: 55 },
      { pos: new THREE.Vector3(1.45, 3.45, 1.55), label: '下集 EP07 · 显卡上机与防烧', accent: '#FBBF24', offX: 35, offY: -52 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_oem_cable_rule', Number((cueAt('vo_04').start + 9.2).toFixed(2))],
  ['03_plug_compare', Number((cueAt('vo_06').start + 10.5).toFixed(2))],
  ['04_preplug_psu', Number((cueAt('vo_08').start + 8.5).toFixed(2))],
  ['05_fan_orient', Number((cueAt('vo_10').start + 6.5).toFixed(2))],
  ['06_back_routing', Number((cueAt('vo_12').start + 8.2).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
