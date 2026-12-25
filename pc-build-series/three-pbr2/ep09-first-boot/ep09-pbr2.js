/* =========================================================================
   three-pbr2/ep09-first-boot/ep09-pbr2.js —— EP09《首次通电排障实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（177.681s，零重配音）
   - 7 大专属写实机械舞台：
       01 intro:          全新组装神机 + 27 寸桌面显示器准备首次通电点亮
       02 psu_switch:     微距电源背部翘板开关由「O」拨向「I」通电 + AC 线插牢 & POWER SW 针脚短接
       03 display_port:   机箱背部视频口解剖：上方主板口红叉禁止 vs 下方横排独立显卡 DP/HDMI 绿勾直插!
       04 ddr5_training:  DDR5 首次自检训练：主板黄灯常亮 + 显示器实时训练倒计时 → 自动重启跳出主板 Logo!
       05 debug_cpu_dram: 主板右上角 EZ Debug 四色自检灯微距：① CPU 红灯 vs ② DRAM 黄灯精准排查
       06 debug_vga_boot: EZ Debug 四色自检灯微距：③ VGA 白灯排查显卡供电 vs ④ BOOT 绿灯恭喜硬件全过!
       07 outro:          一次点亮庆祝全景 + EP10 BIOS 必改三项与纯净 Win11 大结局预告
   ========================================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  inv, easeInOut, lerp,
  createPbr2Studio, createPbr2Materials,
  createMoboBoxTextures,
  HW3D, createBroadcastHud
} from '../../three-core/pbr2-kit.js';

const TL = window.EPISODE_TIMELINE;
if (!TL) throw new Error('缺少 EP09 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#F59E0B' });

const boxTex = createMoboBoxTextures();

/* ==================== 1) 主机 + 27 寸动态屏幕桌面舞台 (gHeroBoot: Scene 01, 04, 07) ==================== */
const gHeroBoot = new THREE.Group();
scene.add(gHeroBoot);

const desk = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.16, 4.6, 3, 0.04), mats.anodizedDark);
desk.position.set(-0.2, -0.08, 0); desk.receiveShadow = true; gHeroBoot.add(desk);

// 右侧发光完整主机（与左侧 27 寸显示器保持清晰桌面间距！）
const heroCase = HW3D.buildMidTowerCase(mats);
heroCase.scale.setScalar(0.84);
heroCase.position.set(2.15, 0.0, -0.15);
heroCase.rotation.y = -0.32;
gHeroBoot.add(heroCase);

const heroMb = HW3D.buildFullMotherboard(mats, boxTex);
const hRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); hRam1.rotation.y = Math.PI / 2; hRam1.position.set(1.11, 0.22, -0.88); heroMb.root.add(hRam1);
const hRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); hRam2.rotation.y = Math.PI / 2; hRam2.position.set(1.61, 0.22, -0.88); heroMb.root.add(hRam2);
const hCool = HW3D.buildTowerCooler(mats); hCool.position.copy(heroMb.sockPos).add(new THREE.Vector3(0, 0.14, 0)); hCool.userData.peelFilm.visible = false; hCool.scale.setScalar(0.75); heroMb.root.add(hCool);
heroMb.root.scale.setScalar(0.38);
heroMb.root.rotation.x = Math.PI / 2;
heroMb.root.position.set(0.0, 2.35, -0.58);
heroCase.add(heroMb.root);

const heroGpu = HW3D.buildGpuTripleFan(mats);
heroGpu.scale.setScalar(0.52);
heroGpu.position.set(-0.08, 1.78, -0.10);
heroCase.add(heroGpu);

// 机箱内顶部可见的 DRAM 训练琥珀灯
const dramMiniLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.11, 14, 14),
  new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.0 })
);
dramMiniLed.position.set(0.68, 2.82, -0.36);
heroCase.add(dramMiniLed);

// 左侧 27 寸动态程序化屏幕 3D 显示器
const monG = new THREE.Group();
monG.position.set(-1.95, 0.0, 0.05);
monG.rotation.y = 0.14;
gHeroBoot.add(monG);

