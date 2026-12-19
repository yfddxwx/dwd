/* =========================================================================
   episodes/ep07-gpu-install/scenes.js —— EP07《显卡安装与防烧实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 显卡与防烧总成：
     * drawPciePrepRig3D：第一条钢铁装甲 PCIe ×16 主槽 + 拆 2~3 号挡板 + 掰开金色尾扣
     * drawGpuInsertRig3D：旗舰三风扇独显平行垂直入槽 → 尾扣咔哒自动回弹 → 双粗牙锁固
     * draw12v2x6MacroRig3D：12V-2x6 亮黄防呆色环微距演示（露黄红警烧毁 → 零缝隙插到底 + 35mm 直线区）
     * drawGpuSagBraceRig3D：大显卡右端下垂应力警示 → CNC 伸缩支架顶稳实心外框调至 0.0° 水平
     * drawDualPcieCableRig3D：双 8Pin 严禁「一分二单线过载」vs「两根独立 PCIe 线」对比
     * drawFrontPanelPreview3D：EP08 下集预告主板底部 F_PANEL / USB 3.0 排针 3D 特写
   ========================================================================= */
(function () {
  'use strict';

  const K = window.HW_KIT;
  const P = K.PAL;

  function drawSectionHeader(ctx, tag, title, accent = P.emerald) {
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
    const col = opts.color || P.emerald;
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

  function drawPillTag(ctx, x, y, text, accent, bg = 'rgba(8, 14, 26, 0.90)') {
    ctx.save();
    ctx.font = `800 16px ${K.FONT_CN}`;
    const w = Math.max(150, Math.ceil(ctx.measureText(text).width) + 34);
    const h = 38;
    const rx = Math.max(36, Math.min(1010 - w, x - w / 2));
    const ry = Math.max(158, Math.min(846, y - h / 2));
    K.rrect(ctx, rx, ry, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText(text, rx + w / 2, ry + 25);
    ctx.restore();
  }

  /* ==================== SCENE 01: EP07 片头 · 旗舰三风扇 RTX 独显悬停于装甲 PCIe 槽上方 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.30 + Math.sin(t * 0.42) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 7.2 - 1.35, 2.35, Math.cos(camYaw) * 7.2],
      target: [-1.05, 0.05, 0],
      fov: 35,
      floorY: -1.65,
      accent: [0.10, 0.94, 0.62]
    });

    // 右侧英雄：旗舰三风扇 RTX 独显动态悬停在钢铁装甲 PCIe ×16 槽上方！
    const rigM = M4.compose(0.75, -0.45, 0, 0.10, -0.34 + Math.sin(t * 0.40) * 0.12, 0, 0.92, 0.92, 0.92);
    gl3d.drawGpuInsertRig3D(rigM, {
      seatP: 0.25 + 0.12 * Math.sin(t * 1.8),
      screwP: 0
    });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.68)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.mint;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP07 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('显卡安装', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#34D399');
    titleGrad.addColorStop(0.55, '#38BDF8');
    titleGrad.addColorStop(1, '#FBBF24');
    ctx.fillStyle = titleGrad;
    ctx.fillText('防烧防弯实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 650, 72, { color: P.emerald, r: 12 });
    ctx.fillStyle = P.emerald; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('拆挡板掰扣 · 咔哒锁槽 · 12V-2x6 防烧 · 支架调平', 102, 504);

    const steps = [
      { n: '01', t: '拆板掰扣', col: P.cyanBright },
      { n: '02', t: '平行入槽', col: P.emerald },
      { n: '03', t: '零缝防烧', col: P.coral },
      { n: '04', t: '支架防弯', col: P.amber }
    ];
    steps.forEach((s, i) => {
      const sp = K.easeOutCubic(K.inv(0.75 + i * 0.16, 1.3 + i * 0.16, localT));
      ctx.save();
      ctx.globalAlpha = sp;
      const bx = 76 + i * 164, by = 568 + (1 - sp) * 18;
      drawGlassCard(ctx, bx, by, 152, 86, { color: s.col, r: 12 });
      ctx.fillStyle = s.col; ctx.font = `800 16px ${K.FONT_MONO}`;
      ctx.fillText(s.n, bx + 16, by + 30);
      ctx.fillStyle = '#F1F5F9'; ctx.font = `800 20px ${K.FONT_CN}`;
      ctx.fillText(s.t, bx + 16, by + 63);
      ctx.restore();
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px ${K.FONT_MONO}`;
    ctx.fillText('PCIe x16 ARMOR SLOT  ·  12V-2x6 ZERO-GAP  ·  ANTI-SAG BRACE  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 上卡前准备 · 认准第一条装甲主槽 + 拆挡板 + 掰尾扣 ==================== */
  function renderSlotPrep(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const coverRemoveP = K.easeInOutCubic(K.inv(c1 - 0.5, c1 + 2.8, localT));
    const latchOpenP = K.easeOutCubic(K.inv(c1 + 2.4, c1 + 4.8, localT));

    gl3d.beginFrame({
      t,
      eye: [1.14, 2.45, 6.85],
      target: [1.14, 0.08, 0],
      fov: 35,
      floorY: -1.52,
      accent: [0.12, 0.86, 1.0]
    });

    const prepM = M4.compose(-0.28, -0.02, 0.05, 0.24, 0.28 + Math.sin(t * 0.36) * 0.08, 0, 0.90, 0.90, 0.90);
    const pts = gl3d.drawPciePrepRig3D(prepM, { coverRemoveP, latchOpenP });
    const sCov = gl3d.project3D(pts.coverPt);
    const sSlot = gl3d.project3D(pts.slotPt);
    const sLat = gl3d.project3D(pts.latchPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 01 · SLOT PREP', '上卡前三查：认准最上方装甲主槽 · 拆挡板 · 掰尾扣', P.cyanBright);

    if (sCov.visible) {
      drawPillTag(ctx, sCov.x + 24, sCov.y - 68, coverRemoveP > 0.7 ? '✓ 已拆 2、3 号 PCIe 挡板' : '① 拆下对应 2~3 条挡板', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    }
    if (sSlot.visible) {
      drawPillTag(ctx, sSlot.x, sSlot.y + 72, '★ 首选第 1 条 CPU 直连钢铁装甲槽', P.emerald, 'rgba(6, 78, 59, 0.92)');
    }
    if (sLat.visible) {
      drawPillTag(ctx, sLat.x - 10, sLat.y - 44, latchOpenP > 0.7 ? '✓ 尾扣已完全掰开！' : '② 务必向外掰开锁止尾扣', P.amber, 'rgba(120, 53, 15, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'TOP SLOT · 必须插最上方第一条',
        title: '认准最靠近 CPU 的钢铁装甲 PCIe ×16 主槽',
        l1: '只有第一条主槽直接连通 CPU 提供完整 PCIe 5.0/4.0 ×16 通道，',
        l2: '插在下方南桥副槽会导致带宽腰斩甚至性能暴跌！插前先拆金手指胶套！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'COVERS & LATCH · 两个高频漏做动作',
        title: '先拆对应 2~3 条挡板，再把右端尾扣掰开',
        l1: '先拿显卡在机箱后壁比划一下，旋下螺丝拆掉对齐主槽的 2~3 条挡板；',
        l2: '再用指尖轻推主槽右侧锁止尾扣向外掰开，听到卡位停住即可准备上卡！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * p;
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.35 });
      ctx.fillStyle = c.col; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 40);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 174);
      ctx.restore();
    });
  }

  /* ==================== SCENE 03: 平行垂直入槽 → 尾扣咔哒自动回弹 → 双粗牙锁固 ==================== */
  function renderGpuInsert(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.0;

    const seatP = K.easeInOutCubic(K.inv(1.4, c1 + 1.2, localT));
    const screwP = K.easeInOutCubic(K.inv(c1 + 2.4, c1 + 6.8, localT));
    const locked = seatP > 0.90;

    gl3d.beginFrame({
      t,
      eye: [1.18, 1.85, 6.75],
      target: [1.18, 0.28, 0],
      fov: 35,
      floorY: -1.42,
      accent: locked ? [0.10, 0.95, 0.62] : [0.14, 0.84, 1.0]
    });

    const insM = M4.compose(-0.56, -0.14, 0, 0.10, 0.26 + Math.sin(t * 0.35) * 0.08, 0, 0.92, 0.92, 0.92);
    const pts = gl3d.drawGpuInsertRig3D(insM, { seatP, screwP });
    const sLat = gl3d.project3D(pts.latchPt);
    const sSc = gl3d.project3D(pts.screwPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 02 · CLICK & LOCK', '双手水平垂直压入 → 听见尾扣咔哒回弹 → 锁紧双粗牙螺丝', P.emerald);

    // 左上角实时锁定状态徽章
    drawGlassCard(ctx, 56, 162, 342, 86, { color: locked ? P.emerald : P.cyanBright, r: 12 });
    ctx.fillStyle = locked ? P.mint : P.cyanBright;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('PCIe ×16 RETENTION', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 26px ${K.FONT_MONO}`;
    ctx.fillText(locked ? 'LATCH LOCKED · 咔哒 ✓' : 'ALIGNING LEVEL...', 78, 228);

    if (sLat.visible) {
      drawPillTag(ctx, sLat.x + 12, sLat.y + 52, locked ? '✓ 尾扣自动弹回扣死！' : '尾扣待自动回弹锁止', locked ? P.emerald : P.amber, locked ? 'rgba(6, 78, 59, 0.92)' : 'rgba(120, 53, 15, 0.92)');
    }
    if (screwP > 0.15 && sSc.visible) {
      drawPillTag(ctx, sSc.x + 42, sSc.y - 52, '✓ 2 颗 6-32 粗牙螺丝锁紧挡板', P.emerald, 'rgba(6, 78, 59, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'LEVEL ENTRY · 水平垂直轻压',
        title: '双手指平托显卡，挡片舌头顺缝滑下垂直按压',
        l1: '先让显卡左侧不锈钢挡片下端滑进主板与机箱之间的窄缝，',
        l2: '再让金手指与 PCIe 插槽完全平行，两手均匀用力垂直压到底！'
      },
      {
        start: c1, col: P.emerald, tag: 'MOUNT SCREWS · 立刻锁螺丝承重',
        title: '确认尾扣自动咔哒回弹，马上拧紧 2 颗粗牙螺丝',
        l1: '插到底时右端尾扣会自动“咔哒”弹回扣紧显卡尾部小勾；',
        l2: '趁另一只手托着显卡，立刻锁紧左侧 2 颗 6-32 粗牙螺丝分担重量！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * p;
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.35 });
      ctx.fillStyle = c.col; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 40);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 174);
      ctx.restore();
    });
  }

  /* ==================== SCENE 04: 全集最重要！12V-2x6 零缝隙插到底 + 35mm 留直防烧毁 ==================== */
  function render12vBurn(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.5;

    // 第一段保持露黄虚接危险态（seatP=0.22），第二段开始平滑用力推到底（seatP=1.0）并亮起 35mm 直线标尺！
    const pushP = K.easeInOutCubic(K.inv(c1 + 0.6, c1 + 4.2, localT));
    const seatP = 0.22 + pushP * 0.78;
    const isSafe = seatP > 0.94;
    const showStraightZone = localT > c1 + 4.0;

    gl3d.beginFrame({
      t,
      eye: [1.15, 1.35, 6.25],
      target: [1.15, 0.05, 0.25],
      fov: 35,
      floorY: -1.65,
      accent: isSafe ? [0.10, 0.95, 0.62] : [1.0, 0.18, 0.26]
    });

    const macroM = M4.compose(-0.56, 0.10, -0.08, 0.14, 0.56 + Math.sin(t * 0.40) * 0.08, 0, 0.95, 0.95, 0.95);
    const pts = gl3d.draw12v2x6MacroRig3D(macroM, { seatP, showStraightZone });
    const sGap = gl3d.project3D(pts.gapPt);
    const sStr = gl3d.project3D(pts.straightPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, isSafe ? P.emerald : P.coral);
    drawSectionHeader(ctx, 'CRITICAL · ANTI-MELT', '全集最重要！12V-2x6 零缝隙插到底 + 根部留直 ≥35mm 防烧', isSafe ? P.emerald : P.coral);

    // 左上角动态防烧状态看板
    drawGlassCard(ctx, 56, 162, 372, 86, { color: isSafe ? P.emerald : P.coral, r: 12 });
    ctx.fillStyle = isSafe ? P.mint : P.coral;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('12V-2x6 CONNECTOR AUDIT', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 25px ${K.FONT_MONO}`;
    ctx.fillText(isSafe ? 'ZERO GAP · 安全锁紧 ✓' : '⚠ GAP ALERT · 露黄高危!', 78, 228);

    if (sGap.visible) {
      drawPillTag(
        ctx, sGap.x - 20, sGap.y - 52,
        isSafe ? '✓ 零缝隙 · 黄色色环完全埋没' : '⚠ 露黄虚接！大电流高温烧融风险',
        isSafe ? P.emerald : P.coral,
        isSafe ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)'
      );
    }
    if (showStraightZone && sStr.visible) {
      drawPillTag(ctx, sStr.x + 24, sStr.y + 76, '← 根部预留 ≥35mm 笔直段再拐弯', P.cyanBright, 'rgba(8, 32, 54, 0.94)');
    }

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'NO GAP · 绝不允许留出 1mm 缝隙',
        title: '看见黄色防呆色环或缝隙 = 极高烧毁风险！',
        l1: '600W 高功耗下哪怕 1~2mm 虚接，都会导致金属针脚接触电阻骤增、',
        l2: '局部飙升至 100℃ 以上融化外壳！插完务必正反手电检查零缝隙！'
      },
      {
        start: c1, col: P.emerald, tag: '35MM STRAIGHT · 严禁被侧板硬折直角',
        title: '插到底卡扣归位，根部留直 ≥35mm 再平缓弯曲',
        l1: '一只手抵住显卡背面防压弯，另一只手垂直推到彻底零露黄且卡扣锁死；',
        l2: '盖玻璃侧板前留出至少 35mm 直线缓冲再温柔弯曲，杜绝侧向拉脱端子！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * p;
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.35 });
      ctx.fillStyle = c.col; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 40);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 174);
      ctx.restore();
    });
  }

  /* ==================== SCENE 05: 大显卡防下垂 CNC 伸缩支架 3D 调平 ==================== */
  function renderGpuSagBrace(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.0;

    // 第一段展示无支架时显卡右端明显下垂 (-6.3°)，第二段升起 CNC 伸缩千斤顶精准调平至 0.0°！
    const braceP = K.easeInOutCubic(K.inv(c1 + 0.4, c1 + 4.4, localT));
    const isLevel = braceP > 0.90;
    const tiltDeg = ((1 - braceP) * -6.3).toFixed(1);

    gl3d.beginFrame({
      t,
      eye: [1.12, 0.48, 6.85],
      target: [1.12, -0.10, 0],
      fov: 35,
      floorY: -1.42,
      accent: isLevel ? [0.10, 0.95, 0.62] : [1.0, 0.24, 0.32]
    });

    const sagM = M4.compose(-0.56, -0.05, 0, 0.04, 0.14 + Math.sin(t * 0.35) * 0.06, 0, 0.96, 0.96, 0.96);
    const pts = gl3d.drawGpuSagBraceRig3D(sagM, { braceP });
    const sStr = gl3d.project3D(pts.stressPt);
    const sBrc = gl3d.project3D(pts.bracePt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, isLevel ? P.emerald : P.amber);
    drawSectionHeader(ctx, 'STEP 03 · ANTI-SAG BRACE', '重型三风扇显卡必装防下垂支架 · 顶住外框调至水平', isLevel ? P.emerald : P.amber);

    // 左上角实时倾角仪看板
    drawGlassCard(ctx, 56, 162, 326, 86, { color: isLevel ? P.emerald : P.coral, r: 12 });
    ctx.fillStyle = isLevel ? P.mint : P.coral;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('PCB LEVEL MONITOR', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 28px ${K.FONT_MONO}`;
    ctx.fillText(isLevel ? '0.0°  LEVEL ✓' : `${tiltDeg}°  SAG RISK`, 78, 228);

    if (!isLevel && sStr.visible) {
      drawPillTag(ctx, sStr.x + 28, sStr.y - 44, '⚠ PCB 与插槽长期受弯撕裂焊点', P.coral, 'rgba(127, 29, 29, 0.92)');
    }
    if (braceP > 0.25 && sBrc.visible) {
      drawPillTag(ctx, sBrc.x - 16, sBrc.y + 42, '✓ 仅顶右下角实心外框（避开扇叶！）', P.emerald, 'rgba(6, 78, 59, 0.94)');
    }

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'GPU SAG · 两公斤悬臂梁隐患',
        title: '旗舰三风扇大卡长期悬空下垂，极易核心脱焊',
        l1: '三风扇显卡长度常超 32cm、重量可达 2kg，单靠插槽和左螺丝悬吊，',
        l2: '日积月累会让显卡 PCB 弯成弓形，导致虚焊花屏、黑屏甚至板卡报废！'
      },
      {
        start: c1, col: P.emerald, tag: 'PLACEMENT · 支架顶哪才安全？',
        title: '磁吸顶在电源仓上，精准托住最右下角实心外框',
        l1: '把显卡盒里送的伸缩支架稳放于电源仓顶，旋升到刚好水平（别顶过头向上翘）；',
        l2: '手转一下三把显卡风扇确认支架硅胶垫完全避开扇叶，开机零异响！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * p;
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.35 });
      ctx.fillStyle = c.col; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 40);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 174);
      ctx.restore();
    });
  }

  /* ==================== SCENE 06: 传统双 8Pin 供电避坑（严禁一分二单线 vs 两根独立线） ==================== */
  function renderGpuChecklist(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.0;

    gl3d.beginFrame({
      t,
      eye: [1.06, 0.26, 7.15],
      target: [1.06, -0.18, 0],
      fov: 35,
      floorY: -1.85,
      accent: [0.10, 0.94, 0.62]
    });

    const dualM = M4.compose(-0.46, 0.14, 0, 0.08, Math.sin(t * 0.45) * 0.14, 0, 0.94, 0.94, 0.94);
    const pts = gl3d.drawDualPcieCableRig3D(dualM);
    const sBad = gl3d.project3D(pts.badPt);
    const sGood = gl3d.project3D(pts.goodPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'BONUS · DUAL 8-PIN RULE', '双 8Pin 显卡特别避坑：绝不用一分二单线 + 拆卡先按尾扣', P.amber);

    if (sBad.visible) drawPillTag(ctx, sBad.x, sBad.y + 18, '✗ 单根一分二辫子线：过载发烫黑屏', P.coral, 'rgba(127, 29, 29, 0.92)');
    if (sGood.visible) drawPillTag(ctx, sGood.x, sGood.y + 18, '✓ 电源双口拉出两根独立 PCIe 线', P.emerald, 'rgba(6, 78, 59, 0.92)');

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'NO DAISY-CHAIN · 拒绝一拖二偷懒',
        title: '双/三 8Pin 显卡严禁单根一分二辫子线硬带',
        l1: '单根 PCIe 8Pin 线标准额定承载约 150W，一拖二强带 300W+ 显卡，',
        l2: '高画质满载瞬间极易压降黑屏、驱动崩溃甚至导致电源端烧焦发烫！'
      },
      {
        start: c1, col: P.emerald, tag: 'INDEPENDENT & UNLOCK · 独立双线 + 拆卡防扯',
        title: '一接口一根独立线分摊电流 · 拆卡必先按尾扣',
        l1: '从电源 2 个独立 PCIe 口各引出 1 根 6+2Pin 分别插满，稳如泰山；',
        l2: '日后升级拆卡务必先卸左螺丝、再用筷子/手指压开槽尾扣再轻拔！'
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 248 + i * 268, w = 770, h = 232;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * p;
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: c.col, active: p > 0.35 });
      ctx.fillStyle = c.col; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(c.tag, x + 26, y + 40);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 138);
      ctx.fillText(c.l2, x + 26, y + 174);
      ctx.restore();
    });
  }

  /* ==================== SCENE 07: 四步复盘 & 下集 EP08 机箱跳线与理线 3D 预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.9, localT));

    gl3d.beginFrame({
      t,
      eye: [-0.95, 2.35, 7.1],
      target: [-0.95, 0.04, 0],
      fov: 35,
      floorY: -1.45,
      accent: [0.14, 0.84, 1.0]
    });

    // 右侧 EP08 预告 3D 英雄：主板底边 F_PANEL / USB 3.0 / HD_AUDIO 防呆排针矩阵旋转特写！
    const fpM = M4.compose(0.45, 0.10 + Math.sin(t * 1.4) * 0.06, 0.10, 0.32, -0.32 + Math.sin(t * 0.5) * 0.14, 0, 0.88, 0.88, 0.88);
    gl3d.drawFrontPanelPreview3D(fpM);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);

    ctx.save();
    ctx.globalAlpha = enter;
    drawSectionHeader(ctx, 'EP07 SUMMARY · NEXT', '显卡安全稳固上机 · 四步防烧防弯快速复盘', P.emerald);

    const recap = [
      '插最上方带钢铁装甲的第一条 PCIe ×16 主槽，拆对应挡板并掰开尾扣',
      '双手水平垂直下压听见「咔哒」锁死，立刻锁紧左侧 2 颗粗牙螺丝',
      '12V-2x6 垂直插到彻底零缝隙零露黄，根部预留 ≥35mm 笔直段防折弯',
      '大卡加装支架仅顶右下角实心外框；双 8Pin 显卡务必拉两根独立线'
    ];
    recap.forEach((line, i) => {
      const p = K.easeOutCubic(K.inv(0.2 + i * 0.18, 0.75 + i * 0.18, localT));
      const y = 186 + i * 90;
      ctx.save();
      ctx.globalAlpha = p;
      drawGlassCard(ctx, 72, y, 818, 72, { color: P.emerald, r: 12 });
      K.drawCheckBadge(ctx, 112, y + 36, 17, P.emerald, p);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 21px ${K.FONT_CN}`; ctx.textAlign = 'left';
      ctx.fillText(line, 146, y + 44);
      ctx.restore();
    });

    const np = K.easeOutCubic(K.inv(1.4, 2.2, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 72, 578, 818, 224, { color: P.cyanBright, r: 16 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(72, 578, 7, 224);
    ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('NEXT EPISODE · 下一集预告', 102, 620);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 34px ${K.FONT_CN}`;
    ctx.fillText('EP08 · 机箱跳线与背线理线实战', 102, 672);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 21px ${K.FONT_CN}`;
    ctx.fillText('F_PANEL 图解 · USB 3.0 防弯针 · HD_AUDIO 防呆空针 · 背部三通道', 102, 722);
    ctx.fillStyle = P.gold; ctx.font = `800 20px ${K.FONT_CN}`;
    ctx.fillText('★ 点赞 + 收藏本合集，下集攻克装机最让人头疼的机箱细碎跳线！', 102, 770);
    ctx.restore();

    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'slot_prep': return renderSlotPrep(ctx, st);
        case 'gpu_insert': return renderGpuInsert(ctx, st);
        case 'pwr_12v_burn': return render12vBurn(ctx, st);
        case 'gpu_sag_brace': return renderGpuSagBrace(ctx, st);
        case 'gpu_checklist': return renderGpuChecklist(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
