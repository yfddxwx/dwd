/* =========================================================================
   episodes/ep09-first-boot/scenes.js —— EP09《首次通电排障实战》真 3D 舞台
   - 全程调用 WebGL2 PBR 3D 首次通电与故障排查总成：
     * drawDebugBootPreview3D：片头 3D 亮屏 POST PASS 显示器 + EZ Debug 四灯动态轮检
     * drawPsuSwitchMacro3D：电源尾部巨型可动「I / O」翘板总开关由 O 拨向 I 通电亮绿动画
     * drawRearIoDisplayRig3D：机箱背面立体透视（✗ 禁插主板核显口 vs ✓ DP 线直插下方独立显卡）
     * drawDdr5TrainRig3D：CPU ↔ DDR5 双通道首次开机自检训练脉冲波（琥珀训练 → 绿灯通过）
     * drawDebugBoardRig3D：主板右上角 EZ Debug 四灯排障板（CPU 红 / DRAM 黄 / VGA 白 / BOOT 绿）+ 截图速查卡
     * drawBiosUsbPreview3D：大结局 EP10 BIOS 亮屏 + Win11 安装 U 盘 3D 预告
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

  // 共用：Debug 四色自检灯底部截图速查栏（Scene 05 & 06 共享，高对比一眼看懂！）
  function drawDebugCheatStrip(ctx, activeIdx) {
    const bx = 64, by = 684, bw = 950, bh = 166;
    drawGlassCard(ctx, bx, by, bw, bh, { color: P.cyanBright, r: 14 });
    ctx.fillStyle = P.cyanBright; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EZ DEBUG LED CHEAT SHEET · 主板右上角四色自检灯速查（建议截图防身！）', bx + 22, by + 30);

    const items = [
      { name: 'CPU 红灯', fix: '查左上 8Pin / CPU 扣具', col: P.coral },
      { name: 'DRAM 黄灯', fix: '等 3 分或重插内存咔哒', col: P.amber },
      { name: 'VGA 白灯', fix: '查显卡入槽 / 供电 / 显示线', col: '#E2E8F0' },
      { name: 'BOOT 绿灯', fix: '硬件全通过！按 DEL 装系统', col: P.emerald }
    ];
    items.forEach((it, i) => {
      const x = bx + 20 + i * 230, y = by + 48, w = 218, h = 98;
      const isAct = i === activeIdx;
      K.rrect(ctx, x, y, w, h, 10);
      ctx.fillStyle = isAct ? K.hexAlpha(it.col, 0.22) : 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = isAct ? it.col : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = isAct ? 2.2 : 1.2;
      ctx.stroke();

      // LED 小圆点指示
      ctx.beginPath();
      ctx.arc(x + 26, y + 30, 8, 0, Math.PI * 2);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 18px ${K.FONT_CN}`; ctx.textAlign = 'left';
      ctx.fillText(it.name, x + 44, y + 36);
      ctx.fillStyle = isAct ? '#F8FAFC' : '#94A3B8'; ctx.font = `600 14px ${K.FONT_CN}`;
      ctx.fillText(it.fix, x + 16, y + 76);
    });
  }

  /* ==================== SCENE 01: EP09 片头 · 亮屏 POST PASS + Debug 四灯 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.0, localT));

    gl3d.beginFrame({
      t,
      eye: [-1.05, 1.15, 6.7],
      target: [-1.05, 0.08, 0],
      fov: 35,
      floorY: -1.48,
      accent: [0.10, 0.95, 0.62]
    });

    const heroM = M4.compose(0.56, -0.02 + Math.sin(t * 1.2) * 0.05, 0, 0.05, -0.14 + Math.sin(t * 0.45) * 0.12, 0, 0.98, 0.98, 0.98);
    gl3d.drawDebugBootPreview3D(heroM);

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
    ctx.fillText('●  3D HARDWARE LAB · EP09 / 10', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('首次通电', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#34D399');
    titleGrad.addColorStop(0.55, '#FBBF24');
    titleGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = titleGrad;
    ctx.fillText('点亮排障实战', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 650, 72, { color: P.emerald, r: 12 });
    ctx.fillStyle = P.emerald; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('电源 I/O 开关 · 线插显卡 · DDR5 自检 · Debug 四灯', 102, 504);

    const steps = [
      { n: '01', t: '开电源I/O', col: P.coral },
      { n: '02', t: '线插显卡', col: P.emerald },
      { n: '03', t: '等内存检', col: P.amber },
      { n: '04', t: '查四色灯', col: P.cyanBright }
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
    ctx.fillText('FIRST BOOT DIAGNOSTICS  ·  GPU OUTPUT  ·  EZ DEBUG LED  ·  3D PBR', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: 开机没反应？先拨开电源尾部「I / O」总开关 ==================== */
  function renderPsuSwitch(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 9.5;

    // 第一段展示处于 O 断电状态，约第 6.5 秒清脆拨向 I 接通总电！
    const switchOnP = K.easeInOutCubic(K.inv(5.8, 7.6, localT));
    const cordP = K.easeOutCubic(K.inv(c1 - 0.5, c1 + 2.2, localT));
    const isOn = switchOnP > 0.65;

    gl3d.beginFrame({
      t,
      eye: [1.05, 0.85, 6.25],
      target: [1.05, 0.02, 0],
      fov: 35,
      floorY: -1.55,
      accent: isOn ? [0.10, 0.95, 0.62] : [1.0, 0.18, 0.26]
    });

    const swM = M4.compose(-0.48, 0.06, 0, 0.10, 0.24 + Math.sin(t * 0.36) * 0.08, 0, 0.96, 0.96, 0.96);
    const pts = gl3d.drawPsuSwitchMacro3D(swM, { switchOnP, cordP: Math.max(0.55, cordP) });
    const sSw = gl3d.project3D(pts.switchPt);
    const sAc = gl3d.project3D(pts.acPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, isOn ? P.emerald : P.coral);
    drawSectionHeader(ctx, 'CHECK 01 · PSU SWITCH', '按开机键毫无反应？90% 只是忘了拨开电源「I / O」总开关！', isOn ? P.emerald : P.coral);

    // 左上角通电状态仪表盘
    drawGlassCard(ctx, 56, 162, 348, 86, { color: isOn ? P.emerald : P.coral, r: 12 });
    ctx.fillStyle = isOn ? P.mint : P.coral;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('PSU REAR ROCKER SWITCH', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 26px ${K.FONT_MONO}`;
    ctx.fillText(isOn ? 'STATE: [ I ] ON · 通电 ✓' : 'STATE: [ O ] OFF · 断电', 78, 228);

    if (sSw.visible) {
      drawPillTag(ctx, sSw.x + 28, sSw.y - 34, isOn ? '✓ 已拨至「I」接通总电源！' : '⚠ 当前在「O」断电档，请拨向 I！', isOn ? P.emerald : P.coral, isOn ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)');
    }
    if (sAc.visible) {
      drawPillTag(ctx, sAc.x + 48, sAc.y + 42, '确认三孔 AC 电源线用力插紧到底', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'TOP 1 ROOKIE MISS · 90% 的无反应真凶',
        title: '电源尾部开关必须拨到「I（通电）」而非「O」',
        l1: '出厂全模组电源为了安全默认拨在「O（断电）」档，很多人插上电就按开机；',
        l2: '记住口诀：竖杠「I」代表 1 通电，圆圈「O」代表 0 断电，拨到 I 才来电！'
      },
      {
        start: c1, col: P.emerald, tag: 'SECOND CHECK · 若仍不转查跳线',
        title: '复查 AC 线插牢与 F_PANEL「POWER SW」跳线',
        l1: '用力把品字电源线按到底并确认插排开关已亮；若仍毫无动静，',
        l2: '核对主板右下角 POWER SW 没插偏，用螺丝刀轻触两针 0.5 秒可测开机！'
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

  /* ==================== SCENE 03: 风扇转却黑屏？显示器线务必插下方独立显卡口 ==================== */
  function renderDisplayPort(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const plugP = K.easeOutCubic(K.inv(c1 - 0.5, c1 + 2.8, localT));

    gl3d.beginFrame({
      t,
      eye: [1.18, 0.45, 7.6],
      target: [1.18, 0.02, 0],
      fov: 35,
      floorY: -1.96,
      accent: [0.10, 0.95, 0.62]
    });

    const rearM = M4.compose(-0.62, 0.02, 0, 0.04, 0.26 + Math.sin(t * 0.36) * 0.08, 0, 0.88, 0.88, 0.88);
    const pts = gl3d.drawRearIoDisplayRig3D(rearM, { plugP });
    const sMb = gl3d.project3D(pts.moboIoPt);
    const sGpu = gl3d.project3D(pts.gpuIoPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'CHECK 02 · DISPLAY PORT', '风扇狂转却黑屏无信号？显示器线务必插下方独立显卡！', P.emerald);

    if (sMb.visible) drawPillTag(ctx, sMb.x + 128, sMb.y - 24, '✗ 严禁插上方主板核显接口！', P.coral, 'rgba(127, 29, 29, 0.94)');
    if (sGpu.visible) drawPillTag(ctx, sGpu.x + 136, sGpu.y + 34, '✓ DP / HDMI 必插横排独立显卡口！', P.emerald, 'rgba(6, 78, 59, 0.94)');

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'NO SIGNAL · 装机界第一大经典乌龙',
        title: '绝对不要把显示器线插进上方主板 I/O 接口！',
        l1: '装有独立显卡时，主板默认关闭或屏蔽板载显示输出；若 CPU 是无核显',
        l2: '型号（如 14600KF / 7500F），插在主板口上无论怎么开机永远黑屏！'
      },
      {
        start: c1, col: P.emerald, tag: 'GPU OUTPUT · 优先选用 DP 线满血输出',
        title: '插进中下方横排独立显卡接口，立刻出画面！',
        l1: '把显示器 DP 线（高刷首选）或 HDMI 线插稳到下方横排显卡不锈钢面板上，',
        l2: '同时核对显示器电源已开且输入源（DP/HDMI）已切到对应通道！'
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

  /* ==================== SCENE 04: DDR5 新平台首次开机自检训练（耐心等 1~3 分钟） ==================== */
  function renderDdr5Training(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const trainP = K.inv(0.5, c1 + 6.5, localT);
    const done = trainP > 0.90;
    const secSim = Math.min(90, Math.round(trainP * 95));

    gl3d.beginFrame({
      t,
      eye: [1.05, 2.38, 6.4],
      target: [1.05, 0.08, 0],
      fov: 35,
      floorY: -1.45,
      accent: done ? [0.10, 0.95, 0.62] : [1.0, 0.68, 0.12]
    });

    const trM = M4.compose(-0.46, 0.04, 0, 0.24, -0.22 + Math.sin(t * 0.36) * 0.08, 0, 0.92, 0.92, 0.92);
    const pts = gl3d.drawDdr5TrainRig3D(trM, { trainP });
    const sLed = gl3d.project3D(pts.ledPt);
    const sBus = gl3d.project3D(pts.busPt);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, done ? P.emerald : P.amber);
    drawSectionHeader(ctx, 'CHECK 03 · DDR5 TRAINING', 'DDR5 新平台首次开机黑屏 1~3 分钟？千万别急着拔电！', done ? P.emerald : P.amber);

    // 左上角 DDR5 训练计时仪表板
    drawGlassCard(ctx, 56, 162, 384, 86, { color: done ? P.emerald : P.amber, r: 12 });
    ctx.fillStyle = done ? P.mint : P.amber;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('DDR5 FIRST COLD BOOT', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 25px ${K.FONT_MONO}`;
    ctx.fillText(done ? 'TRAINING DONE · POST ✓' : `TRAINING... ${secSim}s / 180s`, 78, 228);

    if (sLed.visible) {
      drawPillTag(ctx, sLed.x - 16, sLed.y - 38, done ? '✓ 自检通过，亮屏出 Logo！' : 'DRAM 黄灯亮：正在自动训练时序', done ? P.emerald : P.amber, done ? 'rgba(6, 78, 59, 0.94)' : 'rgba(120, 53, 15, 0.94)');
    }
    if (sBus.visible) {
      drawPillTag(ctx, sBus.x, sBus.y + 38, 'CPU ↔ DDR5 高速阻抗校准通信', P.cyanBright, 'rgba(8, 32, 54, 0.92)');
    }

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'FALSE ALARM · 不是主板或内存坏了！',
        title: 'AM5 / 新酷睿 DDR5 首开黑屏 1~3 分钟属正常',
        l1: 'DDR5 频率极高，首次冷启动或清 BIOS 后主板需逐项校准内存时序，',
        l2: '此时风扇常转、DRAM 黄灯常亮且黑屏，千万别 10 秒没亮就强行断电！'
      },
      {
        start: c1, col: P.emerald, tag: 'PATIENCE · 自动重启一次即点亮',
        title: '耐心等待 1~3 分钟，进 BIOS 后可开秒启优化',
        l1: '等训练完毕主机会自动短暂重启一次并跳出主板 Logo，随后飞速开机；',
        l2: '进入 BIOS 后开启 Memory Context Restore，以后每次开机仅需十几秒！'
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

  /* ==================== SCENE 05: EZ Debug 四灯速查 ①（CPU 红灯 & DRAM 黄灯） ==================== */
  function renderDebugCpuDram(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    // 前半段聚焦 CPU 红灯 (0)，后半段平滑切换至 DRAM 琥珀黄灯 (1)！
    const activeLed = localT > c1 + 4.8 ? 1 : 0;

    gl3d.beginFrame({
      t,
      eye: [1.05, 2.35, 6.2],
      target: [1.05, 0.05, 0],
      fov: 35,
      floorY: -1.45,
      accent: activeLed === 0 ? [1.0, 0.18, 0.26] : [1.0, 0.72, 0.12]
    });

    const dbgM = M4.compose(-0.46, 0.34, 0, 0.26, 0.10 + Math.sin(t * 0.36) * 0.06, 0, 0.92, 0.92, 0.92);
    const { ledPts } = gl3d.drawDebugBoardRig3D(dbgM, { activeLed });
    const curPt = gl3d.project3D(ledPts[activeLed]);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, activeLed === 0 ? P.coral : P.amber);
    drawSectionHeader(ctx, 'DEBUG LED · 1 & 2', '主板右上角 EZ Debug 排障 ①：CPU 红灯 & DRAM 黄灯', activeLed === 0 ? P.coral : P.amber);

    if (curPt.visible) {
      drawPillTag(
        ctx, curPt.x, curPt.y - 120,
        activeLed === 0 ? '● CPU 红灯常亮：查左上 8Pin 供电！' : '● DRAM 黄灯常亮：断电重插内存！',
        activeLed === 0 ? P.coral : P.amber,
        activeLed === 0 ? 'rgba(127, 29, 29, 0.94)' : 'rgba(120, 53, 15, 0.94)'
      );
    }

    drawDebugCheatStrip(ctx, activeLed);

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'LED 01 · CPU 红灯常亮不灭',
        title: '优先检查左上角 CPU 4+4Pin 供电线是否插牢',
        l1: '80% 的 CPU 红灯是因为左上角 8Pin 供电没插到底或电源端松脱；',
        l2: '其次检查散热器螺丝是否压得过紧歪斜，最后断电拆开核对 CPU 针脚！'
      },
      {
        start: c1, col: P.amber, tag: 'LED 02 · DRAM 琥珀黄灯超过 3 分钟',
        title: '90% 是内存条没按出咔哒声，断电重插秒好！',
        l1: 'DDR5 插槽较紧，哪怕一端微翘半毫米都会卡 DRAM 黄灯点不亮；',
        l2: '先断电把内存拔下用橡皮轻擦金手指，单插 1 根在 A2 槽按出清脆咔哒测试！'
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

  /* ==================== SCENE 06: EZ Debug 四灯速查 ②（VGA 白灯 & BOOT 绿灯） ==================== */
  function renderDebugVgaBoot(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const activeLed = localT > c1 ? 3 : 2;

    gl3d.beginFrame({
      t,
      eye: [1.05, 2.35, 6.2],
      target: [1.05, 0.05, 0],
      fov: 35,
      floorY: -1.45,
      accent: activeLed === 2 ? [0.75, 0.90, 1.0] : [0.10, 0.96, 0.62]
    });

    const dbgM = M4.compose(-0.46, 0.34, 0, 0.26, 0.10 + Math.sin(t * 0.36) * 0.06, 0, 0.92, 0.92, 0.92);
    const { ledPts } = gl3d.drawDebugBoardRig3D(dbgM, { activeLed });
    const curPt = gl3d.project3D(ledPts[activeLed]);
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, activeLed === 3 ? P.emerald : P.cyanBright);
    drawSectionHeader(ctx, 'DEBUG LED · 3 & 4', '主板右上角 EZ Debug 排障 ②：VGA 白灯 & BOOT 绿灯', activeLed === 3 ? P.emerald : P.cyanBright);

    if (curPt.visible) {
      drawPillTag(
        ctx, curPt.x, curPt.y - 120,
        activeLed === 2 ? '● VGA 白灯常亮：查显卡供电与入槽！' : '✓ BOOT 绿灯：硬件 100% 正常，准备装系统！',
        activeLed === 2 ? '#E2E8F0' : P.emerald,
        activeLed === 2 ? 'rgba(30, 41, 59, 0.94)' : 'rgba(6, 78, 59, 0.94)'
      );
    }

    drawDebugCheatStrip(ctx, activeLed);

    const cards = [
      {
        start: 0.3, col: '#E2E8F0', tag: 'LED 03 · VGA 白色自检灯常亮',
        title: '检查显卡入槽锁死、12V-2x6 供电与显示器开关',
        l1: '逐一排查：显卡金手指是否完全按到底锁住尾扣、供电线两头是否插紧，',
        l2: '很多时候仅仅是因为显示器没先打开电源导致显卡握手失败亮 VGA 白灯！'
      },
      {
        start: c1, col: P.emerald, tag: 'LED 04 · BOOT 翡翠绿灯常亮 = 好消息！',
        title: '恭喜硬件 100% 通过自检！按 DEL 直接进 BIOS',
        l1: '亮 BOOT 绿灯意味着 CPU、内存、显卡全部正常过关，只是新硬盘是空的；',
        l2: '开机狂按键盘 Delete（或 F2）键即可进入主板 BIOS，准备安装系统！'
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

  /* ==================== SCENE 07: 恭喜一次点亮 & 大结局 EP10 BIOS 与 Win11 安装预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.9, localT));

    gl3d.beginFrame({
      t,
      eye: [-1.05, 1.05, 6.7],
      target: [-1.05, 0.08, 0],
      fov: 35,
      floorY: -1.45,
      accent: [0.12, 0.86, 1.0]
    });

    const finM = M4.compose(0.56, -0.02 + Math.sin(t * 1.2) * 0.05, 0.05, 0.05, -0.10 + Math.sin(t * 0.45) * 0.12, 0, 0.96, 0.96, 0.96);
    gl3d.drawBiosUsbPreview3D(finM);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);

    ctx.save();
    ctx.globalAlpha = enter;
    drawSectionHeader(ctx, 'EP09 COMPLETE · FINALE NEXT', '恭喜一次点亮成功 · 首次通电排障四步速记', P.emerald);

    const recap = [
      '按开机没反应先查电源尾部「I / O」总开关拨向 I 与 AC 电源线插牢',
      '风扇转却黑屏无信号：立刻把显示器线从主板换插到下方独立显卡口',
      'DDR5 新机首次黑屏且黄灯亮 1~3 分钟属正常自检训练，切忌强行断电',
      '看右上角 EZ Debug 四灯秒锁真凶：CPU 红 · DRAM 黄 · VGA 白 · BOOT 绿'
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
    drawGlassCard(ctx, 72, 578, 826, 224, { color: P.cyanBright, r: 16 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(72, 578, 7, 224);
    ctx.fillStyle = P.cyanBright; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('GRAND FINALE · 本系列大结局！', 102, 620);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 34px ${K.FONT_CN}`;
    ctx.fillText('EP10 · BIOS 必改三项与原版 Win11 安装', 102, 672);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 21px ${K.FONT_CN}`;
    ctx.fillText('开 XMP / EXPO 跑满频率 · ReBAR · PWM 风扇曲线 · 零广告装系统', 102, 722);
    ctx.fillStyle = P.gold; ctx.font = `800 20px ${K.FONT_CN}`;
    ctx.fillText('★ 点赞 + 收藏合集，下集大结局让你的新主机满血起飞！', 102, 770);
    ctx.restore();

    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'psu_switch': return renderPsuSwitch(ctx, st);
        case 'display_port': return renderDisplayPort(ctx, st);
        case 'ddr5_training': return renderDdr5Training(ctx, st);
        case 'debug_cpu_dram': return renderDebugCpuDram(ctx, st);
        case 'debug_vga_boot': return renderDebugVgaBoot(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
