/* =========================================================================
   three-pbr2/ep08-front-panel/ep08-pbr2.js —— EP08《机箱跳线与背线理线实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（199.170s，零重配音）
   - 7 大专属微距机械舞台：
       01 intro:        全机大件就位全景 + 前置跳线束登场
       02 fpanel_map:   超微距 9 针 F_PANEL 矩阵（右上角空针坐标 + 一体头 / 4 对分体跳线逐一落针）
       03 audio_usb2:   主板底边双胞胎 9 针微距对比：HD_AUDIO 缺第 8 针 vs USB 2.0 缺角落第 9 针
       04 usb3_typec:   最娇贵蓝色 19 针 USB 3.0 凸键对准豁口 + 严格 0° 垂直慢插 & 银色 Type-E 前置 C 口
       05 rgb_fan_warn: 5V 3 针 ARGB（两连一空）点亮幻彩风扇 vs 12V 4 针 RGB 严禁硬插烧灯珠红警
       06 cable_tidy:   机箱背面三通道理线（CPU 贴边 + 24Pin/跳线中央魔术贴 + 电源前空舱塞余线）
       07 outro:        全机硬件 100% 组装完工 + EP09 首次通电排障预告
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
if (!TL) throw new Error('缺少 EP08 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#38BDF8' });

const boxTex = createMoboBoxTextures();
const psuTex = createPsuLabelTexture();

function makeSignPlane(title, sub, accentHex, w = 2.4, h = 0.66) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 148;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f182c'; ctx.fillRect(0, 0, 512, 148);
  ctx.strokeStyle = accentHex; ctx.lineWidth = 7; ctx.strokeRect(5, 5, 502, 138);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 16, 148);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 38px "Microsoft YaHei","Segoe UI",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(title, 34, 64);
  ctx.fillStyle = '#CBD5E1'; ctx.font = '700 25px Consolas,"Microsoft YaHei",sans-serif';
  ctx.fillText(sub, 34, 114);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.34 }));
}

function makeSilkPcb(w, d, drawFn) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 640;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#182538'; ctx.fillRect(0, 0, 1024, 640);
  ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.lineWidth = 2;
  for (let x = 64; x < 1024; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 640); ctx.stroke(); }
  for (let y = 64; y < 640; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke(); }
  drawFn(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(w, 0.22, d, 2, 0.03),
    [mats.pcb, mats.pcb, new THREE.MeshStandardMaterial({ map: t, roughness: 0.58, metalness: 0.14 }), mats.pcb, mats.pcb, mats.pcb]
  );
  board.position.y = -0.11;
  board.receiveShadow = true; board.castShadow = true;
  return board;
}

/* ==================== 1) 全机大件就位全景舞台 (gCaseOverview: Scene 01 & 07) ==================== */
const gCaseOverview = new THREE.Group();
scene.add(gCaseOverview);

const ovCase = HW3D.buildMidTowerCase(mats);
ovCase.scale.setScalar(1.18);
ovCase.position.set(-0.35, 0.0, 0.0);
gCaseOverview.add(ovCase);

const ovMb = HW3D.buildFullMotherboard(mats, boxTex);
const ovCpu = HW3D.buildCpu(mats); ovCpu.position.copy(ovMb.sockPos).add(new THREE.Vector3(0, 0.05, 0)); ovMb.root.add(ovCpu);
const ovRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); ovRam1.rotation.y = Math.PI / 2; ovRam1.position.set(1.11, 0.22, -0.88); ovMb.root.add(ovRam1);
const ovRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); ovRam2.rotation.y = Math.PI / 2; ovRam2.position.set(1.61, 0.22, -0.88); ovMb.root.add(ovRam2);
const ovCool = HW3D.buildTowerCooler(mats); ovCool.position.copy(ovMb.sockPos).add(new THREE.Vector3(0, 0.14, 0)); ovCool.userData.peelFilm.visible = false; ovCool.scale.setScalar(0.75); ovMb.root.add(ovCool);
ovMb.root.scale.setScalar(0.50);
ovMb.root.rotation.x = Math.PI / 2;
ovMb.root.position.set(-0.52, 2.75, -0.68);
gCaseOverview.add(ovMb.root);

const ovGpu = HW3D.buildGpuTripleFan(mats);
ovGpu.scale.setScalar(0.68);
ovGpu.position.set(-0.48, 2.02, -0.10);
gCaseOverview.add(ovGpu);

