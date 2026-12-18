/* =========================================================================
   openai-logo.js —— 官方 OpenAI 六瓣互锁花结精确矢量路径 & 3D SDF 距离场生成器
   用于：
   1. 2D 矢量精确绘制（纯白谢幕页 / 卡片徽标）
   2. 生成 256×256 精确欧氏有向距离场（SDF），供 WebGL2 实时光线步进挤出为
      带倒角的 3D 液态铬金 / 拉丝钛金官方 OpenAI 雕塑！
   ========================================================================= */
(function (global) {
  'use strict';

  /* 官方 OpenAI Blossom 标准 24×24 矢量路径（六瓣互锁 + 中心六边形留空） */
  const OPENAI_PATH_24 =
    'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z';

  let cachedPath = null;
  function getPath2D() {
    if (!cachedPath) cachedPath = new Path2D(OPENAI_PATH_24);
    return cachedPath;
  }

  function drawOpenAILogo(ctx, cx, cy, size, fillStyle, rot = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = fillStyle;
    ctx.fill(getPath2D());
    ctx.restore();
  }

  /* Meijster / Felzenszwalb 精确 1D 抛物线包络欧氏距离变换 O(N) —— 毫秒级生成零误差真 SDF！ */
  function edt1d(f, n, d, v, z) {
    let k = 0;
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = 1e20;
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

    const f = new Float32Array(N);
    const d = new Float32Array(N);
    const v = new Int32Array(N);
    const z = new Float32Array(N + 1);

    // 按列变换
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) f[y] = grid[y * N + x];
      edt1d(f, N, d, v, z);
      for (let y = 0; y < N; y++) grid[y * N + x] = d[y];
    }
    // 按行变换
    for (let y = 0; y < N; y++) {
      const off = y * N;
      for (let x = 0; x < N; x++) f[x] = grid[off + x];
      edt1d(f, N, d, v, z);
      for (let x = 0; x < N; x++) grid[off + x] = Math.sqrt(d[x]);
    }
    return grid;
  }

  /* 生成 512×512 丝滑无阶梯单通道欧氏 SDF（避免双字节线性滤波撕裂条纹，保证 3D 倒角镜面如丝！） */
  function buildOpenAISDF(N = 512) {
    const cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, N, N);
    drawOpenAILogo(ctx, N / 2, N / 2, N * 0.68, '#ffffff', 0, 1);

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

    /* 单通道连续浮点平滑写入 RGBA8（每像素连续渐变，GPU 硬件 LINEAR 滤波 100% 零条纹！） */
    const rgba = new Uint8Array(N * N * 4);
    const rangePx = N * 0.16; // ±82px 覆盖全部内部厚度与外部平滑倒角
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

  global.OPENAI_LOGO = {
    PATH_24: OPENAI_PATH_24,
    draw: drawOpenAILogo,
    buildSDF: buildOpenAISDF
  };
})(window);
