/* =========================================================================
   episodes/ep10-bios-os/scenes.js —— EP10《BIOS 必改三项与装系统实战》（全系列大结局）
   - 全程调用 WebGL2 PBR 3D 调优与终章收官总成：
     * drawBiosUsbPreview3D：终章片头 BIOS 亮屏 + 金属 Win11 启动 U 盘
     * drawXmpBoostRig3D：DDR5 双条 RGB 内存 4800 → 6000 MT/s 一键 XMP/EXPO 满血跃升台
     * drawRebarFanRig3D：CPU ↔ 显卡全显存直通 Resizable BAR 通道 + 3D PWM 静音风扇 + 2D 温控曲线图
     * drawUsbBootInstallRig3D：原版 Win11 U 盘滑入主板背部蓝色 USB 3.0 口动画
     * drawDriverStackRig3D：四层黄金驱动与高刷栈（芯片组 → 显卡驱动 → 更新 → 60Hz→240Hz 高刷！）
     * drawCase3D：全机风道神机 3 分钟体检验收（CPU/GPU 温度 + 6000MT/s 实时遥测看板）
     * drawGrandFinaleRig3D：全系列 10 集大圆满毕业合影 + EP01~EP10 全通关勋章墙！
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

  /* ==================== SCENE 01: EP10 大结局片头 · BIOS 亮屏 + Win11 安装 U 盘 ==================== */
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
      accent: [0.12, 0.86, 1.0]
    });

    const heroM = M4.compose(0.58, -0.02 + Math.sin(t * 1.2) * 0.05, 0, 0.05, -0.14 + Math.sin(t * 0.45) * 0.12, 0, 0.98, 0.98, 0.98);
    gl3d.drawBiosUsbPreview3D(heroM);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-28 * (1 - enter), 0);

    K.rrect(ctx, 76, 174, 424, 40, 20);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.gold;
    ctx.font = `800 16px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('★  GRAND FINALE · EP10 / 10 收官', 100, 200);

    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 78px ${K.FONT_CN}`;
    ctx.fillText('BIOS 与装系统', 72, 314);
    const titleGrad = ctx.createLinearGradient(72, 330, 580, 420);
    titleGrad.addColorStop(0, '#38BDF8');
    titleGrad.addColorStop(0.50, '#FBBF24');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('满血起飞大结局', 72, 412);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 460, 650, 72, { color: P.cyanBright, r: 12 });
    ctx.fillStyle = P.cyanBright; ctx.fillRect(76, 460, 6, 72);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `700 25px ${K.FONT_CN}`;
    ctx.fillText('XMP/EXPO · ReBAR 调扇 · 纯净 Win11 · 驱动高刷', 102, 504);

    const steps = [
      { n: '01', t: '内存满频', col: P.amber },
      { n: '02', t: '显存调扇', col: P.emerald },
      { n: '03', t: '纯净Win11', col: P.cyanBright },
      { n: '04', t: '高刷收工', col: P.violet }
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
    ctx.fillText('BIOS XMP/EXPO  ·  RESIZABLE BAR  ·  OFFICIAL WIN11  ·  240HZ READY', 76, 706);
    ctx.restore();
  }

  /* ==================== SCENE 02: BIOS 必改 ① · 开启 XMP / EXPO 跑满 6000MT/s ==================== */
  function renderBiosXmp(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 10.5;

    const boostP = K.easeInOutCubic(K.inv(c1 + 0.5, c1 + 4.0, localT));
    const boosted = boostP > 0.72;
    const curFreq = Math.round(4800 + boostP * 1200);

    gl3d.beginFrame({
      t,
      eye: [1.05, 1.85, 6.2],
      target: [1.05, 0.12, 0],
      fov: 35,
      floorY: -1.45,
      accent: boosted ? [0.10, 0.96, 0.68] : [1.0, 0.68, 0.12]
    });

    const xmpM = M4.compose(-0.48, -0.02, 0, 0.14, -0.35 + Math.sin(t * 0.42) * 0.10, 0, 0.96, 0.96, 0.96);
    gl3d.drawXmpBoostRig3D(xmpM, { boostP });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, boosted ? P.emerald : P.amber);
    drawSectionHeader(ctx, 'BIOS TWEAK 01 · XMP / EXPO', 'BIOS 必改 ①：一键开启 XMP / EXPO，拒绝 6000 内存跑成 4800！', boosted ? P.emerald : P.amber);

    // 左上角 DDR5 实时频率跃升转速表！
    drawGlassCard(ctx, 56, 162, 412, 92, { color: boosted ? P.emerald : P.amber, r: 12 });
    ctx.fillStyle = boosted ? P.mint : P.amber;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText(boosted ? 'XMP / EXPO PROFILE 1 · ACTIVE' : 'JEDEC DEFAULT · 未开超频档', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 30px ${K.FONT_MONO}`;
    ctx.fillText(`DDR5  ${curFreq} MT/s${boosted ? '  ✓' : ''}`, 78, 234);

    // 底部简洁对比条
    drawPillTag(ctx, 510, 810, boosted ? '✓ 已解锁标称满血 6000 MT/s（游戏 1% Low 帧率暴涨！）' : '⚠ 当前默频 4800 MT/s：性能被封印 15%~25%', boosted ? P.emerald : P.amber, boosted ? 'rgba(6, 78, 59, 0.94)' : 'rgba(120, 53, 15, 0.94)');

    const cards = [
      {
        start: 0.3, col: P.amber, tag: 'WHY · 买高频条不开等于白买',
        title: 'DDR5 内存默认仅跑 4800MT/s 保守安全频率',
        l1: '无论你花大价钱买的是 6000C30 还是 6400 旗舰内存条，',
        l2: '插上主板默认只按 JEDEC 4800 运行，必须在 BIOS 里手动一键解锁！'
      },
      {
        start: c1, col: P.emerald, tag: 'ONE CLICK · 首页 3 秒搞定',
        title: 'Intel 一键开 XMP · AMD 一键开 EXPO 档案 1',
        l1: '开机狂按 Delete 进 BIOS，在 EZ Mode 首页左上角就能看到开关；',
        l2: '选 Profile 1 即可自动载入厂家调好的最优时序与电压，稳如泰山！'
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

  /* ==================== SCENE 03: BIOS 必改 ②③ · Resizable BAR + PWM 静音风扇曲线 ==================== */
  function renderBiosRebarFan(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 10.0;

    const rebarOn = localT > 1.8;

    gl3d.beginFrame({
      t,
      eye: [1.05, 0.75, 6.7],
      target: [1.05, 0.05, 0],
      fov: 35,
      floorY: -1.65,
      accent: [0.10, 0.95, 0.62]
    });

    const rbM = M4.compose(-0.46, 0.16, 0, 0.06, Math.sin(t * 0.36) * 0.08, 0, 0.92, 0.92, 0.92);
    gl3d.drawRebarFanRig3D(rbM, { rebarOn });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'BIOS TWEAK 02 & 03', 'BIOS 必改 ②③：开启 Resizable BAR 显存直通 + PWM 静音曲线', P.emerald);

    drawPillTag(ctx, 520, 210, '✓ CPU ↔ GPU 全显存直通高速总线（Resizable BAR ON）', P.emerald, 'rgba(6, 78, 59, 0.94)');

    // 右下（左舞台靠右下方）精密 2D PWM 智能温控曲线图卡片（对应左侧旋转 3D PWM 风扇！）
    const cx = 420, cy = 548, cw = 590, ch = 286;
    drawGlassCard(ctx, cx, cy, cw, ch, { color: P.cyanBright, r: 14 });
    ctx.fillStyle = P.cyanBright; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('PWM SMART FAN CURVE · 推荐静音温控曲线', cx + 22, cy + 32);

    // 坐标系
    const gx0 = cx + 64, gy0 = cy + 236, gx1 = cx + 548, gy1 = cy + 56;
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke();
    // 网格横线
    ctx.setLineDash([4, 6]);
    for (let k = 1; k <= 3; k++) {
      const ly = gy0 - (gy0 - gy1) * (k / 4);
      ctx.beginPath(); ctx.moveTo(gx0, ly); ctx.lineTo(gx1, ly); ctx.stroke();
    }
    ctx.setLineDash([]);

    // 曲线点：(30°C,30%) → (55°C,42%) → (72°C,70%) → (85°C,100%)
    const pts = [
      [gx0, gy0 - (gy0 - gy1) * 0.30, '30°C / 30%'],
      [gx0 + (gx1 - gx0) * 0.38, gy0 - (gy0 - gy1) * 0.42, '55°C / 42%'],
      [gx0 + (gx1 - gx0) * 0.70, gy0 - (gy0 - gy1) * 0.72, '72°C / 72%'],
      [gx1, gy1 + 6, '85°C / 100%']
    ];
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.strokeStyle = P.cyanBright; ctx.lineWidth = 3.2; ctx.stroke();
    pts.forEach(([px, py, lbl], i) => {
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = i < 2 ? P.emerald : (i === 2 ? P.amber : P.coral); ctx.fill();
      ctx.fillStyle = '#E2E8F0'; ctx.font = `700 13px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText(lbl, Math.min(gx1 - 36, Math.max(gx0 + 36, px)), py - 14);
    });
    ctx.fillStyle = '#94A3B8'; ctx.font = `700 13px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('日常待机 <40% 几乎无声 · 满载自动拉高散热 · 改完按 F10 保存！', cx + 24, cy + 268);

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'REBAR · 免费白嫖游戏帧数',
        title: '开启 Above 4G Decoding + Resizable BAR',
        l1: '允许 CPU 一次性访问独立显卡全部显存（突破旧版 256MB 瓶颈），',
        l2: '主流 3A 游戏白嫖 5%~15% 免费帧率加成，新主板通常一步开启！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'PWM FAN + F10 · 静音不吵耳朵',
        title: '风扇全选 PWM 静音模式 → 按 F10 保存重启',
        l1: '别用 DC 定压模式！全切 PWM 并套用静音/标准曲线，日常办公超安静；',
        l2: '确认 XMP/EXPO、ReBAR、风扇三项搞定后按 F10 回车保存退出 BIOS！'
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

  /* ==================== SCENE 04: 微软官网纯净 Win11 U 盘启动安装 ==================== */
  function renderWin11Usb(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 10.5;

    const plugP = K.easeInOutCubic(K.inv(c1 - 0.5, c1 + 2.8, localT));
    const locked = plugP > 0.90;

    gl3d.beginFrame({
      t,
      eye: [1.05, 1.35, 6.4],
      target: [1.05, 0.02, 0],
      fov: 35,
      floorY: -1.48,
      accent: locked ? [0.10, 0.96, 0.62] : [0.12, 0.84, 1.0]
    });

    const usbM = M4.compose(-0.46, 0.14, 0, 0.14, -0.22 + Math.sin(t * 0.36) * 0.08, 0, 0.98, 0.98, 0.98);
    gl3d.drawUsbBootInstallRig3D(usbM, { plugP });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 02 · CLEAN WIN11', '零广告零弹窗：微软官网原版 Win11 启动 U 盘直装！', P.cyanBright);

    // 左侧下方主板快捷启动键速查条（华硕/微星/技嘉/华擎）
    const bx = 64, by = 686, bw = 950, bh = 160;
    drawGlassCard(ctx, bx, by, bw, bh, { color: P.cyanBright, r: 14 });
    ctx.fillStyle = P.cyanBright; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('BOOT MENU HOTKEYS · 开机狂按 U 盘快捷启动键（选 UEFI: U 盘）', bx + 22, by + 30);

    const brands = [
      ['华硕 ASUS', 'F8', P.cyanBright],
      ['微星 MSI', 'F11', P.emerald],
      ['技嘉 GIGABYTE', 'F12', P.amber],
      ['无网跳过联网', 'Shift+F10', P.violet]
    ];
    brands.forEach(([b, key, col], i) => {
      const x = bx + 20 + i * 230, y = by + 48, w = 218, h = 92;
      K.rrect(ctx, x, y, w, h, 10);
      ctx.fillStyle = K.hexAlpha(col, 0.16); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#CBD5E1'; ctx.font = `700 15px ${K.FONT_CN}`; ctx.textAlign = 'center';
      ctx.fillText(b, x + w / 2, y + 32);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `900 24px ${K.FONT_MONO}`;
      ctx.fillText(key, x + w / 2, y + 72);
    });

    const cards = [
      {
        start: 0.3, col: P.coral, tag: 'OFFICIAL ONLY · 远离流氓全家桶 PE',
        title: '只从 microsoft.com 下载官方原版启动工具',
        l1: '准备一个 8GB 以上空 U 盘，用微软官网「Media Creation Tool」一键制作；',
        l2: '绝对纯净、零预装杀毒弹窗广告，系统运行最稳且日后不蓝屏！'
      },
      {
        start: c1, col: P.emerald, tag: 'INSTALL · 插后置蓝口一路下一步',
        title: '插主板后置 USB 3.0 → 选 UEFI 启动装进 M.2',
        l1: '开机连按对应品牌启动键选中「UEFI: U 盘」，选择全新未分配 M.2 空间；',
        l2: '若安装时未连网找不到跳过按钮，按 Shift+F10 输入 OOBE\\BYPASSNRO 即可！'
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

  /* ==================== SCENE 05: 黄金驱动顺序 + 90% 玩家忘开的显示器高刷新率 ==================== */
  function renderDriverOrder(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 11.5;

    const stageP = 1 + K.inv(0.5, c1 + 4.5, localT) * 3.5;
    const highHz = localT > c1 + 2.5;

    gl3d.beginFrame({
      t,
      eye: [1.08, 0.92, 6.7],
      target: [1.08, 0.04, 0],
      fov: 35,
      floorY: -1.78,
      accent: highHz ? [0.68, 0.38, 1.0] : [0.10, 0.95, 0.62]
    });

    const stM = M4.compose(-0.56, 0.06, 0, 0.08, 0.38 + Math.sin(t * 0.36) * 0.08, 0, 0.94, 0.94, 0.94);
    const { layerPts } = gl3d.drawDriverStackRig3D(stM, { stageP });
    const lLabels = [
      ['① 主板官网：芯片组 + 网卡', P.amber, 'rgba(120, 53, 15, 0.92)'],
      ['② NVIDIA/AMD 官网：独显驱动', P.emerald, 'rgba(6, 78, 59, 0.92)'],
      ['③ Windows Update 自动补全', P.cyanBright, 'rgba(8, 32, 54, 0.92)'],
      ['④ 显示设置：60Hz → 240Hz 高刷！', P.violet, 'rgba(46, 16, 101, 0.94)']
    ];
    const sPts = layerPts.map(pt => gl3d.project3D(pt));
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, highHz ? P.violet : P.emerald);
    drawSectionHeader(ctx, 'STEP 03 · DRIVERS & HZ', '进桌面黄金驱动顺序 + 90% 玩家忘开的「显示器满血高刷」！', highHz ? P.violet : P.emerald);

    // 左上角刷新率状态看板
    drawGlassCard(ctx, 56, 162, 370, 86, { color: highHz ? P.emerald : P.coral, r: 12 });
    ctx.fillStyle = highHz ? P.mint : P.coral;
    ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('DISPLAY REFRESH RATE', 78, 192);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 26px ${K.FONT_MONO}`;
    ctx.fillText(highHz ? '240 Hz · 满血丝滑 ✓' : '60 Hz · Windows 默认!', 78, 228);

    sPts.forEach((sp, i) => {
      if (sp.visible && stageP >= i + 0.5) {
        const [txt, col, bg] = lLabels[i];
        drawPillTag(ctx, sp.x + 150, sp.y, txt, col, bg);
      }
    });

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'OFFICIAL DRIVERS · 拒绝第三方驱动大师',
        title: '只用官网驱动：主板芯片组网卡 → 独显 → 更新',
        l1: '按顺序去主板官网装芯片组与 Wi-Fi/有线网卡驱动，再去显卡官网下最新驱动，',
        l2: '最后点一下 Windows Update 补全音频/蓝牙驱动，绝不装流氓驱动软件！'
      },
      {
        start: c1, col: P.violet, tag: 'HIGH REFRESH · 瞬间肉眼丝滑翻倍',
        title: '桌面右键 → 显示设置 → 高级显示 → 切满高刷',
        l1: 'Windows 装完默认锁定在 60Hz，哪怕你买了 240Hz 电竞屏也是白花钱！',
        l2: '在高级显示下拉菜单里手动选到最高刷新率，顺手开启 G-Sync / FreeSync！'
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

  /* ==================== SCENE 06: 3 分钟体检烤机验收 + 优雅合上玻璃侧板 ==================== */
  function renderStressTest(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 12.0;

    gl3d.beginFrame({
      t,
      eye: [1.35, 0.85, 8.2],
      target: [1.35, 0.02, 0],
      fov: 35,
      floorY: -2.02,
      accent: [0.10, 0.96, 0.62]
    });

    // 左侧大舞台：完整装齐并开启 3D 立体流光风道的全新中塔神机傲然旋转展示！
    const pcM = M4.compose(-0.62, 0.04, 0, 0.05, -0.35 + Math.sin(t * 0.42) * 0.14, 0, 0.86, 0.86, 0.86);
    gl3d.drawCase3D(pcM, { showAirflow: true });
    gl3d.endFrame({ showFloor: true });

    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 04 · FINAL CHECK', '最后 3 分钟体检验收 · 确认温度频率达标后优雅合盖收工！', P.emerald);

    // 左上角 4 项实时体检全绿通过遥测卡片！
    drawGlassCard(ctx, 56, 162, 412, 114, { color: P.emerald, r: 12 });
    ctx.fillStyle = P.mint; ctx.font = `800 14px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('SYSTEM TELEMETRY · ALL PASS ✓', 78, 190);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `800 19px ${K.FONT_MONO}`;
    ctx.fillText('CPU  64°C ✓     GPU  62°C ✓', 78, 224);
    ctx.fillStyle = P.cyanBright;
    ctx.fillText('RAM 6000 MT/s   AIRFLOW OK ✓', 78, 256);

    const cards = [
      {
        start: 0.3, col: P.emerald, tag: 'VERIFY · 3 分钟任务管理器与烤机体检',
        title: '核对全硬件识别 + 游戏/烤机温度稳在 60~80℃',
        l1: '任务管理器性能页核对 CPU 核数、DDR5 已达 6000MT/s、SSD 与独显满额识别；',
        l2: '跑 10 分钟大型游戏或烤机，若 CPU 瞬间撞 100℃ 需复查散热膜或硅脂！'
      },
      {
        start: c1, col: P.cyanBright, tag: 'FINISH · 撕掉侧板玻璃膜完美收官！',
        title: '收紧背舱魔术贴 → 盖紧双侧板 → 享受梦想主机',
        l1: '确认所有风扇安静运转、温控稳定、系统零异常后，把背线魔术贴最后收紧；',
        l2: '盖上金属背板与钢化玻璃侧板并撕下保护膜，亲手装机成就感拉满！'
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

  /* ==================== SCENE 07: 全系列 10 集大圆满收官毕业典礼！ ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.9, localT));

    gl3d.beginFrame({
      t,
      eye: [-1.18, 1.08, 7.6],
      target: [-1.18, 0.04, 0],
      fov: 35,
      floorY: -1.55,
      accent: [0.10, 0.96, 0.62]
    });

    // 右侧：完整 3D 发光风道主机 + 亮屏 3D 显示器大圆满合影！
    const finM = M4.compose(0.58, 0.02, 0, 0.04, Math.sin(t * 0.38) * 0.08, 0, 0.92, 0.92, 0.92);
    gl3d.drawGrandFinaleRig3D(finM);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);

    ctx.save();
    ctx.globalAlpha = enter;
    drawSectionHeader(ctx, 'SERIES COMPLETE · 10 / 10', '🎉 恭喜毕业！《零基础装机必修课》全 10 集圆满完结', P.gold);

    // 左侧：10 集全通关勋章墙（2 列 × 5 行，每集均点亮翡翠勾选徽章！）
    const eps = [
      ['EP01', '八大件与 5 条铁律'],
      ['EP02', 'CPU 与防歪针'],
      ['EP03', '双通道内存 & M.2'],
      ['EP04', '硅脂撕膜与风道'],
      ['EP05', '铜柱防短路入箱'],
      ['EP06', '全模组电源走线'],
      ['EP07', '独显与 12V-2x6'],
      ['EP08', '跳线与三通道线'],
      ['EP09', '点亮与 Debug 灯'],
      ['EP10', 'BIOS 与纯净 Win11']
    ];
    eps.forEach(([code, name], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const p = K.easeOutCubic(K.inv(0.15 + i * 0.08, 0.55 + i * 0.08, localT));
      const x = 68 + col * 424;
      const y = 178 + row * 82;
      ctx.save();
      ctx.globalAlpha = p;
      drawGlassCard(ctx, x, y, 408, 68, { color: i === 9 ? P.gold : P.emerald, r: 12 });
      K.drawCheckBadge(ctx, x + 34, y + 34, 15, i === 9 ? P.amber : P.emerald, p);
      ctx.fillStyle = i === 9 ? P.gold : P.cyanBright;
      ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(code, x + 64, y + 40);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 20px ${K.FONT_CN}`;
      ctx.fillText(name, x + 124, y + 41);
      ctx.restore();
    });

    // 左下方毕业寄语与一键三连卡片
    const np = K.easeOutCubic(K.inv(1.1, 1.9, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 68, 608, 832, 212, { color: P.gold, r: 16 });
    ctx.fillStyle = P.gold; ctx.fillRect(68, 608, 7, 212);
    ctx.fillStyle = P.gold; ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('GRADUATION · 真正的 DIY 装机高手达成！', 98, 648);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 34px ${K.FONT_CN}`;
    ctx.fillText('感谢一路陪伴 · 祝你的新机永远满血稳定！', 98, 700);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 21px ${K.FONT_CN}`;
    ctx.fillText('全 10 集 3D 硬核教程随时回看对照，装机遇问题欢迎评论区打卡交流', 98, 748);
    ctx.fillStyle = P.mint; ctx.font = `800 20px ${K.FONT_CN}`;
    ctx.fillText('★ 点赞 + 投币 + 转发给想自己装机的朋友，我们下个硬核系列再见！', 98, 792);
    ctx.restore();

    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'bios_xmp': return renderBiosXmp(ctx, st);
        case 'bios_rebar_fan': return renderBiosRebarFan(ctx, st);
        case 'win11_usb': return renderWin11Usb(ctx, st);
        case 'driver_order': return renderDriverOrder(ctx, st);
        case 'stress_test': return renderStressTest(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
