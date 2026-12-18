/* =========================================================================
   helium-logo.js —— Google 官方四色视觉系统 + Gemini 官方四角星芒矢量引擎
   ========================================================================= */
(function (global) {
  'use strict';

  /* 官方 Google 四原色 + Gemini Helium 贵族气体蓝青色谱 */
  const GOOGLE = {
    blue:   '#4285F4',
    red:    '#EA4335',
    yellow: '#FBBC04',
    green:  '#34A853',
    cyan:   '#24C1E0',
    sky:    '#8AB4F8',
    violet: '#9B72CB',
    ink:    '#202124',
    sub:    '#5F6368',
    surface:'#F8FAFD',
    border: '#DADCE0',
    dark:   '#0B1020'
  };

  /* 官方 Google Gemini 四角内凹星芒精确 24×24 SVG 路径（四段半径 11.6 精确圆弧） */
  const GEMINI_PATH_24 =
    'M12 0.4 A11.6 11.6 0 0 0 23.6 12 A11.6 11.6 0 0 0 12 23.6 A11.6 11.6 0 0 0 0.4 12 A11.6 11.6 0 0 0 12 0.4 Z';

  let cachedPath = null;
  function getPath2D() {
    if (!cachedPath) cachedPath = new Path2D(GEMINI_PATH_24);
    return cachedPath;
  }

  /* 官方 Google 四色旋转渐变星芒（Gemini 2025-2026 四色流光星标：四角均匀呈现 蓝/红/黄/绿） */
  function drawGoogleFourSparkleFill(ctx) {
    // 先铺底 Google Blue -> Cyan，再在四个星尖叠加官方红/黄/绿/蓝柔光径向渐变，确保四色饱满通透！
    const base = ctx.createLinearGradient(0, 0, 24, 24);
    base.addColorStop(0.0, '#4285F4');
    base.addColorStop(1.0, '#34A853');
    ctx.fillStyle = base;
    ctx.fill(getPath2D());

    ctx.save();
    ctx.clip(getPath2D());
    const lobes = [
      { x: 12, y: 2,  r: 14, c: '#4285F4' }, // 上尖：Google Blue
      { x: 22, y: 12, r: 14, c: '#34A853' }, // 右尖：Google Green
      { x: 12, y: 22, r: 14, c: '#FBBC04' }, // 下尖：Google Yellow
      { x: 2,  y: 12, r: 14, c: '#EA4335' }  // 左尖：Google Red
    ];
    lobes.forEach(lb => {
      const rg = ctx.createRadialGradient(lb.x, lb.y, 0.5, lb.x, lb.y, lb.r);
      rg.addColorStop(0.0, lb.c);
      rg.addColorStop(0.55, lb.c + 'CC');
      rg.addColorStop(1.0, lb.c + '00');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 24, 24);
    });
    // 中心轻柔天蓝高光融合四色
    const cg = ctx.createRadialGradient(12, 12, 0.2, 12, 12, 7.5);
    cg.addColorStop(0.0, 'rgba(138,180,248,0.58)');
    cg.addColorStop(1.0, 'rgba(138,180,248,0.0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, 24, 24);
    ctx.restore();
  }

  function createGoogleFourGrad(ctx, cx, cy, size) {
    const r = size * 0.42;
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0.00, '#4285F4');
    g.addColorStop(0.34, '#EA4335');
    g.addColorStop(0.68, '#FBBC04');
    g.addColorStop(1.00, '#34A853');
    return g;
  }

  /* Gemini Helium 专属清透蓝青紫星芒渐变 */
  function createHeliumGrad(ctx, cx, cy, size) {
    const r = size * 0.40;
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0.00, '#24C1E0');
    g.addColorStop(0.38, '#4285F4');
    g.addColorStop(0.74, '#8E6CE6');
    g.addColorStop(1.00, '#EA4335');
    return g;
  }

  function drawGeminiSparkle(ctx, cx, cy, size, mode = 'google4', rot = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    if (mode === 'google4') {
      drawGoogleFourSparkleFill(ctx);
    } else if (mode === 'helium') {
      ctx.fillStyle = createHeliumGrad(ctx, 12, 12, 24);
      ctx.fill(getPath2D());
    } else {
      ctx.fillStyle = mode;
      ctx.fill(getPath2D());
    }
    ctx.restore();
  }

  /* 绘制正统谷歌四色 "Google DeepMind" 品牌锁版（精准字母间距 + 官方四色） */
  function drawGoogleDeepMindLockup(ctx, cx, cy, fontSize = 36, darkBg = false, alpha = 1) {
    const FONT = '"Google Sans","Product Sans","Segoe UI","Helvetica Neue",Arial,sans-serif';
    const letters = [
      { ch: 'G', col: GOOGLE.blue },
      { ch: 'o', col: GOOGLE.red },
      { ch: 'o', col: GOOGLE.yellow },
      { ch: 'g', col: GOOGLE.blue },
      { ch: 'l', col: GOOGLE.green },
      { ch: 'e', col: GOOGLE.red }
    ];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.font = `700 ${fontSize}px ${FONT}`;
    let gWidth = 0;
    const widths = letters.map(l => {
      const w = ctx.measureText(l.ch).width;
      gWidth += w;
      return w;
    });

    const gap = fontSize * 0.28;
    ctx.font = `500 ${fontSize}px ${FONT}`;
    const dmWidth = ctx.measureText('DeepMind').width;
    const totalW = gWidth + gap + dmWidth;

    let x = cx - totalW / 2;
    ctx.font = `700 ${fontSize}px ${FONT}`;
    letters.forEach((l, i) => {
      ctx.fillStyle = darkBg ? '#FFFFFF' : l.col;
      if (!darkBg) ctx.fillStyle = l.col;
      ctx.fillText(l.ch, x, cy);
      x += widths[i];
    });

    x += gap;
    ctx.font = `500 ${fontSize}px ${FONT}`;
    ctx.fillStyle = darkBg ? 'rgba(255,255,255,0.78)' : '#5F6368';
    ctx.fillText('DeepMind', x, cy);
    ctx.restore();
  }

  /* 绘制谷歌四色律动圆点阵列 */
  function drawGoogleDots(ctx, cx, cy, radius = 14, spacing = 46, phase = 0, amp = 16, alpha = 1) {
    const cols = [GOOGLE.blue, GOOGLE.red, GOOGLE.yellow, GOOGLE.green];
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * spacing;
      const y = cy + Math.sin(phase - i * 0.72) * amp;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  global.HELIUM_BRAND = {
    GOOGLE,
    PATH_24: GEMINI_PATH_24,
    drawSparkle: drawGeminiSparkle,
    drawLockup: drawGoogleDeepMindLockup,
    drawDots: drawGoogleDots,
    heliumGrad: createHeliumGrad,
    google4Grad: createGoogleFourGrad
  };
})(window);
