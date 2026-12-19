/* =========================================================================
   episodes/ep02-cpu-mobo/scenes.js —— EP02《CPU 与主板安装实战》真 3D WebGL2 PBR 舞台
   全程采用自研联动 3D LGA 插槽总成：
   - 真实 3D 压杆下压 → 外拨 → 抬起 130° → 压盖掀开 112°
   - 3D 金色微针脚矩阵红线围栏 + CPU 捏边手势示范
   - 金三角 + 两侧防呆凹槽三激光精准垂直落位
   - 压杆阻尼条 + 黑色塑料保护盖实时抛物线弹飞 3D 特效！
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
    ctx.fillStyle = active ? 'rgba(9, 15, 28, 0.80)' : 'rgba(7, 11, 20, 0.56)';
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

  /* ==================== SCENE 01: EP02 实战导览 · 主板纸盒与 3D CPU 悬停 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    const camYaw = -0.34 + Math.sin(t * 0.42) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.8 - 1.35, 2.55, Math.cos(camYaw) * 6.8],
      target: [-1.15, -0.05, 0],
      fov: 35,
      floorY: -1.95,
      accent: [0.14, 0.84, 1.0]
    });

    // 右侧：主板平放在原装干燥纸盒上，巨型镀镍 3D CPU 悬浮在 LGA 插槽正上方
    const boxM = M4.compose(0.55, -1.18, 0, 0.08, -0.28 + Math.sin(t * 0.35) * 0.08, 0, 0.96, 0.96, 0.96);
    gl3d.box(boxM, 0, 0, 0, 2.82, 0.54, 3.25, { color: [0.34, 0.17, 0.05], met: 0.06, rough: 0.78, tex: 10 });
    const mbTop = M4.mul(boxM, M4.compose(0, 0.32, 0, 0, 0, 0, 0.92, 0.92, 0.92));
    gl3d.drawMotherboard3D(mbTop, { highlight: 'cpu' });

    const hover = 0.85 + Math.sin(t * 2.4) * 0.16;
    gl3d.drawCPU3D(M4.mul(mbTop, M4.compose(-0.18, 0.16 + hover, -0.48, 0.08, Math.sin(t * 0.6) * 0.12, 0, 1.18, 1.18, 1.18)), { glow: 1.4 });
    // 金三角垂直光柱
    gl3d.cyl(mbTop, -0.52, 0.16 + hover * 0.5, -0.14, 0.016, hover, { color: [1.0, 0.85, 0.14], emis: [1.0, 0.82, 0.08], emisStr: 2.0 });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyan);

    // 左侧片头英雄锁屏
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 384, 40, 20);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.cyanBright;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP02 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('CPU 与主板', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 560, 420);
    titleGrad.addColorStop(0, '#38BDF8');
    titleGrad.addColorStop(0.55, '#FACC15');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('零失误安装实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 624, 72, { color: P.gold, r: 12 });
    ctx.fillStyle = P.gold;
    ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('LGA 针脚防歪指南 · 金三角对齐 · 压杆弹盖', 102, 504);

    // 4 步标准流程徽章
    const steps = [
      { n: '01', t: '抬杆开盖', col: P.cyan },
      { n: '02', t: '捏边对角', col: P.gold },
      { n: '03', t: '水平轻放', col: P.emerald },
      { n: '04', t: '压杆弹盖', col: P.amber }
    ];
    steps.forEach((s, i) => {
      const sp = K.easeOutCubic(K.inv(0.75 + i * 0.16, 1.3 + i * 0.16, localT));
      ctx.save();
      ctx.globalAlpha = sp;
      const bx = 76 + i * 160, by = 568 + (1 - sp) * 18;
      drawGlassCard(ctx, bx, by, 148, 86, { color: s.col, r: 12 });
      ctx.fillStyle = s.col; ctx.font = `800 16px ${K.FONT_MONO}`;
      ctx.fillText(s.n, bx + 16, by + 30);
      ctx.fillStyle = '#F1F5F9'; ctx.font = `800 20px ${K.FONT_CN}`;
      ctx.fillText(s.t, bx + 16, by + 63);
      ctx.restore();
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px ${K.FONT_MONO}`;
    ctx.fillText('INTEL LGA1700 / 1851  ·  AMD AM5  ·  3D ARTICULATED SOCKET', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 3D 联动机构 · 解锁压杆与掀开压盖（黑盖不掰！） ==================== */
  function renderUnlockLever(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;

    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;
    const c2 = sceneCues[2] ? sceneCues[2].start - st.scene.start : 15.0;

    // 真实联动时序：先向右拨出锁钩 → 再抬起压杆 130° → 再掀开金属压盖 112°（黑盖全程留着！）
    const pOut = K.easeInOutCubic(K.inv(c1 + 0.8, c1 + 2.0, localT));
    const pLever = K.easeInOutCubic(K.inv(c1 + 2.0, c1 + 4.4, localT));
    const pPlate = K.easeInOutCubic(K.inv(c1 + 4.0, c1 + 6.2, localT));

    const yaw = 0.40 + Math.sin(t * 0.42) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.9 + 0.85, 2.70, Math.cos(yaw) * 5.9],
      target: [0.85, 0.30, 0],
      fov: 36,
      floorY: -1.55,
      accent: localT > c2 ? [1.0, 0.36, 0.30] : [0.14, 0.84, 1.0]
    });

    const sockM = M4.compose(-0.55, -0.42, 0, 0.10, -0.25, 0, 0.96, 0.96, 0.96);
    const anc = gl3d.drawSocketMechanism3D(sockM, {
      leverOut: pOut * (1 - pLever * 0.4),
      leverOpen: pLever,
      plateOpen: pPlate,
      capState: 'on',
      showCPU: false
    });

    const sLever = gl3d.project3D(anc.leverTip);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, localT > c2 ? P.coral : P.cyan);
    drawSectionHeader(ctx, 'STEP 01 · UNLOCK ILM', '解锁 LGA 压杆三连动作 & 保护盖铁律', P.cyan);

    // 3D 实时跟踪压杆手柄精巧胶囊（严守右侧卡片左边界 X <= 1050，零遮挡！）
    if (localT >= c1 - 0.3 && localT < c2 && sLever.visible) {
      const lp = K.easeOutCubic(K.inv(c1 - 0.3, c1 + 0.6, localT));
      ctx.save();
      ctx.globalAlpha = lp;
      const lx = Math.min(820, Math.max(90, sLever.x + 28));
      const ly = Math.max(165, Math.min(760, sLever.y - 20));
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sLever.x, sLever.y, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sLever.x + 8, sLever.y); ctx.lineTo(lx, ly + 18); ctx.stroke();
      K.rrect(ctx, lx, ly, 232, 38, 10);
      ctx.fillStyle = 'rgba(8, 18, 34, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = P.cyanBright; ctx.font = `800 16px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('⚡ 不锈钢压杆操作柄', lx + 116, ly + 25);
      ctx.restore();
    }

    // 右侧分步动作卡片（人工分行排版，彻底杜绝孤字标点换行）
    const steps = [
      {
        start: 0.3, col: P.cyan, tag: 'ARCHITECTURE · LGA 统一规范',
        title: 'Intel 与 AMD AM5 针脚都在主板上',
        l1: 'CPU 背面为平整镀金触点，主板插槽内才是精密弹性针脚，',
        l2: '两家主流平台装机手法现已完全统一！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'ACTION · 解锁三连动作',
        title: '先下压 → 向外拨出锁钩 → 抬杆掀盖',
        l1: '向右轻拨避开 L 型金属锁钩后，将不锈钢压杆向上抬起，',
        l2: '并顺势掀起带黑盖的金属压框。'
      },
      {
        start: c2, col: P.coral, tag: 'WARNING · 绝对不要提前抠黑盖！',
        title: '黑色塑料保护盖先留着别手掰！',
        l1: '保护盖扣在压盖上可防手滑误碰针脚，',
        l2: '稍后锁紧压杆时它会自动弹飞，无需手动硬掰！',
        danger: true
      }
    ];
    steps.forEach((s, i) => {
      const p = K.easeOutCubic(K.inv(s.start, s.start + 0.75, localT));
      const x = 1090, y = 210 + i * 224, w = 770, h = 198;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.20, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: s.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = s.col; ctx.fillRect(x, y + 18, 6, h - 36);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(s.tag, x + 26, y + 44);
      ctx.fillStyle = s.danger ? '#FCA5A5' : '#F8FAFC';
      ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(s.title, x + 26, y + 90);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(s.l1, x + 26, y + 138);
      ctx.fillText(s.l2, x + 26, y + 170);
      ctx.restore();
    });
  }

  /* ==================== SCENE 03: 绝对红线 · LGA 金针阵列微距防歪规范 ==================== */
  function renderPinSafety(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;
    const gripPhase = K.easeOutCubic(K.inv(c1 - 0.3, c1 + 0.9, localT));

    // 低角度微距环绕：整体上移留出底部两张警示卡空间，让红色激光针脚区与 CPU 绿色捏边 100% 完整露出！
    const yaw = -0.18 + Math.sin(t * 0.55) * 0.18;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.4, 2.75, Math.cos(yaw) * 6.4],
      target: [0.0, -0.32, 0],
      fov: 35,
      floorY: -1.85,
      accent: gripPhase > 0.4 ? [0.12, 0.92, 0.62] : [1.0, 0.18, 0.26]
    });

    // 左：完全打开的 3D LGA 插槽 + 红色发光禁碰围栏（上移避免被左下警示牌遮挡）
    const sockM = M4.compose(-1.25, -0.05, 0.05, 0.28, 0.26, 0, 0.86, 0.86, 0.86);
    const anc = gl3d.drawSocketMechanism3D(sockM, {
      leverOpen: 1, plateOpen: 1, capState: 'on', showCPU: false, pinAlert: true
    });

    // 右：悬浮展示的 3D CPU + 两侧绿色安全捏持发光夹爪！
    const cpuRoot = M4.compose(1.65, 0.42 + Math.sin(t * 2.2) * 0.07, 0.35, 0.54, -0.32 + Math.sin(t * 0.7) * 0.22, 0.08, 1.72, 1.72, 1.72);
    gl3d.drawCPU3D(cpuRoot, { glow: 0.9 });
    // 两侧翠绿发光手势抓握夹条（只捏左右绿边！）
    if (gripPhase > 0.05) {
      const gripMat = { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 1.9, transparent: true, alpha: 0.85 * gripPhase };
      gl3d.box(cpuRoot, -0.40, 0, 0, 0.06, 0.14, 0.44, gripMat);
      gl3d.box(cpuRoot,  0.40, 0, 0, 0.06, 0.14, 0.44, gripMat);
    }

    const pSocket = gl3d.project3D(anc.socketCenter);
    const pCpu = gl3d.project3D([1.65, -0.22, 0.35]);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.red);
    drawSectionHeader(ctx, 'CRITICAL · PIN SAFETY', 'LGA 针脚防歪绝对红线与正确抓握姿势', P.coral);

    // 左下红色警示牌（针脚禁区）
    drawGlassCard(ctx, 72, 680, 680, 178, { color: P.red, r: 14 });
    ctx.fillStyle = P.red; ctx.fillRect(72, 680, 7, 178);
    ctx.fillStyle = P.coral; ctx.font = `900 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('✕  DO NOT TOUCH · 严禁触碰针脚区', 100, 718);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 25px ${K.FONT_CN}`;
    ctx.fillText('严禁手摸、严禁纸巾擦灰、严禁工具悬空', 100, 762);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 18px ${K.FONT_CN}`;
    ctx.fillText('针脚呈微米级斜向排布，纸巾纤维极易勾歪导致内存失灵或不开机。', 100, 804);
    ctx.fillStyle = '#FCA5A5'; ctx.font = `700 17px ${K.FONT_CN}`;
    ctx.fillText('若不慎落灰，仅可用气吹远距离轻吹！', 100, 838);

    // 右下绿色正确抓握卡
    ctx.save();
    ctx.globalAlpha = K.lerp(0.25, 1, gripPhase);
    drawGlassCard(ctx, 1140, 680, 710, 178, { color: P.emerald, active: gripPhase > 0.2, r: 14 });
    ctx.fillStyle = P.emerald; ctx.fillRect(1140, 680, 7, 178);
    ctx.fillStyle = P.mint; ctx.font = `900 17px ${K.FONT_MONO}`;
    ctx.fillText('✓  PROPER GRIP · 标准防静电手势', 1168, 718);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 25px ${K.FONT_CN}`;
    ctx.fillText('大拇指与食指，稳稳捏住两侧绿色 PCB 边缘', 1168, 762);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 18px ${K.FONT_CN}`;
    ctx.fillText('绝不触碰 CPU 背面镀金触点，防止手汗油脂氧化造成接触不良。', 1168, 804);
    if (gripPhase > 0.7) K.drawCheckBadge(ctx, 1808, 720, 20, P.emerald, (gripPhase - 0.7) * 3.3);
    ctx.restore();

    // 3D 插槽正上方浮空红色标签
    if (pSocket.visible) {
      K.rrect(ctx, pSocket.x - 110, Math.max(152, pSocket.y - 165), 220, 34, 17);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.88)'; ctx.fill();
      ctx.strokeStyle = P.red; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#FECACA'; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('⚠ 上千根精密斜向金针', pSocket.x, Math.max(152, pSocket.y - 165) + 23);
    }
    if (pCpu.visible && gripPhase > 0.3) {
      K.rrect(ctx, pCpu.x - 102, Math.min(625, pCpu.y), 204, 34, 17);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.90)'; ctx.fill();
      ctx.strokeStyle = P.mint; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#D1FAE5'; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('✓ 只捏绿色基板两侧', pCpu.x, Math.min(625, pCpu.y) + 23);
    }
  }

  /* ==================== SCENE 04: 3D 三激光精准对位与垂直轻放落座 ==================== */
  function renderAlignDrop(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;
    const c2 = sceneCues[2] ? sceneCues[2].start - st.scene.start : 14.5;

    // CPU 前两句悬停展示金三角 + 两侧防呆凹槽三道对齐激光，第三句平滑垂直轻放落座！
    const dropP = K.easeInOutCubic(K.inv(c2 + 0.3, c2 + 2.8, localT));
    const cpuLift = K.lerp(1.05 + Math.sin(t * 2.2) * 0.06, 0.0, dropP);

    const yaw = -0.24 + Math.sin(t * 0.38) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.0 + 0.85, 2.75, Math.cos(yaw) * 6.0],
      target: [0.85, 0.22, 0],
      fov: 35,
      floorY: -1.55,
      accent: dropP > 0.9 ? [0.10, 0.94, 0.62] : [1.0, 0.78, 0.12]
    });

    const sockM = M4.compose(-0.55, -0.46, 0.08, 0.14, 0.22, 0, 0.96, 0.96, 0.96);
    const anc = gl3d.drawSocketMechanism3D(sockM, {
      leverOpen: 1, plateOpen: 1, capState: 'on',
      showCPU: true, cpuLift, showLasers: true
    });

    const sTri = gl3d.project3D(anc.triangle);
    const sNotch = gl3d.project3D(anc.notchR);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, dropP > 0.9 ? P.emerald : P.gold);
    drawSectionHeader(ctx, 'STEP 02 · ALIGN & SEAT', '双重防呆精准对位 · 水平垂直轻放落座', P.gold);

    // 激光标线实时指向金三角 & 两侧防呆凸起
    if (sTri.visible && dropP < 0.85) {
      K.drawCallout(ctx, sTri.x, sTri.y, 440, 748, '基准 ① 金色三角标对齐', 'CPU 与插座左下角金三角重合', P.gold, K.inv(0.4, 1.4, localT), true);
    }
    if (sNotch.visible && localT > c1 - 0.3 && dropP < 0.85) {
      K.drawCallout(ctx, sNotch.x, sNotch.y, 1085, 290, '基准 ② 两侧防呆凹槽咬合', '基板半圆缺口精准对准插座定位柱', P.cyanBright, K.inv(c1 - 0.3, c1 + 0.8, localT), false);
    }

    // 右侧三步对位操作卡（清晰手工断行，绝不拆断数字 100%）
    const cards = [
      {
        start: 0.3, col: P.gold, tag: 'CHECK 01 · 金三角对齐',
        title: '认准左下角金色小三角',
        l1: '不管 Intel 还是 AMD 平台，主板插座与 CPU 基板的',
        l2: '金色小三角永远严格一一对应！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'CHECK 02 · 防呆凹槽',
        title: '核对基板两侧半圆凹槽',
        l1: '两侧非对称缺口与插座凸起定位键自动防反，',
        l2: '方向放反根本无法平整落入插座。'
      },
      {
        start: c2, col: P.emerald, tag: 'CHECK 03 · 零压力落座',
        title: '保持水平轻放，严禁按压！',
        l1: '依靠 CPU 自重垂直轻放落座，指尖轻晃半毫米',
        l2: '完全卡死不移位，即代表 100% 严丝合缝！',
        done: dropP > 0.92
      }
    ];
    cards.forEach((c, i) => {
      const p = K.easeOutCubic(K.inv(c.start, c.start + 0.75, localT));
      const x = 1090, y = 212 + i * 224, w = 770, h = 196;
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
      if (c.done) K.drawCheckBadge(ctx, x + w - 42, y + 44, 20, P.emerald, 1);
      ctx.restore();
    });
  }

  /* ==================== SCENE 05: 高能名场面 · 合盖压杆阻尼 + 黑盖 3D 自动弹飞！ ==================== */
  function renderLockPop(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;
    const c2 = sceneCues[2] ? sceneCues[2].start - st.scene.start : 15.5;

    // 真实 3D 联动顺序：
    // 1) 金属压盖先合拢 (0..3.5s)
    // 2) 不锈钢压杆缓缓下压感受阻尼 (c1..c2)
    // 3) 压杆卡入锁钩瞬间（c2），黑色塑料保护盖“啪嗒”抛物线弹飞！！
    const plateClose = K.easeInOutCubic(K.inv(0.5, 3.6, localT));
    const leverClose = K.easeInOutCubic(K.inv(c1 - 0.2, c2 + 0.4, localT));
    const popStart = c2 - 0.15;
    const popProg = K.easeOutCubic(K.inv(popStart, popStart + 1.85, localT));
    const isPopped = localT >= popStart;

    const yaw = 0.28 - leverClose * 0.22 + Math.sin(t * 0.4) * 0.12;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 5.4 + 0.80, 2.35, Math.cos(yaw) * 5.4],
      target: [0.80, 0.20, 0],
      fov: 36,
      floorY: -1.45,
      accent: isPopped ? [0.10, 0.94, 0.62] : [1.0, 0.65, 0.12]
    });

    const sockM = M4.compose(-0.65, -0.40, 0.05, 0.12, -0.22, 0, 1.04, 1.04, 1.04);
    gl3d.drawSocketMechanism3D(sockM, {
      leverOpen: 1 - leverClose,
      leverOut: Math.sin(leverClose * Math.PI) * 0.6,
      plateOpen: 1 - plateClose,
      capState: isPopped ? 'pop' : 'on',
      capPop: popProg,
      showCPU: true,
      cpuLift: 0
    });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, isPopped ? P.emerald : P.amber);
    drawSectionHeader(ctx, 'STEP 03 · LOCK & POP', '压杆阻尼手感解析 & 保护盖自动弹飞！', isPopped ? P.emerald : P.amber);

    // 右侧：压杆阻尼仪表盘 + 三段式操作解说
    drawGlassCard(ctx, 1110, 196, 748, 224, { color: isPopped ? P.emerald : P.amber, r: 16 });
    ctx.fillStyle = isPopped ? P.mint : P.gold;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('FORCE METER · 压杆下压阻尼实时监测', 1138, 234);

    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 30px ${K.FONT_CN}`;
    ctx.fillText(isPopped ? '✓ 锁钩已扣死 · 黑盖自动弹出！' : '压杆阻尼较大 + 轻微「咯吱声」= 正常！', 1138, 282);

    // 实时动态阻尼进度条
    const barX = 1138, barY = 312, barW = 692, barH = 24;
    K.rrect(ctx, barX, barY, barW, barH, 12);
    ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();

    const fillW = Math.max(24, barW * leverClose);
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    barGrad.addColorStop(0, P.cyan);
    barGrad.addColorStop(0.65, P.amber);
    barGrad.addColorStop(1, P.emerald);
    K.rrect(ctx, barX, barY, fillW, barH, 12);
    ctx.fillStyle = barGrad; ctx.fill();

    ctx.fillStyle = '#94A3B8'; ctx.font = `600 17px ${K.FONT_CN}`;
    ctx.fillText('原因：1700+ 根弹性针脚同时均匀受压产生回弹阻力，对准三角标即可果断下压。', 1138, 384);

    // 下方两张状态卡
    const pPop = K.easeOutCubic(K.inv(c2 - 0.2, c2 + 0.6, localT));
    drawGlassCard(ctx, 1110, 452, 748, 178, { color: P.cyanBright, active: localT < c2, r: 14 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(1110, 468, 6, 146);
    ctx.font = `800 15px ${K.FONT_MONO}`;
    ctx.fillText('MOTION · 锁紧动作要领', 1138, 494);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `800 26px ${K.FONT_CN}`;
    ctx.fillText('匀速向下压到底 → 向内侧轻轻卡进金属钩', 1138, 538);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 18px ${K.FONT_CN}`;
    ctx.fillText('先确认金属压盖前舌已准确压在限位螺丝下方，再匀速按下右侧压杆。', 1138, 584);

    ctx.save();
    ctx.globalAlpha = K.lerp(0.24, 1, pPop);
    drawGlassCard(ctx, 1110, 660, 748, 192, { color: P.emerald, active: isPopped, r: 14 });
    ctx.fillStyle = P.emerald; ctx.fillRect(1110, 676, 6, 160);
    ctx.font = `800 15px ${K.FONT_MONO}`;
    ctx.fillText('AUTO EJECT · 标志性完工信号', 1138, 702);
    ctx.fillStyle = P.mint; ctx.font = `900 28px ${K.FONT_CN}`;
    ctx.fillText('黑色塑料保护盖自动「啪嗒」弹飞！', 1138, 748);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
    ctx.fillText('黑盖弹出即表明压力到位、CPU 完美锁死，千万收好这块黑盖别弄丢！', 1138, 796);
    if (isPopped) K.drawCheckBadge(ctx, 1816, 706, 20, P.emerald, pPop);
    ctx.restore();
  }

  /* ==================== SCENE 06: 装后三项自查 & 黑盖保修铁律 ==================== */
  function renderSanityCheck(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;
    const warnActive = localT >= c1 - 0.3;

    const yaw = -0.22 + Math.sin(t * 0.45) * 0.20;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.0 + 0.75, 2.35, Math.cos(yaw) * 6.0],
      target: [0.75, -0.05, 0],
      fov: 35,
      floorY: -1.55,
      accent: warnActive ? [1.0, 0.56, 0.10] : [0.10, 0.94, 0.62]
    });

    // 左：已完美锁定的 3D CPU + 插槽，正上方悬浮旋转弹出保管的黑色保护盖（完全露出零遮挡！）
    const sockM = M4.compose(-0.62, -0.78, 0.05, 0.16, 0.20, 0, 0.92, 0.92, 0.92);
    const anc = gl3d.drawSocketMechanism3D(sockM, {
      leverOpen: 0, plateOpen: 0, capState: 'aside', showCPU: true, cpuLift: 0
    });
    const pCap = gl3d.project3D(anc.capAside);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, warnActive ? P.amber : P.emerald);
    drawSectionHeader(ctx, 'STEP 04 · VERIFY & RMA', '5 秒完工自查三件套 & 售后保修铁律', P.emerald);

    // 悬浮黑盖旁侧清晰醒目的保修警示胶囊（严守右侧卡片左边界！）
    if (pCap.visible) {
      const cx = Math.min(820, Math.max(170, pCap.x + 175));
      const cy = Math.max(180, pCap.y - 18);
      ctx.strokeStyle = P.amber; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pCap.x + 56, pCap.y); ctx.lineTo(cx, cy + 18); ctx.stroke();
      K.rrect(ctx, cx, cy, 224, 38, 19);
      ctx.fillStyle = 'rgba(120, 53, 15, 0.92)'; ctx.fill();
      ctx.strokeStyle = P.amber; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText('★ 售后必备 · 装回主板盒', cx + 112, cy + 25);
    }

    // 右侧 3 项自查 + 底部保修红框
    const checks = [
      { start: 0.4, num: 'CHECK 01', title: 'CPU 金属顶盖四周水平无翘角', sub: '与金属压框完美齐平，无任何偏斜或缝隙。' },
      { start: 2.2, num: 'CHECK 02', title: '右侧不锈钢压杆彻底卡进锁钩下方', sub: '松手后压杆稳稳固定，绝不回弹翘起。' },
      { start: 4.0, num: 'CHECK 03', title: '将弹出的黑色保护盖装回主板原装盒', sub: '连同主板静电袋与配件袋一起妥善收纳。' }
    ];
    checks.forEach((ck, i) => {
      const p = K.easeOutCubic(K.inv(ck.start, ck.start + 0.7, localT));
      const x = 1090, y = 186 + i * 158, w = 768, h = 138;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.22, 1, p);
      drawGlassCard(ctx, x, y, w, h, { color: P.emerald, active: p > 0.2, r: 14 });
      K.drawCheckBadge(ctx, x + 46, y + h / 2, 22, P.emerald, p);
      ctx.fillStyle = P.mint; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(ck.num, x + 88, y + 40);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 25px ${K.FONT_CN}`;
      ctx.fillText(ck.title, x + 88, y + 78);
      ctx.fillStyle = '#94A3B8'; ctx.font = `500 17px ${K.FONT_CN}`;
      ctx.fillText(ck.sub, x + 88, y + 114);
      ctx.restore();
    });

    // 底部醒目红色售后保修警告大卡
    const wp = K.easeOutCubic(K.inv(c1 - 0.3, c1 + 0.5, localT));
    ctx.save();
    ctx.globalAlpha = K.lerp(0.22, 1, wp);
    drawGlassCard(ctx, 1090, 672, 768, 178, { color: P.red, active: warnActive, r: 14 });
    ctx.fillStyle = P.red; ctx.fillRect(1090, 672, 7, 178);
    ctx.fillStyle = P.coral; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('⚠  WARRANTY ALERT · 主板售后铁律', 1118, 712);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 28px ${K.FONT_CN}`;
    ctx.fillText('千万别把黑盖扔垃圾桶！缺盖返修可能拒保！', 1118, 760);
    ctx.fillStyle = '#FECACA'; ctx.font = `500 18px ${K.FONT_CN}`;
    ctx.fillText('寄修或二手出售主板时，必须先装回此黑盖保护 LGA 针脚不被快递压毁。', 1118, 808);
    ctx.restore();
  }

  /* ==================== SCENE 07: EP02 四步口诀总结 & EP03 3D 内存/固态预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.8, localT));

    const yaw = -0.24 + Math.sin(t * 0.5) * 0.18;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.2 - 1.15, 2.35, Math.cos(yaw) * 6.2],
      target: [-1.15, 0.02, 0],
      fov: 34,
      floorY: -1.78,
      accent: [0.10, 0.94, 0.62]
    });

    // 右侧：EP03 预告 3D 场景 —— 已装好 CPU 的主板 + 两根 RGB DDR5 悬停在 A2/B2 上方 + M.2 固态 25° 斜插待命！
    const mbM = M4.compose(0.45, -0.58, 0.10, 0.28, -0.32 + Math.sin(t * 0.45) * 0.14, 0, 1.0, 1.0, 1.0);
    gl3d.drawMotherboard3D(mbM, { highlight: 'ram', ramA2B2: true });
    gl3d.drawCPU3D(M4.mul(mbM, M4.compose(-0.18, 0.14, -0.48)));
    const bob = 0.55 + Math.sin(t * 2.5) * 0.14;
    gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 1, 0.18 + bob, -0.50)));
    gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 3, 0.18 + bob, -0.50)));
    gl3d.drawM2SSD3D(M4.mul(mbM, M4.compose(-0.22, 0.34 + Math.sin(t * 2.5 + 1.2) * 0.08, 0.24, 0, 0, -0.38)), { glow: true });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'COMPLETE · EP02', '恭喜攻克装机最紧张的一关！', P.emerald);

    // 左侧：EP02 四步口诀复盘卡
    ctx.save();
    ctx.globalAlpha = enter;
    drawGlassCard(ctx, 64, 178, 760, 672, { color: P.emerald, r: 16 });
    ctx.fillStyle = P.mint; ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EP02 RECAP · CPU 安装四步黄金口诀', 96, 228);

    const recap = [
      ['01 抬杆开盖', '先下压外拨抬起压杆，压盖黑盖别手掰'],
      ['02 捏边对角', '只捏绿边，金三角 + 两侧防呆凹槽双确认'],
      ['03 水平轻放', '垂直轻放严禁按压，轻晃半毫米卡死不移'],
      ['04 压杆弹盖', '硬阻尼咯吱声正常，锁紧弹盖并收好黑盖']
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

    // 右上方 EP03 预告卡 + 右下方收藏 CTA
    const np = K.easeOutCubic(K.inv(0.45, 1.25, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 900, 178, 956, 152, { color: P.mint, r: 16 });
    K.rrect(ctx, 928, 200, 212, 34, 17);
    ctx.fillStyle = P.emerald; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'center';
    ctx.fillText('NEXT EPISODE · EP03', 1034, 223);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 40px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('内存与 M.2 固态安装实战', 928, 286);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 20px ${K.FONT_CN}`;
    ctx.fillText('A2/B2 双通道插法 · 听见清脆咔哒声 · M.2 散热贴蓝膜避坑', 928, 316);

    drawGlassCard(ctx, 900, 764, 956, 78, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 26px ${K.FONT_CN}`; ctx.textAlign = 'center';
    ctx.fillText('★ 收藏《零基础装机必修课》合集 · 一步步带你一次点亮', 1378, 812);
    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'unlock_lever': return renderUnlockLever(ctx, st);
        case 'pin_safety': return renderPinSafety(ctx, st);
        case 'align_drop': return renderAlignDrop(ctx, st);
        case 'lock_pop': return renderLockPop(ctx, st);
        case 'sanity_check': return renderSanityCheck(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
