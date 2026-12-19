/* =========================================================================
   episodes/ep06-psu-cables/scenes.js —— EP06《全模组电源与模组线实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 电源与模组线总成：
     * drawModularPsuRig3D：全模组 ATX 3.1 电源（旋转风扇 + 清晰分区背板 + 3 根核心线预插动画）
     * drawCrossBrandWarn3D：异品牌模组线电源端 +12V/GND 错位短路红爆 3D 演示
     * drawModularPlugDuo3D：CPU 4+4Pin vs PCIe 6+2Pin 动态拆分防呆微距对比（含 12V-2x6 预览）
     * drawPsuShroudMount3D：下置电源仓支脚防尘网 + 风扇朝下独立风道 + 尾部 4 颗粗牙六角螺丝
     * drawCaseCableRoute3D：机箱背线三通道 3D 透视预穿（CPU 8P 左上 / 24P 中右 / 显卡底孔待命）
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

  function drawStudioVignette(ctx, W, H, accent = P.amber) {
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

  /* ==================== SCENE 01: EP06 片头 · 全模组 850W ATX 3.1 电源悬浮展示 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.32 + Math.sin(t * 0.42) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.8 - 1.35, 2.55, Math.cos(camYaw) * 6.8],
      target: [-1.05, -0.05, 0],
      fov: 35,
      floorY: -1.65,
      accent: [1.0, 0.68, 0.12]
    });

    // 右侧英雄主体：高精 3D 全模组电源（顶部 120mm 风扇旋转 + 正面全模组发光接口与 3 根供电主线插好悬垂！）
    const psuM = M4.compose(0.72, 0.12 + Math.sin(t * 1.4) * 0.06, 0, 0.16, -0.42 + Math.sin(t * 0.45) * 0.14, 0, 1.08, 1.08, 1.08);
    gl3d.drawModularPsuRig3D(psuM, {
      fanDown: false,
      showPlugs: true,
      plug24P: K.easeOutCubic(K.inv(0.6, 2.0, localT)),
      plugCpuP: K.easeOutCubic(K.inv(1.3, 2.7, localT)),
      plugGpuP: K.easeOutCubic(K.inv(2.0, 3.4, localT))
    });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.amber);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.68)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.gold;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP06 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('电源与模组线', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#FBBF24');
    titleGrad.addColorStop(0.55, '#38BDF8');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('防混插走线实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 646, 72, { color: P.amber, r: 12 });
    ctx.fillStyle = P.amber; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('原装线铁律 · 4+4 vs 6+2 · 机箱外预插 · 背线预穿', 102, 504);

    const steps = [
      { n: '01', t: '严禁混线', col: P.coral },
      { n: '02', t: '分清 8Pin', col: P.amber },
      { n: '03', t: '外插朝下', col: P.cyanBright },
      { n: '04', t: '背线预穿', col: P.emerald }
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
    ctx.fillText('ATX 3.1 MODULAR PSU  ·  EPS 4+4 VS PCIe 6+2  ·  CABLE ROUTING  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 致命红线 · 全模组线严禁跨品牌混用（3D 线序冲突短路） ==================== */
  function renderOemCableRule(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 随第二段解说推进：两头靠近碰撞，触发 +12V vs GND 短路红爆警报！
    const collideP = K.easeInOutCubic(K.inv(c1 - 1.2, c1 + 2.8, localT));
    const isShort = collideP > 0.72;

    gl3d.beginFrame({
      t,
      eye: [1.02, 1.15, 6.1],
      target: [1.02, -0.04, 0],
      fov: 35,
      floorY: -1.65,
      accent: isShort ? [1.0, 0.16, 0.26] : [1.0, 0.45, 0.25]
    });

    const warnM = M4.compose(-0.56, 0.12, 0.0, 0.10, Math.sin(t * 0.55) * 0.14, 0, 0.96, 0.96, 0.96);
    const pts = gl3d.drawCrossBrandWarn3D(warnM, { collideP });
    const sA = gl3d.project3D(pts.brandAPt);
    const sB = gl3d.project3D(pts.brandBPt);
    const sWarn = gl3d.project3D(pts.shortPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.coral);
    drawSectionHeader(ctx, 'FATAL RULE · OEM CABLES', '致命铁律：全模组供电线严禁跨品牌 / 跨系列混用！', P.coral);

    if (sA.visible) drawPillTag(ctx, sA.x, sA.y + 26, '品牌 A 电源背板（上 +12V / 下 GND）', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    if (sB.visible) drawPillTag(ctx, sB.x, sB.y + 82, '异牌 B 模组线（线序完全反转！）', P.coral, 'rgba(69, 10, 10, 0.92)');
    if (sWarn.visible) {
      drawPillTag(
        ctx, sWarn.x, sWarn.y - 26,
        isShort ? '⚠ +12V 直连地线！通电瞬间短路烧毁' : '⚡ 电源端针脚定义无行业统一标准',
        P.coral, 'rgba(127, 29, 29, 0.94)'
      );
    }

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'NO MIXING · 装机第一铁律',
        title: '只允许插本台电源盒内自带的原装模组线',
        l1: '升级换新电源时，哪怕旧线还理得整整齐齐留在机箱里，',
        l2: '也必须连根全拆换新！哪怕同品牌不同型号也绝不能赌运气混插！'
      },
      {
        start: c1, col: P.amber, tag: 'PINOUT · 为什么一插就烧？',
        title: '硬件端统一标准，但电源端针脚各家完全不同',
        l1: '插主板/显卡的一侧受 ATX 规范严格统一；但插进电源背板的一侧',
        l2: '每家代工厂定义各异，混线会把 +12V 错送到负极，开机瞬间烧板烧盘！'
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

  /* ==================== SCENE 03: 防呆微距大对比 · CPU 4+4Pin vs PCIe 6+2Pin ==================== */
  function renderPlugCompare(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;

    // 动态展示从 8Pin 合体 → 拆分成「4+4」与「6+2」的清晰物理结构！
    const splitWave = 0.55 + 0.45 * Math.sin(Math.max(0, localT - 1.0) * 1.35);
    const splitP = K.easeOutCubic(K.inv(0.5, 2.2, localT)) * splitWave;
    const show12v = localT > c1 + 4.0;

    gl3d.beginFrame({
      t,
      eye: [0.98, 0.34, 7.75],
      target: [0.98, -0.14, 0],
      fov: 35,
      floorY: -1.95,
      accent: [1.0, 0.68, 0.14]
    });

    const duoM = M4.compose(-0.34, 0.22, 0.0, 0, 0, 0, 0.78, 0.78, 0.78);
    const pts = gl3d.drawModularPlugDuo3D(duoM, { splitP, show12v });
    const sCpu = gl3d.project3D(pts.cpuPt);
    const sGpu = gl3d.project3D(pts.gpuPt);
    const s12v = gl3d.project3D(pts.v12Pt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'STEP 01 · PINOUT CHECK', '1 秒分清两根 8Pin：CPU 4+4Pin vs 显卡 PCIe 6+2Pin', P.amber);

    if (sCpu.visible) drawPillTag(ctx, sCpu.x, sCpu.y + 30, '⚡ CPU 供电：4 + 4 对半拆', P.amber, 'rgba(120, 53, 15, 0.92)');
    if (sGpu.visible) drawPillTag(ctx, sGpu.x, sGpu.y + 30, '✓ 显卡 PCIe：6 + 2 不对称拆', P.emerald, 'rgba(6, 78, 59, 0.92)');
    if (show12v && s12v.visible) {
      drawPillTag(ctx, s12v.x, s12v.y + 34, 'ATX 3.1 原生 12V-2x6 (12+4Pin) 显卡单线', P.cyanBright, 'rgba(8, 47, 73, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'CPU / EPS · 插主板左上角',
        title: '对半拆成 4+4Pin · 外壳刻字 CPU',
        l1: '两半各 4 针完全对称，防呆方口/D 口拓扑与显卡线完全相反，',
        l2: '插在主板最左上角 CPU_PWR 插座，老主板 4Pin 接口则只插其中一半！'
      },
      {
        start: c1, col: P.emerald, tag: 'PCIe / VGA · 插独立显卡',
        title: '拆成 6+2Pin 或 12V-2x6 原生单线',
        l1: '传统显卡线是 6 针主头 + 2 针侧挂小副头，外壳印有 PCIe / VGA；',
        l2: 'RTX 40/50 系显卡优先直接用电源自带 12V-2x6 原生单线，绝不硬插混用！'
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

  /* ==================== SCENE 04: 机箱外桌面预插必需模组线 ==================== */
  function renderPreplugPsu(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 3 根核心模组线依次在宽敞桌面上直插锁入电源背板！
    const p24 = K.easeOutCubic(K.inv(c1 - 1.5, c1 + 1.0, localT));
    const pCpu = K.easeOutCubic(K.inv(c1 + 0.8, c1 + 3.2, localT));
    const pGpu = K.easeOutCubic(K.inv(c1 + 3.0, c1 + 5.4, localT));
    const doneCnt = (p24 > 0.9 ? 1 : 0) + (pCpu > 0.9 ? 1 : 0) + (pGpu > 0.9 ? 1 : 0);

    gl3d.beginFrame({
      t,
      eye: [1.05, 1.32, 6.2],
      target: [1.05, -0.08, 0.2],
      fov: 35,
      floorY: -1.65,
      accent: [0.12, 0.86, 1.0]
    });

    const rigM = M4.compose(-0.62, 0.10, -0.15, 0.14, 0.24 + Math.sin(t * 0.4) * 0.08, 0, 1.02, 1.02, 1.02);
    const pts = gl3d.drawModularPsuRig3D(rigM, {
      fanDown: false,
      showPlugs: true,
      plug24P: p24,
      plugCpuP: pCpu,
      plugGpuP: pGpu
    });
    const sMb = gl3d.project3D(pts.mbPt);
    const sGpu = gl3d.project3D(pts.gpuPt);
    const sSata = gl3d.project3D(pts.sataPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 02 · BENCH PRE-PLUG', '老手秘诀：先在机箱外插齐 3 根必需线，再装入电源仓', P.cyanBright);

    // 左上角实时预插计数器徽章
    drawGlassCard(ctx, 56, 162, 316, 86, { color: doneCnt === 3 ? P.emerald : P.cyanBright, r: 12 });
    ctx.fillStyle = doneCnt === 3 ? P.mint : P.cyanBright;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('OUTSIDE CASE · 桌面预插', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 28px ${K.FONT_MONO}`;
    ctx.fillText(doneCnt === 3 ? 'CABLES  3 / 3  ✓' : `CABLES  ${doneCnt} / 3`, 78, 228);

    if (sMb.visible) drawPillTag(ctx, sMb.x - 56, sMb.y - 44, '① 24Pin (18+10P)', P.cyanBright, 'rgba(8, 32, 54, 0.90)');
    if (sGpu.visible) drawPillTag(ctx, sGpu.x + 48, sGpu.y - 44, '② CPU + ③ 显卡线', P.emerald, 'rgba(6, 78, 59, 0.90)');
    if (sSata.visible && localT > c1 + 4.2) {
      drawPillTag(ctx, sSata.x, sSata.y + 84, '未用 SATA 口留空不插，背舱超清爽！', '#94A3B8', 'rgba(15, 23, 42, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'WHY OUTSIDE · 省下 20 分钟',
        title: '千万别先把电源锁进机箱再伸手盲插模组线',
        l1: '电源仓空间极其狭小且背对光线，先装电源再盲插既看不清丝印，',
        l2: '又容易没按到底留出虚接隐患！在桌上插齐后再整体推入最轻松！'
      },
      {
        start: c1, col: P.emerald, tag: 'MINIMAL · 按需插线不留废线',
        title: '全 M.2 主机通常只需插 3~4 根核心供电线',
        l1: '按电源背板丝印插紧「24Pin 主板线」「CPU 8Pin」「显卡供电线」，',
        l2: '每根都要按到卡扣咔哒完全归位；无 SATA 硬盘就别多插 SATA 废线！'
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

  /* ==================== SCENE 05: 电源入仓 · 风扇朝下独立进风 + 尾部 4 颗粗牙螺丝 ==================== */
  function renderFanOrient(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const insertP = K.easeOutCubic(K.inv(0.6, 4.2, localT));
    const screwP = K.easeInOutCubic(K.inv(c1 + 3.2, c1 + 8.5, localT));
    const showAirflow = localT > 3.8;

    gl3d.beginFrame({
      t,
      eye: [1.18, 0.88, 6.95],
      target: [1.18, 0.06, 0],
      fov: 35,
      floorY: -1.48,
      accent: [0.10, 0.88, 1.0]
    });

    const bayM = M4.compose(-0.46, -0.04, 0, 0.04, 0.34 + Math.sin(t * 0.35) * 0.08, 0, 0.95, 0.95, 0.95);
    const pts = gl3d.drawPsuShroudMount3D(bayM, {
      insertP,
      screwP,
      showAirflow
    });
    const sIn = gl3d.project3D(pts.intakePt);
    const sOut = gl3d.project3D(pts.exhaustPt);
    const sSc = gl3d.project3D(pts.screwPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 03 · FAN ORIENTATION', '电源风扇朝下吸冷风形成独立风道 · 尾部 4 颗粗牙锁紧', P.cyanBright);

    if (showAirflow && sIn.visible) {
      drawPillTag(ctx, sIn.x + 28, sIn.y + 42, '↑ 底部防尘网吸入机箱外冷风', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    }
    if (showAirflow && sOut.visible) {
      drawPillTag(ctx, sOut.x + 56, sOut.y + 52, '← 热量尾部直排不入主舱', P.coral, 'rgba(69, 10, 10, 0.90)');
    }
    if (screwP > 0.2 && sSc.visible) {
      drawPillTag(ctx, sSc.x + 24, sSc.y - 92, '✓ 4 颗 6-32 粗牙六角螺丝', P.emerald, 'rgba(6, 78, 59, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'FAN DOWN · 95% 机箱标准装法',
        title: '底部带防尘网与高支脚 → 风扇一律朝下',
        l1: '电源从机箱下方独自吸入低温空气，穿过内部散热片直接由尾部排出，',
        l2: '与上方显卡/CPU 热风彻底隔离！仅当主机直接放在长毛地毯才考虑朝上。'
      },
      {
        start: c1, col: P.emerald, tag: 'MOUNTING · 记住 EP05 粗牙螺丝',
        title: '贴齐机箱后框 → 拧紧 4 颗粗牙六角螺丝',
        l1: '把插好线的电源推靠到机箱尾部边框，对齐 4 个标准螺孔，',
        l2: '拿出 EP05 分好的 4 颗「6-32 粗牙六角螺丝」对角拧紧，稳固无共振！'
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

  /* ==================== SCENE 06: 黄金背线三通道预穿（CPU 8P → 24P → 显卡线待命） ==================== */
  function renderBackRouting(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.0;

    // 3 根核心供电线按装机黄金顺序依次亮起穿孔到位！
    const cpuP = K.easeOutCubic(K.inv(0.8, 3.6, localT));
    const atxP = K.easeOutCubic(K.inv(c1 - 0.5, c1 + 2.2, localT));
    const gpuP = K.easeOutCubic(K.inv(c1 + 3.0, c1 + 5.8, localT));

    gl3d.beginFrame({
      t,
      eye: [1.30, 0.92, 8.25],
      target: [1.30, 0.02, 0],
      fov: 35,
      floorY: -2.02,
      accent: [0.10, 0.94, 0.62]
    });

    const caseM = M4.compose(-0.62, -0.02, 0, 0.05, -0.34 + Math.sin(t * 0.38) * 0.08, 0, 0.88, 0.88, 0.88);
    const pts = gl3d.drawCaseCableRoute3D(caseM, { cpuP, atxP, gpuP });
    const sCpu = gl3d.project3D(pts.cpuHdr);
    const sAtx = gl3d.project3D(pts.atxHdr);
    const sGpu = gl3d.project3D(pts.gpuWait);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 04 · BACK ROUTING', '装显卡前的黄金顺序：背线三通道预穿 + 关键接口先锁死', P.emerald);

    if (cpuP > 0.35 && sCpu.visible) {
      drawPillTag(ctx, sCpu.x + 28, sCpu.y - 44, '① CPU 4+4Pin 先穿左上角插紧！', P.amber, 'rgba(120, 53, 15, 0.92)');
    }
    if (atxP > 0.35 && sAtx.visible) {
      drawPillTag(ctx, sAtx.x + 92, sAtx.y, '② 24Pin 穿右侧孔卡死', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    }
    if (gpuP > 0.35 && sGpu.visible) {
      drawPillTag(ctx, sGpu.x + 84, sGpu.y + 42, '③ 显卡线从底孔穿出待命', P.emerald, 'rgba(6, 78, 59, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'PRIORITY 01 · 最窄角落先插',
        title: '① 先穿 CPU 4+4Pin 到左上角插到底',
        l1: '主板左上角空间最局促，务必在装顶置风扇或水冷排前先插紧 CPU 8Pin，',
        l2: '确认防呆卡扣朝向主板锁耳并听见清脆锁止声，后期几乎不用再返工！'
      },
      {
        start: c1, col: P.emerald, tag: 'PRIORITY 02 & 03 · 顺手到位',
        title: '② 24Pin 穿右孔卡紧 → ③ 显卡线底孔待命',
        l1: '粗壮的 24Pin ATX 线需垂直按到底并核对两侧无翘起缝隙；',
        l2: '显卡线提前从电源仓顶过线孔穿到 PCIe 槽下方待命，下集装显卡秒接！'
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

  /* ==================== SCENE 07: 四步复盘 & 下集 EP07 显卡安装防烧 3D 预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.9, localT));

    gl3d.beginFrame({
      t,
      eye: [-1.18, 1.45, 6.7],
      target: [-1.18, 0.08, 0],
      fov: 35,
      floorY: -1.65,
      accent: [0.10, 0.94, 0.62]
    });

    // 右侧 EP07 预告 3D 英雄：旗舰三风扇 RTX 独立显卡立体斜视角悬浮展示（3 把真 3D 轴流扇高速旋转 + 纯铜热管高光！）
    const gpuM = M4.compose(0.75, 0.14 + Math.sin(t * 1.5) * 0.08, 0.10, Math.PI / 2 - 0.56, -0.38 + Math.sin(t * 0.55) * 0.16, -0.10, 1.08, 1.08, 1.08);
    gl3d.drawGPU3D(gpuM, { fansOnBoth: true, spin: 7.2 });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    drawSectionHeader(ctx, 'EP06 SUMMARY · NEXT', '电源与模组线大功告成 · 四条铁律快速复盘', P.emerald);

    const recap = [
      '严禁跨品牌或跨系列混用全模组供电线，只用盒内原装线',
      'CPU 供电 = 4+4Pin 对半拆；显卡供电 = 6+2Pin / 原生 12V-2x6',
      '先在机箱外桌面上按需插齐 3 根核心线，风扇朝下装入电源仓',
      '先穿左上角 CPU 8Pin、再插紧 24Pin、显卡线底孔提前穿出待命'
    ];
    recap.forEach((line, i) => {
      const p = K.easeOutCubic(K.inv(0.2 + i * 0.18, 0.75 + i * 0.18, localT));
      const y = 186 + i * 90;
      ctx.save();
      ctx.globalAlpha = p;
      drawGlassCard(ctx, 72, y, 810, 72, { color: P.emerald, r: 12 });
      K.drawCheckBadge(ctx, 112, y + 36, 17, P.emerald, p);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 22px ${K.FONT_CN}`; ctx.textAlign = 'left';
      ctx.fillText(line, 146, y + 44);
      ctx.restore();
    });

    const np = K.easeOutCubic(K.inv(1.4, 2.2, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 72, 578, 810, 224, { color: P.cyanBright, r: 16 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(72, 578, 7, 224);
    ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('NEXT EPISODE · 下一集预告', 102, 620);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 34px ${K.FONT_CN}`;
    ctx.fillText('EP07 · 显卡安装与防烧实战', 102, 672);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 21px ${K.FONT_CN}`;
    ctx.fillText('拆挡板 · 掰尾扣咔哒入槽 · 12V-2x6 零缝隙插到底 · 防下垂支架', 102, 722);
    ctx.fillStyle = P.gold; ctx.font = `800 20px ${K.FONT_CN}`;
    ctx.fillText('★ 点赞 + 收藏本合集，下集迎来主角独立显卡安全上机！', 102, 770);
    ctx.restore();

    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'oem_cable_rule': return renderOemCableRule(ctx, st);
        case 'plug_compare': return renderPlugCompare(ctx, st);
        case 'preplug_psu': return renderPreplugPsu(ctx, st);
        case 'fan_orient': return renderFanOrient(ctx, st);
        case 'back_routing': return renderBackRouting(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
