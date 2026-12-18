/* =========================================================================
   gemini-logo.js —— Google Gemini 官方四角星芒（Sparkle）精确矢量与 512×512 SDF
   ========================================================================= */
(function (global) {
  'use strict';

  /* 官方 Google Gemini 四角内凹星芒精确 24×24 SVG 路径（四段半径 11.6 的精确四分之一圆弧，100% 对称） */
  const GEMINI_PATH_24 =
    'M12 0.4 A11.6 11.6 0 0 0 23.6 12 A11.6 11.6 0 0 0 12 23.6 A11.6 11.6 0 0 0 0.4 12 A11.6 11.6 0 0 0 12 0.4 Z';

  let cachedPath = null;
  function getPath2D() {
    if (!cachedPath) cachedPath = new Path2D(GEMINI_PATH_24);
    return cachedPath;
  }

  /* 官方 Google Gemini 品牌星芒渐变（蓝 #4285F4 -> 紫 #9B72CB -> 玫红 #D96570，完整覆盖星芒内部） */
  function createGeminiGrad(ctx, cx, cy, size) {
    const r = size * 0.36;
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0.00, '#2B7BFF');
    g.addColorStop(0.32, '#4285F4');
    g.addColorStop(0.64, '#9B72CB');
    g.addColorStop(1.00, '#E0607E');
    return g;
  }

  function drawGeminiLogo(ctx, cx, cy, size, fillStyle, rot = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = fillStyle === 'brand' ? createGeminiGrad(ctx, 12, 12, 24) : fillStyle;
    ctx.fill(getPath2D());
    ctx.restore();
  }

  /* 精确 O(N) 欧氏距离变换 */
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const dx = q - v[k];
      d[q] = dx * dx + f[v[k]];
    }
  }

  function edt2d(mask, N) {
    const INF = 1e12;
    const grid = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) grid[i] = mask[i] ? 0 : INF;
    const f = new Float32Array(N), d = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1);
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) f[y] = grid[y * N + x];
      edt1d(f, N, d, v, z);
      for (let y = 0; y < N; y++) grid[y * N + x] = d[y];
    }
    for (let y = 0; y < N; y++) {
      const off = y * N;
      for (let x = 0; x < N; x++) f[x] = grid[off + x];
      edt1d(f, N, d, v, z);
      for (let x = 0; x < N; x++) grid[off + x] = Math.sqrt(d[x]);
    }
    return grid;
  }

  /* 生成 512×512 丝滑单通道 SDF，用于 WebGL2 3D 蓝宝石晶雕星芒渲染！ */
  function buildGeminiSDF(N = 512) {
    const cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, N, N);
    drawGeminiLogo(ctx, N / 2, N / 2, N * 0.72, '#ffffff', 0, 1);

    const img = ctx.getImageData(0, 0, N, N).data;
    const inside = new Uint8Array(N * N);
    const outside = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const isIn = img[i * 4 + 3] >= 128;
      inside[i] = isIn ? 1 : 0;
      outside[i] = isIn ? 0 : 1;
    }

    const distOut = edt2d(inside, N);
    const distIn = edt2d(outside, N);

    const rgba = new Uint8Array(N * N * 4);
    const rangePx = N * 0.20;
    for (let i = 0; i < N * N; i++) {
      const sd = inside[i] ? -(distIn[i] - 0.5) : (distOut[i] - 0.5);
      const norm = Math.max(0, Math.min(1, 0.5 + sd / (2 * rangePx)));
      const b = Math.round(norm * 255);
      rgba[i * 4 + 0] = b;
      rgba[i * 4 + 1] = b;
      rgba[i * 4 + 2] = b;
      rgba[i * 4 + 3] = 255;
    }
    return { size: N, data: rgba, rangeNorm: rangePx / N };
  }

  global.GEMINI_LOGO = {
    PATH_24: GEMINI_PATH_24,
    draw: drawGeminiLogo,
    grad: createGeminiGrad,
    buildSDF: buildGeminiSDF
  };
})(window);
