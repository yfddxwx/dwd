/* =========================================================================
   three-pbr2/ep07-gpu-install/ep07-pbr2.js —— EP07《显卡安装与防烧实战》Three.js PBR 2.0
   - 完整复用既有 13 句真实百炼 CLI 配音时间轴与 master.wav（180.594s，零重配音）
   - 7 大专属写实机械舞台：
       01 intro:          旗舰三风扇独立显卡悬停敞开机箱前全景
       02 slot_prep:      锁定最上方钢铁装甲 CPU 直连 PCIe×16 主槽 · 拆 3 条挡板 · 掰尾扣 · 拔金手指保护套
       03 gpu_insert:     双手绝对水平垂直推入主槽 → 尾扣咔哒回弹锁死 + 拧紧 2 颗 6-32 粗牙承重
       04 pwr_12v_burn:   超微距 12V-2x6 供电口：未插到底露黄环高温红闪融毁 vs 零缝隙零露黄 + 35mm 留直标尺!
       05 gpu_sag_brace:  重型显卡右侧下垂变形警示 → 伸缩金属支架顶住右下角实心外框调至 0° 水平!
       06 gpu_checklist:  双 8Pin 供电对比：左「一分二辫子单线」过载红警 vs 右「两根独立线」均衡供电
       07 outro:          显卡上机防烧完工 + EP08 机箱跳线与理线预告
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
if (!TL) throw new Error('缺少 EP07 EPISODE_TIMELINE');
const SCENES = TL.scenes;
const CUES = TL.cues;
const DURATION = TL.totalDuration;
const cueAt = id => CUES.find(c => c.id === id) || CUES[0];

const studio = createPbr2Studio(document.getElementById('gl'));
const { scene, camera, composer, lights } = studio;
const mats = createPbr2Materials();
const renderHud = createBroadcastHud(document.getElementById('hud'), TL, { totalEpisodes: 11, badgeColor: '#10B981' });

const boxTex = createMoboBoxTextures();

function makeBannerPlane(title, sub, accentHex, w = 2.4, h = 0.68) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 148;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f182c'; ctx.fillRect(0, 0, 512, 148);
  ctx.strokeStyle = accentHex; ctx.lineWidth = 7; ctx.strokeRect(5, 5, 502, 138);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 16, 148);
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 38px "Microsoft YaHei","Segoe UI",sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(title, 34, 66);
  ctx.fillStyle = '#CBD5E1'; ctx.font = '700 25px Consolas,"Microsoft YaHei",sans-serif';
  ctx.fillText(sub, 34, 116);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })
  );
}

/* ==================== 1) 机箱 + 主板 + 装甲 PCIe×16 + 旗舰显卡主舞台 (gCaseGpu) ==================== */
const gCaseGpu = new THREE.Group();
scene.add(gCaseGpu);

const caseG = new THREE.Group();
caseG.position.set(0, 0.25, 0);
gCaseGpu.add(caseG);

// 开放式中塔展示箱体
const cW = 5.4, cH = 5.2, cD = 2.4;
const cTray = new THREE.Mesh(new RoundedBoxGeometry(cW, cH, 0.14, 2, 0.02), mats.anodizedDark);
cTray.position.set(0, cH / 2, -0.75); cTray.receiveShadow = true; caseG.add(cTray);
const cTop = new THREE.Mesh(new RoundedBoxGeometry(cW, 0.14, cD, 2, 0.02), mats.anodizedDark);
cTop.position.set(0, cH, 0.38); caseG.add(cTop);
const cBot = new THREE.Mesh(new RoundedBoxGeometry(cW, 0.14, cD, 2, 0.02), mats.anodizedDark);
cBot.position.set(0, 0.07, 0.38); caseG.add(cBot);
const cRear = new THREE.Mesh(new RoundedBoxGeometry(0.14, cH, cD, 2, 0.02), mats.anodizedGunmetal);
cRear.position.set(-cW / 2, cH / 2, 0.38); caseG.add(cRear);
const psuShroud = new THREE.Mesh(new RoundedBoxGeometry(cW - 0.16, 1.15, cD - 0.16, 2, 0.03), mats.anodizedGunmetal);
psuShroud.position.set(0, 0.65, 0.38); psuShroud.receiveShadow = true; psuShroud.castShadow = true; caseG.add(psuShroud);

