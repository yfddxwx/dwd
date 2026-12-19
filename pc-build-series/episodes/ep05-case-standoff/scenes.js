/* =========================================================================
   episodes/ep05-case-standoff/scenes.js —— EP05《机箱与铜柱安装实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 机箱平躺托盘总成（drawCaseTray3D + drawScrewCompare3D）：
     * 3D 细牙 M3 主板螺丝 vs 粗牙 6-32 电源螺丝旋转微距对比
     * 9 颗黄铜 ATX 铜柱翠绿标定 + 第 10 颗多余铜柱红警闪烁旋出拆除！
     * 后置分体式 I/O 挡板从机箱内侧向外咔哒卡死动画
     * 完整装齐 CPU/内存/固态/双塔的主板先斜插对齐 I/O 口再落平 9 铜柱
     * 先定中心孔 → 对角星型 9 颗细牙螺丝逐颗旋转紧固动画！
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

  function drawStudioVignette(ctx, W, H, accent = P.cyan) {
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

  /* ==================== SCENE 01: EP05 片头 · 平躺机箱 + 完整主板总成悬停待入箱 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.34 + Math.sin(t * 0.40) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 8.2 - 1.55, 3.85, Math.cos(camYaw) * 8.2],
      target: [-1.25, -0.05, 0],
      fov: 35,
      floorY: -1.85,
      accent: [0.14, 0.84, 1.0]
    });

    // 右侧：平躺敞开的中塔机箱，上方优雅悬浮着已装齐前四集全部硬件的完整主板！
    const trayM = M4.compose(0.75, -0.95, 0, 0.12, -0.25 + Math.sin(t * 0.35) * 0.08, 0, 0.82, 0.82, 0.82);
    gl3d.drawCaseTray3D(trayM, {
      showStray: false,
      showIoShield: true,
      ioShieldP: 1,
      showMobo: true,
      moboProgress: 0.25 + Math.sin(t * 1.8) * 0.06
    });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyan);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.cyanBright;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP05 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('机箱与铜柱', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#38BDF8');
    titleGrad.addColorStop(0.55, '#FACC15');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('主板入箱实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 628, 72, { color: P.cyanBright, r: 12 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('细牙分螺丝 · 查删多余铜柱 · I/O 挡板 · 对角拧固', 102, 504);

    const steps = [
      { n: '01', t: '分细牙粗牙', col: P.emerald },
      { n: '02', t: '删多余铜柱', col: P.coral },
      { n: '03', t: '装 I/O 挡板', col: P.cyanBright },
      { n: '04', t: '斜插对角锁', col: P.amber }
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
    ctx.fillText('ATX 9-STANDOFF AUDIT  ·  M3 FINE THREAD  ·  I/O SHIELD  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 机箱平躺准备 & 3D 细牙 vs 粗牙螺丝微距大对比 ==================== */
  function renderCasePrep(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;

    // 左侧大舞台：巨型微距旋转 3D 细牙 M3 主板螺丝（翠绿螺纹）vs 粗牙 6-32 电源六角螺丝（琥珀螺纹）！
    gl3d.beginFrame({
      t,
      eye: [0.85, 0.55, 6.2],
      target: [0.85, -0.08, 0],
      fov: 35,
      floorY: -1.65,
      accent: [0.10, 0.94, 0.62]
    });

    const scRoot = M4.compose(-0.68, 0.12, 0.1, 0, 0, 0, 1.05, 1.05, 1.05);
    const pts = gl3d.drawScrewCompare3D(scRoot);
    const sFine = gl3d.project3D(pts.finePt);
    const sCoarse = gl3d.project3D(pts.coarsePt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 01 · SCREW SORT', '机箱平躺腾空主舱 · 1 秒分清细牙与粗牙螺丝', P.emerald);

    // 3D 螺丝下方清晰名牌
    if (sFine.visible) {
      K.rrect(ctx, sFine.x - 108, Math.min(780, sFine.y + 24), 216, 46, 12);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.mint; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#D1FAE5'; ctx.font = `800 17px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('✓ 细牙 M3 · 主板专用', sFine.x, Math.min(780, sFine.y + 24) + 29);
    }
    if (sCoarse.visible) {
      K.rrect(ctx, sCoarse.x - 114, Math.min(780, sCoarse.y + 24), 228, 46, 12);
      ctx.fillStyle = 'rgba(120, 53, 15, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.amber; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = P.gold; ctx.font = `800 17px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('⚡ 粗牙六角 · 电源/显卡', sCoarse.x, Math.min(780, sCoarse.y + 24) + 29);
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'POSTURE · 正确装机姿态',
        title: '拆下双侧板，将机箱平躺放倒在桌面',
        l1: '机箱平躺后主板可借助重力自然贴合，双手腾出轻松对齐孔位，',
        l2: '提前把机箱自带前置跳线与风扇线全拨到背舱，主舱清爽无阻碍！'
      },
      {
        start: c1, col: P.emerald, tag: 'SCREWS · 严防混拧滑丝',
        title: '先挑出 9 颗细牙伞头螺丝专门锁主板',
        l1: '细牙 M3（螺纹密集、宽伞头）专拧黄铜铜柱与 2.5 寸硬盘；',
        l2: '粗牙六角（螺纹稀疏、厚六角帽）专拧电源、显卡挡板与机箱板！'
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
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      ctx.restore();
    });
  }

  /* ==================== SCENE 03: 致命防短路核查 · 9 铜柱核对 + 多余铜柱红警旋出！ ==================== */
  function renderStandoffAudit(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 第二句后半段将危险的红闪多余铜柱平滑向上旋出拆除！
    const strayRemove = K.easeInOutCubic(K.inv(c1 + 3.2, c1 + 6.4, localT));

    const yaw = -0.22 + Math.sin(t * 0.40) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.9 + 0.95, 4.15, Math.cos(yaw) * 6.9],
      target: [0.95, -0.05, 0],
      fov: 35,
      floorY: -1.55,
      accent: strayRemove > 0.85 ? [0.10, 0.94, 0.62] : [1.0, 0.16, 0.24]
    });

    const trayM = M4.compose(-0.62, -0.45, 0.05, 0.12, 0.16, 0, 0.86, 0.86, 0.86);
    const anc = gl3d.drawCaseTray3D(trayM, {
      showStray: true,
      strayRemove,
      showIoShield: false,
      showMobo: false
    });
    const sStray = gl3d.project3D(anc.strayPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, strayRemove > 0.85 ? P.emerald : P.red);
    drawSectionHeader(ctx, 'CRITICAL · STANDOFF AUDIT', '入箱前必查：核对 9 颗黄铜铜柱 & 拆多余铜柱！', P.coral);

    // 浮空红色箭头标签死锁在多余铜柱位置
    if (sStray.visible && strayRemove < 0.85) {
      const sx = Math.min(820, Math.max(90, sStray.x + 28));
      const sy = Math.max(185, Math.min(740, sStray.y - 36));
      ctx.strokeStyle = P.red; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(sStray.x, sStray.y); ctx.lineTo(sx, sy + 18); ctx.stroke();
      K.rrect(ctx, sx, sy, 236, 38, 10);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.94)'; ctx.fill();
      ctx.strokeStyle = P.red; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#FECACA'; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('⚠ 多余铜柱！必须拧掉', sx + 118, sy + 25);
    }

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'COUNT · ATX / MATX / ITX 孔位核对',
        title: '铜柱数量与位置必须与主板孔一一对应',
        l1: '标准 ATX 大板 9 孔、MATX 中板 6~8 孔、ITX 小板 4 孔，',
        l2: '托盘上刻有 A / M / I 字母标号，先拿主板对照孔位再动螺丝刀！'
      },
      {
        start: c1, col: P.red, tag: 'FATAL · 短路烧毁主板第一元凶',
        title: '多出一颗多余铜柱 = 通电直接顶爆主板！',
        l1: '若旧机箱或默认预装了 MATX 铜柱却换装其他版型，多余铜柱会',
        l2: '顶到主板背面电路焊点，通电瞬间短路黑屏甚至烧毁主板！',
        danger: true,
        done: strayRemove > 0.92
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
      ctx.fillStyle = c.danger ? '#FCA5A5' : '#F8FAFC';
      ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 48, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 04: 后置 I/O 挡板从内向外卡紧 + 防金属弹片捅入 USB ==================== */
  function renderIoShield(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 第二句：分体式不锈钢 I/O 挡板从机箱内侧向右往左精准卡进后壁矩形开口！
    const ioP = K.easeInOutCubic(K.inv(c1 + 0.4, c1 + 3.2, localT));

    // 偏左视角聚焦机箱尾部后壁 I/O 窗口！
    const yaw = 0.45 + Math.sin(t * 0.42) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.2 + 0.65, 2.85, Math.cos(yaw) * 6.2],
      target: [0.65, 0.10, -0.35],
      fov: 35,
      floorY: -1.55,
      accent: ioP > 0.92 ? [0.10, 0.94, 0.62] : [0.14, 0.86, 1.0]
    });

    const trayM = M4.compose(-0.52, -0.45, 0.15, 0.10, 0.24, 0, 0.92, 0.92, 0.92);
    const anc = gl3d.drawCaseTray3D(trayM, {
      showStray: false,
      showIoShield: true,
      ioShieldP: ioP,
      showMobo: false
    });
    const sIo = gl3d.project3D(anc.ioPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, ioP > 0.92 ? P.emerald : P.cyanBright);
    drawSectionHeader(ctx, 'STEP 02 · I/O SHIELD', '后置 I/O 挡板防漏指南 & 防金属弹片捅进接口', P.cyanBright);

    if (sIo.visible) {
      const ix = Math.max(66, Math.min(720, sIo.x - 10));
      const iy = Math.max(166, sIo.y - 115);
      K.rrect(ctx, ix, iy, 232, 38, 19);
      ctx.fillStyle = ioP > 0.92 ? 'rgba(6, 78, 59, 0.92)' : 'rgba(8, 28, 48, 0.92)'; ctx.fill();
      ctx.strokeStyle = ioP > 0.92 ? P.mint : P.cyanBright; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = ioP > 0.92 ? '#D1FAE5' : P.cyanBright;
      ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText(ioP > 0.92 ? '✓ 四边咔哒卡紧后壁' : '◀ 从内侧向外按入卡死', ix + 116, iy + 25);
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'TYPE · 认清两种 I/O 挡板',
        title: '一体式预装免操作 ｜ 分体式铁片必先装！',
        l1: '如果主板盒里躺着一块银色薄铁片，千万别等主板全拧完螺丝',
        l2: '才想起忘了装它——否则只能全部拆光重来！'
      },
      {
        start: c1, col: P.amber, tag: 'CAREFUL · 两个经典老手忠告',
        title: '小心铁片锋利割手 + 别让弹片捅进 USB 口',
        l1: '分体挡板从机箱内侧向外按紧四边，确认顶部音频/网口方向正确；',
        l2: '装主板时顺眼看下尾部，确保没有金属小弹片歪插进网口或 USB！',
        done: ioP > 0.92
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
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 48, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 05: 完整主板斜插对齐 I/O 口 → 平稳落座 9 铜柱！ ==================== */
  function renderMoboEntry(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;

    // 真实两段式入箱轨迹：前半句微斜对齐后方 I/O 窗口 (0 -> 0.55)，后半句平稳放平落座 9 铜柱 (0.55 -> 1.0)！
    const p1 = K.easeOutCubic(K.inv(0.5, 4.8, localT)) * 0.55;
    const p2 = K.easeInOutCubic(K.inv(c1 + 0.2, c1 + 3.6, localT)) * 0.45;
    const moboProg = p1 + p2;

    const yaw = -0.24 + Math.sin(t * 0.40) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 7.2 + 0.95, 3.65, Math.cos(yaw) * 7.2],
      target: [0.95, 0.05, 0],
      fov: 35,
      floorY: -1.62,
      accent: moboProg > 0.95 ? [0.10, 0.94, 0.62] : [0.14, 0.86, 1.0]
    });

    const trayM = M4.compose(-0.62, -0.52, 0.05, 0.12, 0.18, 0, 0.86, 0.86, 0.86);
    gl3d.drawCaseTray3D(trayM, {
      showStray: false,
      showIoShield: true,
      ioShieldP: 1,
      showMobo: true,
      moboProgress: moboProg
    });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, moboProg > 0.95 ? P.emerald : P.cyanBright);
    drawSectionHeader(ctx, 'STEP 03 · SEAT MOBO', '托住散热塔稳步入箱：先斜对 I/O，再放平落座', moboProg > 0.95 ? P.emerald : P.cyanBright);

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'ANGLE IN · 巧借散热塔当提手',
        title: '一手托散热塔，先斜插贴合后方 I/O 窗口',
        l1: '装好风冷塔体后反而更好拿稳（水冷则托住主板对角边缘），',
        l2: '先将左侧后置 I/O 面板斜着探入后壁开口，严丝合缝贴齐！'
      },
      {
        start: c1, col: P.coral, tag: 'NO SCRAPE · 保护主板背面元器件',
        title: '对准再放平落座，严禁在铜柱上来回拖刮！',
        l1: '确认 I/O 对位后再将主板右侧缓缓放平落到 9 颗铜柱顶部，',
        l2: '透过 9 个螺丝孔都能清晰看见下方黄铜螺孔即说明完美就位！',
        danger: false,
        done: moboProg > 0.95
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
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 48, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 06: 先定中心孔 → 对角星型 9 颗细牙螺丝轻拧紧固！ ==================== */
  function renderScrewTorque(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 9 颗细牙螺丝按 中心(1) → 四角对角(2..5) → 四边(6..9) 逐颗旋入亮绿！
    const screwCount = K.clamp((localT - 0.5) / 10.5, 0, 1) * 9.1;
    const doneNum = Math.min(9, Math.floor(screwCount + 0.08));

    const yaw = -0.20 + Math.sin(t * 0.40) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.9 + 0.95, 4.05, Math.cos(yaw) * 6.9],
      target: [0.95, -0.05, 0],
      fov: 35,
      floorY: -1.62,
      accent: doneNum >= 9 ? [0.10, 0.96, 0.62] : [0.14, 0.86, 1.0]
    });

    const trayM = M4.compose(-0.62, -0.52, 0.05, 0.12, 0.16, 0, 0.86, 0.86, 0.86);
    gl3d.drawCaseTray3D(trayM, {
      showStray: false,
      showIoShield: true,
      ioShieldP: 1,
      showMobo: true,
      moboProgress: 1,
      screwCount
    });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, doneNum >= 9 ? P.emerald : P.cyanBright);
    drawSectionHeader(ctx, 'STEP 04 · STAR TORQUE', '先挂中心定位孔 → 对角轻拧 9 颗主板细牙螺丝', P.emerald);

    // 左上角实时锁螺丝进度计数器
    drawGlassCard(ctx, 76, 178, 290, 84, { color: doneNum >= 9 ? P.emerald : P.cyanBright, r: 12 });
    ctx.fillStyle = doneNum >= 9 ? P.mint : P.cyanBright;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('STAR SEQUENCE · 对角锁固', 98, 206);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 28px ${K.FONT_MONO}`;
    ctx.fillText(doneNum >= 9 ? '9 / 9  LOCKED ✓' : `SCREW  ${doneNum} / 9`, 98, 246);

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'SEQUENCE · 专业工厂装机顺序',
        title: '先拧正中央定位孔 → 四角对角 → 四边中点',
        l1: '先把正中央这颗螺丝拧上 8 成稳住整块主板，防止孔位错位偏移，',
        l2: '再按对角线依次拧紧其余 8 颗细牙螺丝，整板受力均匀平整！',
        done: doneNum >= 9
      },
      {
        start: c1, col: P.coral, tag: 'TORQUE · 手感铁律防压裂 PCB',
        title: '拧到刚好贴合微紧即停，严禁死命猛拧！',
        l1: '用带磁性的 PH2 螺丝刀轻拧，只要感觉螺帽刚顶紧主板焊盘圈',
        l2: '且主板晃不动即可收手，切忌暴力拧花丝口或压断表层走线！',
        danger: true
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
      ctx.fillStyle = c.danger ? '#FCA5A5' : '#F8FAFC';
      ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(c.title, x + 26, y + 100);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 48, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 07: EP05 四步复盘 & 下集 EP06 全模组电源与防混插预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.8, localT));

    const yaw = -0.26 + Math.sin(t * 0.5) * 0.18;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.2 - 1.15, 1.85, Math.cos(yaw) * 6.2],
      target: [-1.15, 0.0, 0],
      fov: 35,
      floorY: -1.65,
      accent: [1.0, 0.68, 0.12]
    });

    // 右侧：EP06 预告 3D 英雄 —— 巨型旋转 ATX 3.1 850W 全模组电源 + CPU 4+4Pin / PCIe 6+2Pin 供电插头！
    gl3d.drawPSU3D(M4.compose(0.45, -0.25 + Math.sin(t * 2.1) * 0.08, 0, 0.14, -0.45 + Math.sin(t * 0.5) * 0.20, 0, 1.38, 1.38, 1.38));

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'COMPLETE · EP05', '主板稳稳入箱！整机进度正式过半', P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    drawGlassCard(ctx, 64, 178, 760, 672, { color: P.emerald, r: 16 });
    ctx.fillStyle = P.mint; ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EP05 RECAP · 主板安全入箱四步铁律', 96, 228);

    const recap = [
      ['01 平躺分螺丝', '机箱平放拆侧板，挑出 9 颗细牙 M3 主板螺丝'],
      ['02 查删多余铜柱', '核对 ATX/MATX 孔位，拆掉多余铜柱防通电短路'],
      ['03 先装 I/O 挡板', '分体铁片从内向外卡紧，严防弹片戳进 USB 口'],
      ['04 斜插对角轻拧', '对齐后壁不拖刮，先挂中心孔再对角微紧即停']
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

    // 右上方 EP06 预告卡 + 右下方收藏 CTA
    const np = K.easeOutCubic(K.inv(0.45, 1.25, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 900, 178, 956, 152, { color: P.amber, r: 16 });
    K.rrect(ctx, 928, 200, 212, 34, 17);
    ctx.fillStyle = P.amber; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'center';
    ctx.fillText('NEXT EPISODE · EP06', 1034, 223);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 40px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('全模组电源与模组线走线实战', 928, 286);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 20px ${K.FONT_CN}`;
    ctx.fillText('电源风扇朝下进风 · 24Pin/CPU/显卡线预穿背线 · 严禁混插', 928, 316);

    drawGlassCard(ctx, 900, 764, 956, 78, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 26px ${K.FONT_CN}`; ctx.textAlign = 'center';
    ctx.fillText('★ 收藏《零基础装机必修课》合集 · 一步步带你一次点亮', 1378, 812);
    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'case_prep': return renderCasePrep(ctx, st);
        case 'standoff_audit': return renderStandoffAudit(ctx, st);
        case 'io_shield': return renderIoShield(ctx, st);
        case 'mobo_entry': return renderMoboEntry(ctx, st);
        case 'screw_torque': return renderScrewTorque(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