// 右下角 F_PANEL 发光指引圈 + 前置跳线束
const fpTargetRing = new THREE.Mesh(
  new THREE.RingGeometry(0.18, 0.32, 28),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
);
fpTargetRing.position.set(0.32, 1.38, -0.52);
gCaseOverview.add(fpTargetRing);

const harnessCols = [0x34d399, 0x38bdf8, 0xfbbf24, 0xfb7185];
harnessCols.forEach((col, i) => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.15, 0.92, -0.25 + i * 0.12),
    new THREE.Vector3(0.85, 1.25, 0.05 + i * 0.08),
    new THREE.Vector3(0.36, 1.38, -0.45)
  ]);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 18, 0.032, 8, false),
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.4 })
  );
  gCaseOverview.add(wire);
});

/* ==================== 2) 超微距 9 针 F_PANEL 跳线矩阵 (gFpanelMacro: Scene 02) ==================== */
const gFpanelMacro = new THREE.Group();
gFpanelMacro.visible = false;
scene.add(gFpanelMacro);

const fpBoard = makeSilkPcb(6.6, 4.2, ctx => {
  ctx.fillStyle = '#38BDF8'; ctx.font = '900 42px Consolas,monospace';
  ctx.fillText('F_PANEL · 9-PIN FRONT HEADER', 56, 76);
  // 标注上下排说明
  ctx.fillStyle = '#FBBF24'; ctx.font = '800 30px Consolas,monospace';
  ctx.fillText('PWR LED (+ / -)', 120, 170);
  ctx.fillStyle = '#34D399';
  ctx.fillText('POWER SW (开机)', 440, 170);
  ctx.fillStyle = '#FB7185';
  ctx.fillText('NC 空针!', 785, 170);
  ctx.fillStyle = '#FDE047';
  ctx.fillText('HDD LED (+ / -)', 120, 520);
  ctx.fillStyle = '#38BDF8';
  ctx.fillText('RESET SW (重启)', 440, 520);
});
gFpanelMacro.add(fpBoard);

// 2×5 排针底座（共 9 根金针，右上第 10 针为空针！）
const fpBase = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.18, 1.75, 2, 0.02), mats.cavityBlack);
fpBase.position.set(0, 0.09, 0.0); gFpanelMacro.add(fpBase);

for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 5; col++) {
    const px = -1.6 + col * 0.80;
    const pz = -0.42 + row * 0.84;
    if (row === 0 && col === 4) {
      // 右上角空针坐标！红闪缺针圆环！
      const ncRing = new THREE.Mesh(
        new THREE.RingGeometry(0.16, 0.28, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
      );
      ncRing.rotation.x = -Math.PI / 2; ncRing.position.set(px, 0.20, pz);
      gFpanelMacro.add(ncRing);
      continue;
    }
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.11), mats.lgaGold);
    pin.position.set(px, 0.56, pz); pin.castShadow = true;
    gFpanelMacro.add(pin);
  }
}

// 一体式 F_PANEL 整体插头 (vo_03)
const unifiedFp = new THREE.Group();
const uBody = new THREE.Mesh(new RoundedBoxGeometry(4.15, 0.92, 1.56, 2, 0.03), mats.anodizedGunmetal);
uBody.castShadow = true; unifiedFp.add(uBody);
const uTag = makeSignPlane('一体式 F_PANEL 整头', '对准右上空针一插到底 ✓', '#38BDF8', 2.4, 0.62);
uTag.position.set(0, 0.0, 0.80); unifiedFp.add(uTag);
unifiedFp.position.set(0, 1.55, 0);
gFpanelMacro.add(unifiedFp);

// 4 对分体 DuPont 小跳线插头 (vo_04)
function makeDupontPair(title, accentHex, px, pz) {
  const g = new THREE.Group();
  const blk = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.86, 0.62, 2, 0.025), mats.anodizedDark);
  blk.castShadow = true; g.add(blk);
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(1.50, 0.14, 0.64),
    new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.3 })
  );
  strip.position.y = 0.36; g.add(strip);
  for (const wx of [-0.34, 0.34]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 10), mats.darkMetal);
    wire.position.set(wx, 0.96, 0); g.add(wire);
  }
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1424'; ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#' + accentHex.toString(16).padStart(6, '0'); ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 32px Consolas,monospace'; ctx.textAlign = 'center';
  ctx.fillText(title, 128, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.50), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }));
  lbl.position.set(0, 0, 0.32); g.add(lbl);
  g.position.set(px, 2.2, pz);
  g.visible = false;
  return g;
}