// 机箱内竖装主板（含已装 CPU + 双通道 DDR5 + 紧凑风冷，承接 EP02–EP06！）
const mbRig = HW3D.buildFullMotherboard(mats, boxTex);
const mbCpu = HW3D.buildCpu(mats); mbCpu.position.copy(mbRig.sockPos).add(new THREE.Vector3(0, 0.05, 0)); mbRig.root.add(mbCpu);
const mbRam1 = HW3D.buildRamStick(mats, { hue: 0.54 }); mbRam1.rotation.y = Math.PI / 2; mbRam1.position.set(1.11, 0.22, -0.88); mbRig.root.add(mbRam1);
const mbRam2 = HW3D.buildRamStick(mats, { hue: 0.11 }); mbRam2.rotation.y = Math.PI / 2; mbRam2.position.set(1.61, 0.22, -0.88); mbRig.root.add(mbRam2);
const mbCooler = HW3D.buildTowerCooler(mats); mbCooler.position.copy(mbRig.sockPos).add(new THREE.Vector3(0, 0.14, 0)); mbCooler.userData.peelFilm.visible = false; mbCooler.scale.setScalar(0.78); mbRig.root.add(mbCooler);
mbRig.root.scale.setScalar(0.66);
mbRig.root.rotation.x = Math.PI / 2;
mbRig.root.position.set(-0.38, 3.18, -0.60);
caseG.add(mbRig.root);

// 加强版高亮第一条 CPU 直连 PCIe×16 钢铁装甲槽（置于主板前面清晰可见）
const pcieSlotG = new THREE.Group();
pcieSlotG.position.set(-0.62, 2.48, -0.46);
const armorRail = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.20, 0.24, 2, 0.02), mats.chrome);
armorRail.castShadow = true; pcieSlotG.add(armorRail);
const slotSlit = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.09, 0.18), mats.cavityBlack);
slotSlit.position.z = 0.06; pcieSlotG.add(slotSlit);
const slotGlow = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(2.35, 0.34, 0.32)),
  new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0 })
);
pcieSlotG.add(slotGlow);

// 可动态掰开/回弹锁死的尾扣（Pivot 在底部铰链）
const latchPivot = new THREE.Group();
latchPivot.position.set(1.14, 0.0, 0.04);
const latchArm = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.42, 0.24, 2, 0.02), mats.glowGold);
latchArm.position.set(0.06, 0.14, 0);
latchPivot.add(latchArm);
pcieSlotG.add(latchPivot);

const clickRing = new THREE.Mesh(
  new THREE.RingGeometry(0.24, 0.42, 28),
  new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
clickRing.position.set(1.20, 0.15, 0.20);
pcieSlotG.add(clickRing);
caseG.add(pcieSlotG);

// 3 条可拆卸后置 PCIe 金属挡板
const rearBrackets = [];
for (let i = 0; i < 3; i++) {
  const br = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.22, 1.38, 2, 0.01), mats.brushedNickel);
  br.position.set(-2.58, 2.48 - i * 0.28, 0.22);
  br.castShadow = true;
  caseG.add(br);
  rearBrackets.push(br);
}

// 旗舰三风扇显卡（带可拔除黄色橡胶金手指保护套！）
const gpuPivot = new THREE.Group(); // 枢轴在左端挡板处，便于真实演绎右端重力下垂！
gpuPivot.position.set(-2.45, 2.48, 0.25);
caseG.add(gpuPivot);

const gpuModel = HW3D.buildGpuTripleFan(mats);
gpuModel.scale.setScalar(0.95);
gpuModel.position.set(1.98, 0, 0);
gpuPivot.add(gpuModel);

// 可拔除金手指橡胶保护套
const gfCover = new THREE.Mesh(
  new RoundedBoxGeometry(1.72, 0.22, 0.14, 2, 0.02),
  new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65, roughness: 0.45 })
);
gfCover.position.set(1.12, -0.44, -0.40);
gpuPivot.add(gfCover);

