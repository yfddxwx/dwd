/* =========================================================================
   three-pbr2/ep10-bios-os/ep10-pbr2.js —— EP10《BIOS 必改三项与装系统实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（194.120s，零重配音）
   - 7 大专属终章舞台（27 寸动态程序化屏幕 + 同步 3D 硬件道具 + 中空 PWM 风扇 + 撕膜合盖毕业！）：
       01 intro:          大结局旗舰主机与 27 寸桌面显示器满血起飞全景
       02 bios_xmp:       UEFI BIOS EZ Mode 实时切换 XMP/EXPO Profile 1（4800 → 6000 MT/s）+ 双条 DDR5 脉冲加速!
       03 bios_rebar_fan: BIOS 开启 Above 4G & ReBAR + PWM 静音风扇曲线 + 中空 4 边框 3D PWM 风扇旋转演示!
       04 win11_usb:      3D 金属 Win11 官方启动 U 盘插入蓝色 USB 3.0 口 + Boot Menu (F8/F11/F12) 装入 M.2 固态!
       05 driver_order:   纯净 Win11 桌面三步黄金驱动顺序 + 高级显示 60Hz → 240Hz 满血高刷瞬间切换!
       06 stress_test:    任务管理器 6000 MT/s + 72°C 稳态验收 → 合上钢化玻璃侧板并优雅撕除保护膜!
       07 outro:          全系列毕业大结局：璀璨点亮梦想旗舰主机与毕业星光环绕!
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
if (!TL) throw new Error('缺少 EP10 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#F59E0B' });

const boxTex = createMoboBoxTextures();

// 独立中空 4 边框 PWM 风扇工厂（绝不遮挡扇叶！）
function buildHollowPwmFan() {
  const g = new THREE.Group();
  const s = 1.65, d = 0.28, bar = 0.16;
  const fTop = new THREE.Mesh(new RoundedBoxGeometry(s, bar, d, 2, 0.02), mats.anodizedDark); fTop.position.y = s / 2 - bar / 2;
  const fBot = fTop.clone(); fBot.position.y = -s / 2 + bar / 2;
  const fL = new THREE.Mesh(new RoundedBoxGeometry(bar, s - bar * 2, d, 2, 0.02), mats.anodizedDark); fL.position.x = -s / 2 + bar / 2;
  const fR = fL.clone(); fR.position.x = s / 2 - bar / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 12, 32), mats.glowCyan);
  g.add(fTop, fBot, fL, fR, ring);
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.18, 20), mats.brushedNickel);
  hub.rotation.x = Math.PI / 2; rotor.add(hub);
  for (let i = 0; i < 9; i++) {
    const bl = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.48, 0.032, 2, 0.01), mats.anodizedGunmetal);
    const a = (i / 9) * Math.PI * 2;
    bl.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0);
    bl.rotation.z = a + Math.PI / 2;
    bl.rotation.x = 0.42;
    rotor.add(bl);
  }
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

/* ==================== 1) 终章共享桌面 + 动态 27 寸显示器 + 旗舰主机 ==================== */
const gDesk = new THREE.Group();
scene.add(gDesk);

const deskTop = new THREE.Mesh(new RoundedBoxGeometry(10.6, 0.16, 4.8, 3, 0.04), mats.anodizedDark);
deskTop.position.set(-0.2, -0.08, 0); deskTop.receiveShadow = true; gDesk.add(deskTop);

// 27 寸动态程序化屏幕 3D 显示器（与右侧机箱留出清晰桌面间距）
const monG = new THREE.Group();
monG.position.set(-1.75, 0.0, 0.0);
gDesk.add(monG);

const mBase = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.10, 1.15, 2, 0.02), mats.anodizedGunmetal);
mBase.position.y = 0.05; monG.add(mBase);
const mNeck = new THREE.Mesh(new RoundedBoxGeometry(0.30, 1.38, 0.20, 2, 0.02), mats.anodizedGunmetal);
mNeck.position.set(0, 0.72, -0.24); monG.add(mNeck);
const mBezel = new THREE.Mesh(new RoundedBoxGeometry(4.78, 2.82, 0.15, 3, 0.03), mats.anodizedDark);
mBezel.position.set(0, 2.08, 0); mBezel.castShadow = true; monG.add(mBezel);