const dpPowerSw = makeDupontPair('POWER SW', 0x34d399, 0.40, -0.42);
const dpResetSw = makeDupontPair('RESET SW', 0x38bdf8, 0.40, 0.42);
const dpPwrLed  = makeDupontPair('PWR LED +-', 0xfbbf24, -1.20, -0.42);
const dpHddLed  = makeDupontPair('HDD LED +-', 0xf59e0b, -1.20, 0.42);
gFpanelMacro.add(dpPowerSw, dpResetSw, dpPwrLed, dpHddLed);

/* ==================== 3) 主板底边双胞胎 9 针对比 (gAudioUsb2: Scene 03) ==================== */
const gAudioUsb2 = new THREE.Group();
gAudioUsb2.visible = false;
scene.add(gAudioUsb2);

const twinBoard = makeSilkPcb(7.2, 3.8, ctx => {
  ctx.fillStyle = '#38BDF8'; ctx.font = '900 40px Consolas,monospace';
  ctx.fillText('HD_AUDIO (缺第 8 针)', 72, 575);
  ctx.fillStyle = '#FBBF24';
  ctx.fillText('USB 2.0 (缺角落第 9 针)', 545, 575);
});
gAudioUsb2.add(twinBoard);

function build9PinTwin(xCenter, missingRow, missingCol, accentHex) {
  const g = new THREE.Group();
  g.position.set(xCenter, 0, 0.15);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.24, 1.35, 2, 0.02), mats.cavityBlack);
  frame.position.y = 0.12; g.add(frame);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const px = -1.0 + c * 0.50;
      const pz = -0.32 + r * 0.64;
      if (r === missingRow && c === missingCol) {
        const missRing = new THREE.Mesh(
          new THREE.RingGeometry(0.12, 0.22, 24),
          new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide })
        );
        missRing.rotation.x = -Math.PI / 2; missRing.position.set(px, 0.26, pz);
        g.add(missRing);
        continue;
      }
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.72, 0.085), mats.lgaGold);
      pin.position.set(px, 0.50, pz); pin.castShadow = true;
      g.add(pin);
    }
  }
  // 匹配插头（带清晰封死盲孔标记！）
  const plug = new THREE.Group();
  const pb = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.72, 1.18, 2, 0.03), mats.anodizedGunmetal);
  pb.castShadow = true; plug.add(pb);
  const pStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.12, 1.20),
    new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.2 })
  );
  pStripe.position.y = 0.30; plug.add(pStripe);
  plug.position.set(0, 1.75, 0);
  g.add(plug);
  g.userData.plug = plug;
  return g;
}

const twinAudio = build9PinTwin(-1.82, 0, 3, 0x38bdf8); // 缺倒数第 2 列第 8 针！
const twinUsb2  = build9PinTwin(1.82, 1, 4, 0xfbbf24);  // 缺最边角第 9 针！
gAudioUsb2.add(twinAudio, twinUsb2);

/* ==================== 4) 蓝色 19 针 USB 3.0 防弯针 + 银色 Type-E (gUsb3TypeC: Scene 04) ==================== */
const gUsb3TypeC = new THREE.Group();
gUsb3TypeC.visible = false;
scene.add(gUsb3TypeC);

const u3Board = makeSilkPcb(7.2, 3.8, ctx => {
  ctx.fillStyle = '#38BDF8'; ctx.font = '900 38px Consolas,monospace';
  ctx.fillText('USB 3.0 · 19-PIN (严禁斜插!)', 62, 92);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('TYPE-E (前置 USB-C)', 610, 92);
});
gUsb3TypeC.add(u3Board);

// 左侧：蓝色 19-Pin USB 3.0 围墙插座（带中央防呆豁口 + 19 根纤细金针！）
const u3Sock = new THREE.Group();
u3Sock.position.set(-1.35, 0, 0.18);
const blueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.32 });
// 四面蓝色围墙（前壁正中开防呆豁口！）
const wallB = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.72, 0.14, 2, 0.02), blueMat); wallB.position.set(0, 0.36, -0.58);
const wallFL = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.72, 0.14, 2, 0.02), blueMat); wallFL.position.set(-1.01, 0.36, 0.58);
const wallFR = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.72, 0.14, 2, 0.02), blueMat); wallFR.position.set(1.01, 0.36, 0.58);
const wallL = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.72, 1.30, 2, 0.02), blueMat); wallL.position.set(-1.63, 0.36, 0);
const wallR = wallL.clone(); wallR.position.x = 1.63;
u3Sock.add(wallB, wallFL, wallFR, wallL, wallR);

