/* =========================================================================
   claude-logo.js —— Anthropic / Claude 官方徽标精确矢量路径 + R16F 半浮点 512×512 SDF
   - 100% 官方 Claude 陶土橙放射星芒（Simple Icons / Claude.ai 标准 24×24 路径）
   - 100% 官方 Anthropic A\ 徽标（标准 24×24 路径）
   - O(N) 精确欧氏距离变换并编码为 IEEE-754 Float16 (R16F)，彻底消除 8-bit 曲面阶梯纹！
   ========================================================================= */
(function (global) {
  'use strict';

  /* 官方 Claude 标志性手绘感放射星芒 24×24 完整精确 SVG 路径（100% 闭合，零缺口） */
  const CLAUDE_PATH_24 =
    'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z';

  /* 官方 Anthropic A\ 徽标 24×24 精确 SVG 路径 */
  const ANTHROPIC_PATH_24 =
    'M17.304 3.541h-3.672l6.696 16.918H24Zm-10.608 0L0 20.459h3.744l1.37-3.553h7.005l1.369 3.553h3.744L10.536 3.541Zm-.371 10.223L8.616 7.82l2.291 5.945Z';

  let claudePath = null;
  let anthropicPath = null;

  function getClaudePath() {
    if (!claudePath) claudePath = new Path2D(CLAUDE_PATH_24);
    return claudePath;
  }

  function getAnthropicPath() {
    if (!anthropicPath) anthropicPath = new Path2D(ANTHROPIC_PATH_24);
    return anthropicPath;
  }

  function drawClaudeStarburst(ctx, cx, cy, size, color = '#D97757', rot = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = color;
    ctx.fill(getClaudePath());
    ctx.restore();
  }

  function drawAnthropicMark(ctx, cx, cy, size, color = '#141413', alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = color;
    ctx.fill(getAnthropicPath());
    ctx.restore();
  }

  /* IEEE-754 float32 -> float16 位打包（供 WebGL2 R16F 硬件线性滤波纹理使用，无阶梯纹！） */
  const f32Buf = new Float32Array(1);
  const u32Buf = new Uint32Array(f32Buf.buffer);
  function floatToHalf(val) {
    f32Buf[0] = val;
    const x = u32Buf[0];
    const sign = (x >> 16) & 0x8000;
    let mant = x & 0x007fffff;
    let exp = ((x >> 23) & 0xff) - 127 + 15;
    if (exp <= 0) {
      if (exp < -10) return sign;
      mant = (mant | 0x00800000) >> (1 - exp);
      return sign | ((mant + 0x00001000) >> 13);
    } else if (exp >= 31) {
      return sign | 0x7bff;
    }
    return sign | (exp << 10) | ((mant + 0x00001000) >> 13);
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

  /* 生成 768×768 超采样 + 2-pass 高斯平滑 IEEE-754 Float16 (R16F) SDF，彻底消除斜光芒侧壁像素锯齿！ */
  function buildClaudeSDF16F(N = 768) {
    const cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, N, N);
    drawClaudeStarburst(ctx, N / 2, N / 2, N * 0.72, '#ffffff', 0, 1);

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

    const sdfF = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const sdPx = inside[i] ? -(distIn[i] - 0.5) : (distOut[i] - 0.5);
      sdfF[i] = sdPx / N;
    }

    /* 2-pass 可分离高斯平滑（1-4-6-4-1 核，重复 2 遍），融化所有 1px 二值光栅齿纹为丝滑釉面曲线 */
    const tmp = new Float32Array(N * N);
    const w = [1, 4, 6, 4, 1];
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < N; y++) {
        const off = y * N;
        for (let x = 0; x < N; x++) {
          let s = 0;
          for (let k = -2; k <= 2; k++) {
            const cx = x + k < 0 ? 0 : (x + k >= N ? N - 1 : x + k);
            s += sdfF[off + cx] * w[k + 2];
          }
          tmp[off + x] = s / 16;
        }
      }
      for (let y = 0; y < N; y++) {
        const off = y * N;
        for (let x = 0; x < N; x++) {
          let s = 0;
          for (let k = -2; k <= 2; k++) {
            const cy = y + k < 0 ? 0 : (y + k >= N ? N - 1 : y + k);
            s += tmp[cy * N + x] * w[k + 2];
          }
          sdfF[off + x] = s / 16;
        }
      }
    }

    const halfData = new Uint16Array(N * N);
    for (let i = 0; i < N * N; i++) halfData[i] = floatToHalf(sdfF[i]);
    return { size: N, halfData };
  }

  global.CLAUDE_BRAND = {
    TERRACOTTA: '#D97757',
    TERRACOTTA_DEEP: '#C15F3C',
    PARCHMENT: '#F4F1EA',
    IVORY: '#FAF9F5',
    CHARCOAL: '#141413',
    SAGE: '#788C5D',
    SLATE: '#6A9BCC',
    OAT: '#E8E4DA',
    MUTED: '#6B675E',
    drawStarburst: drawClaudeStarburst,
    drawAnthropic: drawAnthropicMark,
    buildSDF16F: buildClaudeSDF16F
  };
})(window);