const scrCvs = document.createElement('canvas');
scrCvs.width = 1024; scrCvs.height = 576;
const sctx = scrCvs.getContext('2d');
const scrTex = new THREE.CanvasTexture(scrCvs);
scrTex.colorSpace = THREE.SRGBColorSpace;
const mScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.56, 2.58), new THREE.MeshBasicMaterial({ map: scrTex }));
mScreen.position.set(0, 2.08, 0.082);
monG.add(mScreen);

// 右侧旗舰发光整机（含高透钢化玻璃侧板 + 可撕除蓝色透明保护膜！）
const finCase = HW3D.buildMidTowerCase(mats);
finCase.scale.setScalar(0.84);
finCase.position.set(2.42, 0.0, -0.12);
finCase.rotation.y = -0.30;
gDesk.add(finCase);

const finMb = HW3D.buildFullMotherboard(mats, boxTex);
const fRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); fRam1.rotation.y = Math.PI / 2; fRam1.position.set(1.11, 0.22, -0.88); finMb.root.add(fRam1);
const fRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); fRam2.rotation.y = Math.PI / 2; fRam2.position.set(1.61, 0.22, -0.88); finMb.root.add(fRam2);
const fCool = HW3D.buildTowerCooler(mats); fCool.position.copy(finMb.sockPos).add(new THREE.Vector3(0, 0.14, 0)); fCool.userData.peelFilm.visible = false; fCool.scale.setScalar(0.75); finMb.root.add(fCool);
finMb.root.scale.setScalar(0.38);
finMb.root.rotation.x = Math.PI / 2;
finMb.root.position.set(0.0, 2.35, -0.58);
finCase.add(finMb.root);

const finGpu = HW3D.buildGpuTripleFan(mats);
finGpu.scale.setScalar(0.52);
finGpu.position.set(-0.08, 1.78, -0.10);
finCase.add(finGpu);

// 可滑动合盖超清钢化玻璃侧板 + 可撕除保护膜
const sideGlassDoor = new THREE.Group();
const sgPane = new THREE.Mesh(
  new RoundedBoxGeometry(3.05, 3.85, 0.05, 2, 0.02),
  new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.08, roughness: 0.06, metalness: 0.08, depthWrite: false })
);
const sgRim = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(3.05, 3.85, 0.07)),
  new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
);
sideGlassDoor.add(sgPane, sgRim);

const peelCover = new THREE.Mesh(
  new THREE.PlaneGeometry(2.88, 3.68),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
);
peelCover.position.z = 0.05;
sideGlassDoor.add(peelCover);
sideGlassDoor.position.set(0, 2.05, 0.96);
finCase.add(sideGlassDoor);

// ---------- 同步 3D 教学副道具（随场景切换显隐，立于屏幕右侧！） ----------
// A) 双通道 DDR5 内存条超频脉冲道具 (Scene 02)
const propRamPair = new THREE.Group();
propRamPair.position.set(2.05, 0.95, 0.55);
const pRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); pRam1.rotation.z = Math.PI / 2; pRam1.position.set(-0.28, 0.85, 0);
const pRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); pRam2.rotation.z = Math.PI / 2; pRam2.position.set(0.32, 0.85, 0);
propRamPair.add(pRam1, pRam2);
propRamPair.visible = false;
gDesk.add(propRamPair);

// B) 中空 4 边框 3D PWM 静音风扇道具 (Scene 03)
const propFan = buildHollowPwmFan();
propFan.position.set(2.15, 2.05, 0.55);
propFan.rotation.y = -0.35;
propFan.visible = false;
gDesk.add(propFan);