// 中央豁口高亮绿框
const notchGlow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.18), mats.glowEmerald);
notchGlow.position.set(0, 0.36, 0.58);
notchGlow.material = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.55 });
u3Sock.add(notchGlow);

// 19 根头发丝般娇贵的金针
for (let r = 0; r < 2; r++) {
  for (let c = 0; c < 10; c++) {
    if (r === 1 && c === 9) continue; // 19 针！
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.58, 8), mats.lgaGold);
    p.position.set(-1.35 + c * 0.30, 0.32, -0.22 + r * 0.44);
    u3Sock.add(p);
  }
}

// 蓝色 USB 3.0 粗硬插头（带匹配中央凸起防呆键！）
const u3Plug = new THREE.Group();
const u3Body = new THREE.Mesh(new RoundedBoxGeometry(3.15, 0.95, 1.02, 2, 0.04), blueMat);
u3Body.castShadow = true; u3Plug.add(u3Body);
const u3Key = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.85, 0.22, 2, 0.02), mats.glowGold);
u3Key.position.set(0, -0.02, 0.56); u3Plug.add(u3Key);
const u3Cable = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 16), mats.darkMetal);
u3Cable.position.y = 1.15; u3Plug.add(u3Cable);
u3Plug.position.set(0, 1.95, 0);
u3Sock.add(u3Plug);
gUsb3TypeC.add(u3Sock);

// 右侧：银色金属梯形 Type-E 前置 USB-C 接口 + 金属直插头
const typeESock = new THREE.Group();
typeESock.position.set(2.05, 0, 0.18);
const teShell = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.58, 0.52, 2, 0.03), mats.chrome);
teShell.position.y = 0.29; teShell.castShadow = true; typeESock.add(teShell);
const teSlot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.45, 0.26), mats.cavityBlack);
teSlot.position.y = 0.36; typeESock.add(teSlot);
const tePlug = new THREE.Group();
const tepBody = new THREE.Mesh(new RoundedBoxGeometry(0.94, 0.82, 0.44, 2, 0.03), mats.brushedNickel);
tepBody.castShadow = true; tePlug.add(tepBody);
const tepBand = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.46), mats.glowCyan);
tepBand.position.y = 0.28; tePlug.add(tepBand);
tePlug.position.set(0, 1.65, 0);
typeESock.add(tePlug);
gUsb3TypeC.add(typeESock);

/* ==================== 5) 5V 3 针 ARGB vs 12V 4 针 RGB 防烧对比 (gRgbWarn: Scene 05) ==================== */
const gRgbWarn = new THREE.Group();
gRgbWarn.visible = false;
scene.add(gRgbWarn);

const rgbBoard = makeSilkPcb(7.2, 3.8, ctx => {
  ctx.fillStyle = '#34D399'; ctx.font = '900 30px Consolas,"Microsoft YaHei",sans-serif';
  ctx.fillText('5V 3-PIN ARGB (两连一空 ✓)', 46, 575);
  ctx.fillStyle = '#FB7185';
  ctx.fillText('12V 4-PIN RGB (严禁混插!)', 555, 575);
});
gRgbWarn.add(rgbBoard);

// 左：5V 3 针 ARGB（针 1、针 2、空位、针 4）
const argb5G = new THREE.Group();
argb5G.position.set(-1.75, 0, 0.25);
const a5Base = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.22, 0.72, 2, 0.02), mats.anodizedGunmetal);
a5Base.position.y = 0.11; argb5G.add(a5Base);
for (const [idx, px] of [[-0.84, -0.84], [-0.28, -0.28], [0.84, 0.84]].entries()) {
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.78, 12), mats.lgaGold);
  pin.position.set(px[0], 0.50, 0); pin.castShadow = true; argb5G.add(pin);
}
// 空位发光标示
const blankSpot = new THREE.Mesh(
  new THREE.RingGeometry(0.11, 0.19, 20),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
);
blankSpot.rotation.x = -Math.PI / 2; blankSpot.position.set(0.28, 0.24, 0); argb5G.add(blankSpot);

// 匹配 5V 3 针插头（附幻彩 ARGB 发光环！）
const argbPlug = new THREE.Group();
const apBody = new THREE.Mesh(new RoundedBoxGeometry(2.35, 0.74, 0.58, 2, 0.03), mats.anodizedDark);
apBody.castShadow = true; argbPlug.add(apBody);
const apGlowMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.6 });
const apStrip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 0.60), apGlowMat);
apStrip.position.y = 0.28; argbPlug.add(apStrip);
argbPlug.position.set(0, 1.75, 0);
argb5G.add(argbPlug);
gRgbWarn.add(argb5G);

