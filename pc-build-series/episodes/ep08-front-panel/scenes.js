/* =========================================================================
   episodes/ep08-front-panel/scenes.js —— EP08《机箱跳线与背线理线实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 跳线微距与背舱理线总成：
     * drawFpanelMacro3D：F_PANEL 9 针开机跳线矩阵（右上角空针红金光环 + 4 组彩色 2Pin 精准落座）
     * drawAudioUsb2Duo3D：HD_AUDIO（缺第 8 针）vs USB 2.0（缺角落第 9 针）盲孔对齐激光对比
     * drawUsb3TypeCRig3D：19-Pin USB 3.0 蓝色高墙防呆豁口 + 垂直 0° 慢插防弯针 + 银色 Type-E 前置 C 口
     * drawRgbHeaderWarn3D：5V 3 针 ARGB（两连一空流光）vs 12V 4 针 RGB（红警高压）防烧对比
     * drawBackPanelTidyRig3D：机箱背舱视角三通道魔术贴极简理线（CPU 贴边 / 中央主干 / 电源前藏线）
     * drawDebugBootPreview3D：EP09 首次通电亮屏显示器 + EZ Debug 四色自检灯预告
   ========================================================================= */
(function () {
  'use strict';

  const K = window.HW_KIT;
  const P = K.PAL;

  function drawSectionHeader(ctx, tag, title, accent = P.cyanBright) {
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
    const col = opts.color || P.cyanBright;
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

  function drawStudioVignette(ctx, W, H, accent = P.cyanBright) {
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

  /* ==================== SCENE 01: EP08 片头 · F_PANEL 彩色跳线微距悬停 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.28 + Math.sin(t * 0.42) * 0.12;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.5 - 1.15, 2.55, Math.cos(camYaw) * 6.5],
      target: [-0.95, 0.05, 0],
      fov: 35,
      floorY: -1.48,
      accent: [0.14, 0.84, 1.0]
    });

    const fpM = M4.compose(0.58, -0.15, 0, 0.14, -0.32 + Math.sin(t * 0.42) * 0.10, 0, 0.92, 0.92, 0.92);
    gl3d.drawFpanelMacro3D(fpM, { plugP: 0.45 + 0.35 * Math.sin(t * 1.1) });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.cyanBright;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP08 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('机箱跳线', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#38BDF8');
    titleGrad.addColorStop(0.55, '#A78BFA');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('背线理线实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 650, 72, { color: P.cyanBright, r: 12 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('F_PANEL 图解 · USB3 防弯针 · 5V ARGB · 三通道理线', 102, 504);

    const steps = [
      { n: '01', t: '开机跳线', col: P.amber },
      { n: '02', t: '音频USB2', col: P.violet },
      { n: '03', t: 'USB3防弯', col: P.cyanBright },
      { n: '04', t: '三通道线', col: P.emerald }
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
    ctx.fillText('F_PANEL 9-PIN  ·  USB 3.0 19-PIN  ·  5V ARGB VS 12V RGB  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: F_PANEL 9 针矩阵图解 + 4 组彩色跳线落座 ==================== */
  function renderFpanelMap(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.5;

    const plugP = K.easeInOutCubic(K.inv(c1 - 0.5, c1 + 7.5, localT));

    gl3d.beginFrame({
      t,
      eye: [1.05, 2.38, 6.2],
      target: [1.05, 0.02, 0],
      fov: 35,
      floorY: -1.48,
      accent: [1.0, 0.68, 0.12]
    });

    const fpM = M4.compose(-0.46, 0.24, 0, 0.22, 0.14 + Math.sin(t * 0.35) * 0.06, 0, 0.90, 0.90, 0.90);
    const pts = gl3d.drawFpanelMacro3D(fpM, { plugP });
    const sKey = gl3d.project3D(pts.keyPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'STEP 01 · F_PANEL MAP', '5 秒插对开机跳线：先找右上角「空针」当坐标！', P.amber);

    if (sKey.visible) {
      drawPillTag(ctx, sKey.x + 24, sKey.y - 46, '★ 右上角空针坐标！', P.coral, 'rgba(127, 29, 29, 0.94)');
    }

    // 左侧下方超清晰「建议截图收藏」F_PANEL 9 针俯视速查表卡片！
    const bx = 64, by = 638, bw = 950, bh = 216;
    drawGlassCard(ctx, bx, by, bw, bh, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('CHEAT SHEET · F_PANEL 标准 9 针速查（建议截图对照主板右下角！）', bx + 24, by + 32);

    const drawPinBlock = (x, y, w, h, label, sub, col) => {
      K.rrect(ctx, x, y, w, h, 8);
      ctx.fillStyle = K.hexAlpha(col, 0.18); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + 28);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `600 14px ${K.FONT_CN}`;
      ctx.fillText(sub, x + w / 2, y + 52);
    };
    // 上排（Pin 1-2 PLED / Pin 3-4 POWER SW / 空针！）
    drawPinBlock(bx + 24,  by + 48, 344, 68, 'PLED+  |  PLED-', '电源灯（+ 极靠左）', P.cyanBright);
    drawPinBlock(bx + 382, by + 48, 344, 68, 'POWER SW（开机键）', '紧挨空针 · 不分正反', P.amber);
    drawPinBlock(bx + 740, by + 48, 186, 68, '✕ 空针', '防呆定位坐标', P.coral);
    // 下排（Pin 5-6 HDD LED / Pin 7-8 RESET SW / 保留针）
    drawPinBlock(bx + 24,  by + 128, 344, 68, 'HDD+  |  HDD-', '硬盘灯（+ 极靠左）', P.emerald);
    drawPinBlock(bx + 382, by + 128, 344, 68, 'RESET SW（重启键）', '位于开机正下 · 不分正反', P.violet);
    drawPinBlock(bx + 740, by + 128, 186, 68, 'NC 保留', '通常不接线', '#64748B');

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'UNIFIED · 先看是否一体式整头',
        title: '新款机箱常带 F_PANEL 一体头：一插搞定！',
        l1: '如果机箱只给了 1 个印着 F_PANEL 的整体 9 针黑色插头，',
        l2: '恭喜你直接省事！对准右上角缺针位置垂直一按到底即全部接通！'
      },
      {
        start: c1, col: P.amber, tag: 'SPLIT PINS · 分体细跳线极速记忆',
        title: '开关（POWER/RESET）绝不分正反，大胆插！',
        l1: '开机键和重启键本质是短接开关，正插反插都 100% 正常工作；',
        l2: '只有 LED 指示灯分正负，把印有「+」或小三角箭头的一侧靠左即可！'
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

  /* ==================== SCENE 03: HD_AUDIO（空第 8 针）vs USB 2.0（空第 9 针）双胞胎防呆对比 ==================== */
  function renderAudioUsb2(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const seatP = 0.15 + 0.85 * K.easeInOutCubic(K.inv(c1 + 0.8, c1 + 5.8, localT));

    gl3d.beginFrame({
      t,
      eye: [1.02, 2.25, 7.35],
      target: [1.02, 0.12, 0],
      fov: 35,
      floorY: -1.52,
      accent: [0.68, 0.38, 1.0]
    });

    const duoM = M4.compose(-0.42, 0.02, 0, 0.22, Math.sin(t * 0.40) * 0.10, 0, 0.88, 0.88, 0.88);
    const pts = gl3d.drawAudioUsb2Duo3D(duoM, { seatP });
    const sAud = gl3d.project3D(pts.audioPt);
    const sUsb = gl3d.project3D(pts.usb2Pt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.violet);
    drawSectionHeader(ctx, 'STEP 02 · KEYED 9-PIN', '双胞胎 9 针接口防呆：HD_AUDIO 空第 8 针 vs USB 2.0 空第 9 针', P.violet);

    if (sAud.visible) drawPillTag(ctx, sAud.x, sAud.y + 38, 'HD_AUDIO 音频：缺倒数第 2 针（#8）', P.violet, 'rgba(46, 16, 101, 0.92)');
    if (sUsb.visible) drawPillTag(ctx, sUsb.x, sUsb.y + 38, 'USB 2.0 前置：缺最边角针（#9）', P.cyanBright, 'rgba(8, 32, 54, 0.92)');

    const cards = [
      {
        start: 0.3, col: P.violet, tag: 'HD_AUDIO · 主板最左下角',
        title: '前置耳机麦克风口（HD_AUDIO / JAUD1）',
        l1: '通常位于主板最左下角靠近声卡芯片处，9 针缺的是「倒数第 2 列」；',
        l2: '插好后机箱顶部的 3.5mm 耳机孔和麦克风孔才会正常发声！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'USB 2.0 · 水冷屏幕与灯控常用',
        title: '主板底部 USB 2.0 口：缺「最边角落第 9 针」',
        l1: '水冷屏幕、风扇控制器和机箱前置 USB 2.0 均插于主板底边 USB 口；',
        l2: '插前翻看插头实心盲孔并核对针脚缺口，严禁强插弄歪针脚！'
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

  /* ==================== SCENE 04: 全场最娇贵 · 19-Pin USB 3.0 垂直 0° 防弯针 + Type-E 前置 C 口 ==================== */
  function renderUsb3TypeC(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.5;

    const insertP = K.easeInOutCubic(K.inv(c1 + 0.5, c1 + 6.2, localT));
    const seated = insertP > 0.90;

    gl3d.beginFrame({
      t,
      eye: [1.06, 2.05, 6.75],
      target: [1.06, 0.20, 0],
      fov: 35,
      floorY: -1.48,
      accent: [0.10, 0.62, 1.0]
    });

    const u3M = M4.compose(-0.46, -0.02, 0, 0.18, 0.22 + Math.sin(t * 0.36) * 0.08, 0, 0.92, 0.92, 0.92);
    const pts = gl3d.drawUsb3TypeCRig3D(u3M, { insertP });
    const sU3 = gl3d.project3D(pts.usb3Pt);
    const sTc = gl3d.project3D(pts.typecPt);
    const sKey = gl3d.project3D(pts.keyPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'CRITICAL · USB 3.0 PIN', '全场最娇贵接口：蓝色 19-Pin USB 3.0 垂直 0° 慢插防弯针！', P.cyanBright);

    // 左上角垂直防弯针姿态仪
    drawGlassCard(ctx, 56, 162, 342, 86, { color: seated ? P.emerald : P.amber, r: 12 });
    ctx.fillStyle = seated ? P.mint : P.amber;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('USB 3.0 19-PIN ALIGNMENT', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 26px ${K.FONT_MONO}`;
    ctx.fillText(seated ? 'VERTICAL 0.0° · 锁紧 ✓' : 'KEEP 0.0° · 垂直对准', 78, 228);

    if (sKey.visible && !seated) {
      drawPillTag(ctx, sKey.x, sKey.y - 36, '★ 金色凸键严格对准中央豁口！', P.amber, 'rgba(120, 53, 15, 0.94)');
    }
    if (sU3.visible) drawPillTag(ctx, sU3.x - 24, sU3.y + 42, '19-Pin USB 3.0（细针极易弯）', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    if (sTc.visible) drawPillTag(ctx, sTc.x + 28, sTc.y + 42, '✓ Type-E 前置 USB-C 钢口', P.emerald, 'rgba(6, 78, 59, 0.92)');

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'FRAGILE · 装机第一弯针重灾区',
        title: '19 根头发丝细针：斜插硬怼一秒弯针报废！',
        l1: '蓝色 USB 3.0 线又粗又硬会自带回弹拉力，新手单手盲插最容易插歪，',
        l2: '一旦压弯内部细针，轻则机箱前置 USB 失灵，重则短路无法开机！'
      },
      {
        start: c1, col: P.emerald, tag: 'TECHNIQUE · 垂直慢插 + 前置 C 口',
        title: '凸键对中央豁口 0° 垂直慢按 · 旁侧直插 Type-E',
        l1: '一手托稳主板边缘防压弯，另一手对准凸起防呆键垂直均匀慢插到底；',
        l2: '日后如需拔出，务必直上直下轻摇慢退，切忌连同主板塑料围墙拔起！'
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

  /* ==================== SCENE 05: 5V 3 针 ARGB vs 12V 4 针 RGB 防烧灯珠对比 ==================== */
  function renderRgbWarn(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    gl3d.beginFrame({
      t,
      eye: [1.02, 2.05, 7.2],
      target: [1.02, 0.08, 0],
      fov: 35,
      floorY: -1.48,
      accent: [1.0, 0.24, 0.32]
    });

    const rgbM = M4.compose(-0.42, 0.14, 0, 0.26, Math.sin(t * 0.42) * 0.10, 0, 0.90, 0.90, 0.90);
    const pts = gl3d.drawRgbHeaderWarn3D(rgbM);
    const sArgb = gl3d.project3D(pts.argbPt);
    const sRgb12 = gl3d.project3D(pts.rgb12Pt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.coral);
    drawSectionHeader(ctx, 'VOLTAGE RULE · ARGB', '灯效防烧红线：5V 3 针 ARGB 绝不硬插 12V 4 针 RGB！', P.coral);

    if (sArgb.visible) drawPillTag(ctx, sArgb.x, sArgb.y + 34, '✓ 5V 3 针 ARGB（两连一空 · 主流）', P.emerald, 'rgba(6, 78, 59, 0.94)');
    if (sRgb12.visible) drawPillTag(ctx, sRgb12.x, sRgb12.y + 34, '✗ 12V 4 针 RGB（连续 4 针 · 误插即烧！）', P.coral, 'rgba(127, 29, 29, 0.94)');

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: '5V 3-PIN · 主流幻彩神光同步',
        title: '认准「两连一空」5V 3 针（ADD_GEN2 / JARGB）',
        l1: '如今 95% 机箱风扇、散热器和灯板都采用可编程 5V 3 针 ARGB，',
        l2: '插头上第 3 孔为实心封死，只能对准主板上同样缺 1 针的 5V 底座！'
      },
      {
        start: c1, col: P.coral, tag: '12V 4-PIN · 电压翻倍直接烧灯珠',
        title: '严禁把 5V 3 针硬怼进 12V 4 针（RGB_HEADER）',
        l1: '12V 老式四针电压比 5V 高出一倍多，若用蛮力捅穿盲孔或歪插上去，',
        l2: '通电瞬间就会闻到焦味并永久烧毁整串风扇与冷头灯珠！'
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

  /* ==================== SCENE 06: 机箱背舱三通道极简魔术贴理线 ==================== */
  function renderCableTidy(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.0;

    const strapP = K.easeInOutCubic(K.inv(1.2, c1 + 3.0, localT));

    gl3d.beginFrame({
      t,
      eye: [1.30, 0.72, 8.25],
      target: [1.30, 0.02, 0],
      fov: 35,
      floorY: -2.02,
      accent: [0.10, 0.94, 0.62]
    });

    const backM = M4.compose(-0.62, -0.02, 0, 0.04, 0.24 + Math.sin(t * 0.36) * 0.08, 0, 0.88, 0.88, 0.88);
    const pts = gl3d.drawBackPanelTidyRig3D(backM, { strapP });
    const sCpu = gl3d.project3D(pts.cpuLanePt);
    const sMain = gl3d.project3D(pts.mainLanePt);
    const sTuck = gl3d.project3D(pts.tuckPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 04 · CABLE TIDY', '机箱背面三通道极简理线 · 首次点亮前别剪死扎带！', P.emerald);

    if (sCpu.visible) drawPillTag(ctx, sCpu.x + 18, sCpu.y - 36, '① CPU 贴侧柱通道', P.amber, 'rgba(120, 53, 15, 0.92)');
    if (sMain.visible) drawPillTag(ctx, sMain.x - 24, sMain.y, '② 24P+跳线魔术贴主干', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    if (sTuck.visible) drawPillTag(ctx, sTuck.x - 12, sTuck.y + 44, '③ 余线平塞电源前空舱', P.emerald, 'rgba(6, 78, 59, 0.94)');

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: '3-HIGHWAY · 背板一盖就平的秘诀',
        title: '三通道分流 + 余线平摊，绝不在主板背叠厚团',
        l1: 'CPU 供电贴立柱走，24Pin 与前置跳线合股压进中央魔术贴主干槽，',
        l2: '多余线长全部平塞进底部电源前方宽敞空舱，合背板轻松零鼓包！'
      },
      {
        start: c1, col: P.amber, tag: 'PRO TIP · 避免翻车全拆剪扎带',
        title: '点亮前只用魔术贴临时收束，别急着剪死扎带！',
        l1: '新手最怕把背线用 30 根一次性尼龙扎带绑死后，开机发现某根线没插牢；',
        l2: '先用机箱自带魔术贴临时固定，等下集一次进 BIOS 后再优雅盖盖！'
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

  /* ==================== SCENE 07: 组装 100% 完工 & 下集 EP09 首次通电排障预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.9, localT));

    gl3d.beginFrame({
      t,
      eye: [-1.08, 1.05, 6.75],
      target: [-1.08, 0.08, 0],
      fov: 35,
      floorY: -1.45,
      accent: [0.10, 0.95, 0.62]
    });

    // 右侧 EP09 预告 3D 英雄：BIOS POST PASS 亮屏显示器 + 主板 EZ Debug 四色自检灯动态轮检！
    const bootM = M4.compose(0.58, -0.02 + Math.sin(t * 1.2) * 0.04, 0.05, 0.06, -0.10 + Math.sin(t * 0.45) * 0.12, 0, 0.95, 0.95, 0.95);
    gl3d.drawDebugBootPreview3D(bootM);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    drawSectionHeader(ctx, 'EP08 COMPLETE · NEXT', '整机硬件组装 100% 完工 · 跳线与理线四步复盘', P.emerald);

    const recap = [
      'F_PANEL 认准右上空针：紧挨为开机键、正下为重启键，开关不分正反',
      'HD_AUDIO 缺第 8 针、USB 2.0 缺角落第 9 针，插前先翻看实心盲孔',
      '蓝色 19-Pin USB 3.0 务必对准中央豁口垂直 0° 慢插，绝不斜怼弯针',
      '5V 3 针 ARGB 绝不插 12V 4 针；背线三通道先用魔术贴，点亮后再扎死'
    ];
    recap.forEach((line, i) => {
      const p = K.easeOutCubic(K.inv(0.2 + i * 0.18, 0.75 + i * 0.18, localT));
      const y = 186 + i * 90;
      ctx.save();
      ctx.globalAlpha = p;
      drawGlassCard(ctx, 72, y, 826, 72, { color: P.emerald, r: 12 });
      K.drawCheckBadge(ctx, 112, y + 36, 17, P.emerald, p);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 20px ${K.FONT_CN}`; ctx.textAlign = 'left';
      ctx.fillText(line, 146, y + 44);
      ctx.restore();
    });

    const np = K.easeOutCubic(K.inv(1.4, 2.2, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 72, 578, 826, 224, { color: P.amber, r: 16 });
    ctx.fillStyle = P.amber; ctx.fillRect(72, 578, 7, 224);
    ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('NEXT EPISODE · 下一集高潮！', 102, 620);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 34px ${K.FONT_CN}`;
    ctx.fillText('EP09 · 首次通电开机 & Debug 四灯排障', 102, 672);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 21px ${K.FONT_CN}`;
    ctx.fillText('电源 I/O 开关确认 · 显示器线插显卡 · CPU/DRAM/VGA/BOOT 四灯速查', 102, 722);
    ctx.fillStyle = P.mint; ctx.font = `800 20px ${K.FONT_CN}`;
    ctx.fillText('★ 点赞 + 收藏合集，下集见证亲手装好的新主机一次点亮！', 102, 770);
    ctx.restore();

    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'fpanel_map': return renderFpanelMap(ctx, st);
        case 'audio_usb2': return renderAudioUsb2(ctx, st);
        case 'usb3_typec': return renderUsb3TypeC(ctx, st);
        case 'rgb_fan_warn': return renderRgbWarn(ctx, st);
        case 'cable_tidy': return renderCableTidy(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