// C) 3D 金属 Win11 官方启动 U 盘 + 蓝色 USB 3.0 插口 (Scene 04)
const propUsbStage = new THREE.Group();
propUsbStage.position.set(2.15, 1.85, 0.55);
const usbWall = new THREE.Mesh(new RoundedBoxGeometry(1.15, 1.55, 0.42, 2, 0.03), mats.anodizedGunmetal);
usbWall.position.set(0.35, 0, 0); propUsbStage.add(usbWall);
const usbPortBlue = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.24), new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.8 }));
usbPortBlue.position.set(-0.20, 0, 0); propUsbStage.add(usbPortBlue);

const winUsb = new THREE.Group();
const wuBody = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.34, 0.48, 2, 0.04), mats.chrome);
wuBody.castShadow = true; winUsb.add(wuBody);
const wuTip = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.22, 0.34, 2, 0.015), mats.brushedNickel);
wuTip.position.x = 0.72; winUsb.add(wuTip);
const wuLed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), mats.glowCyan);
wuLed.position.set(-0.32, 0.18, 0); winUsb.add(wuLed);
winUsb.position.set(-1.35, 0, 0);
propUsbStage.add(winUsb);
propUsbStage.visible = false;
gDesk.add(propUsbStage);

// D) 大结局环绕毕业星光粒子 (Scene 07)
const goldStars = [];
const starGeo = new THREE.OctahedronGeometry(0.08, 0);
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(starGeo, i % 2 === 0 ? mats.glowGold : mats.glowCyan);
  m.visible = false;
  gDesk.add(m);
  goldStars.push(m);
}