// 2 颗 6-32 后置承重粗牙螺丝
const gpuScrews = [];
for (let i = 0; i < 2; i++) {
  const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), mats.glowGold);
  sc.rotation.z = Math.PI / 2;
  sc.position.set(-2.85, 2.58 - i * 0.28, 0.15);
  sc.visible = false;
  caseG.add(sc); gpuScrews.push(sc);
}

// ---------- 显卡防弯伸缩支撑柱 + 水平基准激光线 (Scene 05) ----------
const sagBrace = new THREE.Group();
sagBrace.position.set(1.22, 1.24, 0.72); // 精准顶在显卡最右下角实心外框（远离下方扇叶！）
const braceBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 24), mats.anodizedDark);
braceBase.position.y = 0.08;
const braceOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 20), mats.anodizedGunmetal);
braceOuter.position.y = 0.36;
const braceInner = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.65, 20), mats.chrome);
braceInner.position.y = 0.65;
const braceCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.10, 20), mats.glowEmerald);
braceCap.position.y = 0.98;
sagBrace.add(braceBase, braceOuter, braceInner, braceCap);
sagBrace.visible = false;
caseG.add(sagBrace);

const levelLineMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.0 });
const levelLine = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.032, 0.032), levelLineMat);
levelLine.position.set(-0.45, 2.86, 1.08);
caseG.add(levelLine);

/* ==================== 2) 超微距 12V-2x6 防烧解剖舞台 (gBurnMacro: Scene 04) ==================== */
const gBurnMacro = new THREE.Group();
gBurnMacro.visible = false;
scene.add(gBurnMacro);

// 显卡顶边局部切面 + 12V-2x6 供电母座
const gpuEdge = new THREE.Mesh(new RoundedBoxGeometry(5.6, 1.45, 2.2, 3, 0.06), mats.anodizedGunmetal);
gpuEdge.position.set(-0.2, 0.72, -0.45); gpuEdge.castShadow = true; gpuEdge.receiveShadow = true;
gBurnMacro.add(gpuEdge);
const gpuFinStripe = new THREE.Mesh(new RoundedBoxGeometry(5.4, 0.14, 0.10, 2, 0.02), mats.glowCyan);
gpuFinStripe.position.set(-0.2, 1.32, 0.66); gBurnMacro.add(gpuFinStripe);

// 12V-2x6 黑色母座框（固定在显卡前沿 +Z）
const socket12v = new THREE.Group();
socket12v.position.set(-0.2, 1.05, 0.72);
const sockShell = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.78, 0.72, 2, 0.03), mats.darkMetal);
sockShell.castShadow = true; socket12v.add(sockShell);
const sockHole = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.56, 0.45), mats.cavityBlack);
sockHole.position.z = 0.18; socket12v.add(sockHole);
// 母座内部 12 根镀金电源针脚
for (let c = 0; c < 6; c++) {
  for (let r = 0; r < 2; r++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.36), mats.lgaGold);
    pin.position.set(-0.42 + c * 0.168, -0.11 + r * 0.22, 0.15);
    socket12v.add(pin);
  }
}
gBurnMacro.add(socket12v);

// 12V-2x6 活动公头 + 醒目黄色防呆色环（没插到底会外露！） + 顶部卡扣 + 带 35mm 直段的线束
const plug12vMacro = new THREE.Group();
plug12vMacro.position.set(-0.2, 1.05, 1.55);
const pTip = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.52, 0.55, 2, 0.02), mats.glowGold); // 鲜艳黄色防呆前端！
pTip.position.z = -0.35; plug12vMacro.add(pTip);
const pMain = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.66, 0.92, 3, 0.03), mats.anodizedDark);
pMain.position.z = 0.32; pMain.castShadow = true; plug12vMacro.add(pMain);
const pLatch = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.65, 2, 0.02), mats.brushedNickel);
pLatch.position.set(0, 0.38, 0.02); plug12vMacro.add(pLatch);

// 35mm 留直 + 温柔弧度编织线束
const cabCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0.72),
  new THREE.Vector3(0, 0, 1.85), // ≥35mm 绝对笔直段！
  new THREE.Vector3(0, -0.18, 2.45),
  new THREE.Vector3(0, -0.82, 2.85)
]);
for (let i = -2; i <= 2; i++) {
  const cOff = cabCurve.points.map(pt => pt.clone().add(new THREE.Vector3(i * 0.16, 0, 0)));
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cOff), 24, 0.055, 10, false),
    mats.darkMetal
  );
  tube.castShadow = true; plug12vMacro.add(tube);
}
gBurnMacro.add(plug12vMacro);