const monStandBase = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.10, 1.15, 2, 0.02), mats.anodizedGunmetal);
monStandBase.position.y = 0.05; monG.add(monStandBase);
const monNeck = new THREE.Mesh(new RoundedBoxGeometry(0.28, 1.35, 0.18, 2, 0.02), mats.anodizedGunmetal);
monNeck.position.set(0, 0.72, -0.25); monG.add(monNeck);
const monBezel = new THREE.Mesh(new RoundedBoxGeometry(4.35, 2.58, 0.14, 3, 0.03), mats.anodizedDark);
monBezel.position.set(0, 1.98, 0); monBezel.castShadow = true; monG.add(monBezel);

const scrCanvas = document.createElement('canvas');
scrCanvas.width = 1024; scrCanvas.height = 576;
const scrCtx = scrCanvas.getContext('2d');
const scrTex = new THREE.CanvasTexture(scrCanvas);
scrTex.colorSpace = THREE.SRGBColorSpace;
const monScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(4.14, 2.34),
  new THREE.MeshBasicMaterial({ map: scrTex })
);
monScreen.position.set(0, 1.98, 0.078);
monG.add(monScreen);

function drawMonitorScreen(mode, prog = 0) {
  const ctx = scrCtx;
  ctx.fillStyle = '#08101e'; ctx.fillRect(0, 0, 1024, 576);
  if (mode === 'boot_ready') {
    const g = ctx.createRadialGradient(512, 288, 30, 512, 288, 420);
    g.addColorStop(0, '#0c294a'); g.addColorStop(1, '#08101e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 576);
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4; ctx.strokeRect(36, 36, 952, 504);
    ctx.fillStyle = '#38BDF8'; ctx.font = '900 58px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('SYSTEM POWER ON', 512, 240);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '800 38px "Microsoft YaHei",sans-serif';
    ctx.fillText('首次通电一次点亮 · 2 分钟排障指南', 512, 325);
    ctx.fillStyle = '#34D399'; ctx.font = '700 28px Consolas,monospace';
    ctx.fillText('PSU [I] · GPU DP · DDR5 TRAIN · EZ DEBUG', 512, 412);
  } else if (mode === 'ddr5_train') {
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5; ctx.strokeRect(36, 36, 952, 504);
    ctx.fillStyle = '#FBBF24'; ctx.font = '900 44px "Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('DDR5 首次内存自检训练中...', 512, 140);
    // 环形进度条
    ctx.strokeStyle = 'rgba(251,191,36,0.22)'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(512, 315, 112, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(512, 315, 112, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); ctx.stroke();
    const sec = Math.floor(prog * 115);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 52px Consolas,monospace';
    ctx.fillText(`0${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 512, 332);
    ctx.fillStyle = '#FB7185'; ctx.font = '800 26px "Microsoft YaHei",sans-serif';
    ctx.fillText('DRAM 黄灯亮属正常现象 · 请耐心等待 1~3 分钟切勿强行断电！', 512, 495);
  } else if (mode === 'post_logo') {
    const g = ctx.createRadialGradient(512, 260, 20, 512, 260, 380);
    g.addColorStop(0, '#0f3d3e'); g.addColorStop(1, '#08101e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 576);
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 6; ctx.strokeRect(36, 36, 952, 504);
    ctx.fillStyle = '#34D399'; ctx.font = '900 72px "Segoe UI",sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('PRO GAMING UEFI', 512, 255);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '800 36px "Microsoft YaHei",sans-serif';
    ctx.fillText('✓ 内存训练完成 · 成功一次点亮！', 512, 340);
    ctx.fillStyle = '#FBBF24'; ctx.font = '700 30px Consolas,monospace';
    ctx.fillText('Press <DEL> or <F2> to enter UEFI BIOS Setup', 512, 442);
  }
  scrTex.needsUpdate = true;
}

/* ==================== 2) 微距电源 I/O 翘板总开关舞台 (gPsuSwitch: Scene 02) ==================== */
const gPsuSwitch = new THREE.Group();
gPsuSwitch.visible = false;
scene.add(gPsuSwitch);

// 巨型电源后壁面板
const psuBackPanel = new THREE.Mesh(new RoundedBoxGeometry(6.4, 3.6, 1.4, 3, 0.06), mats.anodizedDark);
psuBackPanel.position.set(0, 1.85, -0.7); psuBackPanel.castShadow = true; gPsuSwitch.add(psuBackPanel);

// 左侧：三孔 AC 电源插座 + 活动 AC 线头
const iecHousing = new THREE.Mesh(new RoundedBoxGeometry(1.55, 1.05, 0.35, 2, 0.03), mats.cavityBlack);
iecHousing.position.set(-1.55, 1.85, 0.08); gPsuSwitch.add(iecHousing);
for (const [px, py] of [[0, 0.22], [-0.36, -0.18], [0.36, -0.18]]) {
  const prong = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.32), mats.brushedNickel);
  prong.position.set(-1.55 + px, 1.85 + py, 0.14); gPsuSwitch.add(prong);
}
const acPlug = new THREE.Group();
const acHead = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.98, 1.15, 3, 0.04), mats.anodizedGunmetal);
acHead.castShadow = true; acPlug.add(acHead);
const acCord = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 1.6, 16), mats.darkMetal);
acCord.rotation.x = Math.PI / 2; acCord.position.z = 1.32; acPlug.add(acCord);
acPlug.position.set(-1.55, 1.85, 1.45);
gPsuSwitch.add(acPlug);

// 右侧：超大高清晰 I / O 翘板总开关！
const swFrame = new THREE.Mesh(new RoundedBoxGeometry(1.38, 1.82, 0.28, 2, 0.03), mats.anodizedGunmetal);
swFrame.position.set(1.45, 1.85, 0.08); gPsuSwitch.add(swFrame);

const swPivot = new THREE.Group();
swPivot.position.set(1.45, 1.85, 0.18);
const swCanvas = document.createElement('canvas'); swCanvas.width = 256; swCanvas.height = 384;
const sctx = swCanvas.getContext('2d');
sctx.fillStyle = '#182234'; sctx.fillRect(0, 0, 256, 384);
sctx.strokeStyle = '#34D399'; sctx.lineWidth = 14;
sctx.beginPath(); sctx.moveTo(128, 56); sctx.lineTo(128, 146); sctx.stroke(); // "I" = ON
sctx.strokeStyle = '#FB7185'; sctx.lineWidth = 12;
sctx.beginPath(); sctx.arc(128, 290, 42, 0, Math.PI * 2); sctx.stroke(); // "O" = OFF
const swTex = new THREE.CanvasTexture(swCanvas); swTex.colorSpace = THREE.SRGBColorSpace;
const swRocker = new THREE.Mesh(
  new RoundedBoxGeometry(1.06, 1.48, 0.36, 2, 0.03),
  [mats.darkMetal, mats.darkMetal, mats.darkMetal, mats.darkMetal, new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.35 }), mats.darkMetal]
);
swRocker.castShadow = true; swPivot.add(swRocker);
gPsuSwitch.add(swPivot);

const swHalo = new THREE.Mesh(
  new THREE.RingGeometry(0.88, 1.12, 32),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
swHalo.position.set(1.45, 1.85, 0.42);
gPsuSwitch.add(swHalo);

/* ==================== 3) 机箱背部视频口解剖：主板口红叉 vs 独显口绿勾 (gRearPorts: Scene 03) ==================== */
const gRearPorts = new THREE.Group();
gRearPorts.visible = false;
scene.add(gRearPorts);

// 机箱后壁立面
const rearChassis = new THREE.Mesh(new RoundedBoxGeometry(4.4, 5.4, 0.85, 3, 0.04), mats.anodizedDark);
rearChassis.position.set(0, 2.7, -0.45); rearChassis.receiveShadow = true; rearChassis.castShadow = true;
gRearPorts.add(rearChassis);

// 上方：主板竖排后置 I/O 区（带核显 HDMI/DP 口 + 红色大叉禁止！）
const moboIoBox = new THREE.Mesh(new RoundedBoxGeometry(1.12, 2.15, 0.14, 2, 0.02), mats.brushedNickel);
moboIoBox.position.set(-0.85, 3.85, 0.04); gRearPorts.add(moboIoBox);
for (let i = 0; i < 4; i++) {
  const pt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.16), i === 0 ? mats.glowRed : mats.cavityBlack);
  pt.position.set(-0.85, 4.48 - i * 0.42, 0.06); gRearPorts.add(pt);
}
const moboX1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.08), mats.glowRed);
moboX1.position.set(-0.85, 4.25, 0.22); moboX1.rotation.z = 0.78;
const moboX2 = moboX1.clone(); moboX2.rotation.z = -0.78;
gRearPorts.add(moboX1, moboX2);

// 中下方：横排独立显卡金属挡板（3× DP + 1× HDMI + 翡翠绿正确脉冲框！）
const gpuIoPlate = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.68, 0.14, 2, 0.02), mats.chrome);
gpuIoPlate.position.set(-0.15, 2.02, 0.05); gRearPorts.add(gpuIoPlate);
for (let i = 0; i < 4; i++) {
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.16), i === 1 ? mats.glowEmerald : mats.cavityBlack);
  port.position.set(-0.98 + i * 0.56, 2.02, 0.08); gRearPorts.add(port);
}
const gpuOkFrame = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.85, 0.88, 0.22)),
  new THREE.LineBasicMaterial({ color: 0x34d399 })
);
gpuOkFrame.position.set(-0.15, 2.02, 0.08); gRearPorts.add(gpuOkFrame);

// 活动 DP 显示器视频线插头（vo_05 从上方错误主板口拔出 → vo_06 插入下方独立显卡口！）
const dpCablePlug = new THREE.Group();
const dppHead = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.28, 0.85, 2, 0.03), mats.anodizedGunmetal);
dppHead.castShadow = true; dpCablePlug.add(dppHead);
const dppStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.30, 0.16), mats.glowCyan);
dppStripe.position.z = 0.22; dpCablePlug.add(dppStripe);
const dppCord = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.55, 12), mats.darkMetal);
dppCord.rotation.x = Math.PI / 2; dppCord.position.z = 1.12; dpCablePlug.add(dppCord);
dpCablePlug.position.set(-0.85, 4.48, 0.55);
gRearPorts.add(dpCablePlug);

/* ==================== 4) EZ Debug 四色自检灯超微距舞台 (gDebugStrip: Scene 05 & 06) ==================== */
const gDebugStrip = new THREE.Group();
gDebugStrip.visible = false;
scene.add(gDebugStrip);

const dbgCanvas = document.createElement('canvas'); dbgCanvas.width = 1024; dbgCanvas.height = 768;
const dctx = dbgCanvas.getContext('2d');
dctx.fillStyle = '#182538'; dctx.fillRect(0, 0, 1024, 768);
dctx.strokeStyle = 'rgba(56,189,248,0.28)'; dctx.lineWidth = 4; dctx.strokeRect(24, 24, 976, 720);
dctx.fillStyle = '#E2E8F0'; dctx.font = '900 44px Consolas,monospace';
dctx.fillText('EZ DEBUG LED · 4-STAGE DIAGNOSTIC', 64, 96);
const dbgLabels = [
  ['CPU',  '#FB7185', '查左上 8Pin 供电与散热扣具'],
  ['DRAM', '#FBBF24', '重插双通道内存至两头咔哒'],
  ['VGA',  '#F8FAFC', '查显卡入槽 · 12V-2x6 · DP线'],
  ['BOOT', '#34D399', '硬件 100% 通过 · 按 DEL 进 BIOS']
];
dbgLabels.forEach(([name, col, hint], i) => {
  const y = 212 + i * 138;
  dctx.fillStyle = col; dctx.font = '900 46px Consolas,monospace';
  dctx.fillText(name, 255, y);
  dctx.fillStyle = '#CBD5E1'; dctx.font = '700 30px "Microsoft YaHei",sans-serif';
  dctx.fillText(hint, 420, y - 4);
});
const dbgTex = new THREE.CanvasTexture(dbgCanvas); dbgTex.colorSpace = THREE.SRGBColorSpace;
const dbgPcb = new THREE.Mesh(
  new RoundedBoxGeometry(6.8, 5.1, 0.24, 2, 0.04),
  [mats.pcb, mats.pcb, mats.pcb, mats.pcb, new THREE.MeshStandardMaterial({ map: dbgTex, roughness: 0.45 }), mats.pcb]
);
dbgPcb.position.set(0, 2.55, -0.14); dbgPcb.receiveShadow = true; gDebugStrip.add(dbgPcb);

// 24Pin 供电座位于右侧参照物
const dbg24 = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.85, 0.35, 2, 0.02), mats.anodizedDark);
dbg24.position.set(3.05, 2.25, 0.14); gDebugStrip.add(dbg24);

// 4 颗实体高亮度 SMD 自检 LED + 发光光晕环
const ledColors = [0xef4444, 0xfbbf24, 0xf8fafc, 0x10b981];
const debugLeds = ledColors.map((hex, i) => {
  const y = 3.74 - i * 0.92;
  const g = new THREE.Group();
  g.position.set(-2.22, y, 0.08);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.34, 0.12, 2, 0.02), mats.anodizedGunmetal);
  g.add(pad);
  const domeMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.15, roughness: 0.2 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), domeMat);
  dome.position.z = 0.08; g.add(dome);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.42, 28),
    new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  halo.position.z = 0.12; g.add(halo);
  gDebugStrip.add(g);
  return { domeMat, halo, y };
});

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP09 · FIRST BOOT', title: '首次通电 2 分钟排障顺序', accent: '#F59E0B',
    items: [
      { badge: '1', l1: '没反应先查电源 I/O 开关', l2: '90% 只是忘了从 O 拨到 I 通电' },
      { badge: '2', l1: '黑屏先看显示器插口', l2: '必须插下方横排独立显卡输出口', danger: true },
      { badge: '3', l1: 'DDR5 首次自检 1~3 分钟', l2: '黄灯亮属正常切勿强行断电' },
      { badge: '4', l1: 'EZ Debug 四色灯秒锁真凶', l2: '红 CPU · 黄 DRAM · 白 VGA · 绿 BOOT', ok: true }
    ]
  },
  {
    kicker: 'STEP 01 · NO POWER', title: '按开机没反应？90% 看这里', accent: '#34D399',
    items: [
      { badge: 'I/O', l1: '电源尾部翘板拨到「I」', l2: '圆圈 O 是断电 · 竖杠 I 是通电', ok: true },
      { badge: 'AC', l1: '检查三孔电源线与插排', l2: '确保用力插到底且插排已亮灯' },
      { badge: 'SW', l1: '复查 POWER SW 跳线', l2: '可用螺丝刀轻碰双针测试开机' }
    ]
  },
  {
    kicker: 'STEP 02 · NO SIGNAL', title: '风扇转却黑屏？线插显卡!', accent: '#FB7185',
    items: [
      { badge: '✗', l1: '严禁插上方主板核显口', l2: '带 F 无核显 CPU 永远黑屏无信号', danger: true },
      { badge: '✓', l1: '务必插下方独立显卡口', l2: '横排 DP / HDMI 接口直出画面', ok: true },
      { badge: '💡', l1: '检查显示器电源与信号源', l2: '确认切到对应 DP / HDMI 通道' }
    ]
  },
  {
    kicker: 'STEP 03 · DDR5 TRAIN', title: 'DDR5 首次自检别慌断电', accent: '#FBBF24',
    items: [
      { badge: '⏱', l1: '首次冷启黑屏 1~3 分钟', l2: 'AM5 / 新酷睿全套内存训练中', ok: true },
      { badge: '!', l1: '黄灯亮着切勿强行断电', l2: '打断训练反而会重新从零开始', danger: true },
      { badge: '✓', l1: '自动重启一次即出 Logo', l2: '后续日常开机就会恢复秒亮' }
    ]
  },
  {
    kicker: 'STEP 04 · EZ DEBUG ①', title: 'CPU 红灯 & DRAM 黄灯速查', accent: '#FB7185',
    items: [
      { badge: '红', l1: 'CPU 红灯常亮不灭', l2: '优先查左上角 CPU 8Pin 是否漏插', danger: true },
      { badge: '黄', l1: 'DRAM 黄灯超 3 分钟不灭', l2: '断电拔下重插内存至两头咔哒' },
      { badge: 'A2', l1: '单根排除法秒定位', l2: '先只插 A2 槽单根验证一次点亮', ok: true }
    ]
  },
  {
    kicker: 'STEP 05 · EZ DEBUG ②', title: 'VGA 白灯 & BOOT 绿灯速查', accent: '#34D399',
    items: [
      { badge: '白', l1: 'VGA 白灯常亮不灭', l2: '查显卡入槽 · 12V-2x6 · 显示器通电' },
      { badge: '绿', l1: 'BOOT 绿灯 = 恭喜全通过!', l2: '硬件 100% 正常 · 仅差装系统', ok: true },
      { badge: 'DEL', l1: '开机连按 DEL 进 BIOS', l2: '准备进入大结局释放满血性能' }
    ]
  },
  {
    kicker: 'FINALE · EP10', title: '一次点亮！大结局预告', accent: '#FBBF24',
    items: [
      { badge: '✓', l1: '恭喜全新主机一次点亮!', l2: '零焦虑掌握全套硬件排障心法', ok: true },
      { badge: '→', l1: '大结局 EP10 BIOS 必改三项', l2: 'XMP/EXPO 6000 · ReBAR · PWM 曲线' },
      { badge: '→', l1: '官网纯净原版 Win11 安装', l2: '黄金驱动顺序 + 开启 240Hz 高刷' }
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

  gHeroBoot.visible  = (idx === 0 || idx === 3 || idx === 6);
  gPsuSwitch.visible = (idx === 1);
  gRearPorts.visible = (idx === 2);
  gDebugStrip.visible = (idx === 4 || idx === 5);

  // ---------- Scene 01, 04, 07: Hero Desktop & Monitor ----------
  if (gHeroBoot.visible) {
    heroCase.userData.fans.forEach(f => { f.rotation.z = t * 5.2; });
    heroGpu.userData.fans.forEach(f => { f.rotation.y = t * 5.5; });
    if (idx === 0) {
      dramMiniLed.material.opacity = 0;
      drawMonitorScreen('boot_ready', lp);
    } else if (idx === 3) {
      const done = t >= c08.start + 6.5;
      if (!done) {
        const trainP = inv(c07.start, c08.start + 6.5, t);
        dramMiniLed.material.opacity = 0.65 + 0.35 * Math.sin(t * 7);
        drawMonitorScreen('ddr5_train', trainP);
      } else {
        dramMiniLed.material.opacity = 0;
        drawMonitorScreen('post_logo', 1);
      }
    } else {
      dramMiniLed.material.opacity = 0;
      drawMonitorScreen('post_logo', 1);
    }
  }

  // ---------- Scene 02: PSU Rocker Switch ----------
  if (gPsuSwitch.visible) {
    const flipP = easeInOut(inv(c03.start + 3.5, c03.end - 1.5, t));
    swPivot.rotation.x = lerp(0.28, -0.28, flipP); // "O" -> "I"
    swHalo.material.opacity = flipP > 0.7 ? (0.55 + 0.35 * Math.sin(t * 8)) : 0;
    const plugP = easeInOut(inv(c04.start, c04.start + 4.5, t));
    acPlug.position.z = lerp(1.45, 0.55, plugP);
  }

  // ---------- Scene 03: Rear Video Ports (Mobo X vs GPU Check) ----------
  if (gRearPorts.visible) {
    const moveP = easeInOut(inv(c06.start, c06.start + 6.5, t));
    const arcZ = 0.55 + Math.sin(moveP * Math.PI) * 1.15;
    dpCablePlug.position.set(lerp(-0.85, -0.42, moveP), lerp(4.48, 2.02, moveP), arcZ);
    const pulse = 0.94 + 0.08 * Math.sin(t * 9);
    moboX1.scale.setScalar(pulse); moboX2.scale.setScalar(pulse);
  }

  // ---------- Scene 05 & 06: EZ Debug 4 LEDs ----------
  if (gDebugStrip.visible) {
    let active = 0;
    if (idx === 4) active = t < c10.start + 6.2 ? 0 : 1;
    else active = t < c12.start ? 2 : 3;

    debugLeds.forEach((led, i) => {
      const on = (i === active);
      led.domeMat.emissiveIntensity = on ? (2.2 + 0.6 * Math.sin(t * 9)) : 0.12;
      led.halo.material.opacity = on ? (0.65 + 0.35 * Math.sin(t * 9)) : 0.0;
      led.halo.scale.setScalar(on ? (0.95 + 0.16 * Math.sin(t * 9)) : 1);
    });
  }

  // ---------- 7 场运镜（严格避开右侧玻璃卡 x < 1360） ----------
  let yaw = -0.22, dist = 9.2, elev = 3.0, tx = 0.85, ty = 2.0, tz = 0.1;
  const callouts = [];
  lights.frontFill.intensity = 1.65;

  if (idx === 0) {
    yaw = lerp(-0.22, 0.14, lp); dist = 10.6; elev = 2.85; tx = 1.05; ty = 1.85; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.95, 3.35, 0.1), label: '首次通电点亮屏幕', accent: '#38BDF8', offX: -25, offY: -45 },
      { pos: new THREE.Vector3(2.15, 3.35, -0.15), label: '全新自装主机待命', accent: '#34D399', offX: 15, offY: -45 }
    );
  } else if (idx === 1) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.18, 0.16, lp); dist = 8.4; elev = 2.45; tx = 0.95; ty = 1.85; tz = 0.15;
    callouts.push(
      { pos: new THREE.Vector3(1.45, 2.85, 0.35), label: '翘板由「O」拨向「I」通电!', accent: '#34D399', offX: 10, offY: -55 },
      { pos: new THREE.Vector3(-1.55, 2.45, 0.55), label: '三孔 AC 电源线用力插牢', accent: '#FBBF24', offX: -65, offY: -55 }
    );
  } else if (idx === 2) {
    lights.frontFill.intensity = 1.85;
    yaw = lerp(-0.22, 0.18, lp); dist = 8.8; elev = 3.15; tx = 0.85; ty = 2.85; tz = 0.20;
    callouts.push(
      { pos: new THREE.Vector3(-0.85, 4.45, 0.25), label: '✗ 上方主板核显口（勿插!）', accent: '#FB7185', offX: -120, offY: -45 },
      { pos: new THREE.Vector3(-0.15, 2.02, 0.35), label: '✓ 下方横排独立显卡输出口!', accent: '#34D399', offX: 65, offY: 65 }
    );
  } else if (idx === 3) {
    yaw = lerp(-0.14, 0.12, lp); dist = 10.2; elev = 2.65; tx = 0.95; ty = 1.95; tz = 0.05;
    const done = t >= c08.start + 6.5;
    callouts.push(
      { pos: new THREE.Vector3(-1.95, 3.35, 0.1), label: done ? '自检完成 · 主板 Logo 亮起 ✓' : 'DDR5 首次训练 1~3 分钟 · 勿断电!', accent: done ? '#34D399' : '#FBBF24', offX: 15, offY: -45 },
      { pos: new THREE.Vector3(2.45, 2.45, -0.35), label: 'DRAM 琥珀灯常亮属正常', accent: '#FBBF24', offX: 15, offY: 55 }
    );
  } else if (idx === 4) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.10, 0.08, lp); dist = 11.4; elev = 2.95; tx = 1.45; ty = 3.05; tz = 0.0;
    const isCpu = t < c10.start + 6.2;
    callouts.push({
      pos: new THREE.Vector3(-2.22, isCpu ? 3.74 : 2.82, 0.18),
      label: isCpu ? 'CPU 红灯 = 查左上 8Pin 供电' : 'DRAM 黄灯 = 重插内存咔哒 / 单根 A2',
      accent: isCpu ? '#FB7185' : '#FBBF24', offX: 115, offY: -55
    });
  } else if (idx === 5) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(-0.08, 0.10, lp); dist = 11.4; elev = 2.95; tx = 1.45; ty = 3.05; tz = 0.0;
    const isVga = t < c12.start;
    callouts.push({
      pos: new THREE.Vector3(-2.22, isVga ? 1.90 : 0.98, 0.18),
      label: isVga ? 'VGA 白灯 = 查显卡入槽与供电' : 'BOOT 绿灯 = 硬件 100% 通过 ✓ 按 DEL!',
      accent: isVga ? '#F8FAFC' : '#34D399', offX: 115, offY: 55
    });
  } else {
    yaw = lerp(-0.22, 0.14, lp); dist = 10.6; elev = 2.85; tx = 1.05; ty = 1.95; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.95, 3.35, 0.1), label: '恭喜新主机一次点亮成功!', accent: '#34D399', offX: -15, offY: -45 },
      { pos: new THREE.Vector3(2.15, 3.35, -0.15), label: '大结局 EP10 · BIOS 与 Win11', accent: '#FBBF24', offX: 15, offY: -45 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_psu_switch', Number((cueAt('vo_03').start + 9.5).toFixed(2))],
  ['03_display_port', Number((cueAt('vo_06').start + 7.2).toFixed(2))],
  ['04_ddr5_training', Number((cueAt('vo_07').start + 8.5).toFixed(2))],
  ['05_debug_cpu_dram', Number((cueAt('vo_10').start + 9.5).toFixed(2))],
  ['06_debug_vga_boot', Number((cueAt('vo_12').start + 6.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