/* ==================== 动态高清晰 27 寸显示器 UI 绘制引擎 ==================== */
function drawFinaleScreen(mode, p = 0) {
  const ctx = sctx;
  ctx.fillStyle = '#08101f'; ctx.fillRect(0, 0, 1024, 576);

  // 通用顶部 BIOS / OS 状态条
  const drawHeader = (title, accent, rightTag = 'UEFI PRO') => {
    ctx.fillStyle = '#0f1b33'; ctx.fillRect(0, 0, 1024, 68);
    ctx.fillStyle = accent; ctx.fillRect(0, 64, 1024, 4);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 30px Consolas,"Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left'; ctx.fillText(title, 36, 44);
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 22px Consolas,monospace';
    ctx.textAlign = 'right'; ctx.fillText(rightTag, 988, 44);
  };

  if (mode === 'intro') {
    const g = ctx.createRadialGradient(512, 288, 25, 512, 288, 450);
    g.addColorStop(0, '#16355e'); g.addColorStop(1, '#08101f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 576);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 6; ctx.strokeRect(32, 32, 960, 512);
    ctx.fillStyle = '#FBBF24'; ctx.font = '900 32px Consolas,monospace'; ctx.textAlign = 'center';
    ctx.fillText('EP10 · SERIES FINALE', 512, 175);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 62px "Microsoft YaHei",sans-serif';
    ctx.fillText('BIOS 必改三项 & 纯净 Win11', 512, 275);
    ctx.fillStyle = '#38BDF8'; ctx.font = '800 34px "Microsoft YaHei",sans-serif';
    ctx.fillText('XMP/EXPO 6000 · ReBAR · PWM 曲线 · 240Hz 高刷', 512, 365);
  }
  else if (mode === 'xmp') {
    drawHeader('UEFI BIOS · EZ MODE — 内存超频档位', '#FBBF24');
    const enabled = p > 0.45;
    // 左侧对比卡
    ctx.fillStyle = '#111e36'; ctx.fillRect(46, 108, 430, 380);
    ctx.strokeStyle = enabled ? '#475569' : '#FB7185'; ctx.lineWidth = 4; ctx.strokeRect(46, 108, 430, 380);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8'; ctx.font = '800 28px "Microsoft YaHei",sans-serif';
    ctx.fillText('出厂默认频率 (未开启)', 261, 172);
    ctx.fillStyle = '#FB7185'; ctx.font = '900 66px Consolas,monospace';
    ctx.fillText('4800 MT/s', 261, 290);
    ctx.fillStyle = '#CBD5E1'; ctx.font = '700 26px "Microsoft YaHei",sans-serif';
    ctx.fillText('白白浪费 15%~25% 帧率!', 261, 385);

    // 右侧开启卡
    ctx.fillStyle = enabled ? '#0b322a' : '#111e36'; ctx.fillRect(548, 108, 430, 380);
    ctx.strokeStyle = enabled ? '#34D399' : '#38BDF8'; ctx.lineWidth = 6; ctx.strokeRect(548, 108, 430, 380);
    ctx.fillStyle = '#34D399'; ctx.font = '800 28px "Microsoft YaHei",sans-serif';
    ctx.fillText('XMP / EXPO Profile 1', 763, 172);
    ctx.fillStyle = enabled ? '#34D399' : '#64748B'; ctx.font = '900 66px Consolas,monospace';
    ctx.fillText(enabled ? '6000 MT/s' : 'OFF', 763, 290);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '800 28px "Microsoft YaHei",sans-serif';
    ctx.fillText(enabled ? '✓ 满血高频已一键解锁!' : '点击 Profile 1 一键开启', 763, 385);
  }
  else if (mode === 'rebar_fan') {
    drawHeader('BIOS ADVANCED · ReBAR & PWM 静音温控曲线', '#38BDF8');
    // 左半：Above 4G & ReBAR 开关
    ctx.fillStyle = '#111e36'; ctx.fillRect(42, 104, 420, 340);
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4; ctx.strokeRect(42, 104, 420, 340);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1'; ctx.font = '800 26px Consolas,monospace';
    ctx.fillText('Above 4G Decoding', 70, 178);
    ctx.fillStyle = '#34D399'; ctx.fillText('[ ENABLED ✓ ]', 70, 224);
    ctx.fillStyle = '#CBD5E1'; ctx.fillText('Resizable BAR Support', 70, 308);
    ctx.fillStyle = '#34D399'; ctx.fillText('[ ENABLED ✓ ]', 70, 354);

    // 右半：PWM 智能风扇曲线图
    ctx.fillStyle = '#111e36'; ctx.fillRect(492, 104, 490, 340);
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4; ctx.strokeRect(492, 104, 490, 340);
    ctx.fillStyle = '#38BDF8'; ctx.font = '800 24px "Microsoft YaHei",sans-serif';
    ctx.fillText('PWM 智能温控 · 静音模式 (Silent)', 520, 146);
    // 网格与曲线
    ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(540, 180 + i * 54); ctx.lineTo(940, 180 + i * 54); ctx.stroke();
    }
    const pts = [[540, 360], [665, 342], [790, 275], [935, 195]];
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 6;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    });
    // 底部 F10 提示
    ctx.fillStyle = '#F59E0B'; ctx.fillRect(42, 474, 940, 62);
    ctx.fillStyle = '#06101D'; ctx.font = '900 30px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('全部改完 → 按键盘 [ F10 ] Save & Exit 保存并重启!', 512, 516);
  }
  else if (mode === 'win11_usb') {
    drawHeader('UEFI BOOT MENU · 纯净原版 WINDOWS 11 安装', '#38BDF8');
    ctx.fillStyle = '#111e36'; ctx.fillRect(54, 106, 916, 224);
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4; ctx.strokeRect(54, 106, 916, 224);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FBBF24'; ctx.font = '800 28px "Microsoft YaHei",sans-serif';
    ctx.fillText('开机连按快捷启动键：华硕 F8 · 微星 F11 · 技嘉 F12', 88, 158);
    ctx.fillStyle = '#0284c7'; ctx.fillRect(88, 188, 848, 66);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 32px Consolas,"Microsoft YaHei",sans-serif';
    ctx.fillText('▶  UEFI: USB Flash Drive (Windows 11 官网原版)', 112, 232);
    ctx.fillStyle = '#94A3B8'; ctx.font = '700 26px Consolas,monospace';
    ctx.fillText('   NVMe M.2 2TB SSD (目标系统盘)', 112, 298);

    // 安装进度条
    ctx.fillStyle = '#1e293b'; ctx.fillRect(54, 390, 916, 52);
    const barW = Math.floor(916 * Math.min(1, Math.max(0.18, p)));
    ctx.fillStyle = '#34D399'; ctx.fillRect(54, 390, barW, 52);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '800 28px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`正在写入纯净原版 Win11 至 M.2 固态... ${Math.floor(Math.min(1, Math.max(0.18, p)) * 100)}%（零广告零捆绑）`, 512, 496);
  }
  else if (mode === 'driver_hz') {
    drawHeader('WINDOWS 11 · 黄金驱动顺序 & 高刷设置', '#34D399', 'WIN11 PRO');
    const isHz = p > 0.48;
    // 左：3 步官方驱动顺序
    const steps = ['① 主板官网：芯片组 + 有线/无线网卡驱动', '② NVIDIA / AMD 官网：最新独显驱动', '③ Windows Update：自动补全系统细节'];
    steps.forEach((st, i) => {
      const y = 112 + i * 96;
      ctx.fillStyle = '#11223a'; ctx.fillRect(48, y, 520, 74);
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3; ctx.strokeRect(48, y, 520, 74);
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 24px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(st, 68, y + 46);
    });
    // 右：60Hz → 240Hz 刷新率大切换！
    ctx.fillStyle = isHz ? '#0b322a' : '#1e1b2e'; ctx.fillRect(606, 112, 370, 360);
    ctx.strokeStyle = isHz ? '#34D399' : '#FB7185'; ctx.lineWidth = 6; ctx.strokeRect(606, 112, 370, 360);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#CBD5E1'; ctx.font = '800 26px "Microsoft YaHei",sans-serif';
    ctx.fillText('高级显示 · 刷新率设置', 791, 175);
    ctx.fillStyle = isHz ? '#34D399' : '#FB7185'; ctx.font = '900 88px Consolas,monospace';
    ctx.fillText(isHz ? '240 Hz' : '60 Hz', 791, 305);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '800 28px "Microsoft YaHei",sans-serif';
    ctx.fillText(isHz ? '✓ 满血丝滑高刷已开启!' : '默认 60Hz · 必改!', 791, 405);
  }
  else if (mode === 'stress') {
    drawHeader('任务管理器验收 · 全硬件识别与烤机稳态温度', '#34D399', 'TASK MGR');
    const items = [
      ['DDR5 内存速度', '6000 MT/s (双通道 ✓)', '#34D399'],
      ['PCIe ×16 独显', 'RTX GPU · ReBAR ON ✓', '#38BDF8'],
      ['NVMe M.2 固态', '2.0 TB · 健康度 100% ✓', '#38BDF8'],
      ['烤机稳定温度', '72 °C (60~80°C 完美 ✓)', '#FBBF24']
    ];
    items.forEach(([k, v, col], i) => {
      const colX = (i % 2) * 474 + 48;
      const rowY = Math.floor(i / 2) * 195 + 112;
      ctx.fillStyle = '#111e36'; ctx.fillRect(colX, rowY, 444, 165);
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(colX, rowY, 444, 165);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8'; ctx.font = '700 25px "Microsoft YaHei",sans-serif';
      ctx.fillText(k, colX + 26, rowY + 56);
      ctx.fillStyle = col; ctx.font = '900 29px Consolas,"Microsoft YaHei",sans-serif';
      ctx.fillText(v, colX + 26, rowY + 122);
    });
  }
  else {
    const g = ctx.createRadialGradient(512, 288, 30, 512, 288, 460);
    g.addColorStop(0, '#1e3a5f'); g.addColorStop(1, '#08101f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 576);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 8; ctx.strokeRect(28, 28, 968, 520);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBBF24'; ctx.font = '900 36px Consolas,monospace';
    ctx.fillText('ALL EPISODES COMPLETE · GRADUATED!', 512, 162);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 66px "Microsoft YaHei",sans-serif';
    ctx.fillText('恭喜正式毕业！', 512, 272);
    ctx.fillStyle = '#34D399'; ctx.font = '800 34px "Microsoft YaHei",sans-serif';
    ctx.fillText('你已是亲手点亮满血神机的 DIY 装机高手', 512, 362);
    ctx.fillStyle = '#38BDF8'; ctx.font = '700 28px "Microsoft YaHei",sans-serif';
    ctx.fillText('《零基础装机必修课》全系列圆满收官', 512, 446);
  }
  scrTex.needsUpdate = true;
}

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP10 · SERIES FINALE', title: '大结局：释放满血性能四步', accent: '#F59E0B',
    items: [
      { badge: '1', l1: 'BIOS 一键开 XMP / EXPO', l2: '解锁 DDR5 6000MT/s 满血高频', ok: true },
      { badge: '2', l1: '开启 ReBAR + PWM 静音曲线', l2: '改完按 F10 保存并重启生效' },
      { badge: '3', l1: '官网原版 U 盘装纯净 Win11', l2: '按黄金顺序装驱动 + 切 240Hz' },
      { badge: '4', l1: '烤机稳态验收 → 撕膜合盖', l2: '圆满毕业享受你的梦想主机!' }
    ]
  },
  {
    kicker: 'BIOS STEP 01 · XMP/EXPO', title: '必改 ①：解锁 DDR5 满血高频', accent: '#FBBF24',
    items: [
      { badge: '!', l1: '出厂默认仅跑 4800MT/s', l2: '不开超频白白浪费 20% 帧率', danger: true },
      { badge: 'I', l1: 'Intel 平台开 XMP Profile 1', l2: 'EZ Mode 首页一键点击即生效', ok: true },
      { badge: 'A', l1: 'AMD 平台开 EXPO Profile 1', l2: '瞬间飙升至标称 6000MT/s' }
    ]
  },
  {
    kicker: 'BIOS STEP 02-03', title: '必改 ②③：ReBAR & PWM 曲线', accent: '#38BDF8',
    items: [
      { badge: '②', l1: '开启 Above 4G & ReBAR', l2: 'CPU 直访全部显存白嫖帧数', ok: true },
      { badge: '③', l1: '风扇切 PWM 选静音曲线', l2: '日常低噪轻盈 · 高载自动提速' },
      { badge: 'F10', l1: '全部改完按 F10 保存重启', l2: '确认弹窗点 Yes 正式生效' }
    ]
  },
  {
    kicker: 'OS STEP 04 · CLEAN WIN11', title: '官网 U 盘零广告装 Win11', accent: '#38BDF8',
    items: [
      { badge: '✓', l1: '只用微软官网原版工具制作', l2: '拒绝带全家桶弹窗的盗版 PE', ok: true },
      { badge: 'KEY', l1: '华硕 F8 · 微星 F11 · 技嘉 F12', l2: '插后置蓝色 USB 3.0 进启动项' },
      { badge: 'M.2', l1: '选中 UEFI: U 盘一路下一步', l2: '纯净写入全新高速 M.2 固态' }
    ]
  },
  {
    kicker: 'OS STEP 05 · DRIVERS & HZ', title: '黄金驱动顺序 + 开启高刷', accent: '#34D399',
    items: [
      { badge: '1', l1: '主板官网芯片组 + 网卡驱动', l2: '拒绝第三方流氓驱动管家' },
      { badge: '2', l1: 'NVIDIA / AMD 官网独显驱动', l2: '最后点一次 Windows 系统更新', ok: true },
      { badge: 'Hz', l1: '90% 忘开！切 144/240Hz', l2: '右键显示设置 → 高级显示切换', danger: true }
    ]
  },
  {
    kicker: 'FINAL STEP 06 · WRAP-UP', title: '3 分钟体检验收 & 撕膜合盖', accent: '#FBBF24',
    items: [
      { badge: '✓', l1: '任务管理器核对 6000MT/s', l2: 'CPU / 独显 / 2TB 固态全识别', ok: true },
      { badge: '°C', l1: '烤机温度稳在 60~80°C', l2: '证明硅脂涂抹与风道完全优秀' },
      { badge: '✨', l1: '收紧魔术贴 → 合盖撕保护膜', l2: '满满仪式感迎接梦想新主机!' }
    ]
  },
  {
    kicker: 'GRADUATION · COMPLETE', title: '全系列完结 · 恭喜毕业！', accent: '#F59E0B',
    items: [
      { badge: '★', l1: '零基础装机必修课全通关', l2: '从避坑采购到满血点亮全掌握', ok: true },
      { badge: '★', l1: '欢迎点赞收藏转发好友', l2: '装机路上遇到问题随时回看' },
      { badge: '★', l1: '祝你的新主机战无不胜!', l2: '我们下个硬核教程系列再见' }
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

  // 默认状态
  finCase.visible = (idx === 0 || idx === 5 || idx === 6);
  propRamPair.visible = (idx === 1);
  propFan.visible = (idx === 2);
  propUsbStage.visible = (idx === 3);
  goldStars.forEach(s => { s.visible = (idx === 6); });

  finCase.userData.fans.forEach(f => { f.rotation.z = t * 5.2; });
  finGpu.userData.fans.forEach(f => { f.rotation.y = t * 5.5; });

  // 侧板与撕膜默认收好（仅 Scene 06 演示滑合与撕膜！）
  sideGlassDoor.position.set(0, 2.05, 0.96);
  peelCover.visible = false;

  if (idx === 0) {
    drawFinaleScreen('intro', lp);
  } else if (idx === 1) {
    const xmpP = inv(c03.start, c04.end, t);
    drawFinaleScreen('xmp', xmpP);
    const speed = xmpP > 0.45 ? 10 : 3;
    pRam1.position.y = 0.85 + Math.sin(t * 2.5) * 0.08;
    pRam2.position.y = 0.85 - Math.sin(t * 2.5) * 0.08;
    pRam1.rotation.y = -0.35 + Math.sin(t * 1.2) * 0.25;
    pRam2.rotation.y = -0.35 + Math.sin(t * 1.2) * 0.25;
    pRam1.userData.rgbMat.emissiveIntensity = 1.2 + 0.8 * Math.sin(t * speed);
    pRam2.userData.rgbMat.emissiveIntensity = 1.2 + 0.8 * Math.cos(t * speed);
  } else if (idx === 2) {
    drawFinaleScreen('rebar_fan', lp);
    propFan.userData.rotor.rotation.z = t * 6.8;
  } else if (idx === 3) {
    const usbP = inv(c08.start, c08.end, t);
    drawFinaleScreen('win11_usb', usbP);
    const ins = easeInOut(inv(0.05, 0.45, usbP));
    winUsb.position.x = lerp(-1.35, -0.58, ins);
  } else if (idx === 4) {
    const hzP = inv(c09.start, c10.end, t);
    drawFinaleScreen('driver_hz', hzP);
  } else if (idx === 5) {
    drawFinaleScreen('stress', lp);
    if (t >= c12.start) {
      const p12 = inv(c12.start, c12.end, t);
      const slide = easeInOut(inv(0.02, 0.44, p12));
      const peel = easeInOut(inv(0.46, 0.92, p12));
      sideGlassDoor.position.set(lerp(1.45, 0.0, slide), 2.05, lerp(1.65, 0.96, slide));
      peelCover.visible = peel < 0.98;
      peelCover.position.set(lerp(0, -0.65, peel), lerp(0, 2.85, peel), lerp(0.05, 1.35, peel));
      peelCover.rotation.set(-peel * 0.85, peel * 0.25, peel * 0.20);
      peelCover.material.opacity = lerp(0.55, 0.0, peel);
    }
  } else {
    drawFinaleScreen('finale', lp);
    goldStars.forEach((m, i) => {
      const ang = t * 0.65 + (i / goldStars.length) * Math.PI * 2;
      const rad = 2.6 + (i % 3) * 0.85;
      m.position.set(0.35 + Math.cos(ang) * rad, 1.15 + ((i * 0.37 + t * 0.55) % 2.8), Math.sin(ang) * 1.45);
      m.rotation.set(t * 2 + i, t * 1.6, 0);
    });
  }

  // ---------- 7 场运镜（严格保留右侧玻璃卡净空 x < 1360） ----------
  let yaw = -0.18, dist = 9.4, elev = 2.8, tx = 0.95, ty = 1.95, tz = 0.0;
  const callouts = [];
  lights.frontFill.intensity = 1.7;

  if (idx === 0) {
    yaw = lerp(-0.22, 0.12, lp); dist = 11.2; elev = 2.85; tx = 1.15; ty = 1.95; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: '大结局 · BIOS 与装系统', accent: '#FBBF24', offX: -25, offY: -45 },
      { pos: new THREE.Vector3(2.42, 3.45, -0.1), label: '旗舰主机即将满血起飞!', accent: '#34D399', offX: 10, offY: -45 }
    );
  } else if (idx === 1) {
    yaw = lerp(-0.12, 0.10, lp); dist = 9.8; elev = 2.45; tx = 0.85; ty = 2.05; tz = 0.15;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: 'XMP / EXPO 一键解锁 6000MT/s', accent: '#34D399', offX: -15, offY: -42 },
      { pos: new THREE.Vector3(2.05, 2.35, 0.55), label: '双通道 DDR5 满血高频', accent: '#FBBF24', offX: 10, offY: -55 }
    );
  } else if (idx === 2) {
    yaw = lerp(-0.12, 0.10, lp); dist = 9.8; elev = 2.45; tx = 0.85; ty = 2.05; tz = 0.15;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: 'ReBAR + PWM 曲线 → 按 F10 保存', accent: '#38BDF8', offX: -10, offY: -42 },
      { pos: new THREE.Vector3(2.15, 3.05, 0.55), label: 'PWM 智能低噪温控', accent: '#34D399', offX: 15, offY: -48 }
    );
  } else if (idx === 3) {
    yaw = lerp(-0.12, 0.12, lp); dist = 9.8; elev = 2.45; tx = 0.85; ty = 2.05; tz = 0.15;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: 'F8/F11/F12 选 UEFI: U 盘', accent: '#38BDF8', offX: -15, offY: -42 },
      { pos: new THREE.Vector3(1.85, 2.45, 0.55), label: '官网原版 U 盘插后置 USB 3.0', accent: '#34D399', offX: 5, offY: -58 }
    );
  } else if (idx === 4) {
    yaw = lerp(-0.10, 0.10, lp); dist = 8.4; elev = 2.35; tx = -0.55; ty = 2.08; tz = 0.10;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: '官网三步驱动 + 切 240Hz 满血高刷!', accent: '#34D399', offX: 25, offY: -42 }
    );
  } else if (idx === 5) {
    const peelPhase = t >= c12.start;
    yaw = lerp(-0.20, 0.14, lp);
    dist = 10.8;
    elev = 2.85;
    tx = peelPhase ? 1.25 : 0.95;
    ty = 2.05; tz = 0.0;
    callouts.push(
      peelPhase
        ? { pos: new THREE.Vector3(2.42, 3.45, 0.45), label: '合上玻璃侧板 · 撕除保护膜收工!', accent: '#FBBF24', offX: -35, offY: -55 }
        : { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: '6000MT/s + 72°C 烤机完美通过 ✓', accent: '#34D399', offX: -15, offY: -42 }
    );
  } else {
    yaw = lerp(-0.26, 0.20, lp); dist = 11.2; elev = 2.95; tx = 1.15; ty = 1.98; tz = 0.0;
    callouts.push(
      { pos: new THREE.Vector3(-1.75, 3.55, 0.1), label: '🎉 恭喜毕业 · 全系列圆满收官!', accent: '#FBBF24', offX: -15, offY: -42 },
      { pos: new THREE.Vector3(2.42, 3.45, -0.1), label: '亲手打造的满血旗舰主机 ✓', accent: '#34D399', offX: 10, offY: -42 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_bios_xmp', Number((cueAt('vo_04').start + 8.5).toFixed(2))],
  ['03_bios_rebar_fan', Number((cueAt('vo_06').start + 7.5).toFixed(2))],
  ['04_win11_usb', Number((cueAt('vo_08').start + 10.2).toFixed(2))],
  ['05_driver_order', Number((cueAt('vo_10').start + 9.5).toFixed(2))],
  ['06_stress_test', Number((cueAt('vo_12').start + 8.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