// 过热红闪光球（vo_07 未插到底发烫熔毁预警！）
const burnGlow = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 18, 16),
  new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
);
burnGlow.position.set(-0.2, 1.05, 1.08);
gBurnMacro.add(burnGlow);

// 35mm 留直绿色测距标尺（vo_08 显示！）
const ruler35 = new THREE.Group();
ruler35.position.set(0.95, 1.05, 1.85);
const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.18), mats.glowEmerald);
const rEnd1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.05), mats.glowEmerald); rEnd1.position.z = -0.59;
const rEnd2 = rEnd1.clone(); rEnd2.position.z = 0.59;
ruler35.add(rBar, rEnd1, rEnd2);
ruler35.visible = false;
gBurnMacro.add(ruler35);

/* ==================== 3) 双 8-Pin 独立供电 vs 一分二避坑舞台 (gDual8Check: Scene 06) ==================== */
const gDual8Check = new THREE.Group();
gDual8Check.visible = false;
scene.add(gDual8Check);

function buildDual8Demo(xCenter, isBad) {
  const g = new THREE.Group();
  g.position.set(xCenter, 0, 0);
  // 上方显卡双 8-Pin 供电口
  const cardTop = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.72, 1.1, 3, 0.04), mats.anodizedGunmetal);
  cardTop.position.set(0, 2.55, 0); cardTop.castShadow = true; g.add(cardTop);
  const sockL = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.34, 0.36, 2, 0.02), mats.cavityBlack);
  sockL.position.set(-0.52, 2.20, 0.45);
  const sockR = sockL.clone(); sockR.position.x = 0.52;
  g.add(sockL, sockR);

  // 下方电源双 PCIe 输出口
  const psuBot = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.65, 1.1, 3, 0.04), mats.anodizedDark);
  psuBot.position.set(0, 0.32, 0); psuBot.castShadow = true; g.add(psuBot);

  const wireMat = isBad
    ? new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.35, roughness: 0.35 })
    : new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.15, roughness: 0.35 });

  if (isBad) {
    // 一分二辫子单线（从单口拉出一根过载主干，再分叉接两口）
    const trunk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.62, 0.35),
      new THREE.Vector3(-0.52, 1.48, 0.65),
      new THREE.Vector3(-0.52, 2.15, 0.45)
    ]);
    const branch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 1.68, 0.62),
      new THREE.Vector3(0.05, 1.82, 0.78),
      new THREE.Vector3(0.52, 2.15, 0.45)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(trunk, 20, 0.095, 10, false), wireMat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(branch, 20, 0.075, 10, false), wireMat));
  } else {
    // 两根独立 PCIe 供电线（左右各从独立电源口直连）
    for (const sx of [-0.52, 0.52]) {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.62, 0.35),
        new THREE.Vector3(sx * 1.15, 1.42, 0.68),
        new THREE.Vector3(sx, 2.15, 0.45)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.082, 10, false), wireMat));
    }
  }
  const tag = makeBannerPlane(
    isBad ? '✗ 严禁一分二辫子单线' : '✓ 必须拉两根独立 PCIe 线',
    isBad ? '高负载易过载黑屏发烫!' : '双线均摊电流 · 稳如泰山',
    isBad ? '#FB7185' : '#34D399', 2.25, 0.62
  );
  tag.position.set(0, 3.34, 0.18);
  g.add(tag);
  return g;
}

const badDual8 = buildDual8Demo(-1.85, true);
const goodDual8 = buildDual8Demo(1.85, false);
gDual8Check.add(badDual8, goodDual8);

