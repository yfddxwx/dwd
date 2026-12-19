/* =========================================================================
   hw-kit.js —— 精密硬件工程图解 2.5D/3D 绘图组件库（全 10 集共用）
   提供主板、CPU、DDR5 内存、M.2 固态、三风扇显卡、双塔散热、全模组电源、
   中塔风道机箱、装机工具，以及 CAD 标线、防呆放大镜、避坑红框、数据流动画
   ========================================================================= */
(function () {
  'use strict';

  const PAL = {
    bg0: '#070B13',
    bg1: '#0D1524',
    gridMinor: 'rgba(148, 163, 184, 0.045)',
    gridMajor: 'rgba(56, 189, 248, 0.095)',
    cyan: '#38BDF8',
    cyanBright: '#22D3EE',
    amber: '#F59E0B',
    gold: '#FACC15',
    emerald: '#10B981',
    mint: '#34D399',
    red: '#EF4444',
    coral: '#FB7185',
    violet: '#A78BFA',
    slate: '#94A3B8',
    text: '#F8FAFC',
    textDim: '#94A3B8',
    pcbDark: '#131A26',
    pcbEdge: '#273449',
    metalLight: '#CBD5E1',
    metalMid: '#64748B',
    metalDark: '#334155',
    copper: '#D97706'
  };

  const FONT_CN = '"PingFang SC","Microsoft YaHei UI","HarmonyOS Sans SC","Segoe UI",sans-serif';
  const FONT_EN = '"Segoe UI","Inter","Helvetica Neue",Arial,sans-serif';
  const FONT_MONO = '"JetBrains Mono","Cascadia Mono","SF Mono",Consolas,monospace';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => clamp((v - a) / Math.max(1e-6, b - a), 0, 1);
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const easeOutExpo = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const easeInOutCubic = x => {
    x = clamp(x, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  function spring(t, w = 12.5, z = 0.72) {
    if (t <= 0) return 0;
    const wd = w * Math.sqrt(Math.max(0.001, 1 - z * z));
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function hexAlpha(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  /* ---------- 1. CAD 工程暗棚蓝图底板 ---------- */
  function drawBlueprintBackdrop(ctx, W, H, t, opts = {}) {
    const accent = opts.accent || PAL.cyan;
    const spotX = opts.spotX ?? W * 0.5;
    const spotY = opts.spotY ?? H * 0.48;

    const bg = ctx.createRadialGradient(spotX, spotY, 80, W * 0.5, H * 0.5, W * 0.78);
    bg.addColorStop(0, '#121E33');
    bg.addColorStop(0.55, '#0B111E');
    bg.addColorStop(1, '#060910');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 微弱主题氛围光晕
    const aura = ctx.createRadialGradient(spotX, spotY, 10, spotX, spotY, 640);
    aura.addColorStop(0, hexAlpha(accent, 0.13));
    aura.addColorStop(0.6, hexAlpha(accent, 0.03));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // 缓慢漂移的 CAD 工程网格
    const shiftX = (t * 8) % 48;
    const shiftY = (t * 4) % 48;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = PAL.gridMinor;
    ctx.beginPath();
    for (let x = -48 + shiftX; x <= W + 48; x += 48) {
      ctx.moveTo(x, 0); ctx.lineTo(x, H);
    }
    for (let y = -48 + shiftY; y <= H + 48; y += 48) {
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();

    ctx.strokeStyle = PAL.gridMajor;
    ctx.beginPath();
    for (let x = -192 + ((t * 8) % 192); x <= W + 192; x += 192) {
      ctx.moveTo(x, 0); ctx.lineTo(x, H);
    }
    for (let y = -192 + ((t * 4) % 192); y <= H + 192; y += 192) {
      ctx.moveTo(0, y); ctx.lineTo(W, y);
    }
    ctx.stroke();

    // 工程十字准星（四角参考标）
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1.5;
    const marks = [[44, 112], [W - 44, 112], [44, H - 142], [W - 44, H - 142]];
    for (const [mx, my] of marks) {
      ctx.beginPath();
      ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my);
      ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 2. 精密 2.5D 立体硬件底板（带厚度挤出与高光斜边） ---------- */
  function drawSlab(ctx, x, y, w, h, opts = {}) {
    const r = opts.r ?? 12;
    const depth = opts.depth ?? 10;
    const topColor = opts.topColor ?? PAL.pcbDark;
    const sideColor = opts.sideColor ?? '#0A0F1A';
    const borderColor = opts.borderColor ?? PAL.pcbEdge;
    const glow = opts.glow || null;

    ctx.save();
    // 软接地投影
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = depth + 10;
    rrect(ctx, x, y + depth, w, h, r);
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.restore();

    // 厚度边
    rrect(ctx, x, y + depth, w, h, r);
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 主顶面
    ctx.save();
    if (glow) {
      ctx.shadowColor = hexAlpha(glow, 0.45);
      ctx.shadowBlur = 22;
    }
    rrect(ctx, x, y, w, h, r);
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.restore();

    // 顶面高光倒角边
    rrect(ctx, x, y, w, h, r);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = opts.borderWidth ?? 2;
    ctx.stroke();

    // 顶部微镜面高光条
    const hl = ctx.createLinearGradient(x, y, x, y + h * 0.35);
    hl.addColorStop(0, 'rgba(255,255,255,0.09)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    rrect(ctx, x + 1, y + 1, w - 2, h * 0.35, r);
    ctx.fillStyle = hl;
    ctx.fill();
  }

  /* ---------- 3. ATX 主板精密工程图（支持局部区域高亮与插槽坐标输出） ---------- */
  function drawMotherboard(ctx, cx, cy, scale = 1, opts = {}) {
    const highlight = opts.highlight || null; // 'cpu' | 'ram' | 'm2' | 'pcie' | 'power' | 'all'
    const ramHighlightA2B2 = opts.ramHighlightA2B2 || false;
    const pulse = 0.55 + 0.45 * Math.sin((opts.t || 0) * 5.2);
    const W = 470, H = 560;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const x0 = -W / 2, y0 = -H / 2;

    // PCB 本体
    const pcbGrad = ctx.createLinearGradient(x0, y0, x0 + W, y0 + H);
    pcbGrad.addColorStop(0, '#1A2333');
    pcbGrad.addColorStop(0.5, '#131B28');
    pcbGrad.addColorStop(1, '#0F1520');
    drawSlab(ctx, x0, y0, W, H, {
      r: 14, depth: 12, topColor: pcbGrad, sideColor: '#0A0E17',
      borderColor: '#334155', borderWidth: 2
    });

    // 装饰性 PCB 走线纹路
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = 1.4;
    const traces = [
      [[x0 + 170, y0 + 175], [x0 + 275, y0 + 175], [x0 + 292, y0 + 158]],
      [[x0 + 170, y0 + 188], [x0 + 282, y0 + 188], [x0 + 292, y0 + 178]],
      [[x0 + 190, y0 + 240], [x0 + 190, y0 + 295], [x0 + 210, y0 + 315]],
      [[x0 + 205, y0 + 240], [x0 + 205, y0 + 365], [x0 + 185, y0 + 385]],
      [[x0 + 320, y0 + 330], [x0 + 370, y0 + 330], [x0 + 385, y0 + 350]]
    ];
    for (const path of traces) {
      ctx.beginPath();
      path.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.restore();

    // 9 颗 ATX 螺丝安装孔（带金属焊盘圈）
    const holes = [
      [x0 + 20, y0 + 20], [x0 + 235, y0 + 20], [x0 + W - 20, y0 + 20],
      [x0 + 20, y0 + 270], [x0 + 235, y0 + 270], [x0 + W - 20, y0 + 270],
      [x0 + 20, y0 + H - 22], [x0 + 235, y0 + H - 22], [x0 + W - 20, y0 + H - 22]
    ];
    for (const [hx, hy] of holes) {
      ctx.beginPath(); ctx.arc(hx, hy, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#64748B'; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#090D16'; ctx.fill();
    }

    // 顶部左侧：CPU 8Pin (4+4) 供电插座
    const pwrHi = highlight === 'power';
    rrect(ctx, x0 + 70, y0 + 16, 54, 24, 4);
    ctx.fillStyle = pwrHi ? hexAlpha(PAL.amber, 0.35) : '#0F172A';
    ctx.fill();
    ctx.strokeStyle = pwrHi ? PAL.amber : '#475569';
    ctx.lineWidth = pwrHi ? 2.5 : 1.5;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = pwrHi ? PAL.gold : '#64748B';
      ctx.fillRect(x0 + 76 + i * 11, y0 + 21, 7, 5);
      ctx.fillRect(x0 + 76 + i * 11, y0 + 29, 7, 5);
    }

    // 左侧：I/O 装甲罩 + VRM 散热块
    const vrmGrad = ctx.createLinearGradient(x0 + 16, y0 + 48, x0 + 82, y0 + 250);
    vrmGrad.addColorStop(0, '#334155');
    vrmGrad.addColorStop(0.5, '#1E293B');
    vrmGrad.addColorStop(1, '#263449');
    rrect(ctx, x0 + 16, y0 + 48, 66, 200, 8);
    ctx.fillStyle = vrmGrad; ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(203,213,225,0.45)';
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.save();
    ctx.translate(x0 + 48, y0 + 148);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('VRM · I/O ARMOR', 0, 4);
    ctx.restore();

    // 顶部 VRM 散热片
    rrect(ctx, x0 + 115, y0 + 50, 155, 36, 6);
    ctx.fillStyle = vrmGrad; ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(x0 + 125 + i * 24, y0 + 56, 12, 24);
    }

    // ===== 区域 A：CPU LGA 插槽 =====
    const cpuX = x0 + 128, cpuY = y0 + 106, cpuS = 128;
    const cpuHi = highlight === 'cpu' || highlight === 'all';
    ctx.save();
    if (cpuHi) {
      ctx.shadowColor = PAL.cyan;
      ctx.shadowBlur = 18 + 10 * pulse;
    }
    // 金属扣具外框
    rrect(ctx, cpuX - 10, cpuY - 10, cpuS + 20, cpuS + 20, 8);
    ctx.fillStyle = '#334155'; ctx.fill();
    ctx.strokeStyle = cpuHi ? PAL.cyanBright : '#94A3B8';
    ctx.lineWidth = cpuHi ? 3 : 2;
    ctx.stroke();
    ctx.restore();

    // 内部针脚阵列底板
    rrect(ctx, cpuX, cpuY, cpuS, cpuS, 4);
    ctx.fillStyle = '#1E293B'; ctx.fill();
    // 细密 LGA 金色触点阵列
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    for (let gx = 8; gx < cpuS - 8; gx += 7) {
      for (let gy = 8; gy < cpuS - 8; gy += 7) {
        if (Math.abs(gx - cpuS / 2) < 18 && Math.abs(gy - cpuS / 2) < 18) continue;
        ctx.fillRect(cpuX + gx, cpuY + gy, 3, 3);
      }
    }
    // 中央芯片电容岛
    rrect(ctx, cpuX + cpuS / 2 - 16, cpuY + cpuS / 2 - 16, 32, 32, 3);
    ctx.fillStyle = '#0F172A'; ctx.fill();

    // LGA 压杆（右侧金属细杆）
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cpuX + cpuS + 16, cpuY - 6);
    ctx.lineTo(cpuX + cpuS + 16, cpuY + cpuS + 12);
    ctx.lineTo(cpuX + cpuS + 8, cpuY + cpuS + 16);
    ctx.stroke();

    // CPU 左下角防呆金三角标！
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(cpuX + 6, cpuY + cpuS - 6);
    ctx.lineTo(cpuX + 24, cpuY + cpuS - 6);
    ctx.lineTo(cpuX + 6, cpuY + cpuS - 24);
    ctx.closePath();
    ctx.fill();

    // ===== 区域 B：4 条 DDR5 内存插槽 (A1 / A2 / B1 / B2) =====
    const ramX0 = x0 + 300, ramY0 = y0 + 72, ramH = 212;
    const ramHi = highlight === 'ram' || highlight === 'all';
    const labels = ['A1', 'A2', 'B1', 'B2'];
    for (let i = 0; i < 4; i++) {
      const sx = ramX0 + i * 26;
      const isPreferred = (i === 1 || i === 3);
      const slotActive = ramHighlightA2B2 ? isPreferred : ramHi;
      ctx.save();
      if (slotActive) {
        ctx.shadowColor = ramHighlightA2B2 ? PAL.emerald : PAL.cyan;
        ctx.shadowBlur = 12 + 8 * pulse;
      }
      rrect(ctx, sx, ramY0, 14, ramH, 3);
      ctx.fillStyle = slotActive
        ? (ramHighlightA2B2 ? 'rgba(16,185,129,0.28)' : 'rgba(56,189,248,0.25)')
        : '#0F172A';
      ctx.fill();
      ctx.strokeStyle = slotActive
        ? (ramHighlightA2B2 ? PAL.mint : PAL.cyanBright)
        : (isPreferred ? '#64748B' : '#334155');
      ctx.lineWidth = slotActive ? 2.2 : 1.3;
      ctx.stroke();

      // 内存槽中偏下防呆隔断（DDR5 标志性错位缺口）
      ctx.fillStyle = slotActive ? '#F8FAFC' : '#475569';
      ctx.fillRect(sx + 2, ramY0 + ramH * 0.56, 10, 6);
      // 上下卡扣耳
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(sx - 1, ramY0 - 7, 16, 6);
      ctx.fillRect(sx - 1, ramY0 + ramH + 1, 16, 6);
      ctx.restore();

      // A1/A2/B1/B2 丝印标号
      ctx.fillStyle = (ramHighlightA2B2 && isPreferred) ? PAL.mint : '#94A3B8';
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], sx + 7, ramY0 - 13);
    }

    // 右侧：24Pin 主板总供电插座
    rrect(ctx, x0 + W - 38, y0 + 112, 24, 146, 4);
    ctx.fillStyle = pwrHi ? hexAlpha(PAL.amber, 0.35) : '#0F172A';
    ctx.fill();
    ctx.strokeStyle = pwrHi ? PAL.amber : '#475569';
    ctx.lineWidth = pwrHi ? 2.5 : 1.5;
    ctx.stroke();
    for (let r = 0; r < 12; r++) {
      ctx.fillStyle = pwrHi ? PAL.gold : '#64748B';
      ctx.fillRect(x0 + W - 33, y0 + 120 + r * 11, 5, 6);
      ctx.fillRect(x0 + W - 24, y0 + 120 + r * 11, 5, 6);
    }

    // ===== 区域 C：M.2 2280 NVMe 固态硬盘位（紧贴 CPU 下方） =====
    const m2X = x0 + 96, m2Y = y0 + 286, m2W = 190, m2H = 44;
    const m2Hi = highlight === 'm2' || highlight === 'all';
    ctx.save();
    if (m2Hi) {
      ctx.shadowColor = PAL.amber;
      ctx.shadowBlur = 16 + 8 * pulse;
    }
    rrect(ctx, m2X, m2Y, m2W, m2H, 5);
    ctx.fillStyle = m2Hi ? 'rgba(245,158,11,0.16)' : '#101827';
    ctx.fill();
    ctx.strokeStyle = m2Hi ? PAL.amber : '#475569';
    ctx.lineWidth = m2Hi ? 2.4 : 1.4;
    ctx.setLineDash(m2Hi ? [] : [5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // 右侧 M.2 接口座
    rrect(ctx, m2X + m2W - 18, m2Y + 5, 14, m2H - 10, 2);
    ctx.fillStyle = '#334155'; ctx.fill();
    // 左侧 2280 固定螺柱
    ctx.beginPath(); ctx.arc(m2X + 14, m2Y + m2H / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#CBD5E1'; ctx.fill();
    ctx.beginPath(); ctx.arc(m2X + 14, m2Y + m2H / 2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.fillStyle = m2Hi ? PAL.gold : '#64748B';
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('M.2_1 · PCIe 5.0 x4', m2X + m2W / 2 - 4, m2Y + m2H / 2 + 4);

    // ===== 区域 D：PCIe x16 金属加固显卡插槽 =====
    const pcieX = x0 + 54, pcieY = y0 + 356, pcieW = 248, pcieH = 26;
    const pcieHi = highlight === 'pcie' || highlight === 'all';
    ctx.save();
    if (pcieHi) {
      ctx.shadowColor = PAL.emerald;
      ctx.shadowBlur = 18 + 8 * pulse;
    }
    // 金属装甲包边
    rrect(ctx, pcieX, pcieY, pcieW, pcieH, 4);
    const steelGrad = ctx.createLinearGradient(pcieX, pcieY, pcieX, pcieY + pcieH);
    steelGrad.addColorStop(0, '#CBD5E1');
    steelGrad.addColorStop(0.5, '#64748B');
    steelGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = pcieHi ? PAL.mint : steelGrad;
    ctx.fill();
    // 内部黑色插槽缝
    rrect(ctx, pcieX + 5, pcieY + 6, pcieW - 10, pcieH - 12, 2);
    ctx.fillStyle = '#090D16'; ctx.fill();
    // 防呆隔断（靠左位置）
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(pcieX + 46, pcieY + 5, 6, pcieH - 10);
    // 右侧显卡解锁尾扣
    rrect(ctx, pcieX + pcieW + 2, pcieY + 3, 18, pcieH - 6, 3);
    ctx.fillStyle = pcieHi ? PAL.gold : '#94A3B8';
    ctx.fill();
    ctx.restore();

    // 副 PCIe 插槽
    rrect(ctx, pcieX, pcieY + 62, pcieW, 20, 3);
    ctx.fillStyle = '#1E293B'; ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2; ctx.stroke();

    // 右下角 PCH 芯片组装甲
    const pchX = x0 + 320, pchY = y0 + 362;
    rrect(ctx, pchX, pchY, 122, 118, 10);
    const pchGrad = ctx.createLinearGradient(pchX, pchY, pchX + 122, pchY + 118);
    pchGrad.addColorStop(0, '#293548');
    pchGrad.addColorStop(1, '#151E2E');
    ctx.fillStyle = pchGrad; ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
    // 斜纹细节
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(pchX + 18 + k * 14, pchY + 18);
      ctx.lineTo(pchX + 18 + k * 14 + 28, pchY + 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('CHIPSET', pchX + 18, pchY + 96);

    // 底部跳线与接口排针 (HD_AUDIO / USB / F_PANEL)
    const bottomHeaders = [
      { x: x0 + 48, w: 48, label: 'AUDIO' },
      { x: x0 + 130, w: 60, label: 'USB2.0' },
      { x: x0 + 224, w: 72, label: 'F_PANEL' }
    ];
    for (const h of bottomHeaders) {
      rrect(ctx, h.x, y0 + H - 40, h.w, 20, 3);
      ctx.fillStyle = '#0F172A'; ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = `600 9px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(h.label, h.x + h.w / 2, y0 + H - 45);
    }

    ctx.restore();

    // 返回世界坐标下关键插槽中心点（方便动画精准飞入与标线锚定）
    return {
      cpu: { x: cx + (cpuX + cpuS / 2) * scale, y: cy + (cpuY + cpuS / 2) * scale },
      ram: { x: cx + (ramX0 + 46) * scale, y: cy + (ramY0 + ramH / 2) * scale },
      ramA2: { x: cx + (ramX0 + 26 + 7) * scale, y: cy + (ramY0 + ramH / 2) * scale },
      ramB2: { x: cx + (ramX0 + 78 + 7) * scale, y: cy + (ramY0 + ramH / 2) * scale },
      m2: { x: cx + (m2X + m2W / 2) * scale, y: cy + (m2Y + m2H / 2) * scale },
      pcie: { x: cx + (pcieX + pcieW / 2) * scale, y: cy + (pcieY + pcieH / 2) * scale },
      pwr24: { x: cx + (x0 + W - 26) * scale, y: cy + (y0 + 185) * scale },
      pwr8: { x: cx + (x0 + 97) * scale, y: cy + (y0 + 28) * scale }
    };
  }

  /* ---------- 4. CPU 处理器精密绘图（含金三角防呆与金属顶盖） ---------- */
  function drawCPU(ctx, cx, cy, size = 128, opts = {}) {
    const glow = opts.glow || null;
    const showTrianglePulse = opts.showTrianglePulse || false;
    const t = opts.t || 0;

    ctx.save();
    ctx.translate(cx, cy);
    const half = size / 2;

    // 绿色/青灰多层基板 PCB
    drawSlab(ctx, -half, -half, size, size, {
      r: 8, depth: 7, topColor: '#115E59', sideColor: '#064E3B',
      borderColor: '#2DD4BF', borderWidth: 1.8, glow
    });

    // 两侧防呆半圆缺口
    ctx.fillStyle = '#090D16';
    ctx.beginPath(); ctx.arc(-half, -size * 0.18, size * 0.045, -Math.PI / 2, Math.PI / 2); ctx.fill();
    ctx.beginPath(); ctx.arc(half, -size * 0.18, size * 0.045, Math.PI / 2, Math.PI * 1.5); ctx.fill();

    // 镀镍拉丝铝 IHS 散热顶盖
    const pad = size * 0.12;
    const ihs = size - pad * 2;
    const ihsGrad = ctx.createLinearGradient(-ihs / 2, -ihs / 2, ihs / 2, ihs / 2);
    ihsGrad.addColorStop(0, '#E2E8F0');
    ihsGrad.addColorStop(0.45, '#94A3B8');
    ihsGrad.addColorStop(0.75, '#CBD5E1');
    ihsGrad.addColorStop(1, '#64748B');
    rrect(ctx, -ihs / 2, -ihs / 2, ihs, ihs, 10);
    ctx.fillStyle = ihsGrad; ctx.fill();
    ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 1.5; ctx.stroke();

    // 激光镭雕字样
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(size * 0.145)}px ${FONT_MONO}`;
    ctx.fillText(opts.label || 'CPU', 0, -size * 0.03);
    ctx.font = `700 ${Math.round(size * 0.078)}px ${FONT_MONO}`;
    ctx.fillStyle = '#334155';
    ctx.fillText(opts.sub || '16C · 5.7GHz', 0, size * 0.14);

    // 左下角金色定位三角标（防呆核心！）
    const triSize = size * 0.16;
    ctx.save();
    if (showTrianglePulse) {
      ctx.shadowColor = PAL.gold;
      ctx.shadowBlur = 12 + 8 * Math.sin(t * 7);
    }
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(-half + 5, half - 5);
    ctx.lineTo(-half + 5 + triSize, half - 5);
    ctx.lineTo(-half + 5, half - 5 - triSize);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  /* ---------- 5. DDR5 内存条（支持竖立/平放与防呆缺口展示） ---------- */
  function drawRAM(ctx, cx, cy, w = 220, h = 58, opts = {}) {
    const vertical = opts.vertical || false;
    const accent = opts.accent || PAL.cyanBright;

    ctx.save();
    ctx.translate(cx, cy);
    if (vertical) ctx.rotate(-Math.PI / 2);

    const x0 = -w / 2, y0 = -h / 2;
    // 顶部 RGB 导光条
    rrect(ctx, x0 + 6, y0 - 4, w - 12, 9, 4);
    const rgb = ctx.createLinearGradient(x0, y0, x0 + w, y0);
    rgb.addColorStop(0, PAL.cyanBright);
    rgb.addColorStop(0.5, accent);
    rgb.addColorStop(1, PAL.violet);
    ctx.fillStyle = rgb; ctx.fill();

    // 阳极黑铝合金马甲本体
    const bodyGrad = ctx.createLinearGradient(x0, y0, x0, y0 + h - 10);
    bodyGrad.addColorStop(0, '#334155');
    bodyGrad.addColorStop(0.5, '#1E293B');
    bodyGrad.addColorStop(1, '#0F172A');
    drawSlab(ctx, x0, y0 + 4, w, h - 14, {
      r: 6, depth: 5, topColor: bodyGrad, sideColor: '#090D16',
      borderColor: '#64748B', borderWidth: 1.5, glow: opts.glow || null
    });

    // 机甲散热棱线
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 18, y0 + 14); ctx.lineTo(x0 + w - 18, y0 + 14);
    ctx.moveTo(x0 + 30, y0 + h - 18); ctx.lineTo(x0 + w - 30, y0 + h - 18);
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 ${Math.max(10, Math.round(h * 0.22))}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.label || 'DDR5 · 6000MHz', 0, y0 + h * 0.52);

    // 底部金手指 + 非对称防呆缺口（56% 偏心位置）
    const pinY = y0 + h - 10;
    const notchX = x0 + w * 0.56;
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(x0 + 6, pinY, notchX - x0 - 11, 10);
    ctx.fillRect(notchX + 5, pinY, x0 + w - 6 - (notchX + 5), 10);

    // 金色触点细条
    ctx.fillStyle = PAL.gold;
    for (let px = x0 + 10; px < x0 + w - 10; px += 5) {
      if (Math.abs(px - notchX) < 6) continue;
      ctx.fillRect(px, pinY + 2, 2.5, 7);
    }

    ctx.restore();
  }

  /* ---------- 6. M.2 2280 NVMe 固态硬盘 ---------- */
  function drawM2SSD(ctx, cx, cy, w = 186, h = 44, opts = {}) {
    ctx.save();
    ctx.translate(cx, cy);
    if (opts.angle) ctx.rotate(opts.angle);

    const x0 = -w / 2, y0 = -h / 2;
    drawSlab(ctx, x0, y0, w, h, {
      r: 4, depth: 4, topColor: '#111827', sideColor: '#050810',
      borderColor: '#475569', borderWidth: 1.5, glow: opts.glow || null
    });

    // 左侧固定螺丝半圆缺口
    ctx.fillStyle = '#0B111E';
    ctx.beginPath(); ctx.arc(x0, 0, 7, -Math.PI / 2, Math.PI / 2); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x0, 0, 8.5, -Math.PI / 2, Math.PI / 2); ctx.stroke();

    // 铜箔石墨烯标签贴纸
    rrect(ctx, x0 + 18, y0 + 6, w - 42, h - 12, 3);
    const lblGrad = ctx.createLinearGradient(x0 + 18, y0, x0 + w - 24, y0 + h);
    lblGrad.addColorStop(0, '#1E293B');
    lblGrad.addColorStop(0.55, '#0F172A');
    lblGrad.addColorStop(1, '#3B250A');
    ctx.fillStyle = lblGrad; ctx.fill();
    ctx.strokeStyle = PAL.amber; ctx.lineWidth = 1.2; ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.label || 'NVMe M.2 · 2TB', -4, 4);

    // 右侧 M-Key 金手指
    ctx.fillStyle = PAL.gold;
    for (let py = y0 + 6; py < y0 + h - 6; py += 4) {
      if (Math.abs(py - (y0 + h * 0.72)) < 4) continue;
      ctx.fillRect(x0 + w - 14, py, 14, 2.2);
    }

    ctx.restore();
  }

  /* ---------- 7. 三风扇旗舰独立显卡（带旋转叶片与 12V-2x6 供电口） ---------- */
  function drawGPU(ctx, cx, cy, w = 310, h = 108, opts = {}) {
    const t = opts.t || 0;
    const spin = opts.spin ?? 4.5;

    ctx.save();
    ctx.translate(cx, cy);
    const x0 = -w / 2, y0 = -h / 2;

    // 左侧金属 I/O 挡板耳朵
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x0 - 10, y0 - 8, 10, h + 18);
    ctx.fillRect(x0 - 18, y0 - 8, 10, 8);

    // 底部 PCIe x16 金手指
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x0 + 36, y0 + h, w * 0.56, 12);
    ctx.fillStyle = PAL.gold;
    for (let px = x0 + 40; px < x0 + 36 + w * 0.56 - 4; px += 4.5) {
      if (Math.abs(px - (x0 + 68)) < 4) continue;
      ctx.fillRect(px, y0 + h + 2, 2.2, 9);
    }

    // 显卡外罩主体
    const shroud = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    shroud.addColorStop(0, '#334155');
    shroud.addColorStop(0.5, '#1E293B');
    shroud.addColorStop(1, '#0F172A');
    drawSlab(ctx, x0, y0, w, h, {
      r: 10, depth: 10, topColor: shroud, sideColor: '#070B13',
      borderColor: '#64748B', borderWidth: 2, glow: opts.glow || null
    });

    // 顶部微光灯条 + 12V-2x6 供电口标记
    const barGrad = ctx.createLinearGradient(x0 + 20, y0, x0 + w - 90, y0);
    barGrad.addColorStop(0, PAL.emerald);
    barGrad.addColorStop(0.6, PAL.cyanBright);
    barGrad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = barGrad;
    ctx.fillRect(x0 + 18, y0 + 5, w * 0.58, 4);

    // 12V-2x6 供电插座凸起
    rrect(ctx, x0 + w - 64, y0 - 5, 34, 14, 3);
    ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.strokeStyle = PAL.amber; ctx.lineWidth = 1.6; ctx.stroke();

    // 三个旋转轴流风扇
    const fanR = h * 0.36;
    const spacing = (w - 36) / 3;
    for (let i = 0; i < 3; i++) {
      const fx = x0 + 18 + spacing * (i + 0.5);
      const fy = y0 + h * 0.54;
      ctx.save();
      ctx.translate(fx, fy);

      // 风扇凹槽
      ctx.beginPath(); ctx.arc(0, 0, fanR + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#090D16'; ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6; ctx.stroke();

      // 旋转 7 片扇叶
      ctx.rotate(t * spin * (i === 1 ? -1 : 1) + i * 0.8);
      for (let b = 0; b < 7; b++) {
        ctx.save();
        ctx.rotate((b * Math.PI * 2) / 7);
        ctx.beginPath();
        ctx.moveTo(6, -3);
        ctx.quadraticCurveTo(fanR * 0.65, -fanR * 0.42, fanR - 3, -2);
        ctx.lineTo(fanR - 6, 6);
        ctx.quadraticCurveTo(fanR * 0.55, 2, 6, 4);
        ctx.closePath();
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }

      // 金属拉丝扇心
      ctx.beginPath(); ctx.arc(0, 0, fanR * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#64748B'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, fanR * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = PAL.emerald; ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- 8. 双塔风冷散热器（铜管 + 铝鳍片 + 可选撕膜警示） ---------- */
  function drawCooler(ctx, cx, cy, w = 138, h = 152, opts = {}) {
    const t = opts.t || 0;
    ctx.save();
    ctx.translate(cx, cy);
    const x0 = -w / 2, y0 = -h / 2;

    // 底部铜底与 4 根热管弯折
    ctx.strokeStyle = PAL.copper;
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const ox = -24 + i * 16;
      ctx.beginPath();
      ctx.moveTo(ox * 0.65, y0 + h - 8);
      ctx.quadraticCurveTo(ox * 1.4, y0 + h - 32, ox * 1.6, y0 + 22);
      ctx.stroke();
    }

    // 底部铜底座
    rrect(ctx, -38, y0 + h - 18, 76, 16, 4);
    const copGrad = ctx.createLinearGradient(-38, 0, 38, 0);
    copGrad.addColorStop(0, '#B45309');
    copGrad.addColorStop(0.5, '#F59E0B');
    copGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = copGrad; ctx.fill();

    // 铝制堆叠散热鳍片主体
    drawSlab(ctx, x0 + 8, y0 + 12, w - 16, h - 46, {
      r: 8, depth: 8, topColor: '#334155', sideColor: '#0F172A',
      borderColor: '#94A3B8', borderWidth: 1.5, glow: opts.glow || null
    });

    // 密排铝鳍片横纹
    for (let fy = y0 + 22; fy < y0 + h - 40; fy += 7) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.fillRect(x0 + 13, fy, w - 26, 2.5);
    }

    // 顶部铜管帽
    for (let i = 0; i < 6; i++) {
      const tx = x0 + 24 + i * ((w - 48) / 5);
      ctx.beginPath(); ctx.arc(tx, y0 + 12, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B'; ctx.fill();
      ctx.strokeStyle = '#78350F'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // 侧面挂载 PWM 风扇（右侧表示吹风方向）
    rrect(ctx, x0 - 12, y0 + 22, 22, h - 66, 4);
    ctx.fillStyle = '#1E293B'; ctx.fill();
    ctx.strokeStyle = PAL.cyan; ctx.lineWidth = 1.6; ctx.stroke();

    // 撕膜动画（用于防翻车铁律演示）
    if (opts.peelProgress !== undefined) {
      const p = clamp(opts.peelProgress, 0, 1);
      ctx.save();
      ctx.translate(-38, y0 + h - 2);
      const lift = p * 34;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.45 * (1 - p * 0.6)})`;
      ctx.strokeStyle = PAL.coral;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(76 * (1 - p * 0.55), lift * 0.3);
      ctx.lineTo(76 * (1 - p * 0.25), 18 + lift);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- 9. 全模组电源 (PSU) — 标准化比例缩放，任意尺寸绝不重叠 ---------- */
  function drawPSU(ctx, cx, cy, w = 186, h = 112, opts = {}) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(w / 186, h / 112);
    const W0 = 186, H0 = 112;
    const x0 = -W0 / 2, y0 = -H0 / 2;

    drawSlab(ctx, x0, y0, W0, H0, {
      r: 8, depth: 8, topColor: '#18202F', sideColor: '#090D16',
      borderColor: '#475569', borderWidth: 2, glow: opts.glow || null
    });

    // 左侧品牌与瓦数标牌
    ctx.fillStyle = PAL.amber;
    ctx.fillRect(x0 + 12, y0 + 16, 5, H0 - 32);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(opts.watt || '850W', x0 + 25, y0 + 46);
    ctx.fillStyle = PAL.gold;
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText('80+ GOLD', x0 + 25, y0 + 68);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText('ATX 3.1 MODULAR', x0 + 25, y0 + 88);

    // 右侧全模组接口矩阵
    const bx = x0 + W0 - 58;
    const ports = [
      { y: y0 + 16, h: 24, col: PAL.cyan, lbl: '24P' },
      { y: y0 + 46, h: 20, col: PAL.amber, lbl: 'CPU' },
      { y: y0 + 72, h: 22, col: PAL.emerald, lbl: 'GPU' }
    ];
    for (const p of ports) {
      rrect(ctx, bx, p.y, 44, p.h, 3);
      ctx.fillStyle = '#090D16'; ctx.fill();
      ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = p.col;
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(p.lbl, bx + 22, p.y + p.h / 2 + 3.5);
    }

    ctx.restore();
  }

  /* ---------- 10. 中塔风道机箱剖面（含动态进排风气流丝带） ---------- */
  function drawCaseCutaway(ctx, cx, cy, w = 520, h = 500, opts = {}) {
    const t = opts.t || 0;
    const showAirflow = opts.showAirflow ?? true;
    const showComponents = opts.showComponents ?? true;

    ctx.save();
    ctx.translate(cx, cy);
    const x0 = -w / 2, y0 = -h / 2;

    // 机箱支脚
    rrect(ctx, x0 + 28, y0 + h - 4, 54, 20, 5);
    rrect(ctx, x0 + w - 82, y0 + h - 4, 54, 20, 5);
    ctx.fillStyle = '#334155'; ctx.fill();

    // 机箱钢化玻璃外框
    drawSlab(ctx, x0, y0, w, h, {
      r: 18, depth: 12, topColor: '#0E1625', sideColor: '#060A12',
      borderColor: '#475569', borderWidth: 3
    });

    // 内部腔体面板
    rrect(ctx, x0 + 18, y0 + 18, w - 36, h - 36, 10);
    ctx.fillStyle = '#0A101C'; ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.18)'; ctx.lineWidth = 1.2; ctx.stroke();

    // 底部电源仓隔板 (PSU Shroud)
    rrect(ctx, x0 + 20, y0 + h - 122, w - 40, 102, 6);
    ctx.fillStyle = '#141D2E'; ctx.fill();
    ctx.strokeStyle = '#334155'; ctx.stroke();

    // 右侧前进风 3 把风扇（冷青）
    for (let i = 0; i < 3; i++) {
      const fy = y0 + 42 + i * 102;
      rrect(ctx, x0 + w - 44, fy, 20, 88, 4);
      ctx.fillStyle = 'rgba(34,211,238,0.18)'; ctx.fill();
      ctx.strokeStyle = PAL.cyanBright; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // 左侧后排风 1 把风扇（暖红）
    rrect(ctx, x0 + 24, y0 + 54, 20, 88, 4);
    ctx.fillStyle = 'rgba(251,113,133,0.18)'; ctx.fill();
    ctx.strokeStyle = PAL.coral; ctx.lineWidth = 1.6; ctx.stroke();

    // 顶部排风 2 把风扇（暖红）
    for (let i = 0; i < 2; i++) {
      const fx = x0 + 115 + i * 124;
      rrect(ctx, fx, y0 + 22, 106, 18, 4);
      ctx.fillStyle = 'rgba(251,113,133,0.18)'; ctx.fill();
      ctx.strokeStyle = PAL.coral; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // 内部已装硬件剪影（主板 + 双塔散热 + 显卡 + 电源 + 供电线）
    if (showComponents) {
      // 主板底板
      rrect(ctx, x0 + 58, y0 + 54, 260, 290, 8);
      ctx.fillStyle = '#162032'; ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.stroke();

      // 双塔散热器
      drawCooler(ctx, x0 + 168, y0 + 150, 96, 106, { t });

      // 显卡横置
      drawGPU(ctx, x0 + 210, y0 + 276, 236, 72, { t, spin: 5.5 });

      // 底部全模组电源
      drawPSU(ctx, x0 + 126, y0 + h - 71, 168, 76, { watt: '850W' });

      // 走线发光能量轨（电源 → 主板/CPU/显卡）
      const cables = [
        { pts: [[x0 + 210, y0 + h - 76], [x0 + 345, y0 + h - 76], [x0 + 345, y0 + 168], [x0 + 314, y0 + 168]], col: PAL.cyan },
        { pts: [[x0 + 210, y0 + h - 62], [x0 + 362, y0 + h - 62], [x0 + 362, y0 + 68], [x0 + 135, y0 + 68]], col: PAL.amber },
        { pts: [[x0 + 210, y0 + h - 88], [x0 + 300, y0 + h - 88], [x0 + 300, y0 + 276]], col: PAL.emerald }
      ];
      for (const c of cables) {
        ctx.strokeStyle = hexAlpha(c.col, 0.45);
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        c.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.stroke();
        drawDataPacket(ctx, c.pts, t, c.col, 175, 2);
      }
    }

    // 动态风道流线（前进后出 · 下进上出）
    if (showAirflow) {
      const lanes = [
        // 前进 -> 穿过散热器 -> 后出
        { pts: [[x0 + w + 26, y0 + 145], [x0 + 360, y0 + 145], [x0 + 170, y0 + 145], [x0 - 28, y0 + 105]] },
        // 前进 -> 穿过中上部 -> 顶出
        { pts: [[x0 + w + 26, y0 + 90], [x0 + 340, y0 + 90], [x0 + 260, y0 + 60], [x0 + 290, y0 - 24]] },
        // 前下进 -> 穿过显卡 -> 向上经顶部排风出
        { pts: [[x0 + w + 26, y0 + 265], [x0 + 340, y0 + 265], [x0 + 220, y0 + 215], [x0 + 165, y0 - 24]] }
      ];

      for (let li = 0; li < lanes.length; li++) {
        const pts = lanes[li].pts;
        const grad = ctx.createLinearGradient(x0 + w, y0 + h * 0.6, x0, y0);
        grad.addColorStop(0, PAL.cyanBright);
        grad.addColorStop(0.45, '#38BDF8');
        grad.addColorStop(0.75, PAL.amber);
        grad.addColorStop(1, PAL.coral);

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4;
        ctx.setLineDash([18, 14]);
        ctx.lineDashOffset = -(t * 140 + li * 40);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
        ctx.stroke();

        // 末端排气箭头（清晰指示气流方向）
        ctx.setLineDash([]);
        const ex = pts[3][0], ey = pts[3][1];
        const ang = Math.atan2(ey - pts[2][1], ex - pts[2][0]);
        ctx.fillStyle = PAL.coral;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(ang - 0.45) * 14, ey - Math.sin(ang - 0.45) * 14);
        ctx.lineTo(ex - Math.cos(ang + 0.45) * 14, ey - Math.sin(ang + 0.45) * 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /* ---------- 11. 沿折线流动的发光数据脉冲 ---------- */
  function drawDataPacket(ctx, pts, t, color, speed = 220, count = 2) {
    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy);
      segs.push({ x0: pts[i][0], y0: pts[i][1], dx, dy, len, start: totalLen });
      totalLen += len;
    }
    if (totalLen <= 0) return;

    for (let k = 0; k < count; k++) {
      const d = ((t * speed) + (k * totalLen) / count) % totalLen;
      for (const s of segs) {
        if (d >= s.start && d <= s.start + s.len) {
          const u = (d - s.start) / Math.max(1e-6, s.len);
          const px = s.x0 + s.dx * u;
          const py = s.y0 + s.dy * u;
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.globalAlpha = 0.45; ctx.fill();
          ctx.restore();
          break;
        }
      }
    }
  }

  /* ---------- 12. CAD 引导标线 + 信息胶囊卡片 ---------- */
  function drawCallout(ctx, ax, ay, bx, by, title, sub, color = PAL.cyan, prog = 1, alignRight = false) {
    const p = easeOutCubic(clamp(prog, 0, 1));
    if (p <= 0.01) return;

    const midX = lerp(ax, bx, 0.45);
    const l1 = clamp(p * 2, 0, 1);
    const l2 = clamp((p - 0.35) / 0.65, 0, 1);

    ctx.save();
    // 锚点准星圆
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 8 * l1, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(ax, ay, 3.8 * l1, 0, Math.PI * 2); ctx.fill();

    // 折线引导线
    ctx.strokeStyle = hexAlpha(color, 0.85);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(lerp(ax, midX, l1), lerp(ay, by, l1));
    if (l2 > 0) ctx.lineTo(lerp(midX, bx, l2), by);
    ctx.stroke();

    // 卡片本体
    if (l2 > 0.15) {
      const a = clamp((l2 - 0.15) / 0.85, 0, 1);
      ctx.globalAlpha = a;
      const cardW = 316, cardH = 74;
      const cx = alignRight ? bx - cardW : bx;
      const cy = by - cardH / 2;

      rrect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fillStyle = 'rgba(13, 21, 36, 0.90)';
      ctx.fill();
      ctx.strokeStyle = hexAlpha(color, 0.65);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 左侧主题色竖条
      rrect(ctx, cx, cy + 8, 5, cardH - 16, 3);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 22px ${FONT_CN}`;
      ctx.textAlign = 'left';
      ctx.fillText(title, cx + 18, cy + 32);

      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 15px ${FONT_CN}`;
      ctx.fillText(sub, cx + 18, cy + 58);
    }
    ctx.restore();
  }

  /* ---------- 13. 防呆细节放大镜 (Engineering Loupe) ---------- */
  function drawLoupe(ctx, cx, cy, r, title, color, drawContentFn, prog = 1) {
    const p = spring(prog * 0.75, 11, 0.72);
    if (p <= 0.02) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p, p);

    // 圆形外阴影
    ctx.save();
    ctx.shadowColor = hexAlpha(color, 0.35);
    ctx.shadowBlur = 28;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0B1220'; ctx.fill();
    ctx.restore();

    // 裁切内部特写画布
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.clip();
    if (drawContentFn) drawContentFn(ctx, r);
    ctx.restore();

    // 光学外圈与刻度
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.stroke();

    ctx.beginPath(); ctx.arc(0, 0, r + 9, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = hexAlpha(color, 0.4); ctx.lineWidth = 2; ctx.stroke();

    // 底部标题条
    if (title) {
      const tw = Math.max(150, title.length * 16 + 34);
      rrect(ctx, -tw / 2, r - 18, tw, 32, 16);
      ctx.fillStyle = '#090D16'; ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 15px ${FONT_CN}`;
      ctx.textAlign = 'center';
      ctx.fillText(title, 0, r + 4);
    }
    ctx.restore();
  }

  /* ---------- 14. CPU 4+4Pin vs PCIe 6+2Pin 防混插针脚图解 ---------- */
  function drawPinKeyingCompare(ctx, cx, cy, w = 260, h = 104) {
    ctx.save();
    ctx.translate(cx, cy);

    const drawPlug = (ox, title, color, shapeGrid, badge) => {
      ctx.save();
      ctx.translate(ox, 0);
      rrect(ctx, -56, -40, 112, 80, 8);
      ctx.fillStyle = '#0B111E'; ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();

      // 绘制 2x4 针脚防呆几何（0=方口, 1=倒角D口）
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const px = -40 + c * 22;
          const py = -14 + r * 20;
          const isD = shapeGrid[r][c] === 1;
          ctx.fillStyle = isD ? color : '#E2E8F0';
          if (isD) {
            ctx.beginPath();
            ctx.moveTo(px + 3, py); ctx.lineTo(px + 13, py);
            ctx.lineTo(px + 16, py + 4); ctx.lineTo(px + 16, py + 14);
            ctx.lineTo(px, py + 14); ctx.lineTo(px, py + 4);
            ctx.closePath(); ctx.fill();
          } else {
            ctx.fillRect(px, py, 16, 14);
          }
        }
      }
      ctx.fillStyle = color;
      ctx.font = `800 13px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(title, 0, -22);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 11px ${FONT_CN}`;
      ctx.fillText(badge, 0, 34);
      ctx.restore();
    };

    // EPS 8Pin (CPU 4+4) 与 PCIe 8Pin (GPU 6+2) 防呆形状不同
    drawPlug(-66, 'CPU 4+4P', PAL.amber, [[0, 1, 1, 0], [1, 0, 0, 1]], '主板左上角');
    drawPlug(66, 'PCIe 6+2P', PAL.emerald, [[0, 1, 1, 1], [1, 1, 0, 1]], '独立显卡');

    // 中间禁止互换叉号
    ctx.fillStyle = PAL.red;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFF'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -6); ctx.lineTo(6, 6);
    ctx.moveTo(6, -6); ctx.lineTo(-6, 6);
    ctx.stroke();

    ctx.restore();
  }

  /* ---------- 15. 装机工具图标绘制 ---------- */
  function drawScrewdriver(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-Math.PI / 6);
    // 手柄
    rrect(ctx, -72, -16, 64, 32, 10);
    ctx.fillStyle = PAL.amber; ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-58, -16, 10, 32);
    ctx.fillRect(-34, -16, 10, 32);
    // 金属杆
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-8, -4.5, 68, 9);
    // 磁吸批头
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(60, -4.5); ctx.lineTo(78, -2); ctx.lineTo(78, 2); ctx.lineTo(60, 4.5);
    ctx.closePath(); ctx.fill();
    // 磁力线弧
    ctx.strokeStyle = PAL.cyanBright; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(76, 0, 11, -0.8, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(76, 0, 17, -0.7, 0.7); ctx.stroke();
    ctx.restore();
  }

  function drawCheckBadge(ctx, cx, cy, r = 20, color = PAL.emerald, prog = 1) {
    const p = spring(prog * 0.7, 13, 0.65);
    if (p <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p, p);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#06281E';
    ctx.lineWidth = r * 0.22;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, 0);
    ctx.lineTo(-r * 0.1, r * 0.34);
    ctx.lineTo(r * 0.44, -r * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  window.HW_KIT = {
    PAL,
    FONT_CN,
    FONT_EN,
    FONT_MONO,
    clamp,
    lerp,
    inv,
    easeOutCubic,
    easeOutExpo,
    easeInOutCubic,
    spring,
    rrect,
    hexAlpha,
    drawBlueprintBackdrop,
    drawSlab,
    drawMotherboard,
    drawCPU,
    drawRAM,
    drawM2SSD,
    drawGPU,
    drawCooler,
    drawPSU,
    drawCaseCutaway,
    drawDataPacket,
    drawCallout,
    drawLoupe,
    drawPinKeyingCompare,
    drawScrewdriver,
    drawCheckBadge
  };
})();