// 右：12V 4 针 RGB（连续 4 针无空位 + 红闪禁止光罩！）
const rgb12G = new THREE.Group();
rgb12G.position.set(1.75, 0, 0.25);
const r12Base = new THREE.Mesh(new RoundedBoxGeometry(2.45, 0.22, 0.72, 2, 0.02), mats.anodizedGunmetal);
r12Base.position.y = 0.11; rgb12G.add(r12Base);
for (let i = 0; i < 4; i++) {
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.78, 12), mats.glowRed);
  pin.position.set(-0.84 + i * 0.56, 0.50, 0); pin.castShadow = true; rgb12G.add(pin);
}
const redX1 = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.12), mats.glowRed);
redX1.position.set(0, 1.25, 0.35); redX1.rotation.z = 0.55;
const redX2 = redX1.clone(); redX2.rotation.z = -0.55;
rgb12G.add(redX1, redX2);
gRgbWarn.add(rgb12G);

/* ==================== 6) 机箱背面三通道理线舞台 (gBackTidy: Scene 06) ==================== */
const gBackTidy = new THREE.Group();
gBackTidy.visible = false;
scene.add(gBackTidy);

// 机箱背板立面（清晰展示三大走线通道 + 3 条可闭合魔术贴 + 底部电源前空舱！）
const backPlate = new THREE.Mesh(new RoundedBoxGeometry(5.2, 5.2, 0.18, 2, 0.03), mats.anodizedDark);
backPlate.position.set(0, 2.6, -0.15); backPlate.receiveShadow = true; gBackTidy.add(backPlate);
// CPU 背板检修窗
const cpuCutout = new THREE.Mesh(new RoundedBoxGeometry(1.65, 1.55, 0.22, 2, 0.02), mats.cavityBlack);
cpuCutout.position.set(0.95, 3.65, -0.12); gBackTidy.add(cpuCutout);
// 底部电源仓 & 电源前方余线空舱
const backPsu = HW3D.buildModularPsu(mats, psuTex);
backPsu.scale.setScalar(0.75);
backPsu.position.set(1.25, 0.08, 0.45);
gBackTidy.add(backPsu);
const slackBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.15, 0.92, 0.95)),
  new THREE.LineBasicMaterial({ color: 0x34d399 })
);
slackBox.position.set(-1.15, 0.56, 0.45);
gBackTidy.add(slackBox);

// 通道 ①：左侧立柱 CPU 4+4Pin 线（琥珀）
const chCpuCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.45, 0.55, 0.35), new THREE.Vector3(2.15, 0.65, 0.12),
  new THREE.Vector3(2.15, 2.85, 0.12), new THREE.Vector3(2.15, 4.78, 0.12), new THREE.Vector3(1.55, 4.78, 0.02)
]);
gBackTidy.add(new THREE.Mesh(new THREE.TubeGeometry(chCpuCurve, 28, 0.068, 10, false), mats.glowGold));

// 通道 ②：中央魔术贴主干（24Pin 青 + 跳线翠绿合股）
const ch24Curve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.45, 0.52, 0.32), new THREE.Vector3(-0.35, 0.68, 0.14),
  new THREE.Vector3(-0.35, 2.25, 0.14), new THREE.Vector3(-0.35, 3.35, 0.14), new THREE.Vector3(-0.95, 3.35, 0.02)
]);
gBackTidy.add(new THREE.Mesh(new THREE.TubeGeometry(ch24Curve, 28, 0.105, 10, false), mats.glowCyan));

const chFpCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2.15, 4.65, 0.14), new THREE.Vector3(-0.55, 4.35, 0.14),
  new THREE.Vector3(-0.55, 2.25, 0.14), new THREE.Vector3(-0.55, 1.35, 0.14), new THREE.Vector3(-1.35, 1.35, 0.02)
]);
gBackTidy.add(new THREE.Mesh(new THREE.TubeGeometry(chFpCurve, 28, 0.055, 10, false), mats.glowEmerald));

// 通道 ③：电源前空舱整齐盘好的余线
for (let i = 0; i < 3; i++) {
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.052, 10, 24), mats.anodizedGunmetal);
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-1.55 + i * 0.42, 0.25 + i * 0.12, 0.45);
  gBackTidy.add(coil);
}