/* ==================== 右侧要点玻璃卡 ==================== */
const CARDS = [
  {
    kicker: 'EP07 · GPU INSTALL', title: '独显安全上机与防烧四步', accent: '#10B981',
    items: [
      { badge: '1', l1: '认准首条钢铁装甲主槽', l2: '拆 2~3 条挡板 · 掰开槽尾卡扣' },
      { badge: '2', l1: '双手水平入槽咔哒锁死', l2: '立即锁紧左侧 2 颗 6-32 粗牙', ok: true },
      { badge: '!', l1: '12V-2x6 零缝隙零露黄', l2: '根部留直 ≥35mm 再平缓拐弯', danger: true },
      { badge: '4', l1: '大显卡必装防弯支架', l2: '顶右下实心外框 · 远离扇叶' }
    ]
  },
  {
    kicker: 'STEP 01 · SLOT PREP', title: '上卡三查：主槽/挡板/尾扣', accent: '#38BDF8',
    items: [
      { badge: '1', l1: '必须插最上方第一主槽', l2: 'CPU 直连 PCIe×16 满血带宽', ok: true },
      { badge: '2', l1: '拆对应 2~3 条机箱挡板', l2: '先向外掰开右端 PCIe 尾扣' },
      { badge: '3', l1: '拔掉金手指橡胶保护套', l2: '避免保护套忘拔顶歪槽位' }
    ]
  },
  {
    kicker: 'STEP 02 · SEATING', title: '水平入槽咔哒 + 粗牙承重', accent: '#34D399',
    items: [
      { badge: '1', l1: '双手托稳保持绝对水平', l2: '垂直均匀推入切勿斜插硬怼' },
      { badge: '2', l1: '听见尾扣自动回弹咔哒', l2: '肉眼确认卡扣已复位扣死', ok: true },
      { badge: '3', l1: '立刻拧紧 2 颗 6-32 螺丝', l2: '绝不只靠主板插槽硬扛重量' }
    ]
  },
  {
    kicker: 'STEP 03 · ANTI-MELT', title: '重中之重：12V-2x6 防烧红线', accent: '#FB7185',
    items: [
      { badge: '!', l1: '露出 1mm 缝隙或黄环必烧', l2: '接触电阻飙升直接高温融毁', danger: true },
      { badge: '✓', l1: '推至零缝隙 + 零露黄环', l2: '确认上方锁止卡扣彻底归位', ok: true },
      { badge: '35', l1: '根部预留 ≥35mm 笔直段', l2: '再温柔拐弯 · 严禁玻璃硬折直角' }
    ]
  },
  {
    kicker: 'STEP 04 · ANTI-SAG', title: '重型三风扇显卡必装支架', accent: '#FBBF24',
    items: [
      { badge: '!', l1: '两公斤悬空极易右端下垂', l2: '久用导致 PCB 变形核心脱焊', danger: true },
      { badge: '✓', l1: '支撑柱顶住右下实心外框', l2: '旋升至显卡刚好完全水平即止', ok: true },
      { badge: '!', l1: '严禁触碰下方旋转扇叶', l2: '开机前手动拨转确认零刮蹭', danger: true }
    ]
  },
  {
    kicker: 'STEP 05 · CHECKLIST', title: '双 8Pin 独立线 & 拆卡提醒', accent: '#38BDF8',
    items: [
      { badge: '!', l1: '严禁单根一分二辫子硬带', l2: '高功耗下易过载黑屏甚至发烫', danger: true },
      { badge: '✓', l1: '从电源拉两根独立 6+2 线', l2: '双线均摊大电流安全稳定', ok: true },
      { badge: '💡', l1: '日后拆卡务必先按尾扣', l2: '严禁未解锁直接暴力硬拽拔卡' }
    ]
  },
  {
    kicker: 'NEXT EPISODE · EP08', title: '旗舰显卡完工 · 跳线预告', accent: '#10B981',
    items: [
      { badge: '✓', l1: '显卡满速入槽 · 供电零缝隙', l2: '防弯支架水平撑起稳如泰山', ok: true },
      { badge: '→', l1: '下集 EP08 机箱跳线与理线', l2: '5 秒背会 F_PANEL 开机跳线' },
      { badge: '→', l1: '攻克 USB 3.0 防弯针红线', l2: '5V ARGB 防烧与三通道魔术贴理线' }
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

  gCaseGpu.visible = (idx === 0 || idx === 1 || idx === 2 || idx === 4 || idx === 6);
  gBurnMacro.visible = (idx === 3);
  gDual8Check.visible = (idx === 5);

  // 默认重置
  slotGlow.material.opacity = 0;
  clickRing.material.opacity = 0;
  sagBrace.visible = false;
  levelLineMat.opacity = 0;
  gpuScrews.forEach(s => { s.visible = false; });
  gpuModel.userData.fans.forEach(f => { f.rotation.y = t * 5.2; });

  // ---------- Scene 01: intro ----------
  if (idx === 0) {
    rearBrackets.forEach((b, i) => { b.visible = true; b.position.set(-2.58, 2.48 - i * 0.28, 0.22); });
    latchPivot.rotation.z = 0;
    gfCover.visible = false;
    gpuPivot.position.set(-2.25, 2.55 + Math.sin(t * 2.0) * 0.08, 1.48);
    gpuPivot.rotation.set(0, -0.15, 0);
  }
  // ---------- Scene 02: slot_prep ----------
  else if (idx === 1) {
    slotGlow.material.opacity = 0.65 + 0.35 * Math.sin(t * 7);
    const p4 = inv(c04.start, c04.end, t);
    const brOut = easeInOut(inv(0.05, 0.38, p4));
    rearBrackets.forEach((b, i) => {
      b.visible = brOut < 0.96;
      b.position.set(-2.58 - brOut * 1.45, 2.48 - i * 0.28, 0.22 + brOut * 0.65);
    });
    const openLatch = easeInOut(inv(0.32, 0.62, p4));
    latchPivot.rotation.z = -openLatch * 0.72;
    const pullCover = easeInOut(inv(0.58, 0.92, p4));
    gfCover.visible = pullCover < 0.96;
    gfCover.position.set(1.12, -0.44 - pullCover * 0.95, -0.40);
    // 让显卡退至下方偏前展示拔套动作，彻底露出上方发光钢铁装甲 PCIe×16 主槽与掰开尾扣！
    gpuPivot.position.set(-1.95, 1.82, 1.72);
    gpuPivot.rotation.set(0.08, 0, 0);
  }
  // ---------- Scene 03: gpu_insert ----------
  else if (idx === 2) {
    rearBrackets.forEach(b => { b.visible = false; });
    gfCover.visible = false;
    const push = easeInOut(inv(c05.start, c05.end - 0.8, t));
    gpuPivot.position.set(-2.45, 2.48, lerp(1.38, 0.02, push));
    gpuPivot.rotation.set(0, 0, 0);
    const lockP = easeInOut(inv(c06.start, c06.start + 2.2, t));
    latchPivot.rotation.z = lerp(-0.72, 0.0, lockP);
    const ringFlash = inv(c06.start + 0.8, c06.start + 1.8, t) * (1 - inv(c06.start + 1.8, c06.start + 4.5, t));
    clickRing.material.opacity = ringFlash * 0.95;
    clickRing.scale.setScalar(0.85 + ringFlash * 0.45);
    if (t >= c06.start + 3.8) {
      const scP = easeInOut(inv(c06.start + 3.8, c06.end - 0.8, t));
      gpuScrews.forEach(s => {
        s.visible = true;
        s.position.x = lerp(-3.25, -2.62, scP);
        s.rotation.x = scP * Math.PI * 6;
      });
    }
  }
  // ---------- Scene 04: pwr_12v_burn (超微距防烧解剖!) ----------
  else if (idx === 3) {
    if (t < c08.start) {
      // vo_07 露出黄色色环 + 高温红闪融毁警示！
      const p7 = inv(c07.start, c07.end, t);
      plug12vMacro.position.z = lerp(1.92, 1.48, easeInOut(inv(0.05, 0.42, p7)));
      pLatch.rotation.x = 0.25;
      const heat = inv(0.38, 0.85, p7);
      burnGlow.material.opacity = heat * (0.45 + 0.45 * Math.sin(t * 16));
      burnGlow.scale.setScalar(0.85 + 0.30 * Math.sin(t * 12));
      ruler35.visible = false;
    } else {
      // vo_08 零缝隙插到底（黄色环完全消失） + 卡扣归位 + 35mm 留直标尺！
      const p8 = inv(c08.start, c08.end, t);
      const seat = easeInOut(inv(0.06, 0.42, p8));
      plug12vMacro.position.z = lerp(1.48, 1.12, seat); // 0mm 零缝隙贴死母座！
      pLatch.rotation.x = lerp(0.25, 0.0, seat);
      burnGlow.material.opacity = 0;
      ruler35.visible = p8 > 0.45;
    }
  }
  // ---------- Scene 05: gpu_sag_brace (显卡下垂变形 vs 支架水平撑起!) ----------
  else if (idx === 4) {
    rearBrackets.forEach(b => { b.visible = false; });
    gfCover.visible = false;
    latchPivot.rotation.z = 0;
    gpuScrews.forEach(s => { s.visible = true; s.position.x = -2.62; });
    gpuPivot.position.set(-2.45, 2.48, 0.02);

    if (t < c10.start) {
      const sag = easeInOut(inv(c09.start + 1.0, c09.end - 1.5, t));
      gpuPivot.rotation.set(0, 0, -sag * 0.088);
      levelLineMat.color.setHex(0xef4444);
      levelLineMat.opacity = 0.85;
    } else {
      const lift = easeInOut(inv(c10.start + 1.2, c10.end - 1.2, t));
      sagBrace.visible = true;
      braceInner.position.y = lerp(0.45, 0.72, lift);
      braceCap.position.y = lerp(0.76, 1.04, lift);
      gpuPivot.rotation.set(0, 0, lerp(-0.088, 0.0, lift));
      levelLineMat.color.setHex(lift > 0.85 ? 0x34d399 : 0xfbbf24);
      levelLineMat.opacity = 0.9;
    }
  }
  // ---------- Scene 06: gpu_checklist (双 8Pin 对比) ----------
  else if (idx === 5) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 10);
    badDual8.position.y = 0.1 + pulse * 0.03;
    goodDual8.position.y = 0.1;
  }
  // ---------- Scene 07: outro ----------
  else {
    rearBrackets.forEach(b => { b.visible = false; });
    gfCover.visible = false;
    latchPivot.rotation.z = 0;
    gpuScrews.forEach(s => { s.visible = true; s.position.x = -2.62; });
    gpuPivot.position.set(-2.45, 2.48, 0.02);
    gpuPivot.rotation.set(0, 0, 0);
    sagBrace.visible = true;
    braceInner.position.y = 0.72;
    braceCap.position.y = 1.04;
    levelLineMat.color.setHex(0x34d399);
    levelLineMat.opacity = 0.65;
  }

  // ---------- 7 场机位运镜（严格保留右侧玻璃卡净空） ----------
  let yaw = -0.25, dist = 9.5, elev = 3.2, tx = 0.75, ty = 2.5, tz = 0.2;
  const callouts = [];
  lights.frontFill.intensity = 1.55;

  if (idx === 0) {
    yaw = lerp(-0.34, 0.22, lp); dist = 9.8; elev = 3.2; tx = 0.85; ty = 2.65; tz = 0.45;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 3.25, 1.48), label: '三风扇旗舰独显登场', accent: '#10B981', offX: -85, offY: -65 },
      { pos: new THREE.Vector3(-0.62, 2.75, -0.45), label: 'CPU 直连装甲主槽', accent: '#38BDF8', offX: 35, offY: 65 }
    );
  } else if (idx === 1) {
    yaw = lerp(-0.22, 0.22, lp); dist = 8.9; elev = 3.2; tx = 0.55; ty = 2.45; tz = 0.25;
    callouts.push(
      { pos: new THREE.Vector3(-0.62, 2.75, -0.45), label: '① 认准第一条装甲主槽', accent: '#34D399', offX: -125, offY: -65 },
      { pos: new THREE.Vector3(0.65, 2.72, -0.35), label: '② 先向外掰开尾扣', accent: '#FBBF24', offX: 55, offY: -65 },
      { pos: new THREE.Vector3(-0.85, 1.35, 1.32), label: '③ 拔掉金手指保护套', accent: '#FB7185', offX: -85, offY: 65 }
    );
  } else if (idx === 2) {
    yaw = lerp(-0.25, 0.20, lp); dist = 8.8; elev = 3.0; tx = 0.48; ty = 2.60; tz = 0.20;
    callouts.push(
      { pos: new THREE.Vector3(0.65, 2.78, -0.25), label: '尾扣自动回弹「咔哒」锁死', accent: '#34D399', offX: 35, offY: -65 },
      { pos: new THREE.Vector3(-2.62, 2.72, 0.15), label: '立即锁紧 2 颗 6-32 承重!', accent: '#FBBF24', offX: -70, offY: -72 }
    );
  } else if (idx === 3) {
    lights.frontFill.intensity = 1.9;
    yaw = lerp(0.55, 0.96, lp); dist = 6.2; elev = 2.35; tx = 0.45; ty = 1.05; tz = 1.18;
    if (t < c08.start) {
      callouts.push(
        { pos: new THREE.Vector3(-0.2, 1.38, 1.15), label: '露出黄色色环 = 未插到底必烧!', accent: '#FB7185', offX: -110, offY: -75 }
      );
    } else {
      callouts.push(
        { pos: new THREE.Vector3(-0.2, 1.42, 0.98), label: '零缝隙 + 零露黄 + 卡扣归位 ✓', accent: '#34D399', offX: -120, offY: -82 },
        { pos: new THREE.Vector3(0.95, 1.05, 1.85), label: '根部留直 ≥35mm 再拐弯', accent: '#38BDF8', offX: 20, offY: 62 }
      );
    }
  } else if (idx === 4) {
    yaw = lerp(-0.14, 0.14, lp); dist = 8.4; elev = 2.65; tx = 0.45; ty = 2.35; tz = 0.35;
    callouts.push(
      t < c10.start
        ? { pos: new THREE.Vector3(1.15, 2.45, 0.65), label: '重卡悬空下垂 · 撕裂焊点隐患!', accent: '#FB7185', offX: -15, offY: -75 }
        : { pos: new THREE.Vector3(1.22, 1.75, 0.72), label: '支撑柱顶右下实心外框（远离扇叶）', accent: '#34D399', offX: -15, offY: 68 }
    );
  } else if (idx === 5) {
    lights.frontFill.intensity = 1.85;
    yaw = lerp(-0.10, 0.10, lp); dist = 10.6; elev = 2.35; tx = 1.48; ty = 1.95; tz = 0.15;
    callouts.push(
      { pos: new THREE.Vector3(-1.85, 1.55, 0.65), label: '一分二单线易过载发烫!', accent: '#FB7185', offX: -55, offY: 65 },
      { pos: new THREE.Vector3(1.85, 1.55, 0.65), label: '两根独立线均衡供电 ✓', accent: '#34D399', offX: 25, offY: 65 }
    );
  } else {
    yaw = lerp(-0.28, 0.18, lp); dist = 9.4; elev = 3.1; tx = 0.65; ty = 2.55; tz = 0.25;
    callouts.push(
      { pos: new THREE.Vector3(-0.35, 3.15, 0.35), label: '显卡满血上机 · 水平零风险 ✓', accent: '#34D399', offX: -95, offY: -65 },
      { pos: new THREE.Vector3(1.25, 1.85, 0.75), label: '下集 EP08 · 机箱跳线与背线理线', accent: '#FBBF24', offX: 20, offY: 65 }
    );
  }

  camera.position.set(tx + Math.sin(yaw) * dist, elev, tz + Math.cos(yaw) * dist);
  camera.lookAt(tx, ty, tz);
  composer.render();
  renderHud(t, camera, { card: CARDS[idx], callouts, sceneIndex: idx });
}

const snapPoints = [
  ['01_intro', Number(((SCENES[0].start + SCENES[0].end) * 0.5).toFixed(2))],
  ['02_slot_prep', Number((cueAt('vo_04').start + 8.5).toFixed(2))],
  ['03_gpu_insert', Number((cueAt('vo_06').start + 6.5).toFixed(2))],
  ['04_pwr_12v_burn', Number((cueAt('vo_08').start + 9.2).toFixed(2))],
  ['05_gpu_sag_brace', Number((cueAt('vo_10').start + 8.5).toFixed(2))],
  ['06_gpu_checklist', Number((cueAt('vo_12').start + 6.5).toFixed(2))],
  ['07_outro', Number(((SCENES[6].start + SCENES[6].end) * 0.5).toFixed(2))]
];

window.PBR2_PLAYER = { ready: true, duration: DURATION, seek, snapPoints };
seek(parseFloat(new URLSearchParams(window.location.search).get('t') ?? '0') || 0);
