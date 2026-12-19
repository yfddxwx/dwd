/* =========================================================================
   episodes/ep03-ram-ssd/scenes.js —— EP03《内存与 M.2 固态安装实战》真 3D 舞台
   全程调用 WebGL2 PBR 3D 联动总成：
   - 4 槽 DDR5 联动铰链卡扣（掰开 → 偏心防呆激光对位 → 垂直下压咔哒锁紧！）
   - CPU 直连 M.2_1 散热装甲拆卸 → 真实 30° 铰链斜插压平 → 快拆旋钮锁止
   - 散热装甲 165° 翻面展示导热硅胶垫「天蓝保护膜 3D 实时卷曲撕离」特效！
   ========================================================================= */
(function () {
  'use strict';

  const K = window.HW_KIT;
  const P = K.PAL;

  function drawSectionHeader(ctx, tag, title, accent = P.cyan) {
    ctx.save();
    ctx.font = `800 15px ${K.FONT_MONO}`;
    const pillW = Math.max(216, Math.ceil(ctx.measureText(tag).width) + 38);
    K.rrect(ctx, 56, 98, pillW, 34, 8);
    ctx.fillStyle = K.hexAlpha(accent, 0.18);
    ctx.fill();
    ctx.strokeStyle = K.hexAlpha(accent, 0.72);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(tag, 56 + pillW / 2, 121);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 34px ${K.FONT_CN}`;
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;
    ctx.fillText(title, 56 + pillW + 20, 126);
    ctx.restore();
  }

  function drawGlassCard(ctx, x, y, w, h, opts = {}) {
    const col = opts.color || P.cyan;
    const active = opts.active ?? true;
    ctx.save();
    ctx.shadowColor = active ? K.hexAlpha(col, 0.25) : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = active ? 24 : 14;
    K.rrect(ctx, x, y, w, h, opts.r ?? 14);
    ctx.fillStyle = active ? 'rgba(9, 15, 28, 0.82)' : 'rgba(7, 11, 20, 0.56)';
    ctx.fill();
    ctx.restore();

    K.rrect(ctx, x, y, w, h, opts.r ?? 14);
    ctx.strokeStyle = active ? K.hexAlpha(col, 0.72) : 'rgba(148,163,184,0.20)';
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();

    const hl = ctx.createLinearGradient(x, y, x + w, y);
    hl.addColorStop(0, 'rgba(255,255,255,0)');
    hl.addColorStop(0.5, active ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.08)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(x + 14, y + 1, w - 28, 1.5);
  }

  function drawStudioVignette(ctx, W, H, accent = P.emerald) {
    ctx.save();
    const vg = ctx.createRadialGradient(W * 0.52, H * 0.48, H * 0.30, W * 0.5, H * 0.5, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(3, 6, 12, 0.56)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    const topGlow = ctx.createRadialGradient(W * 0.62, 60, 20, W * 0.62, 60, 680);
    topGlow.addColorStop(0, K.hexAlpha(accent, 0.14));
    topGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H * 0.55);
    ctx.restore();
  }

  /* ==================== SCENE 01: EP03 片头 · 纸盒主板 + 悬浮双内存 & M.2 固态 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.34 + Math.sin(t * 0.42) * 0.15;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.8 - 1.35, 2.60, Math.cos(camYaw) * 6.8],
      target: [-1.15, -0.05, 0],
      fov: 35,
      floorY: -1.95,
      accent: [0.10, 0.94, 0.62]
    });

    const boxM = M4.compose(0.55, -1.16, 0, 0.08, -0.28 + Math.sin(t * 0.35) * 0.08, 0, 0.96, 0.96, 0.96);
    gl3d.box(boxM, 0, 0, 0, 2.82, 0.54, 3.25, { color: [0.34, 0.17, 0.05], met: 0.06, rough: 0.78, tex: 10 });
    const mbTop = M4.mul(boxM, M4.compose(0, 0.32, 0, 0, 0, 0, 0.92, 0.92, 0.92));
    gl3d.drawMotherboard3D(mbTop, { highlight: 'ram', ramA2B2: true });
    // 上一集已装好的 CPU 稳稳在位！
    gl3d.drawCPU3D(M4.mul(mbTop, M4.compose(-0.18, 0.14, -0.48)));

    // 悬浮双通道 RGB 内存 + 30° 悬停 M.2 固态
    const bob = 0.72 + Math.sin(t * 2.4) * 0.14;
    gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 1, 0.18 + bob, -0.50)));
    gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 3, 0.18 + bob, -0.50)));
    gl3d.drawM2SSD3D(M4.mul(mbTop, M4.compose(-0.22, 0.45 + Math.sin(t * 2.4 + 1.4) * 0.10, 0.24, 0, 0, -0.46)), { glow: true });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.mint;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP03 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('内存与 M.2', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#34D399');
    titleGrad.addColorStop(0.55, '#22D3EE');
    titleGrad.addColorStop(1, '#FACC15');
    ctx.fillStyle = titleGrad;
    ctx.fillText('高速通道实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 628, 72, { color: P.mint, r: 12 });
    ctx.fillStyle = P.mint; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('A2/B2 双通道 · 咔哒锁止 · 30°斜插 · 撕蓝膜', 102, 504);

    const steps = [
      { n: '01', t: '认准2/4槽', col: P.emerald },
      { n: '02', t: '按出咔哒声', col: P.cyanBright },
      { n: '03', t: '30°斜插', col: P.amber },
      { n: '04', t: '撕导热蓝膜', col: P.cyan }
    ];
    steps.forEach((s, i) => {
      const sp = K.easeOutCubic(K.inv(0.75 + i * 0.16, 1.3 + i * 0.16, localT));
      ctx.save();
      ctx.globalAlpha = sp;
      const bx = 76 + i * 160, by = 568 + (1 - sp) * 18;
      drawGlassCard(ctx, bx, by, 148, 86, { color: s.col, r: 12 });
      ctx.fillStyle = s.col; ctx.font = `800 16px ${K.FONT_MONO}`;
      ctx.fillText(s.n, bx + 16, by + 30);
      ctx.fillStyle = '#F1F5F9'; ctx.font = `800 19px ${K.FONT_CN}`;
      ctx.fillText(s.t, bx + 16, by + 63);
      ctx.restore();
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px ${K.FONT_MONO}`;
    ctx.fillText('DDR5 DUAL-CHANNEL  ·  PCIe 5.0 NVMe M.2 2280  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 双通道选位 A2 / B2 & 掰开内存卡扣 ==================== */
  function renderRamSlots(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;
    const c2 = sceneCues[2] ? sceneCues[2].start - st.scene.start : 15.0;

    // 第三句时，A2 与 B2 插槽两端卡扣流畅向外掰开 38°！
    const latchOpen = K.easeInOutCubic(K.inv(c2 + 0.3, c2 + 2.4, localT));

    const yaw = -0.22 + Math.sin(t * 0.42) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.7 + 0.85, 2.85, Math.cos(yaw) * 5.7],
      target: [0.85, -0.05, 0],
      fov: 35,
      floorY: -1.55,
      accent: [0.10, 0.94, 0.62]
    });

    const bankM = M4.compose(-0.62, -0.35, 0.05, 0.22, 0.18, 0, 0.94, 0.94, 0.94);
    const anc = gl3d.drawDimmBank3D(bankM, {
      latchOpen,
      showSticks: false,
      highlightA2B2: localT >= c1 - 0.5
    });

    const slotPts = anc.slots.map(pt => gl3d.project3D(pt));
    const cpuPt = gl3d.project3D(anc.cpuRef);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 01 · DUAL CHANNEL', '双通道认准第 2、4 槽（A2 / B2）并掰开卡扣', P.emerald);

    // 3D 投影在 4 个槽位前端的实时编号标牌（A1 / A2★ / B1 / B2★）
    const names = ['A1 (1)', 'A2 (2★)', 'B1 (3)', 'B2 (4★)'];
    slotPts.forEach((sp, i) => {
      if (!sp.visible) return;
      const pref = (i === 1 || i === 3) && localT >= c1 - 0.5;
      const bw = pref ? 88 : 66;
      K.rrect(ctx, sp.x - bw / 2, sp.y + 12, bw, 30, 8);
      ctx.fillStyle = pref ? 'rgba(6, 78, 59, 0.92)' : 'rgba(15, 23, 42, 0.86)'; ctx.fill();
      ctx.strokeStyle = pref ? P.mint : '#475569'; ctx.lineWidth = pref ? 2 : 1.2; ctx.stroke();
      ctx.fillStyle = pref ? '#D1FAE5' : '#94A3B8';
      ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText(names[i], sp.x, sp.y + 32);
    });
    if (cpuPt.visible) {
      K.rrect(ctx, cpuPt.x - 46, cpuPt.y - 54, 92, 28, 14);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.22)'; ctx.fill();
      ctx.strokeStyle = P.cyan; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = P.cyanBright; ctx.font = `800 13px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('CPU 方向', cpuPt.x, cpuPt.y - 35);
    }

    // 右侧三张步骤卡
    const cards = [
      {
        start: 0.3, col: P.cyan, tag: 'LAYOUT · 从 CPU 侧数起',
        title: '由内向外依次为 1-2-3-4 槽',
        l1: '靠近 CPU 插槽的是第 1 槽（A1），向外依次为 A2、B1、B2，',
        l2: '多数主板也会在插槽旁丝印标注 FIRST（优先）字样。'
      },
      {
        start: c1, col: P.emerald, tag: 'SIGNAL · 菊花链末端原理',
        title: '双内存优先插第 2、4 槽（A2 / B2）',
        l1: '插在每条通道末端可大幅降低高频信号反射干扰，',
        l2: '既开启完整双通道带宽，开启 XMP / EXPO 超频也最稳！'
      },
      {
        start: c2, col: P.amber, tag: 'PREP · 打开锁止卡扣',
        title: '先将 2、4 槽活动卡扣向外掰开',
        l1: '主板常见单边活动或双边活动卡扣，插内存前务必先掰开，',
        l2: '插到底时卡扣会自动弹回咬合内存两侧缺口！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 202 + i * 224, w = 770, h = 198;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.20, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = c.col; ctx.fillRect(x, y + 18, 6, h - 36);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 44);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 90);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 170);
      ctx.restore();
    });
  }

  /* ==================== SCENE 03: DDR5 偏心防呆激光对位 → 垂直下压咔哒锁紧！ ==================== */
  function renderRamInstall(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.0;
    const c2 = sceneCues[2] ? sceneCues[2].start - st.scene.start : 14.5;

    // 真实机械联动：
    // 1) 前半段悬停展示偏心金手指缺口 + 金色激光柱对齐插槽隔断
    // 2) c1 开始垂直有力下压到底 → 到达 82% 瞬间两端卡扣「咔哒」啪地回弹锁死！
    const pressP = K.easeInOutCubic(K.inv(c1 + 0.5, c1 + 3.2, localT));
    const stickLift = K.lerp(1.15 + Math.sin(t * 2.2) * 0.05, 0.0, pressP);
    const latchSnap = K.easeOutExpo(K.inv(0.78, 0.98, pressP));
    const latchOpen = 1 - latchSnap;
    const isLocked = pressP > 0.94;

    const yaw = 0.34 - pressP * 0.14 + Math.sin(t * 0.38) * 0.12;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.8 + 0.85, 2.35, Math.cos(yaw) * 5.8],
      target: [0.85, 0.15, 0],
      fov: 35,
      floorY: -1.55,
      accent: isLocked ? [0.10, 0.96, 0.62] : [1.0, 0.80, 0.14]
    });

    const bankM = M4.compose(-0.62, -0.45, 0.05, 0.16, -0.18, 0, 0.96, 0.96, 0.96);
    const anc = gl3d.drawDimmBank3D(bankM, {
      latchOpen,
      showSticks: true,
      stickLift,
      highlightA2B2: true,
      showNotchLaser: true
    });

    const sNotch = gl3d.project3D(anc.notchA2);
    const sLatch = gl3d.project3D(anc.latchA2);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, isLocked ? P.emerald : P.gold);
    drawSectionHeader(ctx, 'STEP 02 · CLICK & LOCK', 'DDR5 对准偏心缺口 · 垂直按出清脆「咔哒」声', isLocked ? P.emerald : P.gold);

    // 浮空 3D 锚点提示（自动避让右侧卡片）
    if (!isLocked && sNotch.visible) {
      const nx = Math.max(70, Math.min(720, sNotch.x - 240));
      ctx.strokeStyle = P.gold; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sNotch.x, sNotch.y); ctx.lineTo(nx + 215, 760); ctx.stroke();
      K.rrect(ctx, nx, 740, 224, 40, 10);
      ctx.fillStyle = 'rgba(20, 14, 4, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.gold; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('⚡ 偏心防呆缺口精准对齐', nx + 112, 766);
    } else if (isLocked && sLatch.visible) {
      const lx = Math.max(80, Math.min(800, sLatch.x - 100));
      K.rrect(ctx, lx, Math.min(780, sLatch.y + 18), 220, 40, 20);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.mint; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#D1FAE5'; ctx.font = `800 16px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('✓ 咔哒！卡扣自动回弹锁死', lx + 110, Math.min(780, sLatch.y + 18) + 26);
    }

    // 右侧三步装内存要点卡
    const cards = [
      {
        start: 0.3, col: P.gold, tag: 'ALIGN · 偏心防呆缺口',
        title: '金手指缺口对准插槽凸起隔断',
        l1: 'DDR5 缺口故意设计在偏心位置，只要反了绝对插不下去，',
        l2: '对准缺口再垂直放进插槽导轨。'
      },
      {
        start: c1, col: P.cyanBright, tag: 'PRESS · 果断垂直按压',
        title: '双拇指压两端，按出清脆「咔哒」声',
        l1: '内存插槽夹紧力不小，双手大拇指同时压住马甲两端垂直下按，',
        l2: '直至听见清脆「咔哒」两声、卡扣自动弹回！',
        done: isLocked
      },
      {
        start: c2, col: P.coral, tag: 'PITFALL · 90% 不开机元凶',
        title: '严查金手指是否完全没入插槽！',
        l1: '新手最怕按坏主板导致没插到底，只要露出一丝金手指，',
        l2: '通电就会直接黑屏卡主板 DRAM 黄色报错灯！',
        danger: true
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 202 + i * 224, w = 770, h = 198;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.20, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = c.col; ctx.fillRect(x, y + 18, 6, h - 36);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 44);
      ctx.fillStyle = c.danger ? '#FCA5A5' : '#F8FAFC';
      ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 90);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 170);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 44, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 04: 选 CPU 直连 M.2_1 槽 & 拆下金属散热装甲 ==================== */
  function renderM2Armor(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;

    // 第二句时，金属拉丝散热装甲平稳向上升起拆卸，露出 2280 黄铜螺柱！
    const liftP = K.easeInOutCubic(K.inv(c1 + 0.4, c1 + 3.2, localT));

    const yaw = -0.22 + Math.sin(t * 0.42) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.8 + 0.85, 2.55, Math.cos(yaw) * 5.8],
      target: [0.85, 0.10, 0],
      fov: 35,
      floorY: -1.55,
      accent: [1.0, 0.65, 0.12]
    });

    const bayM = M4.compose(-0.62, -0.45, 0.05, 0.20, 0.18, 0, 0.98, 0.98, 0.98);
    const anc = gl3d.drawM2Bay3D(bayM, {
      showSSD: false,
      armorState: 'lift',
      armorLift: liftP * 1.15,
      bluePeel: 0
    });

    const sStand = gl3d.project3D(anc.standoff);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'STEP 03 · M.2_1 SLOT', '锁定 CPU 直连第一槽 · 拆装甲核对 2280 螺柱', P.amber);

    if (liftP > 0.35 && sStand.visible) {
      const sx = Math.max(70, Math.min(720, sStand.x - 130));
      K.rrect(ctx, sx, Math.min(780, sStand.y + 42), 236, 38, 10);
      ctx.fillStyle = 'rgba(20, 14, 4, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.gold; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('★ 2280 孔位黄铜螺柱', sx + 118, Math.min(780, sStand.y + 42) + 25);
    }

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'PRIORITY · 速度最快主槽位',
        title: '系统盘必装离 CPU 最近的 M.2_1 槽',
        l1: '紧贴 CPU 下方的第一条 M.2 槽直连处理器 PCIe 通道，',
        l2: '延迟最低、不和显卡抢带宽，PCIe 4.0/5.0 满血跑满！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'DISASSEMBLE · 拆卸装甲检查螺柱',
        title: 'PH1 小螺丝刀拆装甲 + 核对 2280 螺柱',
        l1: '拧下散热装甲两端螺丝平直取下；常规消费级固态均为 2280 长度，',
        l2: '切忌把固态直接拧死在主板上，必须垫在黄铜螺柱顶部！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.20, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = c.col; ctx.fillRect(x, y + 20, 6, h - 40);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 48);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 29px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      ctx.restore();
    });
  }

  /* ==================== SCENE 05: M.2 固态真实 30° 铰链斜插 → 压平 → 旋钮锁止！ ==================== */
  function renderM2Install(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;

    // 真实两段机械动作：
    // 1) 前半段保持 30° 倾角 (0.52 rad) 从左侧滑入 M-Key 接口座（ssdSlide: 0.95 -> 0）
    // 2) c1 开始绕接口枢轴平滑压平至 0° (0.52 -> 0)，贴紧螺柱后快拆卡扣旋转锁绿！
    const slideIn = K.easeOutCubic(K.inv(0.5, 3.6, localT));
    const pressFlat = K.easeInOutCubic(K.inv(c1 + 0.4, c1 + 2.8, localT));
    const ssdSlide = (1 - slideIn) * 0.85;
    const ssdAngle = K.lerp(0.52, 0.0, pressFlat);
    const latchLocked = pressFlat > 0.92;

    const yaw = -0.18 + pressFlat * 0.22 + Math.sin(t * 0.4) * 0.12;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.6 + 0.85, 2.25, Math.cos(yaw) * 5.6],
      target: [0.85, 0.05, 0],
      fov: 35,
      floorY: -1.55,
      accent: latchLocked ? [0.10, 0.96, 0.62] : [1.0, 0.72, 0.12]
    });

    const bayM = M4.compose(-0.62, -0.45, 0.05, 0.14, 0.16, 0, 1.02, 1.02, 1.02);
    const anc = gl3d.drawM2Bay3D(bayM, {
      showSSD: true,
      ssdSlide,
      ssdAngle,
      latchLocked,
      armorState: 'off'
    });
    const sStand = gl3d.project3D(anc.standoff);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, latchLocked ? P.emerald : P.amber);
    drawSectionHeader(ctx, 'STEP 04 · 30° INSERT', 'M.2 固态 30° 斜插进槽 · 轻压尾部锁紧卡扣', latchLocked ? P.emerald : P.amber);

    // 实时倾角读数仪表胶囊
    const deg = Math.round(ssdAngle * 180 / Math.PI);
    drawGlassCard(ctx, 76, 178, 286, 84, { color: latchLocked ? P.emerald : P.amber, r: 12 });
    ctx.fillStyle = latchLocked ? P.mint : P.gold;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('INSERTION ANGLE · 实时倾角', 98, 206);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 30px ${K.FONT_MONO}`;
    ctx.fillText(latchLocked ? '0°  LOCKED ✓' : `${deg}°  斜插姿态`, 98, 246);

    if (latchLocked && sStand.visible) {
      const lx = Math.max(70, Math.min(760, sStand.x - 105));
      K.rrect(ctx, lx, Math.min(780, sStand.y + 34), 220, 38, 19);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.mint; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#D1FAE5'; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('✓ 快拆旋钮已锁紧固定', lx + 110, Math.min(780, sStand.y + 34) + 25);
    }

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'ANGLE · 30° 顺滑斜插',
        title: '尾部翘起约 30° 对准缺口插入',
        l1: 'M.2 接口内部带弹性夹角，务必斜着 30° 顺滑推到底，',
        l2: '插好后固态会自然翘在空中，严禁一开始就平着硬捅！'
      },
      {
        start: c1, col: P.emerald, tag: 'LOCK · 压平并锁止尾部',
        title: '轻压尾部贴合螺柱 → 旋紧快拆扣',
        l1: '指尖轻按固态尾部半圆缺口贴平黄铜螺柱，',
        l2: '拨转免工具快拆卡扣（或用 PH1 轻拧固定螺丝，勿过紧滑丝）。',
        done: latchLocked
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.20, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = c.col; ctx.fillRect(x, y + 20, 6, h - 40);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 48);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 29px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 48, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 06: 超级避坑 · 翻面 3D 撕掉 M.2 散热装甲蓝色保护膜！ ==================== */
  function renderThermalFilm(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 前 1.5 幕翻面微距特写：天蓝色保护膜从灰色导热硅胶垫上 3D 卷曲撕下！
    // 最后 3.5 秒翻转扣回装在固态硬盘上方，温度骤降 20°C+！
    const bluePeel = K.easeInOutCubic(K.inv(1.4, 5.4, localT));
    const mountPhase = localT > (c1 + 3.2);
    const mountP = K.easeInOutCubic(K.inv(c1 + 3.2, c1 + 5.6, localT));

    const yaw = -0.16 + Math.sin(t * 0.45) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.6 + 0.85, 2.05, Math.cos(yaw) * 5.6],
      target: [0.85, 0.25, 0],
      fov: 35,
      floorY: -1.55,
      accent: mountPhase ? [0.10, 0.96, 0.62] : [0.08, 0.68, 1.0]
    });

    const bayM = M4.compose(-0.62, -0.52, 0.05, 0.14, 0.16, 0, 1.02, 1.02, 1.02);
    gl3d.drawM2Bay3D(bayM, {
      showSSD: true,
      ssdSlide: 0,
      ssdAngle: 0,
      latchLocked: true,
      armorState: mountPhase ? 'on' : 'flipped',
      armorLift: mountPhase ? (1 - mountP) * 0.85 : 0,
      bluePeel
    });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, mountPhase ? P.emerald : P.cyanBright);
    drawSectionHeader(ctx, 'CRITICAL · PEEL BLUE FILM', '装回 M.2 散热装甲前：导热垫蓝膜必须撕净！', P.coral);

    // 右上方醒目撕膜避坑警示卡
    drawGlassCard(ctx, 1090, 196, 768, 286, { color: P.coral, r: 16 });
    ctx.fillStyle = P.coral; ctx.fillRect(1090, 196, 7, 286);
    ctx.fillStyle = P.coral; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('⚠  HIGH-FREQ PITFALL · 第二大翻车高发区', 1120, 238);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 32px ${K.FONT_CN}`;
    ctx.fillText('翻开散热装甲背面，撕掉蓝色塑料膜！', 1120, 290);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
    ctx.fillText('• 保留柔软灰色硅胶导热垫，只撕表面那层滑溜的透明蓝膜', 1120, 344);
    ctx.fillText('• 如果买的是双面带散热贴的主板，上下两层蓝膜都要撕！', 1120, 384);
    ctx.fillText('• 撕净后对准孔位平稳压回固态上方，拧紧装甲螺丝即完工', 1120, 424);

    // 右下方满载温度对比仪表卡
    const tp = K.easeOutCubic(K.inv(c1 - 0.3, c1 + 0.6, localT));
    ctx.save();
    ctx.globalAlpha = K.lerp(0.22, 1, tp);
    drawGlassCard(ctx, 1090, 518, 768, 320, { color: mountPhase ? P.emerald : P.cyanBright, r: 16 });
    ctx.fillStyle = P.cyanBright; ctx.font = `800 16px ${K.FONT_MONO}`;
    ctx.fillText('THERMAL BENCHMARK · PCIe 4.0/5.0 固态满载温度对比', 1120, 560);

    // 忘撕蓝膜高温红条
    ctx.fillStyle = P.coral; ctx.font = `800 21px ${K.FONT_CN}`;
    ctx.fillText('✕ 忘撕蓝色保护膜：78°C ~ 85°C（触发高温降速甚至掉盘）', 1120, 616);
    K.rrect(ctx, 1120, 634, 704, 22, 11); ctx.fillStyle = '#0F172A'; ctx.fill();
    K.rrect(ctx, 1120, 634, 650, 22, 11); ctx.fillStyle = P.red; ctx.fill();

    // 撕净蓝膜冷静绿条
    ctx.fillStyle = P.mint; ctx.font = `800 21px ${K.FONT_CN}`;
    ctx.fillText('✓ 撕净蓝膜贴合装甲：52°C ~ 58°C（冷静满血读写！）', 1120, 718);
    K.rrect(ctx, 1120, 736, 704, 22, 11); ctx.fillStyle = '#0F172A'; ctx.fill();
    K.rrect(ctx, 1120, 736, 390, 22, 11); ctx.fillStyle = P.emerald; ctx.fill();

    ctx.fillStyle = '#94A3B8'; ctx.font = `600 16px ${K.FONT_CN}`;
    ctx.fillText('提示：若固态自带厚金属散热马甲，可二选一（通常优先用主板自带装甲更美观）。', 1120, 804);
    ctx.restore();
  }

  /* ==================== SCENE 07: EP03 四步复盘 & 下集 EP04 散热器+五点硅脂 3D 预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.8, localT));

    const yaw = -0.24 + Math.sin(t * 0.5) * 0.18;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.4 - 1.15, 2.30, Math.cos(yaw) * 6.4],
      target: [-1.15, 0.08, 0],
      fov: 35,
      floorY: -1.78,
      accent: [0.66, 0.48, 1.0]
    });

    // 右侧：EP04 预告 3D 场景 —— 已装好 CPU + 双通道 RGB 内存 + M.2 固态的主板，
    // CPU 顶盖涂好经典「五点硅脂」，上方悬浮 16 层铝鳍双塔热管散热器待命！
    const mbM = M4.compose(0.45, -0.78, 0.10, 0.24, -0.30 + Math.sin(t * 0.45) * 0.14, 0, 0.96, 0.96, 0.96);
    gl3d.drawMotherboard3D(mbM, { highlight: null, ramA2B2: true });
    gl3d.drawCPU3D(M4.mul(mbM, M4.compose(-0.18, 0.14, -0.48)));
    gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 1, 0.18, -0.50)));
    gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 3, 0.18, -0.50)));
    gl3d.drawM2SSD3D(M4.mul(mbM, M4.compose(-0.22, 0.11, 0.24)));

    // 经典五点硅脂微距小圆点（灰银导热硅脂）
    const pastePts = [[0, 0, 0.055], [-0.14, -0.14, 0.036], [0.14, -0.14, 0.036], [-0.14, 0.14, 0.036], [0.14, 0.14, 0.036]];
    for (const [px, pz, pr] of pastePts) {
      gl3d.cyl(mbM, -0.18 + px, 0.255, -0.48 + pz, pr, 0.025, { color: [0.64, 0.68, 0.74], met: 0.25, rough: 0.35 });
    }

    // 上方悬浮 3D 双塔热管散热器（铜底微露，预告下集撕膜装散热！）
    const coolY = 1.18 + Math.sin(t * 2.3) * 0.12;
    gl3d.drawCooler3D(M4.mul(mbM, M4.compose(-0.18, coolY, -0.48, 0, 0, 0, 0.78, 0.78, 0.78)));

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.violet);
    drawSectionHeader(ctx, 'COMPLETE · EP03', '主板核心三大件全部装毕！准备安装散热器', P.emerald);

    // 左侧：EP03 四步口诀复盘
    ctx.save();
    ctx.globalAlpha = enter;
    drawGlassCard(ctx, 64, 178, 760, 672, { color: P.emerald, r: 16 });
    ctx.fillStyle = P.mint; ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EP03 RECAP · 内存与固态四步要点', 96, 228);

    const recap = [
      ['01 认准 2、4 槽', '离 CPU 由近到远数，双条必插 A2 / B2 双通道'],
      ['02 按出咔哒声', '对准偏心缺口垂直用力按，卡扣回弹不露金手指'],
      ['03 30° 斜插固态', '系统盘进 CPU 直连第一槽，斜插到底压平锁扣'],
      ['04 撕净导热蓝膜', '装甲翻面撕蓝膜留灰垫，防止固态闷热降速掉盘']
    ];
    recap.forEach(([title, desc], i) => {
      const bx = 96, by = 264 + i * 140;
      const bp = K.easeOutCubic(K.inv(0.15 + i * 0.12, 0.65 + i * 0.12, localT));
      ctx.save();
      ctx.globalAlpha = bp;
      K.rrect(ctx, bx, by, 696, 118, 12);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.78)'; ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.32)'; ctx.lineWidth = 1.4; ctx.stroke();
      K.drawCheckBadge(ctx, bx + 38, by + 59, 19, P.emerald, bp);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 25px ${K.FONT_CN}`;
      ctx.fillText(title, bx + 78, by + 48);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 18px ${K.FONT_CN}`;
      ctx.fillText(desc, bx + 78, by + 88);
      ctx.restore();
    });
    ctx.restore();

    // 右上方 EP04 预告卡 + 右下方收藏 CTA
    const np = K.easeOutCubic(K.inv(0.45, 1.25, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 900, 178, 956, 152, { color: P.violet, r: 16 });
    K.rrect(ctx, 928, 200, 212, 34, 17);
    ctx.fillStyle = P.violet; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'center';
    ctx.fillText('NEXT EPISODE · EP04', 1034, 223);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 40px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('散热器安装与五点涂硅脂', 928, 286);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 20px ${K.FONT_CN}`;
    ctx.fillText('底座撕膜铁律 · 风冷吹向与水冷防气阻 · CPU_FAN 接线', 928, 316);

    drawGlassCard(ctx, 900, 764, 956, 78, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 26px ${K.FONT_CN}`; ctx.textAlign = 'center';
    ctx.fillText('★ 收藏《零基础装机必修课》合集 · 一步步带你一次点亮', 1378, 812);
    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'ram_slots': return renderRamSlots(ctx, st);
        case 'ram_install': return renderRamInstall(ctx, st);
        case 'm2_armor': return renderM2Armor(ctx, st);
        case 'm2_install': return renderM2Install(ctx, st);
        case 'thermal_film': return renderThermalFilm(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