// 3 条可动画收紧的魔术贴绑带
const velcros = [];
for (const vy of [1.65, 2.45, 3.25]) {
  const v = new THREE.Mesh(
    new RoundedBoxGeometry(0.66, 0.24, 0.26, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.55 })
  );
  v.position.set(-0.45, vy, 0.16);
  gBackTidy.add(v); velcros.push(v);
}

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP08 · FRONT PANEL', title: '机箱跳线与理线五大重点', accent: '#38BDF8',
    items: [
      { badge: '1', l1: 'F_PANEL 认准右上空针', l2: '紧挨空针左两针 = POWER SW 开机', ok: true },
      { badge: '2', l1: '音频缺第 8 · USB2 缺第 9', l2: '翻过插头看盲孔 1 秒防呆' },
      { badge: '!', l1: '蓝色 19 针 USB 3.0 严禁斜插', l2: '凸键对豁口 · 0° 垂直慢插', danger: true },
      { badge: '4', l1: '5V 三针绝不硬插 12V 四针', l2: '点亮前只用魔术贴三通道收束' }
    ]
  },
  {
    kicker: 'STEP 01 · F_PANEL MAP', title: '5 秒背会开机跳线矩阵', accent: '#34D399',
    items: [
      { badge: '★', l1: '一体式整头对准右上空针', l2: '现代机箱一插到底最省心', ok: true },
      { badge: 'SW', l1: 'POWER SW / RESET SW', l2: '均位于空针旁 · 开关不分正负!' },
      { badge: '+-', l1: 'PWR LED / HDD LED', l2: '最左上下两对 · 正极 (+) 靠左' }
    ]
  },
  {
    kicker: 'STEP 02 · TWIN 9-PIN', title: '双胞胎 9 针空针防呆对比', accent: '#FBBF24',
    items: [
      { badge: '#8', l1: 'HD_AUDIO（主板最左下）', l2: '缺少倒数第二列「第 8 针」', ok: true },
      { badge: '#9', l1: 'USB 2.0（主板底边中部）', l2: '缺少最边角落「第 9 针」' },
      { badge: '✓', l1: '先翻插头核对封死盲孔', l2: '对准缺针位置轻按即合绝不混' }
    ]
  },
  {
    kicker: 'STEP 03 · FRAGILE PIN', title: '全场最娇贵：USB 3.0 防弯针', accent: '#FB7185',
    items: [
      { badge: '!', l1: '19 根细针严禁斜插摇晃', l2: '硬怼瞬间弯针折断整口报废', danger: true },
      { badge: '✓', l1: '凸起防呆键对准中央豁口', l2: '保持绝对 0° 垂直缓缓按到底', ok: true },
      { badge: 'C', l1: '银色梯形 Type-E 前置 C 口', l2: '平滑直插点亮机箱高速 Type-C' }
    ]
  },
  {
    kicker: 'STEP 04 · ARGB SAFETY', title: '防烧灯珠红线：5V vs 12V', accent: '#FB7185',
    items: [
      { badge: '5V', l1: '主流幻彩 = 5V 3 针 ARGB', l2: '认准「两连一空」ADD_GEN2 接口', ok: true },
      { badge: '!', l1: '严禁强插 12V 4 针 RGB 口', l2: '电压翻倍通电瞬间烧毁全部灯珠', danger: true },
      { badge: '✓', l1: '插头自带 1 个封死防呆孔', l2: '插不进去立刻停手核对针数' }
    ]
  },
  {
    kicker: 'STEP 05 · CABLE TIDY', title: '极简三通道背线 & 防返工', accent: '#38BDF8',
    items: [
      { badge: '①', l1: 'CPU 贴一侧立柱走线', l2: '避开散热背板检修口不拱背板' },
      { badge: '②', l1: '24Pin 与跳线走中央主干', l2: '多根余线平塞底部电源前空舱', ok: true },
      { badge: '!', l1: '点亮前只用魔术贴临时束', l2: '切勿在开机前剪死一次性扎带', danger: true }
    ]
  },
  {
    kicker: 'NEXT EPISODE · EP09', title: '硬件全完工 · 通电排障预告', accent: '#34D399',
    items: [
      { badge: '✓', l1: '全机大件与跳线 100% 装齐', l2: '背线清爽留活口随时待命通电', ok: true },
      { badge: '→', l1: '下集 EP09 首次通电排障', l2: '电源总开关与显示器必插显卡口' },
      { badge: '→', l1: 'Debug 四色自检灯速查', l2: 'DDR5 自检等待与 2 分钟秒排障' }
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

  gCaseOverview.visible = (idx === 0 || idx === 6);
  gFpanelMacro.visible  = (idx === 1);
  gAudioUsb2.visible    = (idx === 2);
  gUsb3TypeC.visible    = (idx === 3);
  gRgbWarn.visible      = (idx === 4);
  gBackTidy.visible     = (idx === 5);

  // ---------- Scene 01 & 07 ----------
  if (gCaseOverview.visible) {
    ovCase.userData.fans.forEach(f => { f.rotation.z = t * 4.5; });
    ovGpu.userData.fans.forEach(f => { f.rotation.y = t * 5.0; });
    fpTargetRing.scale.setScalar(0.92 + 0.14 * Math.sin(t * 7));
  }

  // ---------- Scene 02: F_PANEL 9-Pin Matrix ----------
  if (gFpanelMacro.visible) {
    if (t < c04.start) {
      unifiedFp.visible = true;
      const drop = easeInOut(inv(c03.start + 2.5, c03.end - 1.5, t));
      unifiedFp.position.set(0, lerp(1.95, 0.88, drop), 0);
      [dpPowerSw, dpResetSw, dpPwrLed, dpHddLed].forEach(d => { d.visible = false; });
    } else {
      unifiedFp.visible = false;
      const p4 = inv(c04.start, c04.end, t);
      const seq = [
        [dpPowerSw, 0.05, 0.30],
        [dpResetSw, 0.28, 0.54],
        [dpPwrLed,  0.52, 0.76],
        [dpHddLed,  0.72, 0.94]
      ];
      for (const [obj, a, b] of seq) {
        obj.visible = p4 >= a - 0.04;
        obj.position.y = lerp(1.52, 0.72, easeInOut(inv(a, b, p4)));
      }
    }
  }

  // ---------- Scene 03: HD_AUDIO (#8) vs USB 2.0 (#9) ----------
  if (gAudioUsb2.visible) {
    const p6 = inv(c06.start, c06.end, t);
    const inA = easeInOut(inv(0.28, 0.72, p6));
    const inU = easeInOut(inv(0.55, 0.94, p6));
    twinAudio.userData.plug.position.y = lerp(1.88, 1.15, inA);
    twinUsb2.userData.plug.position.y  = lerp(1.88, 1.15, inU);
  }

  // ---------- Scene 04: USB 3.0 19-Pin & Type-E ----------
  if (gUsb3TypeC.visible) {
    if (t < c08.start) {
      const p7 = inv(c07.start, c07.end, t);
      u3Plug.position.set(0, 1.85, 0);
      u3Plug.rotation.z = Math.sin(p7 * Math.PI * 3) * 0.24; // 摇晃斜插危险警示！
      tePlug.position.y = 1.65;
    } else {
      const p8 = inv(c08.start, c08.end, t);
      u3Plug.rotation.z = 0; // 严格 0° 垂直！
      u3Plug.position.y = lerp(1.85, 0.74, easeInOut(inv(0.08, 0.52, p8)));
      tePlug.position.y = lerp(1.65, 0.62, easeInOut(inv(0.54, 0.88, p8)));
    }
  }

  // ---------- Scene 05: 5V 3-Pin ARGB vs 12V 4-Pin RGB ----------
  if (gRgbWarn.visible) {
    const p10 = inv(c10.start, c10.end, t);
    const seat5 = easeInOut(inv(0.35, 0.88, p10));
    argbPlug.position.y = lerp(1.88, 1.18, seat5);
    const hue = (t * 0.35) % 1;
    apGlowMat.color.setHSL(hue, 0.9, 0.55);
    apGlowMat.emissive.setHSL(hue, 0.95, 0.45);
    const s = 0.92 + 0.12 * Math.sin(t * 10);
    redX1.scale.setScalar(s); redX2.scale.setScalar(s);
  }

  // ---------- Scene 06: Rear 3-Channel Cable Management ----------
  if (gBackTidy.visible) {
    const p12 = inv(c12.start, c12.end, t);
    const tighten = easeInOut(inv(0.10, 0.65, p12));
    velcros.forEach(v => {
      v.scale.set(lerp(1.18, 0.96, tighten), 1, lerp(1.25, 0.92, tighten));
    });
  }

  // ---------- 7 场运镜（严格保留右侧玻璃卡净空 x < 1360） ----------
  let yaw = -0.25, dist = 8.8, elev = 3.6, tx = 0.85, ty = 1.65, tz = 0.1;
  const callouts = [];
  lights.frontFill.intensity = 1.65;

  if (idx === 0) {
    yaw = lerp(-0.34, 0.22, lp); dist = 10.0; elev = 3.2; tx = 0.95; ty = 2.45; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(0.32, 1.38, -0.45), label: '右下角 F_PANEL & 前置跳线', accent: '#38BDF8', offX: 45, offY: 55 },
      { pos: new THREE.Vector3(-0.48, 2.95, -0.1), label: '核心大件已 100% 就位', accent: '#34D399', offX: -95, offY: -65 }
    );
  } else if (idx === 1) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.14, 0.14, lp); dist = 9.0; elev = 5.5; tx = 0.85; ty = 0.55; tz = 0.10;
    callouts.push(
      { pos: new THREE.Vector3(1.60, 0.45, -0.42), label: '右上角空针 = 黄金定位坐标!', accent: '#FB7185', offX: 25, offY: -65 },
      { pos: new THREE.Vector3(0.40, 1.15, -0.42), label: '紧挨空针左两针 = POWER SW', accent: '#34D399', offX: -75, offY: -78 }
    );
  } else if (idx === 2) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.12, 0.12, lp); dist = 8.2; elev = 4.4; tx = 0.95; ty = 0.72; tz = 0.18;
    callouts.push(
      { pos: new THREE.Vector3(-1.32, 0.55, -0.18), label: 'HD_AUDIO 缺第 8 针', accent: '#38BDF8', offX: -90, offY: -62 },
      { pos: new THREE.Vector3(2.82, 0.55, 0.48), label: 'USB 2.0 缺角落第 9 针', accent: '#FBBF24', offX: -25, offY: 62 }
    );
  } else if (idx === 3) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.15, 0.15, lp); dist = 8.2; elev = 3.8; tx = 0.95; ty = 0.85; tz = 0.25;
    callouts.push(
      { pos: new THREE.Vector3(-1.35, 1.35, 0.65), label: t < c08.start ? '严禁斜插摇晃 · 极易弯针!' : '凸键对豁口 · 0° 垂直慢插 ✓', accent: t < c08.start ? '#FB7185' : '#34D399', offX: -85, offY: -72 },
      { pos: new THREE.Vector3(2.05, 0.95, 0.20), label: '银色 Type-E 直插前置 C 口', accent: '#38BDF8', offX: 10, offY: 62 }
    );
  } else if (idx === 4) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.12, 0.12, lp); dist = 8.2; elev = 3.8; tx = 0.95; ty = 0.75; tz = 0.20;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 1.15, 0.25), label: '5V 3 针 ARGB（两连一空 ✓）', accent: '#34D399', offX: -75, offY: -65 },
      { pos: new THREE.Vector3(1.75, 1.35, 0.35), label: '12V 4 针严禁混插 · 必烧灯珠!', accent: '#FB7185', offX: 15, offY: -65 }
    );
  } else if (idx === 5) {
    yaw = lerp(-0.20, 0.20, lp); dist = 9.8; elev = 3.1; tx = 0.85; ty = 2.55; tz = 0.10;
    callouts.push(
      { pos: new THREE.Vector3(2.15, 3.65, 0.14), label: '① CPU 贴边立柱走线', accent: '#FBBF24', offX: 15, offY: -55 },
      { pos: new THREE.Vector3(-0.45, 2.55, 0.28), label: '② 中央魔术贴主干（留活口）', accent: '#38BDF8', offX: -125, offY: -45 },
      { pos: new THREE.Vector3(-1.15, 0.56, 0.65), label: '③ 余线平塞电源前空舱', accent: '#34D399', offX: -85, offY: 55 }
    );
  } else {
    yaw = lerp(-0.28, 0.22, lp); dist = 10.0; elev = 3.1; tx = 0.95; ty = 2.45; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 3.25, 0.25), label: '全机硬件组装 100% 完工 ✓', accent: '#34D399', offX: -85, offY: -65 },
      { pos: new THREE.Vector3(0.32, 1.38, -0.45), label: '下集 EP09 · 首次通电一次点亮', accent: '#FBBF24', offX: 45, offY: 55 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_fpanel_map', Number((cueAt('vo_04').start + 12.5).toFixed(2))],
  ['03_audio_usb2', Number((cueAt('vo_06').start + 9.5).toFixed(2))],
  ['04_usb3_typec', Number((cueAt('vo_08').start + 10.2).toFixed(2))],
  ['05_rgb_fan_warn', Number((cueAt('vo_10').start + 9.5).toFixed(2))],
  ['06_cable_tidy', Number((cueAt('vo_12').start + 8.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
