/* =========================================================================
   episodes/ep04-cooler-paste/scenes.js —— EP04《散热器与硅脂安装实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 散热安装总成：
     * 金属背板 + 四隔离柱 + 双钢桥动画装配
     * 3D 导热硅脂针管逐点挤出「五点梅花」硅脂实时动画
     * 双塔铜底红膜 3D 卷曲撕离 → 落座 + 左右弹簧螺丝交替脉冲锁紧
     * 穿鳍片 3D 立体冷青→炽红气流 + CPU_FAN 4-Pin 排针接线追踪
     * 360 一体式水冷高位冷排防气阻 3D 演示！
   ========================================================================= */
(function () {
  'use strict';

  const K = window.HW_KIT;
  const P = K.PAL;

  function drawSectionHeader(ctx, tag, title, accent = P.violet) {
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
    const col = opts.color || P.violet;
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

  function drawStudioVignette(ctx, W, H, accent = P.violet) {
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

  /* ==================== SCENE 01: EP04 实战导览 · 纸盒主板 + 悬浮双塔与硅脂针管 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.34 + Math.sin(t * 0.42) * 0.15;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 7.1 - 1.35, 2.55, Math.cos(camYaw) * 7.1],
      target: [-1.15, 0.05, 0],
      fov: 35,
      floorY: -2.02,
      accent: [0.64, 0.46, 1.0]
    });

    // 右侧：前三集装好的完整主板（CPU + 双 RGB 内存 + M.2 固态）稳放纸盒上，上方悬浮双塔散热器与硅脂针管！
    const boxM = M4.compose(0.55, -1.24, 0, 0.08, -0.28 + Math.sin(t * 0.35) * 0.08, 0, 0.94, 0.94, 0.94);
    gl3d.box(boxM, 0, 0, 0, 2.82, 0.54, 3.25, { color: [0.34, 0.17, 0.05], met: 0.06, rough: 0.78, tex: 10 });
    const mbTop = M4.mul(boxM, M4.compose(0, 0.32, 0, 0, 0, 0, 0.92, 0.92, 0.92));
    gl3d.drawMotherboard3D(mbTop, { highlight: null, ramA2B2: true });
    gl3d.drawCPU3D(M4.mul(mbTop, M4.compose(-0.18, 0.14, -0.48)));
    gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 1, 0.18, -0.50)));
    gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 3, 0.18, -0.50)));
    gl3d.drawM2SSD3D(M4.mul(mbTop, M4.compose(-0.22, 0.11, 0.24)));

    // 悬浮双塔热管散热器
    const coolH = 1.48 + Math.sin(t * 2.2) * 0.12;
    gl3d.drawCooler3D(M4.mul(mbTop, M4.compose(-0.18, coolH, -0.48, 0.05, 0, 0, 0.92, 0.92, 0.92)));
    // 旁侧悬浮旋转 3D 硅脂针管
    gl3d.drawThermalSyringe3D(M4.mul(mbTop, M4.compose(-1.42, 1.05 + Math.sin(t * 2.5 + 1.2) * 0.10, 0.35, 0.25, t * 0.5, -0.35, 0.92, 0.92, 0.92)));

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.violet);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.violet;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP04 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('散热与硅脂', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#A78BFA');
    titleGrad.addColorStop(0.55, '#38BDF8');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('冷静满血实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 628, 72, { color: P.violet, r: 12 });
    ctx.fillStyle = P.violet; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('扣具背板 · 五点硅脂 · 铜底撕膜 · 水冷防气阻', 102, 504);

    const steps = [
      { n: '01', t: '装背板扣具', col: P.violet },
      { n: '02', t: '五点涂硅脂', col: P.cyanBright },
      { n: '03', t: '撕膜交替拧', col: P.coral },
      { n: '04', t: '吹向与水冷', col: P.emerald }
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
    ctx.fillText('DUAL-TOWER AIR  ·  360mm AIO  ·  5-DOT THERMAL PASTE  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 背板、四隔离柱与双钢桥扣具装配 ==================== */
  function renderBackplateBracket(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 背板从下方升起，四颗隔离柱与两条拉丝钢桥从上方平稳落位锁紧！
    const bp = K.easeInOutCubic(K.inv(0.8, 4.4, localT));

    const yaw = -0.24 + Math.sin(t * 0.42) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.8 + 0.85, 2.55, Math.cos(yaw) * 5.8],
      target: [0.85, 0.02, 0],
      fov: 35,
      floorY: -1.62,
      accent: [0.64, 0.46, 1.0]
    });

    const mountM = M4.compose(-0.62, -0.38, 0.05, 0.22, 0.18, 0, 0.96, 0.96, 0.96);
    gl3d.drawCoolerMount3D(mountM, {
      bracketP: bp,
      pasteDots: 0,
      showSyringe: false,
      showCooler: false
    });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.violet);
    drawSectionHeader(ctx, 'STEP 01 · MOUNTING KIT', 'Intel / AMD AM5 散热器背板与扣具桥装配', P.violet);

    const cards = [
      {
        start: 0.3, col: P.cyan, tag: 'INTEL · LGA1700 / LGA1851',
        title: '背面穿入四孔背板 → 套隔离柱锁钢桥',
        l1: '先把散热器附带的四孔背板调节到对应孔距，从主板背面穿出，',
        l2: '正面套入四颗塑料/金属隔离柱，再拧紧两条金属扣具桥！'
      },
      {
        start: c1, col: P.amber, tag: 'AMD · AM5 平台更省心',
        title: '保留原厂金属背板，拆下正面双黑塑料扣',
        l1: 'AM5 主板自带一体式高强度金属背板，严禁拆掉它！',
        l2: '只需拧下正面上下两块黑色塑料卡扣，直接锁装隔离柱与钢桥。'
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
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 20px ${K.FONT_CN}`;
      ctx.fillText(c.l1, x + 26, y + 154);
      ctx.fillText(c.l2, x + 26, y + 190);
      ctx.restore();
    });
  }

  /* ==================== SCENE 03: 3D 硅脂针管逐点挤出「经典五点梅花」 ==================== */
  function renderThermalPaste(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 3D 针管逐点从 0 -> 5 点出中央大点 + 四角小米粒！
    const pasteDots = K.clamp((localT - 0.6) / 6.2, 0, 1) * 5.05;

    const yaw = -0.18 + Math.sin(t * 0.45) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 4.8 + 0.72, 2.55, Math.cos(yaw) * 4.8],
      target: [0.72, 0.10, 0],
      fov: 35,
      floorY: -1.55,
      accent: [0.12, 0.86, 1.0]
    });

    const mountM = M4.compose(-0.55, -0.35, 0.05, 0.24, 0.22, 0, 1.08, 1.08, 1.08);
    gl3d.drawCoolerMount3D(mountM, {
      bracketP: 1,
      pasteDots,
      showSyringe: pasteDots < 5.0,
      showCooler: false
    });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 02 · 5-DOT PASTE', '零失误「五点梅花」导热硅脂点涂法', P.cyanBright);

    // 实时已点硅脂进度胶囊
    const count = Math.min(5, Math.floor(pasteDots + 0.1));
    drawGlassCard(ctx, 76, 178, 280, 84, { color: count >= 5 ? P.emerald : P.cyanBright, r: 12 });
    ctx.fillStyle = count >= 5 ? P.mint : P.cyanBright;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('5-DOT PATTERN · 硅脂点位', 98, 206);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 28px ${K.FONT_MONO}`;
    ctx.fillText(count >= 5 ? '5 / 5  READY ✓' : `DOT  ${count} / 5`, 98, 246);

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'TECHNIQUE · 经典五点梅花法',
        title: '中央 1 颗绿豆大 + 四角各 1 颗小米粒',
        l1: '相比单点法覆盖四角更充分，相比刮平法更不易产生微气泡，',
        l2: '完美适配长方形 Intel 与大顶盖 AMD AM5 处理器！'
      },
      {
        start: c1, col: P.coral, tag: 'NO SPREAD · 无需刮板，切忌贪多',
        title: '靠散热器压紧自然摊匀，严禁挤半管！',
        l1: '导热硅脂只为填平金属表面微米级缝隙，涂太厚反而阻热，',
        l2: '挤太多溢出主板针脚槽极难清理（注：若散热底座已预涂则无需再涂）。',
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
      ctx.restore();
    });
  }

  /* ==================== SCENE 04: 铜底撕红膜 3D 演示 → 落座左右交替拧紧！ ==================== */
  function renderPeelAndMount(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;
    const mountPhase = localT >= c1 - 0.2;

    // 前半段：低机位展示双塔倾斜铜底 + 红膜 3D 卷曲撕下！
    // 后半段：双塔扶正平稳垂直落座在 5 点硅脂上，左右两颗弹簧螺柱青色交替脉冲提示！
    const peel = K.easeInOutCubic(K.inv(1.0, 5.2, localT));
    const mountP = K.easeInOutCubic(K.inv(c1, c1 + 2.8, localT));

    const yaw = -0.22 + Math.sin(t * 0.45) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.8 + 0.85, mountPhase ? 2.15 : 0.45, Math.cos(yaw) * 5.8],
      target: [0.85, mountPhase ? 0.18 : 0.22, 0],
      fov: 35,
      floorY: -1.65,
      accent: mountPhase ? [0.10, 0.94, 0.62] : [1.0, 0.22, 0.28]
    });

    if (!mountPhase) {
      // 倾斜特写铜底红膜撕下！
      const coolM = M4.compose(-0.55, 0.22, 0.05, -0.44, -0.42 + Math.sin(t * 0.5) * 0.18, 0.12, 1.24, 1.24, 1.24);
      gl3d.drawCooler3D(coolM, { peelProgress: peel });
    } else {
      // 垂直落位装到五点硅脂上 + 左右交替锁螺丝脉冲
      const mountM = M4.compose(-0.62, -0.58, 0.05, 0.16, 0.20, 0, 0.96, 0.96, 0.96);
      gl3d.drawCoolerMount3D(mountM, {
        bracketP: 1,
        pasteDots: 5,
        showSyringe: false,
        showCooler: true,
        coolerLift: (1 - mountP) * 1.45,
        showScrewPulse: mountP > 0.7
      });
    }
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, mountPhase ? P.emerald : P.red);
    drawSectionHeader(ctx, 'STEP 03 · PEEL & TORQUE', '底座必须撕红膜！双螺丝左右交替拧紧', mountPhase ? P.emerald : P.coral);

    const cards = [
      {
        start: 0.2, col: P.red, tag: 'FATAL PITFALL · 默念三遍必做！',
        title: '撕掉铜底透明保护膜，忘撕秒撞 100°C！',
        l1: '几乎所有风冷与水冷底座出厂都贴着透明警告塑料膜，',
        l2: '塑料导热极差，忘撕会导致 CPU 刚进桌面就高温降频断电！',
        danger: true
      },
      {
        start: c1, col: P.emerald, tag: 'TORQUE · 受力均匀防压歪',
        title: '左右弹簧螺丝交替各拧 2 圈直至拧到底',
        l1: '先把散热底座对准两颗中央螺柱，左边拧 2 圈 → 右边拧 2 圈，',
        l2: '严禁把一侧直接拧死导致另一侧翘起压不平硅脂！',
        done: mountP > 0.92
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

  /* ==================== SCENE 05: 风扇吹向判别口诀 + 穿鳍片 3D 气流 + CPU_FAN 4Pin ==================== */
  function renderFanAirflow(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;
    const wireOn = localT >= c1 - 0.2;

    const yaw = -0.22 + Math.sin(t * 0.45) * 0.18;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.0 + 0.85, 2.35, Math.cos(yaw) * 6.0],
      target: [0.85, 0.15, 0],
      fov: 35,
      floorY: -1.62,
      accent: [0.10, 0.88, 1.0]
    });

    const mountM = M4.compose(-0.62, -0.58, 0.05, 0.18, 0.18, 0, 0.96, 0.96, 0.96);
    const anc = gl3d.drawCoolerMount3D(mountM, {
      bracketP: 1,
      pasteDots: 5,
      showCooler: true,
      coolerLift: 0,
      showAirflow: true,
      showFanHeader: wireOn
    });

    const sFan = gl3d.project3D(anc.fanHeader);
    const sRam = gl3d.project3D(anc.ramSide);
    const sIO = gl3d.project3D(anc.rearIO);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 04 · AIRFLOW & PWM', '风扇进出风面判别口诀 & CPU_FAN 4-Pin 接线', P.cyanBright);

    // 3D 空间实时进出风方向徽标（严守右侧卡片左边界）
    if (sRam.visible) {
      const rx = Math.min(890, Math.max(70, sRam.x - 10));
      K.rrect(ctx, rx, Math.min(760, sRam.y + 18), 166, 36, 18);
      ctx.fillStyle = 'rgba(6, 38, 58, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('◀ 内存侧进冷风', rx + 83, Math.min(760, sRam.y + 18) + 24);
    }
    if (sIO.visible) {
      const ix = Math.max(60, sIO.x - 135);
      K.rrect(ctx, ix, Math.max(168, sIO.y - 44), 166, 36, 18);
      ctx.fillStyle = 'rgba(62, 14, 24, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.coral; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.coral; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('◀ 吹向 I/O 尾排', ix + 83, Math.max(168, sIO.y - 44) + 24);
    }
    if (wireOn && sFan.visible) {
      const fx = Math.min(820, Math.max(260, sFan.x + 28));
      const fy = Math.max(175, sFan.y - 46);
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sFan.x, sFan.y); ctx.lineTo(fx, fy + 18); ctx.stroke();
      K.rrect(ctx, fx, fy, 206, 38, 10);
      ctx.fillStyle = 'rgba(8, 24, 42, 0.94)'; ctx.fill();
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('⚡ CPU_FAN (4-Pin)', fx + 103, fy + 25);
    }

    const cards = [
      {
        start: 0.3, col: P.cyanBright, tag: 'RULE · 1 秒看懂风扇吹向',
        title: '光面无支架 = 进风 ｜ 十字支架面 = 出风',
        l1: '几乎所有正向机箱/散热风扇都符合此规律（反叶扇除外），',
        l2: '侧面边框通常也刻有小箭头标注扇叶旋转与吹风方向！'
      },
      {
        start: c1, col: P.emerald, tag: 'HEADER · 严禁插错风扇口',
        title: '从内存侧吹向尾部 + 线插 CPU_FAN 口',
        l1: '保证与机箱「前进后出」风道同向，绝不与机箱尾风扇对吹！',
        l2: '4Pin PWM 线插主板顶部 CPU_FAN（若只插 SYS_FAN 开机会报错）。'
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

  /* ==================== SCENE 06: 360 一体式水冷防气阻铁律（冷排高于冷头！） ==================== */
  function renderAioGuide(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const yaw = -0.24 + Math.sin(t * 0.45) * 0.20;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.5 + 0.90, 0.85, Math.cos(yaw) * 6.5],
      target: [0.90, 0.25, 0],
      fov: 36,
      floorY: -1.78,
      accent: [0.10, 0.94, 0.62]
    });

    const aioM = M4.compose(-0.68, -0.10, 0, 0.04, 0.22, 0, 0.96, 0.96, 0.96);
    const anc = gl3d.drawAioRig3D(aioM);
    const sRad = gl3d.project3D(anc.radTop);
    const sPump = gl3d.project3D(anc.pump);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'AIO BONUS · ANTI-AIRLOCK', '360 一体式水冷防气阻黄金法则：冷排高于冷头', P.emerald);

    // 3D 高度对比浮标
    if (sRad.visible) {
      const rx = Math.max(80, Math.min(820, sRad.x - 115));
      K.rrect(ctx, rx, Math.max(158, sRad.y - 26), 240, 36, 18);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.mint; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#D1FAE5'; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('▲ 最高点：气泡自然安全汇聚', rx + 120, Math.max(158, sRad.y - 26) + 24);
    }
    if (sPump.visible) {
      const px = Math.max(70, Math.min(780, sPump.x - 105));
      K.rrect(ctx, px, Math.min(780, sPump.y + 62), 216, 36, 18);
      ctx.fillStyle = 'rgba(8, 24, 42, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('● 低位水泵：满液静音长寿', px + 108, Math.min(780, sPump.y + 62) + 24);
    }

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: '✓ RECOMMENDED · 最佳安装位置',
        title: '冷排顶置安装（最高点远高于水冷头）',
        l1: '机箱顶部排风位是 240 / 360 水冷最稳妥的位置：',
        l2: '冷头水泵始终浸泡在满液中，彻底远离气阻与咕噜异响。'
      },
      {
        start: c1, col: P.coral, tag: '✕ FORBIDDEN · 绝对禁止装法',
        title: '严禁把冷排装在机箱底部（低于水冷头）！',
        l1: '空气永远往高处浮！如果冷头变成整条水路的最高点，',
        l2: '气泡全部困死在水泵叶轮里，轻则散热暴跌异响，重则干磨烧泵！',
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
      ctx.restore();
    });
  }

  /* ==================== SCENE 07: EP04 四步复盘 & 下集 EP05 机箱铜柱入箱 3D 预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.8, localT));

    const yaw = -0.26 + Math.sin(t * 0.45) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 7.8 - 1.45, 1.55, Math.cos(yaw) * 7.8],
      target: [-1.45, 0.02, 0],
      fov: 35,
      floorY: -2.05,
      accent: [0.14, 0.84, 1.0]
    });

    // 右侧：EP05 预告 3D 中塔机箱全景（准备把主板稳稳请进机箱！）
    const caseM = M4.compose(0.52, -0.22, 0, 0.04, -0.32 + Math.sin(t * 0.4) * 0.12, 0, 0.72, 0.72, 0.72);
    gl3d.drawCase3D(caseM, { showAirflow: false });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'COMPLETE · EP04', '主板平台总成全部就绪！准备请进机箱', P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    drawGlassCard(ctx, 64, 178, 760, 672, { color: P.emerald, r: 16 });
    ctx.fillStyle = P.mint; ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EP04 RECAP · 散热器安装四步黄金要点', 96, 228);

    const recap = [
      ['01 装背板扣具', 'Intel 穿四孔背板，AM5 留原厂背板拆塑料扣'],
      ['02 五点涂硅脂', '中央绿豆大 + 四角小米粒，勿贪多无需抹平'],
      ['03 撕膜交替拧', '必撕铜底透明膜！左右弹簧螺丝交替各拧 2 圈'],
      ['04 风向接对口', '无支架进风吹向尾排，4Pin 接主板 CPU_FAN']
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

    // 右上方 EP05 预告卡 + 右下方收藏 CTA
    const np = K.easeOutCubic(K.inv(0.45, 1.25, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 900, 178, 956, 152, { color: P.cyanBright, r: 16 });
    K.rrect(ctx, 928, 200, 212, 34, 17);
    ctx.fillStyle = P.cyan; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'center';
    ctx.fillText('NEXT EPISODE · EP05', 1034, 223);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 40px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('机箱铜柱防短路 & 主板入箱', 928, 286);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 20px ${K.FONT_CN}`;
    ctx.fillText('核对 ATX/MATX 多余铜柱 · I/O 挡板防漏 · 对角锁螺丝', 928, 316);

    drawGlassCard(ctx, 900, 764, 956, 78, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 26px ${K.FONT_CN}`; ctx.textAlign = 'center';
    ctx.fillText('★ 收藏《零基础装机必修课》合集 · 一步步带你一次点亮', 1378, 812);
    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'backplate_bracket': return renderBackplateBracket(ctx, st);
        case 'thermal_paste': return renderThermalPaste(ctx, st);
        case 'peel_and_mount': return renderPeelAndMount(ctx, st);
        case 'fan_airflow': return renderFanAirflow(ctx, st);
        case 'aio_guide': return renderAioGuide(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
