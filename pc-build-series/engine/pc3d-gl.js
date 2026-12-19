/* =========================================================================
   pc3d-gl.js —— 真 GPU WebGL2 PBR 3D 硬件渲染引擎（全 10 集装机教程共用）
   - 物理 Cook-Torrance GGX 金属/微表面光照 + 三点摄影棚 HDRI 软箱高光 + ACES 电影色调映射
   - 实时黑镜摄影棚平面倒影（Planar Mirror Floor Reflection）+ 程序化微纹理（PCB走线/拉丝金属/金针阵列/RGB流光/风道能量流）
   - 全 3D 实体建模：ATX 主板、LGA CPU、DDR5 RGB 内存、M.2 固态、三风扇旗舰显卡、双塔热管散热（含真 3D 撕膜动画）、
     全模组 ATX 3.1 电源、中塔风道机箱（含 3D 立体流光风道）、CPU 4+4P vs PCIe 6+2P 防呆插头、磁吸螺丝刀、裸机测试显示器
   - 支持精确 3D 世界坐标 → 2D 屏幕像素投影，让激光标线死锁旋转中的 3D 硬件部位！
   ========================================================================= */
(function () {
  'use strict';

  /* ==================== 1. 轻量高性能 3D 矩阵数学库 ==================== */
  const M4 = {
    identity() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        const c4 = c * 4;
        const b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
        o[c4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
        o[c4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
        o[c4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        o[c4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return o;
    },
    translate(x, y, z) {
      const m = M4.identity();
      m[12] = x; m[13] = y; m[14] = z;
      return m;
    },
    scale(x, y, z) {
      const m = M4.identity();
      m[0] = x; m[5] = y; m[10] = z;
      return m;
    },
    rotX(a) {
      const m = M4.identity(), c = Math.cos(a), s = Math.sin(a);
      m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
      return m;
    },
    rotY(a) {
      const m = M4.identity(), c = Math.cos(a), s = Math.sin(a);
      m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
      return m;
    },
    rotZ(a) {
      const m = M4.identity(), c = Math.cos(a), s = Math.sin(a);
      m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
      return m;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      const m = new Float32Array(16);
      m[0] = f / aspect;
      m[5] = f;
      m[10] = (far + near) * nf;
      m[11] = -1;
      m[14] = 2 * far * near * nf;
      return m;
    },
    lookAt(eye, target, up = [0, 1, 0]) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;
      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;
      const m = new Float32Array(16);
      m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
      m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
      m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
      m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      m[15] = 1;
      return m;
    },
    normalMat3(m) {
      const a00 = m[0], a01 = m[1], a02 = m[2];
      const a10 = m[4], a11 = m[5], a12 = m[6];
      const a20 = m[8], a21 = m[9], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      let det = a00 * b01 + a01 * b11 + a02 * b21;
      if (Math.abs(det) < 1e-8) det = 1;
      const id = 1 / det;
      return new Float32Array([
        b01 * id,
        (-a22 * a01 + a02 * a21) * id,
        (a12 * a01 - a02 * a11) * id,
        b11 * id,
        (a22 * a00 - a02 * a20) * id,
        (-a12 * a00 + a02 * a10) * id,
        b21 * id,
        (-a21 * a00 + a01 * a20) * id,
        (a11 * a00 - a01 * a10) * id
      ]);
    },
    transformPoint(m, p) {
      const x = p[0], y = p[1], z = p[2];
      const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
      return [
        (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w
      ];
    },
    compose(tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      let m = M4.translate(tx, ty, tz);
      if (ry) m = M4.mul(m, M4.rotY(ry));
      if (rx) m = M4.mul(m, M4.rotX(rx));
      if (rz) m = M4.mul(m, M4.rotZ(rz));
      if (sx !== 1 || sy !== 1 || sz !== 1) m = M4.mul(m, M4.scale(sx, sy, sz));
      return m;
    }
  };

  /* ==================== 2. WebGL2 PBR 着色器源码 ==================== */
  const VS_SRC = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNorm;
  layout(location=2) in vec2 aUv;

  uniform mat4 uModel;
  uniform mat3 uNormalMat;
  uniform mat4 uViewProj;

  out vec3 vWorldPos;
  out vec3 vWorldNorm;
  out vec2 vUv;
  out vec3 vLocalPos;

  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize(uNormalMat * aNorm);
    vUv = aUv;
    vLocalPos = aPos;
    gl_Position = uViewProj * wp;
  }`;

  const FS_SRC = `#version 300 es
  precision highp float;

  in vec3 vWorldPos;
  in vec3 vWorldNorm;
  in vec2 vUv;
  in vec3 vLocalPos;

  out vec4 fragColor;

  uniform vec3 uCamPos;
  uniform vec3 uBaseColor;
  uniform float uMetallic;
  uniform float uRoughness;
  uniform vec3 uEmissive;
  uniform float uEmissiveStr;
  uniform float uAlpha;
  uniform int uTexMode;
  uniform float uTime;
  uniform float uFloorY;
  uniform int uMirrorPass;
  uniform vec3 uAccentColor;

  const float PI = 3.14159265359;

  /* 摄影棚三点软箱 HDRI 环境贴图（高对比度暗棚：锐利顶部白光软箱条 + 电青轮廓光 + 琥珀紫微补光） */
  vec3 studioEnv(vec3 R, float rough) {
    vec3 col = mix(vec3(0.006, 0.010, 0.022), vec3(0.022, 0.036, 0.068), smoothstep(-0.2, 0.9, R.y));

    // 顶部收窄高对比柔光软箱条（制造锋利苹果/ROG金属倒角镜面反光，绝不泛白发灰！）
    float topStrip = smoothstep(0.58 - rough * 0.22, 0.86, R.y) * smoothstep(0.52, 0.05, abs(R.x));
    col += vec3(1.85, 1.95, 2.15) * topStrip * (1.2 - rough * 0.65);

    // 右侧电青蓝科技轮廓光板
    vec3 rLight = normalize(vec3(0.88, 0.30, 0.38));
    col += vec3(0.10, 0.72, 1.55) * pow(max(0.0, dot(R, rLight)), mix(24.0, 4.5, rough)) * 1.45;

    // 左侧紫罗兰/主题色轮廓补光
    vec3 lLight = normalize(vec3(-0.88, 0.26, 0.40));
    col += mix(vec3(0.58, 0.26, 1.20), uAccentColor * 1.4, 0.55) * pow(max(0.0, dot(R, lLight)), mix(18.0, 3.5, rough)) * 1.05;

    // 锐利地平线暗青金属反射带
    col += vec3(0.10, 0.36, 0.72) * exp(-abs(R.y + 0.04) * mix(22.0, 5.0, rough)) * 0.55;
    return col;
  }

  float D_GGX(float NoH, float a) {
    float a2 = a * a;
    float d = NoH * NoH * (a2 - 1.0) + 1.0;
    return a2 / max(1e-5, PI * d * d);
  }
  float G_Schlick(float NoV, float k) { return NoV / (NoV * (1.0 - k) + k); }
  vec3 F_Schlick(float VoH, vec3 F0) { return F0 + (1.0 - F0) * pow(clamp(1.0 - VoH, 0.0, 1.0), 5.0); }

  vec3 evalLight(vec3 N, vec3 V, vec3 L, vec3 lCol, vec3 albedo, float met, float rough) {
    vec3 H = normalize(V + L);
    float NoL = max(dot(N, L), 0.0);
    if (NoL <= 0.0) return vec3(0.0);
    float NoV = max(dot(N, V), 0.001);
    float NoH = max(dot(N, H), 0.0);
    float VoH = max(dot(V, H), 0.0);

    float a = max(0.04, rough * rough);
    float k = (rough + 1.0) * (rough + 1.0) * 0.125;
    vec3 F0 = mix(vec3(0.04), albedo, met);
    vec3 F = F_Schlick(VoH, F0);
    float D = D_GGX(NoH, a);
    float G = G_Schlick(NoV, k) * G_Schlick(NoL, k);

    vec3 spec = (D * G * F) / max(0.001, 4.0 * NoV * NoL);
    vec3 diff = (1.0 - F) * (1.0 - met) * albedo / PI;
    return (diff + spec) * lCol * NoL;
  }

  void main() {
    // 平面镜倒影裁切：只反射地板上方物体
    if (uMirrorPass == 1 && vWorldPos.y > uFloorY + 0.004) discard;
    if (uMirrorPass == 0 && uTexMode != 6 && vWorldPos.y < uFloorY - 0.5) discard;

    vec3 N = normalize(vWorldNorm);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(uCamPos - vWorldPos);

    vec3 albedo = uBaseColor;
    float met = uMetallic;
    float rough = uRoughness;
    vec3 emis = uEmissive * uEmissiveStr;
    float alpha = uAlpha;

    /* ---- 程序化硬件微纹理 ---- */
    if (uTexMode == 1) {
      // 主板暗黑多层 PCB + 精密斜向铜箔微走线 + 发光信号脉冲
      vec2 g = vUv * 26.0;
      float diag = abs(fract((g.x + g.y) * 0.5) - 0.5);
      float lines = smoothstep(0.075, 0.025, diag) * smoothstep(0.2, 0.8, sin(g.x * 1.4) * cos(g.y * 1.7));
      float grid = smoothstep(0.05, 0.0, abs(fract(g.x * 0.5) - 0.5)) * 0.18;
      float pulse = pow(0.5 + 0.5 * sin((vUv.x * 7.0 + vUv.y * 5.0) - uTime * 2.8), 8.0);
      albedo += vec3(0.06, 0.11, 0.16) * (lines + grid);
      met = clamp(met + lines * 0.45, 0.0, 0.9);
      rough = clamp(rough - lines * 0.18, 0.12, 0.9);
      emis += vec3(0.06, 0.52, 0.85) * lines * pulse * 0.65;
    } else if (uTexMode == 2) {
      // 阳极拉丝铝合金 / 镀镍金属微纹
      float streak = sin(vUv.x * 260.0) * 0.5 + sin(vUv.x * 610.0 + vUv.y * 12.0) * 0.5;
      albedo *= (0.94 + 0.08 * streak);
      rough = clamp(rough + streak * 0.055, 0.08, 0.65);
    } else if (uTexMode == 3) {
      // LGA 金色微针脚矩阵（CPU 插槽内部）
      vec2 p = vUv * 22.0;
      vec2 cell = abs(fract(p) - 0.5);
      float pin = smoothstep(0.32, 0.16, max(cell.x, cell.y));
      float centerHole = step(0.18, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
      float m = pin * centerHole;
      albedo = mix(vec3(0.05, 0.07, 0.11), vec3(0.95, 0.76, 0.22), m);
      met = mix(0.2, 0.96, m);
      rough = mix(0.65, 0.18, m);
    } else if (uTexMode == 4) {
      // 金手指触点条（内存 / 显卡 / M.2）
      float strip = smoothstep(0.32, 0.18, abs(fract(vUv.x * 36.0) - 0.5));
      albedo = mix(vec3(0.03, 0.26, 0.22), vec3(0.98, 0.78, 0.20), strip);
      met = mix(0.15, 0.96, strip);
      rough = mix(0.55, 0.16, strip);
    } else if (uTexMode == 5) {
      // 旗舰 RGB 霓虹导光条（青 → 宝石蓝 → 紫罗兰 → 翡翠流光）
      float ph = fract(vUv.x * 0.85 - uTime * 0.35);
      vec3 c1 = vec3(0.10, 0.88, 1.00);
      vec3 c2 = vec3(0.32, 0.45, 1.00);
      vec3 c3 = vec3(0.68, 0.32, 1.00);
      vec3 c4 = vec3(0.12, 0.94, 0.66);
      vec3 rgb = ph < 0.33 ? mix(c1, c2, ph * 3.0)
               : ph < 0.66 ? mix(c2, c3, (ph - 0.33) * 3.0)
               :             mix(c3, c4, (ph - 0.66) * 3.0);
      albedo = rgb;
      emis = rgb * max(1.6, uEmissiveStr);
    } else if (uTexMode == 6) {
      // 黑镜摄影棚反射地板（无限径向渐隐 + 精密发光蓝图网格）
      float dist = length(vWorldPos.xz);
      float fade = exp(-dist * dist * 0.011);
      vec2 g1 = abs(fract(vWorldPos.xz * 1.0 + 0.5) - 0.5);
      vec2 g2 = abs(fract(vWorldPos.xz * 0.25 + 0.5) - 0.5);
      float lineMinor = (1.0 - smoothstep(0.012, 0.030, min(g1.x, g1.y))) * 0.16;
      float lineMajor = (1.0 - smoothstep(0.008, 0.022, min(g2.x, g2.y))) * 0.42;
      float ring = exp(-abs(dist - 3.6) * 2.8) * 0.28;
      vec3 gridCol = mix(vec3(0.16, 0.72, 0.98), uAccentColor, 0.45);
      vec3 floorBase = vec3(0.012, 0.018, 0.032) + gridCol * (lineMinor + lineMajor + ring) * fade;
      // 地平线柔雾
      vec3 bgCol = vec3(0.018, 0.027, 0.048);
      vec3 outC = mix(bgCol, floorBase, fade);
      fragColor = vec4(outC, 1.0);
      return;
    } else if (uTexMode == 7) {
      // 六边形蜂窝散热网孔（电源/机箱）
      vec2 p = vUv * vec2(18.0, 12.0);
      vec2 f = abs(fract(p) - 0.5);
      float hole = smoothstep(0.32, 0.24, length(f));
      albedo = mix(uBaseColor, vec3(0.02, 0.03, 0.05), hole * 0.85);
      rough = mix(rough, 0.85, hole);
    } else if (uTexMode == 8) {
      // 散热器底座可撕红膜（高饱和警示红斜纹 + 塑料反光）
      float stripe = smoothstep(0.42, 0.58, sin((vUv.x + vUv.y) * 46.0));
      albedo = mix(vec3(0.72, 0.02, 0.06), vec3(1.0, 0.14, 0.18), stripe);
      emis = mix(vec3(0.65, 0.03, 0.06), vec3(1.0, 0.18, 0.14), stripe) * 1.15;
      rough = 0.14;
      alpha = 0.84;
    } else if (uTexMode == 9) {
      // 3D 立体机箱风道能量流（高饱和冷青进风 → 炽琥珀 → 警示红排风，带动态流动脉冲！）
      float u = clamp(vUv.x, 0.0, 1.0);
      vec3 cCold = vec3(0.02, 0.82, 1.00);
      vec3 cWarm = vec3(1.00, 0.52, 0.04);
      vec3 cHot  = vec3(1.00, 0.14, 0.30);
      vec3 flowCol = u < 0.50 ? mix(cCold, cWarm, u / 0.50) : mix(cWarm, cHot, (u - 0.50) / 0.50);
      float chev = pow(0.5 + 0.5 * sin(u * 26.0 - uTime * 9.0), 2.5);
      float edgeSoft = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);
      vec3 outFlow = flowCol * (0.65 + 1.10 * chev) * edgeSoft;
      fragColor = vec4(clamp(outFlow, 0.0, 1.0), (0.38 + 0.55 * chev) * edgeSoft);
      return;
    } else if (uTexMode == 10) {
      // 瓦楞纸盒细微纤维纹理（深暖棕专业硬件包装盒）
      float grain = sin(vUv.x * 110.0) * 0.035 + cos(vUv.y * 45.0) * 0.025;
      albedo += vec3(grain * 0.8, grain * 0.45, grain * 0.15);
    } else if (uTexMode == 11) {
      // 3D 显示器亮屏 BIOS POST PASS 科技屏
      float scan = 0.90 + 0.10 * sin(vUv.y * 160.0 - uTime * 6.0);
      vec2 p = (vUv - vec2(0.5, 0.56)) * vec2(1.65, 1.0);
      float d = length(p);
      float ring = smoothstep(0.25, 0.22, d) - smoothstep(0.19, 0.16, d);
      float core = smoothstep(0.14, 0.0, d) * 0.28;
      float bar = smoothstep(0.032, 0.012, abs(vUv.y - 0.24)) * step(0.16, vUv.x) * step(vUv.x, 0.84);
      vec3 scr = vec3(0.018, 0.048, 0.095) * scan;
      scr += vec3(0.06, 0.94, 0.56) * (ring * 1.25 + core);
      scr += vec3(0.08, 0.78, 1.00) * bar * 0.95;
      fragColor = vec4(clamp(scr, 0.0, 1.0), 1.0);
      return;
    } else if (uTexMode == 12) {
      // M.2 散热装甲导热垫天蓝色保护膜（高对比度警示蓝斜纹 + 塑料反光）
      float stripe = smoothstep(0.42, 0.58, sin((vUv.x + vUv.y) * 44.0));
      albedo = mix(vec3(0.04, 0.42, 0.96), vec3(0.16, 0.78, 1.0), stripe);
      emis = mix(vec3(0.05, 0.36, 0.88), vec3(0.12, 0.76, 1.0), stripe) * 1.05;
      rough = 0.12;
      alpha = 0.84;
    }

    // CNC 机械边缘微倒角沟槽与高光（让所有硬件模块棱角如真精密机加工件！）
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float bevelEdge = (1.0 - smoothstep(0.0, 0.038, edgeDist));
    if (uTexMode != 3 && uTexMode != 4 && uTexMode != 5 && uTexMode != 8) {
      albedo *= (1.0 - bevelEdge * 0.22);
      rough = clamp(rough - bevelEdge * 0.14, 0.08, 0.92);
    }

    // 高对比度暗棚三点直接光
    vec3 L1 = normalize(vec3(2.8, 5.6, 4.0));
    vec3 L2 = normalize(vec3(-4.8, 2.4, 2.8));
    vec3 L3 = normalize(vec3(0.6, 2.0, -5.2));

    vec3 Lo = vec3(0.0);
    Lo += evalLight(N, V, L1, vec3(1.55, 1.64, 1.82), albedo, met, rough);
    Lo += evalLight(N, V, L2, mix(vec3(0.30, 0.72, 1.25), uAccentColor * 1.15, 0.45), albedo, met, rough);
    Lo += evalLight(N, V, L3, vec3(0.55, 0.38, 1.05), albedo, met, rough);

    // HDRI 软箱环境反射 + 菲涅尔轮廓高光
    vec3 R = reflect(-V, N);
    float NoV = max(dot(N, V), 0.001);
    vec3 F0 = mix(vec3(0.04), albedo, met);
    vec3 F = F_Schlick(NoV, F0);
    vec3 envSpec = studioEnv(R, rough) * F * (1.0 - rough * 0.56);
    vec3 envDiff = (1.0 - F) * (1.0 - met) * albedo * vec3(0.075, 0.105, 0.165);

    // 边缘电影轮廓冷光 + 倒角金属高光
    float rim = pow(1.0 - NoV, 3.8);
    vec3 rimGlow = mix(vec3(0.14, 0.68, 1.0), uAccentColor, 0.45) * rim * (0.14 + met * 0.28 + bevelEdge * 0.24);

    vec3 lit = envDiff + envSpec + Lo + rimGlow;

    // 仅对漫反/镜面做电影色调映射，保留霓虹自发光的高饱和纯粹色彩（绝不洗白！）
    lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
    vec3 color = lit + emis * 0.78;
    color = color / (1.0 + max(max(color.r, color.g), color.b) * 0.14);

    // 镜面地板倒影衰减（清晰优雅的暗镜倒影）
    if (uMirrorPass == 1) {
      float depthBelow = max(0.0, uFloorY - vWorldPos.y);
      float reflFade = exp(-depthBelow * 0.44) * 0.40;
      color *= reflFade;
      alpha *= reflFade;
    }

    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
    fragColor = vec4(color, alpha);
  }`;

  /* ==================== 3. 3D 几何体构建器（带倒角、光滑曲面、3D 管道） ==================== */
  function createMesh(gl, positions, normals, uvs, indices) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const bindBuf = (loc, data, size) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    bindBuf(0, positions, 3);
    bindBuf(1, normals, 3);
    bindBuf(2, uvs, 2);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    return { vao, count: indices.length };
  }

  // 标准单位倒角立方体（1×1×1，居中）：24 面法线锐利干净，可任意非均匀缩放
  function buildUnitBox(gl) {
    const p = [], n = [], u = [], idx = [];
    const faces = [
      { dir: [0, 0, 1],  up: [0, 1, 0],  rt: [1, 0, 0] },
      { dir: [0, 0, -1], up: [0, 1, 0],  rt: [-1, 0, 0] },
      { dir: [0, 1, 0],  up: [0, 0, -1], rt: [1, 0, 0] },
      { dir: [0, -1, 0], up: [0, 0, 1],  rt: [1, 0, 0] },
      { dir: [1, 0, 0],  up: [0, 1, 0],  rt: [0, 0, -1] },
      { dir: [-1, 0, 0], up: [0, 1, 0],  rt: [0, 0, 1] }
    ];
    let v = 0;
    for (const f of faces) {
      const [dx, dy, dz] = f.dir, [ux, uy, uz] = f.up, [rx, ry, rz] = f.rt;
      const corners = [[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [0.5, 0.5, 1, 1], [-0.5, 0.5, 0, 1]];
      for (const [cx, cy, tu, tv] of corners) {
        p.push(dx * 0.5 + rx * cx + ux * cy, dy * 0.5 + ry * cx + uy * cy, dz * 0.5 + rz * cx + uz * cy);
        n.push(dx, dy, dz);
        u.push(tu, tv);
      }
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4;
    }
    return createMesh(gl, p, n, u, idx);
  }

  // 单位圆柱体（半径 0.5，高 1，沿 Y 轴）
  function buildUnitCylinder(gl, segs = 28) {
    const p = [], n = [], u = [], idx = [];
    // 侧面
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      p.push(ca * 0.5, -0.5, sa * 0.5, ca * 0.5, 0.5, sa * 0.5);
      n.push(ca, 0, sa, ca, 0, sa);
      u.push(i / segs, 0, i / segs, 1);
    }
    for (let i = 0; i < segs; i++) {
      const k = i * 2;
      idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
    // 顶/底盖
    for (const sign of [1, -1]) {
      const center = p.length / 3;
      p.push(0, sign * 0.5, 0);
      n.push(0, sign, 0);
      u.push(0.5, 0.5);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        p.push(ca * 0.5, sign * 0.5, sa * 0.5);
        n.push(0, sign, 0);
        u.push(ca * 0.5 + 0.5, sa * 0.5 + 0.5);
      }
      for (let i = 0; i < segs; i++) {
        if (sign > 0) idx.push(center, center + 1 + i + 1, center + 1 + i);
        else idx.push(center, center + 1 + i, center + 1 + i + 1);
      }
    }
    return createMesh(gl, p, n, u, idx);
  }

  // 单位圆环（用于风扇外框、散热风圈、发光光环）
  function buildUnitRing(gl, rIn = 0.74, rOut = 1.0, thick = 0.24, segs = 32) {
    const p = [], n = [], u = [], idx = [];
    const h = thick * 0.5;
    const addQuad = (a, b, c, d, nx, ny, nz) => {
      const base = p.length / 3;
      p.push(...a, ...b, ...c, ...d);
      n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
      u.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const cm = Math.cos((a0 + a1) * 0.5), sm = Math.sin((a0 + a1) * 0.5);
      // 顶/底面
      addQuad([c0 * rIn, h, s0 * rIn], [c0 * rOut, h, s0 * rOut], [c1 * rOut, h, s1 * rOut], [c1 * rIn, h, s1 * rIn], 0, 1, 0);
      addQuad([c0 * rOut, -h, s0 * rOut], [c0 * rIn, -h, s0 * rIn], [c1 * rIn, -h, s1 * rIn], [c1 * rOut, -h, s1 * rOut], 0, -1, 0);
      // 外/内壁
      addQuad([c0 * rOut, -h, s0 * rOut], [c1 * rOut, -h, s1 * rOut], [c1 * rOut, h, s1 * rOut], [c0 * rOut, h, s0 * rOut], cm, 0, sm);
      addQuad([c1 * rIn, -h, s1 * rIn], [c0 * rIn, -h, s0 * rIn], [c0 * rIn, h, s0 * rIn], [c1 * rIn, h, s1 * rIn], -cm, 0, -sm);
    }
    return createMesh(gl, p, n, u, idx);
  }

  // 真 3D 9 叶扭曲轴流风扇转子（显卡风扇 / 机箱风扇 / 散热器 PWM 风扇）
  function buildAxialFanRotor(gl, blades = 9) {
    const p = [], n = [], u = [], idx = [];
    const addTri = (a, b, c) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const base = p.length / 3;
      p.push(...a, ...b, ...c);
      n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      u.push(0, 0, 1, 0, 0.5, 1);
      idx.push(base, base + 1, base + 2);
    };
    for (let i = 0; i < blades; i++) {
      const a0 = (i / blades) * Math.PI * 2;
      const a1 = a0 + 0.56;
      const r0 = 0.24, r1 = 0.92;
      const v0 = [Math.cos(a0) * r0, -0.06, Math.sin(a0) * r0];
      const v1 = [Math.cos(a0 + 0.22) * r0, 0.08, Math.sin(a0 + 0.22) * r0];
      const v2 = [Math.cos(a1) * r1, 0.09, Math.sin(a1) * r1];
      const v3 = [Math.cos(a1 - 0.34) * r1, -0.07, Math.sin(a1 - 0.34) * r1];
      addTri(v0, v1, v2);
      addTri(v0, v2, v3);
    }
    return createMesh(gl, p, n, u, idx);
  }

  // 三角棱柱（用于 CPU 金三角防呆标）
  function buildTriPrism(gl) {
    const p = [], n = [], u = [], idx = [];
    const h = 0.5;
    const pts = [[0, 0], [1, 0], [0, 1]];
    const addF = (verts, norm) => {
      const base = p.length / 3;
      for (const v of verts) {
        p.push(v[0], v[1], v[2]);
        n.push(norm[0], norm[1], norm[2]);
        u.push(0.5, 0.5);
      }
      for (let i = 1; i < verts.length - 1; i++) idx.push(base, base + i, base + i + 1);
    };
    addF([[pts[0][0], h, pts[0][1]], [pts[2][0], h, pts[2][1]], [pts[1][0], h, pts[1][1]]], [0, 1, 0]);
    addF([[pts[0][0], -h, pts[0][1]], [pts[1][0], -h, pts[1][1]], [pts[2][0], -h, pts[2][1]]], [0, -1, 0]);
    for (let i = 0; i < 3; i++) {
      const a = pts[i], b = pts[(i + 1) % 3];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1;
      addF([[a[0], -h, a[1]], [b[0], -h, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [dz / l, 0, -dx / l]);
    }
    return createMesh(gl, p, n, u, idx);
  }

  // D 型倒角针脚孔套筒（用于 CPU 4+4Pin vs PCIe 6+2Pin 3D 防呆几何对比！）
  function buildDPlugSocket(gl) {
    // 六边形近似顶部两角倒角 45° 的 D-Shape 柱体
    const pts = [
      [-0.48, -0.48], [0.48, -0.48], [0.48, 0.14],
      [0.16, 0.48], [-0.16, 0.48], [-0.48, 0.14]
    ];
    const p = [], n = [], u = [], idx = [];
    const h = 0.5;
    const addPoly = (verts, norm) => {
      const base = p.length / 3;
      for (const v of verts) { p.push(...v); n.push(...norm); u.push(0.5, 0.5); }
      for (let i = 1; i < verts.length - 1; i++) idx.push(base, base + i, base + i + 1);
    };
    addPoly(pts.map(q => [q[0], q[1], h]), [0, 0, 1]);
    addPoly([...pts].reverse().map(q => [q[0], q[1], -h]), [0, 0, -1]);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      addPoly([[a[0], a[1], -h], [b[0], b[1], -h], [b[0], b[1], h], [a[0], a[1], h]], [dy / l, -dx / l, 0]);
    }
    return createMesh(gl, p, n, u, idx);
  }

  // 沿 3D 贝塞尔曲线生成立体圆管（用于 3D 立体机箱风道气流 & 编织供电线 & 铜热管！）
  function buildCurveTube(gl, curvePts, radius = 0.06, segs = 40, radial = 10) {
    const sample = u => {
      const n = curvePts.length - 1;
      const t = u * n;
      const i = Math.min(n - 1, Math.floor(t));
      const f = t - i;
      const p0 = curvePts[Math.max(0, i - 1)];
      const p1 = curvePts[i];
      const p2 = curvePts[Math.min(n, i + 1)];
      const p3 = curvePts[Math.min(n, i + 2)];
      // Catmull-Rom 丝滑样条
      const f2 = f * f, f3 = f2 * f;
      const interp = k => 0.5 * (
        (2 * p1[k]) +
        (-p0[k] + p2[k]) * f +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f3
      );
      return [interp(0), interp(1), interp(2)];
    };

    const p = [], n = [], uv = [], idx = [];
    // 用平行输运（Parallel Transport）沿曲线稳定推进局部法向量，彻底消除任何竖直段 90° 扭结！
    let prevB = null;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const c = sample(u);
      const next = sample(Math.min(1, u + 0.01));
      const prev = sample(Math.max(0, u - 0.01));
      let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      let tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      let bx, by, bz;
      if (!prevB) {
        const ref = Math.abs(tz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        bx = ty * ref[2] - tz * ref[1];
        by = tz * ref[0] - tx * ref[2];
        bz = tx * ref[1] - ty * ref[0];
      } else {
        // Gram-Schmidt 正交投影保持上一帧副法线连续无翻转
        const dot = prevB[0] * tx + prevB[1] * ty + prevB[2] * tz;
        bx = prevB[0] - dot * tx;
        by = prevB[1] - dot * ty;
        bz = prevB[2] - dot * tz;
      }
      let bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      prevB = [bx, by, bz];
      const nx0 = by * tz - bz * ty, ny0 = bz * tx - bx * tz, nz0 = bx * ty - by * tx;

      const rCur = radius * (0.78 + 0.22 * Math.sin(u * Math.PI));
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = bx * ca + nx0 * sa, ry = by * ca + ny0 * sa, rz = bz * ca + nz0 * sa;
        p.push(c[0] + rx * rCur, c[1] + ry * rCur, c[2] + rz * rCur);
        n.push(rx, ry, rz);
        uv.push(u, j / radial);
      }
    }
    const stride = radial + 1;
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * stride + j, b = a + stride;
        idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    return createMesh(gl, p, n, uv, idx);
  }

  // 3D 可卷曲保护膜网格（用于铁律 ② 散热器底座撕膜实时卷翘动画！）
  function buildPeelSheet(gl, segsX = 20, segsZ = 4) {
    // 预烘焙 24 帧或直接实时用几个卷曲度档位；这里做 1 个可静态/动态更新缓冲的网格
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const posBuf = gl.createBuffer();
    const normBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    const ibo = gl.createBuffer();

    const uvs = [], idx = [];
    for (let ix = 0; ix <= segsX; ix++) {
      for (let iz = 0; iz <= segsZ; iz++) {
        uvs.push(ix / segsX, iz / segsZ);
      }
    }
    const st = segsZ + 1;
    for (let ix = 0; ix < segsX; ix++) {
      for (let iz = 0; iz < segsZ; iz++) {
        const a = ix * st + iz, b = a + st;
        idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);

    const posArr = new Float32Array((segsX + 1) * (segsZ + 1) * 3);
    const normArr = new Float32Array((segsX + 1) * (segsZ + 1) * 3);

    function update(peel) {
      let k = 0;
      const splitX = 1.0 - peel * 0.92;
      for (let ix = 0; ix <= segsX; ix++) {
        const u = ix / segsX;
        let px = u - 0.5, py = 0;
        let nx = 0, ny = -1;
        if (u > splitX) {
          const d = u - splitX;
          const R = 0.22;
          const ang = d / R;
          px = (splitX - 0.5) + Math.sin(ang) * R;
          py = -(1.0 - Math.cos(ang)) * R - d * 0.25;
          nx = Math.sin(ang);
          ny = -Math.cos(ang);
        }
        for (let iz = 0; iz <= segsZ; iz++) {
          const v = iz / segsZ - 0.5;
          posArr[k] = px; posArr[k + 1] = py; posArr[k + 2] = v;
          normArr[k] = nx; normArr[k + 1] = ny; normArr[k + 2] = 0;
          k += 3;
        }
      }
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }
    update(0);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, update };
  }

  /* ==================== 4. 创建 WebGL2 3D 硬件引擎实例 ==================== */
  window.createPC3DEngine = function (canvas) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    if (!gl) throw new Error('WebGL2 不可用');

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('Shader compile error: ' + gl.getShaderInfoLog(s));
      }
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS_SRC));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(prog));
    }

    const U = {};
    for (const name of [
      'uModel', 'uNormalMat', 'uViewProj', 'uCamPos', 'uBaseColor',
      'uMetallic', 'uRoughness', 'uEmissive', 'uEmissiveStr', 'uAlpha',
      'uTexMode', 'uTime', 'uFloorY', 'uMirrorPass', 'uAccentColor'
    ]) {
      U[name] = gl.getUniformLocation(prog, name);
    }

    // 预构建共享高精 3D 网格
    const MESH = {
      box: buildUnitBox(gl),
      cyl: buildUnitCylinder(gl, 28),
      ring: buildUnitRing(gl, 0.78, 1.0, 0.24, 32),
      fanRotor: buildAxialFanRotor(gl, 9),
      tri: buildTriPrism(gl),
      dPlug: buildDPlugSocket(gl),
      peel: buildPeelSheet(gl, 24, 4),
      // 机箱内部 3 条 3D 立体流光风道管
      airflow1: buildCurveTube(gl, [
        [2.55, 0.35, 0.35], [1.45, 0.32, 0.20], [0.05, 0.38, 0.08], [-1.30, 0.42, -0.05], [-2.55, 0.52, -0.10]
      ], 0.062, 44, 10),
      airflow2: buildCurveTube(gl, [
        [2.55, 0.95, -0.20], [1.20, 0.95, -0.10], [0.25, 1.25, 0.05], [0.05, 2.25, 0.08]
      ], 0.056, 40, 10),
      airflow3: buildCurveTube(gl, [
        [2.55, -0.35, 0.45], [1.25, -0.30, 0.35], [-0.10, -0.12, 0.25], [-0.75, 0.95, 0.12], [-0.95, 2.25, 0.05]
      ], 0.058, 44, 10),
      // 机箱内 3D 电源编织线
      psuCable24: buildCurveTube(gl, [
        [-0.35, -1.30, -0.10], [1.10, -1.25, -0.45], [1.22, 0.15, -0.48], [0.85, 0.22, -0.22]
      ], 0.042, 30, 8),
      psuCableGpu: buildCurveTube(gl, [
        [-0.25, -1.18, 0.28], [0.62, -1.08, 0.55], [0.65, -0.42, 0.48]
      ], 0.036, 26, 8),
      // 水冷一体机两根 3D 编织水冷管（冷头 → 顶部高位 360 冷排！）
      aioTube1: buildCurveTube(gl, [
        [-0.35, -0.35, 0.32], [0.42, -0.25, 0.68], [0.95, 0.52, 0.52], [0.88, 1.32, 0.08]
      ], 0.056, 36, 10),
      aioTube2: buildCurveTube(gl, [
        [-0.35, -0.52, 0.32], [0.58, -0.42, 0.78], [1.18, 0.45, 0.58], [1.12, 1.32, -0.05]
      ], 0.056, 36, 10),
      // 双塔散热器穿鳍片 3D 气流管（从右侧内存侧吹向左侧机箱后部！）
      towerFlow1: buildCurveTube(gl, [
        [1.45, 0.68, -0.18], [0.55, 0.68, -0.18], [-0.45, 0.68, -0.18], [-1.55, 0.68, -0.18]
      ], 0.058, 32, 10),
      towerFlow2: buildCurveTube(gl, [
        [1.45, 0.36, 0.18], [0.55, 0.36, 0.18], [-0.45, 0.36, 0.18], [-1.55, 0.36, 0.18]
      ], 0.058, 32, 10),
      // CPU_FAN 4-Pin PWM 风扇供电线
      cpuFanWire: buildCurveTube(gl, [
        [0.42, 0.55, -0.32], [0.55, 0.38, -0.82], [0.32, 0.18, -1.16]
      ], 0.026, 24, 8),
      // EP06: 电源风扇朝下独立进风 → 尾部蜂窝排风 3D 立体流光气流管
      psuIntake1: buildCurveTube(gl, [
        [0.25, -0.84, -0.22], [0.02, -0.48, -0.22], [-0.36, -0.02, -0.22], [-1.96, 0.06, -0.22]
      ], 0.056, 36, 10),
      psuIntake2: buildCurveTube(gl, [
        [0.32, -0.84, 0.22], [0.08, -0.48, 0.22], [-0.32, 0.02, 0.22], [-1.96, 0.10, 0.22]
      ], 0.056, 36, 10),
      // EP06: 机箱外预插全模组线弯曲尾束（从电源模组口优雅弯出）
      modTail24: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.48], [-0.14, -0.18, 0.96], [-0.28, -0.48, 1.32]
      ], 0.062, 26, 10),
      modTailCpu: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.45], [0.08, -0.16, 0.94], [0.16, -0.44, 1.28]
      ], 0.044, 24, 8),
      modTailGpu: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.45], [0.22, -0.14, 0.92], [0.38, -0.42, 1.26]
      ], 0.046, 24, 8),
      // EP06: 机箱背线三通道 3D 预穿路线（严格对齐竖装主板 CPU 8P / 24P / 显卡预留孔！）
      routeCpu8: buildCurveTube(gl, [
        [-0.22, -1.36, -0.34], [-0.88, -1.26, -0.84], [-0.96, 0.25, -0.86], [-0.94, 1.56, -0.78], [-0.92, 1.36, -0.40]
      ], 0.042, 42, 10),
      routeAtx24: buildCurveTube(gl, [
        [-0.22, -1.42, -0.22], [0.92, -1.32, -0.82], [1.08, 0.54, -0.84], [1.02, 0.62, -0.52], [0.64, 0.60, -0.38]
      ], 0.055, 42, 10),
      routeGpu16: buildCurveTube(gl, [
        [-0.22, -1.48, 0.08], [0.24, -1.34, 0.14], [0.28, -0.92, 0.24], [0.28, -0.44, 0.36]
      ], 0.046, 32, 10),
      // EP07: 12V-2x6 显卡供电线「留直 35mm 再平缓弯曲」防折弯烧毁 3D 线束
      gpu12vStraight: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.78], [0.0, 0.0, 1.38], [0.18, -0.34, 1.88], [0.46, -0.96, 2.08]
      ], 0.072, 34, 10),
      // EP07: 传统双 8Pin「一分二单线过载」vs「两根独立线」3D 对比线束
      gpuDaisyMain: buildCurveTube(gl, [
        [0.0, -1.32, 0.0], [0.0, -0.78, 0.0], [-0.36, -0.22, 0.0], [-0.36, 0.20, 0.0]
      ], 0.056, 28, 10),
      gpuDaisyBranch: buildCurveTube(gl, [
        [-0.36, -0.18, 0.0], [0.02, -0.48, 0.14], [0.36, -0.18, 0.0], [0.36, 0.20, 0.0]
      ], 0.046, 28, 10),
      gpuIndepL: buildCurveTube(gl, [
        [-0.48, -1.32, 0.0], [-0.46, -0.68, 0.0], [-0.36, -0.18, 0.0], [-0.36, 0.20, 0.0]
      ], 0.052, 28, 10),
      gpuIndepR: buildCurveTube(gl, [
        [0.48, -1.32, 0.0], [0.46, -0.68, 0.0], [0.36, -0.18, 0.0], [0.36, 0.20, 0.0]
      ], 0.052, 28, 10),
      // EP08: 机箱背舱三通道理线 3D 规整主干线束（左 CPU 通道 / 中 24Pin+跳线主干 / 底电源仓藏线）
      tidyCpuLane: buildCurveTube(gl, [
        [0.82, -1.35, 0.14], [1.22, -1.12, 0.16], [1.28, 0.25, 0.16], [1.24, 1.48, 0.14], [0.95, 1.56, -0.02]
      ], 0.044, 38, 10),
      tidyMainLane: buildCurveTube(gl, [
        [0.52, -1.35, 0.16], [-0.42, -1.26, 0.18], [-0.74, -0.25, 0.18], [-0.74, 0.62, 0.16], [-0.98, 0.62, -0.02]
      ], 0.062, 38, 10),
      tidyFpLane: buildCurveTube(gl, [
        [-1.38, 1.52, 0.14], [-1.02, 0.65, 0.16], [-0.98, -0.58, 0.16], [-0.55, -0.82, 0.14], [0.12, -0.82, -0.02]
      ], 0.036, 36, 8),
      tidyGpuLane: buildCurveTube(gl, [
        [0.42, -1.42, 0.12], [-0.25, -1.46, 0.16], [-0.62, -1.22, 0.12], [-0.32, -0.96, -0.04]
      ], 0.048, 30, 8),
      // EP09: AC 电源线 & 显示器 DP 线 3D 弯曲尾束
      acCordTail: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.55], [0.18, -0.24, 1.15], [0.46, -0.78, 1.48]
      ], 0.072, 26, 10),
      dpCableGpu: buildCurveTube(gl, [
        [0.0, 0.0, 0.0], [0.0, 0.0, 0.52], [0.42, 0.12, 0.98], [0.98, 0.36, 1.18]
      ], 0.046, 26, 10)
    };

    let drawQueue = [];
    let viewProj = M4.identity();
    let camPos = [0, 2, 7];
    let curTime = 0;
    let curFloorY = -2.25;
    let curAccent = [0.22, 0.74, 0.97];

    function push(mesh, model, mat = {}) {
      drawQueue.push({
        mesh,
        model,
        color: mat.color || [0.18, 0.24, 0.34],
        met: mat.met ?? 0.3,
        rough: mat.rough ?? 0.42,
        emis: mat.emis || [0, 0, 0],
        emisStr: mat.emisStr ?? 0,
        alpha: mat.alpha ?? 1.0,
        tex: mat.tex ?? 0,
        transparent: Boolean(mat.transparent || (mat.alpha !== undefined && mat.alpha < 0.99)),
        additive: Boolean(mat.additive),
        noReflect: Boolean(mat.noReflect)
      });
    }

    function box(parent, tx, ty, tz, sx, sy, sz, mat, rx = 0, ry = 0, rz = 0) {
      const m = M4.mul(parent, M4.compose(tx, ty, tz, rx, ry, rz, sx, sy, sz));
      push(MESH.box, m, mat);
      return m;
    }

    function cyl(parent, tx, ty, tz, radius, height, mat, rx = 0, ry = 0, rz = 0) {
      const m = M4.mul(parent, M4.compose(tx, ty, tz, rx, ry, rz, radius * 2, height, radius * 2));
      push(MESH.cyl, m, mat);
      return m;
    }

    /* ---------- 硬件组件 3D 装配函数 ---------- */

    // 1. 精密 3D ATX 主板（含 VRM 散热块 / LGA 插槽+金三角 / 4×DDR5 槽 / M.2 / 钢铁装甲 PCIe×16 / PCH / 供电座）
    function drawMotherboard3D(root, opts = {}) {
      const hi = opts.highlight || null;
      const ramA2B2 = opts.ramA2B2 || false;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.2);

      // 主板多层碳黑黑曜石 PCB (宽 2.60, 厚 0.085, 深 3.10)
      box(root, 0, 0, 0, 2.60, 0.085, 3.10, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 外圈阳极拉丝金属边框微光线条
      box(root, 0, 0.005, 1.545, 2.60, 0.04, 0.02, { color: [0.16, 0.26, 0.40], met: 0.88, rough: 0.20 });
      box(root, 0, 0.005, -1.545, 2.60, 0.04, 0.02, { color: [0.16, 0.26, 0.40], met: 0.88, rough: 0.20 });

      // 左侧 I/O 装甲 + 深枪灰阳极铝 VRM 散热塔
      box(root, -1.04, 0.20, -0.52, 0.44, 0.34, 1.46, { color: [0.08, 0.11, 0.17], met: 0.88, rough: 0.20, tex: 2 });
      // I/O 装甲斜切装饰发光条
      box(root, -1.04, 0.375, -0.52, 0.06, 0.025, 1.12, {
        color: [0.10, 0.82, 1.0], emis: [0.10, 0.82, 1.0], emisStr: 1.5, tex: 5
      });

      // 顶部 VRM 鳍片散热块
      box(root, -0.18, 0.17, -1.16, 1.04, 0.26, 0.30, { color: [0.10, 0.14, 0.21], met: 0.88, rough: 0.20, tex: 2 });
      for (let i = 0; i < 6; i++) {
        box(root, -0.60 + i * 0.165, 0.31, -1.16, 0.055, 0.06, 0.28, { color: [0.46, 0.54, 0.66], met: 0.92, rough: 0.18 });
      }

      // 顶部 CPU 8-Pin (4+4) 供电插座
      const pwrHi = hi === 'power';
      box(root, -0.82, 0.12, -1.38, 0.36, 0.16, 0.18, {
        color: pwrHi ? [0.95, 0.65, 0.12] : [0.09, 0.12, 0.18],
        emis: pwrHi ? [1.0, 0.62, 0.08] : [0, 0, 0], emisStr: pwrHi ? 1.4 * pulse : 0, rough: 0.35
      });

      // 右侧 24-Pin ATX 主供电插座
      box(root, 1.15, 0.13, -0.45, 0.18, 0.18, 0.94, {
        color: pwrHi ? [0.16, 0.82, 1.0] : [0.09, 0.12, 0.18],
        emis: pwrHi ? [0.14, 0.78, 1.0] : [0, 0, 0], emisStr: pwrHi ? 1.3 * pulse : 0, rough: 0.35
      });

      // ===== A. CPU LGA 插槽（居中偏左上） =====
      const cpuX = -0.18, cpuZ = -0.48;
      const cpuHi = hi === 'cpu' || hi === 'all';
      // 铬钢扣具外框
      box(root, cpuX, 0.08, cpuZ, 0.86, 0.09, 0.86, {
        color: [0.68, 0.74, 0.82], met: 0.94, rough: 0.16, tex: 2,
        emis: cpuHi ? [0.12, 0.76, 1.0] : [0, 0, 0], emisStr: cpuHi ? 0.55 * pulse : 0
      });
      // 内部金色 LGA 针脚阵列底床
      box(root, cpuX, 0.115, cpuZ, 0.68, 0.04, 0.68, { color: [0.85, 0.68, 0.2], met: 0.92, rough: 0.22, tex: 3 });
      // 右侧不锈钢压杆
      cyl(root, cpuX + 0.50, 0.11, cpuZ, 0.024, 0.92, { color: [0.86, 0.90, 0.95], met: 0.96, rough: 0.12 }, Math.PI / 2, 0, 0);
      // 左下角金色防呆三角标！
      const triM = M4.mul(root, M4.compose(cpuX - 0.32, 0.142, cpuZ + 0.32, 0, Math.PI / 2, 0, 0.16, 0.025, 0.16));
      push(MESH.tri, triM, { color: [1.0, 0.84, 0.18], met: 0.9, rough: 0.18, emis: [1.0, 0.78, 0.08], emisStr: 1.25 });

      // ===== B. 4 条 3D DDR5 内存插槽 (A1 / A2 / B1 / B2) =====
      const ramX0 = 0.44, ramZ = -0.50, ramGap = 0.155;
      const ramHi = hi === 'ram' || hi === 'all';
      for (let i = 0; i < 4; i++) {
        const sx = ramX0 + i * ramGap;
        const isPref = (i === 1 || i === 3);
        const lit = ramA2B2 ? isPref : ramHi;
        const eCol = ramA2B2 ? [0.08, 0.95, 0.62] : [0.14, 0.82, 1.0];
        // 插槽本体
        box(root, sx, 0.12, ramZ, 0.085, 0.17, 1.28, {
          color: lit ? [0.16, 0.34, 0.38] : [0.10, 0.14, 0.21],
          met: 0.45, rough: 0.30,
          emis: lit ? eCol : [0, 0, 0], emisStr: lit ? 0.72 * pulse : 0
        });
        // 防呆偏心隔断（56% 偏位）
        box(root, sx, 0.19, ramZ + 0.10, 0.075, 0.06, 0.05, { color: [0.85, 0.90, 0.96], met: 0.6, rough: 0.25 });
        // 两端卡扣耳
        box(root, sx, 0.18, ramZ - 0.68, 0.095, 0.12, 0.07, { color: [0.68, 0.74, 0.82], met: 0.85, rough: 0.22 });
        box(root, sx, 0.18, ramZ + 0.68, 0.095, 0.12, 0.07, { color: [0.68, 0.74, 0.82], met: 0.85, rough: 0.22 });
      }

      // ===== C. M.2 2280 NVMe 固态槽（CPU 正下方） =====
      const m2X = -0.22, m2Z = 0.24;
      const m2Hi = hi === 'm2' || hi === 'all';
      box(root, m2X, 0.06, m2Z, 1.12, 0.04, 0.28, {
        color: [0.10, 0.14, 0.20], met: 0.4, rough: 0.4,
        emis: m2Hi ? [1.0, 0.62, 0.10] : [0, 0, 0], emisStr: m2Hi ? 0.65 * pulse : 0
      });
      // 右侧 M.2 接口座 + 左侧黄铜螺柱
      box(root, m2X + 0.52, 0.10, m2Z, 0.10, 0.11, 0.28, { color: [0.18, 0.22, 0.30], met: 0.7, rough: 0.3 });
      cyl(root, m2X - 0.48, 0.10, m2Z, 0.045, 0.11, { color: [0.95, 0.76, 0.26], met: 0.94, rough: 0.18 });

      // ===== D. PCIe ×16 钢铁装甲显卡插槽 =====
      const pcieX = -0.32, pcieZ = 0.66;
      const pcieHi = hi === 'pcie' || hi === 'all';
      box(root, pcieX, 0.12, pcieZ, 1.38, 0.16, 0.16, {
        color: [0.76, 0.82, 0.89], met: 0.95, rough: 0.14, tex: 2,
        emis: pcieHi ? [0.10, 0.94, 0.62] : [0, 0, 0], emisStr: pcieHi ? 0.75 * pulse : 0
      });
      // 内部黑色插缝 + 右侧锁止尾扣
      box(root, pcieX, 0.185, pcieZ, 1.28, 0.05, 0.06, { color: [0.02, 0.03, 0.05], met: 0.1, rough: 0.8 });
      box(root, pcieX + 0.76, 0.14, pcieZ, 0.14, 0.12, 0.14, {
        color: [0.96, 0.78, 0.22], met: 0.8, rough: 0.22,
        emis: pcieHi ? [1.0, 0.78, 0.12] : [0, 0, 0], emisStr: pcieHi ? 1.1 : 0
      });

      // 副 PCIe 插槽
      box(root, pcieX, 0.10, pcieZ + 0.42, 1.38, 0.12, 0.13, { color: [0.14, 0.18, 0.26], met: 0.4, rough: 0.45 });

      // 右下角 CNC 切面 PCH 芯片组装甲 + RGB 呼吸灯带
      box(root, 0.78, 0.15, 0.86, 0.74, 0.20, 0.78, { color: [0.16, 0.22, 0.32], met: 0.88, rough: 0.22, tex: 2 });
      box(root, 0.78, 0.26, 0.62, 0.56, 0.03, 0.06, { color: [0.15, 0.85, 1.0], emis: [0.15, 0.85, 1.0], emisStr: 1.5, tex: 5 });

      // 底部跳线针脚排
      for (let i = 0; i < 3; i++) {
        box(root, -0.78 + i * 0.52, 0.10, 1.36, 0.34, 0.11, 0.11, { color: [0.12, 0.16, 0.24], met: 0.5, rough: 0.4 });
      }

      // 导出世界坐标下的精准 3D 锚点，方便主舞台放 3D 配件和 CAD 标线
      const wp = (x, y, z) => M4.transformPoint(root, [x, y, z]);
      return {
        cpu: wp(cpuX, 0.18, cpuZ),
        ram: wp(ramX0 + ramGap * 1.5, 0.22, ramZ),
        ramA2: wp(ramX0 + ramGap * 1, 0.22, ramZ),
        ramB2: wp(ramX0 + ramGap * 3, 0.22, ramZ),
        m2: wp(m2X, 0.14, m2Z),
        pcie: wp(pcieX, 0.20, pcieZ),
        pwr24: wp(1.15, 0.20, -0.45),
        pwr8: wp(-0.82, 0.18, -1.38)
      };
    }

    // 2. 精密 3D CPU 处理器（双层墨绿基板 + 镀镍拉丝阶梯 IHS + 发光金三角）
    function drawCPU3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const glow = opts.glow || 0;

      // 多层墨绿玻璃纤维基板
      box(m, 0, 0, 0, 0.68, 0.055, 0.68, { color: [0.06, 0.36, 0.32], met: 0.38, rough: 0.32 });
      // 底面金色 LGA 触点阵列（倾斜时可见！）
      box(m, 0, -0.032, 0, 0.62, 0.012, 0.62, { color: [0.95, 0.76, 0.22], met: 0.96, rough: 0.16, tex: 3 });
      // 镀镍拉丝铝 IHS 阶梯顶盖（高反射率镜面金属质感！）
      box(m, 0, 0.052, 0, 0.56, 0.065, 0.56, {
        color: [0.80, 0.85, 0.91], met: 0.96, rough: 0.14, tex: 2,
        emis: glow ? [0.12, 0.78, 1.0] : [0, 0, 0], emisStr: glow * 0.4
      });
      box(m, 0, 0.095, 0, 0.48, 0.025, 0.48, { color: [0.88, 0.92, 0.96], met: 0.98, rough: 0.11, tex: 2 });
      // 基板边缘微电容阵列
      for (let i = -2; i <= 2; i++) {
        box(m, i * 0.09, 0.038, 0.305, 0.035, 0.022, 0.025, { color: [0.94, 0.74, 0.26], met: 0.9, rough: 0.2 });
      }
      // 醒目 3D 发光金三角标（左下角）
      const triM = M4.mul(m, M4.compose(-0.31, 0.042, 0.31, 0, Math.PI / 2, 0, 0.14, 0.025, 0.14));
      push(MESH.tri, triM, { color: [1.0, 0.85, 0.16], met: 0.92, rough: 0.15, emis: [1.0, 0.80, 0.08], emisStr: 1.5 });
    }

    // 3. 3D DDR5 RGB 内存条（沿 Z 轴长 1.24，竖立朝 +Y）
    function drawRAM3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      // 阳极拉丝黑铝合金马甲
      box(m, 0, 0.22, 0, 0.068, 0.36, 1.22, { color: [0.18, 0.23, 0.32], met: 0.88, rough: 0.22, tex: 2 });
      // 机甲斜纹棱脊
      box(m, 0, 0.22, 0, 0.082, 0.14, 0.86, { color: [0.30, 0.38, 0.50], met: 0.92, rough: 0.18, tex: 2 });
      // 顶部流光 RGB 导光条
      box(m, 0, 0.425, 0, 0.062, 0.065, 1.18, { color: [0.2, 0.9, 1.0], emis: [0.2, 0.9, 1.0], emisStr: 2.1, tex: 5 });
      // 底部金手指（带物理偏心防呆缺口：两段分开！）
      box(m, 0, 0.0, -0.27, 0.028, 0.10, 0.64, { color: [0.96, 0.78, 0.20], met: 0.95, rough: 0.18, tex: 4 });
      box(m, 0, 0.0, 0.37, 0.028, 0.10, 0.46, { color: [0.96, 0.78, 0.20], met: 0.95, rough: 0.18, tex: 4 });
    }

    // 4. 3D M.2 2280 NVMe 固态硬盘（沿 X 轴长 1.04）
    function drawM2SSD3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      // 黑曜石 PCB
      box(m, 0, 0, 0, 1.02, 0.032, 0.25, { color: [0.07, 0.10, 0.15], met: 0.3, rough: 0.38, tex: 1 });
      // 金属主控芯片 + 两颗 NAND 闪存颗粒
      box(m, 0.28, 0.028, 0, 0.16, 0.026, 0.16, { color: [0.76, 0.82, 0.88], met: 0.94, rough: 0.15, tex: 2 });
      box(m, -0.02, 0.026, 0, 0.22, 0.024, 0.18, { color: [0.14, 0.18, 0.24], met: 0.35, rough: 0.35 });
      box(m, -0.28, 0.026, 0, 0.22, 0.024, 0.18, { color: [0.14, 0.18, 0.24], met: 0.35, rough: 0.35 });
      // 铜箔石墨烯薄散热片装饰条
      box(m, -0.08, 0.044, 0, 0.66, 0.010, 0.18, {
        color: [0.90, 0.56, 0.16], met: 0.90, rough: 0.20,
        emis: [0.95, 0.55, 0.08], emisStr: opts.glow ? 0.8 : 0.18
      });
      // 右侧 M-Key 金手指
      box(m, 0.49, 0, 0, 0.08, 0.026, 0.22, { color: [0.96, 0.78, 0.20], met: 0.96, rough: 0.16, tex: 4 });
    }

    // 5. 旗舰 3D 三风扇 RTX 级独立显卡（沿 X 轴宽 2.25，高 0.44，深 0.92，三个真 3D 旋转轴流风扇！）
    function drawGPU3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const spin = opts.spin ?? 5.5;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;

      // 2.5 槽 CNC 倒角深枪灰钛金属外罩本体
      box(m, 0, 0, 0, 2.22, 0.38, 0.90, { color: [0.075, 0.105, 0.16], met: 0.88, rough: 0.20, tex: 2 });
      // 顶面拉丝暗铝金属背板（带深凹散热格栅条，不泛白！）
      box(m, 0, 0.202, 0, 2.18, 0.036, 0.86, { color: [0.13, 0.17, 0.25], met: 0.92, rough: 0.18, tex: 2 });
      // 侧边旗舰流光 RGB 灯条
      box(m, -0.15, 0.10, 0.462, 1.38, 0.055, 0.025, { color: [0.06, 0.96, 0.68], emis: [0.06, 0.96, 0.68], emisStr: 1.8, tex: 5 });
      // 12V-2x6 供电接口凸块（琥珀金醒目描边）
      box(m, 0.76, 0.08, 0.455, 0.22, 0.12, 0.09, {
        color: [0.06, 0.08, 0.12], emis: [1.0, 0.60, 0.08], emisStr: 1.0, rough: 0.28
      });
      // 左侧不锈钢双槽 I/O 挡板
      box(m, -1.14, -0.02, 0, 0.055, 0.48, 0.96, { color: [0.68, 0.74, 0.82], met: 0.96, rough: 0.14, tex: 2 });
      // 侧面可见高光纯铜热管阵列
      for (let i = 0; i < 3; i++) {
        cyl(m, 0.10, -0.10 + i * 0.08, 0.43, 0.024, 1.86, { color: [0.90, 0.38, 0.10], met: 0.96, rough: 0.14 }, 0, 0, Math.PI / 2);
      }
      // 底部 PCIe x16 金手指
      box(m, -0.26, -0.24, -0.32, 1.12, 0.10, 0.032, { color: [0.96, 0.78, 0.20], met: 0.96, rough: 0.16, tex: 4 });

      // 3 把真 3D 旋转轴流风扇（可选朝向：fansOnTop 或 fansOnBoth，让任何机位都能看见炫酷三风扇！）
      const faces = opts.fansOnBoth ? [0.225, -0.195] : [opts.fansOnTop ? 0.225 : -0.195];
      for (const fanFaceY of faces) {
        for (let i = 0; i < 3; i++) {
          const fx = -0.68 + i * 0.68;
          const fBase = M4.mul(m, M4.translate(fx, fanFaceY, 0));
          // 深暗风扇凹槽底 + 金属发光外环
          cyl(fBase, 0, fanFaceY > 0 ? -0.02 : 0.02, 0, 0.31, 0.02, { color: [0.02, 0.03, 0.05], met: 0.2, rough: 0.8 });
          push(MESH.ring, M4.mul(fBase, M4.scale(0.32, 0.16, 0.32)), {
            color: [0.36, 0.46, 0.58], met: 0.92, rough: 0.18,
            emis: [0.08, 0.86, 0.68], emisStr: 0.42
          });
          // 旋转 9 叶 3D 扇叶
          push(MESH.fanRotor, M4.mul(fBase, M4.compose(0, 0, 0, 0, curTime * spin * (i === 1 ? -1 : 1) + i * 0.9, 0, 0.30, 0.26, 0.30)), {
            color: [0.16, 0.22, 0.32], met: 0.82, rough: 0.24
          });
          // 发光金属扇心
          cyl(fBase, 0, 0, 0, 0.085, 0.06, { color: [0.76, 0.84, 0.92], met: 0.96, rough: 0.14, emis: [0.08, 0.92, 0.64], emisStr: 0.85 });
        }
      }
    }

    // 6. 真 3D 双塔 6 热管风冷散热器（18 层真实金属铝鳍片 + 铜底 + 可选 3D 卷曲红膜撕下动画！）
    function drawCooler3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;

      // 镜面纯铜底座冷板
      box(m, 0, -0.62, 0, 0.54, 0.09, 0.54, { color: [0.92, 0.50, 0.18], met: 0.97, rough: 0.11, tex: 2 });

      // 6 根高反射纯铜热管（垂直穿鳍片，顶部露出铜帽！）
      for (let i = 0; i < 6; i++) {
        const oz = -0.35 + i * 0.14;
        cyl(m, -0.14, 0.06, oz, 0.032, 1.36, { color: [0.92, 0.50, 0.18], met: 0.96, rough: 0.14 });
        cyl(m, 0.14, 0.06, oz, 0.032, 1.36, { color: [0.92, 0.50, 0.18], met: 0.96, rough: 0.14 });
      }

      // 16 层真实立体叠放拉丝铝散热鳍片（3D 透视下超震撼金属质感！）
      for (let f = 0; f < 16; f++) {
        const fy = -0.34 + f * 0.065;
        box(m, 0, fy, 0, 0.78, 0.022, 0.96, { color: [0.68, 0.75, 0.84], met: 0.94, rough: 0.18, tex: 2 });
      }
      // 阳极黑顶盖装甲
      box(m, 0, 0.70, 0, 0.80, 0.045, 0.98, { color: [0.14, 0.19, 0.28], met: 0.88, rough: 0.20, tex: 2 });

      // 侧面挂载 3D PWM 风扇（带发光青色光圈与旋转扇叶）
      const fanM = M4.mul(m, M4.compose(0.47, 0.12, 0, 0, 0, Math.PI / 2));
      push(MESH.ring, M4.mul(fanM, M4.scale(0.45, 0.42, 0.45)), {
        color: [0.15, 0.20, 0.28], met: 0.7, rough: 0.25, emis: [0.12, 0.82, 1.0], emisStr: 0.95
      });
      push(MESH.fanRotor, M4.mul(fanM, M4.compose(0, 0, 0, 0, curTime * 7.2, 0, 0.41, 0.35, 0.41)), {
        color: [0.24, 0.30, 0.42], met: 0.78, rough: 0.26
      });

      // 铁律 ② 专属：真 3D 卷曲红膜从铜底撕离动画！
      if (opts.peelProgress !== undefined) {
        MESH.peel.update(Math.max(0, Math.min(1, opts.peelProgress)));
        const filmM = M4.mul(m, M4.compose(0, -0.68, 0, 0, 0, 0, 0.56, 0.56, 0.56));
        push(MESH.peel, filmM, { color: [0.95, 0.15, 0.20], met: 0.2, rough: 0.12, tex: 8, transparent: true, alpha: 0.82 });
      }
    }

    // 7. 真 3D 全模组 ATX 3.1 电源 (850W)
    function drawPSU3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;

      // 枪灰阳极机身
      box(m, 0, 0, 0, 1.48, 0.76, 1.24, { color: [0.13, 0.17, 0.25], met: 0.82, rough: 0.26, tex: 2 });
      // 顶部蜂窝进风网面
      box(m, 0, 0.386, 0, 1.18, 0.016, 1.04, { color: [0.24, 0.30, 0.40], met: 0.85, rough: 0.32, tex: 7 });
      // 正面金色 80+ GOLD 装饰腰线
      box(m, -0.58, 0, 0.63, 0.07, 0.54, 0.025, { color: [1.0, 0.76, 0.16], met: 0.9, rough: 0.18, emis: [1.0, 0.68, 0.10], emisStr: 1.1 });
      box(m, -0.18, 0.12, 0.63, 0.56, 0.10, 0.02, { color: [0.88, 0.92, 0.98], met: 0.85, rough: 0.18 });
      box(m, -0.22, -0.06, 0.63, 0.46, 0.06, 0.02, { color: [1.0, 0.76, 0.16], emis: [1.0, 0.70, 0.12], emisStr: 0.9 });

      // 右侧全模组 3D 发光接口阵列（24P 青 / CPU 琥珀 / GPU 翡翠）
      const sockets = [
        { y: 0.20, col: [0.15, 0.85, 1.0] },
        { y: 0.00, col: [1.0, 0.68, 0.12] },
        { y: -0.20, col: [0.12, 0.94, 0.62] }
      ];
      for (const sk of sockets) {
        box(m, 0.46, sk.y, 0.63, 0.36, 0.13, 0.05, {
          color: [0.05, 0.07, 0.11], emis: sk.col, emisStr: 1.25, rough: 0.3
        });
      }
    }

    // 8. 真 3D 中塔钢化玻璃风道机箱（含 6 把真 3D 旋转风扇 + 立体渐变风道能量流 + 内部完整装机！）
    function drawCase3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const showAirflow = opts.showAirflow ?? true;
      const frameMat = { color: [0.15, 0.20, 0.29], met: 0.86, rough: 0.24, tex: 2 };

      // 机箱 3D 骨架立柱与顶底板（宽 4.0, 高 3.8, 深 1.9）
      box(m, 0, 1.90, 0, 4.10, 0.10, 1.96, frameMat);   // 顶盖
      box(m, 0, -1.90, 0, 4.10, 0.12, 1.96, frameMat);  // 底板
      box(m, 0, 0, -0.94, 4.04, 3.76, 0.08, { color: [0.07, 0.10, 0.16], met: 0.5, rough: 0.42 }); // 背板
      box(m, -2.02, 0, 0, 0.08, 3.80, 1.94, { color: [0.12, 0.16, 0.24], met: 0.8, rough: 0.3, tex: 7 }); // 后网板
      // 四根金属前侧角柱
      box(m, 2.00, 0, 0.94, 0.10, 3.82, 0.10, frameMat);
      box(m, -2.00, 0, 0.94, 0.10, 3.82, 0.10, frameMat);
      box(m, 2.00, 0, -0.94, 0.10, 3.82, 0.10, frameMat);
      // 底部四个避震支脚
      for (const fx of [-1.55, 1.55]) {
        for (const fz of [-0.65, 0.65]) {
          cyl(m, fx, -2.04, fz, 0.18, 0.16, { color: [0.28, 0.34, 0.44], met: 0.88, rough: 0.22 });
        }
      }
      // 底部电源仓隔板
      box(m, -0.35, -0.98, -0.04, 3.20, 0.06, 1.82, { color: [0.11, 0.15, 0.22], met: 0.72, rough: 0.30 });

      // 内部装好的核心硬件（主板竖装在背板 + 双塔散热 + 旗舰三风扇显卡 + 底部全模组电源）
      const mbIn = M4.mul(m, M4.compose(-0.35, 0.22, -0.74, Math.PI / 2, 0, 0, 0.80, 0.80, 0.80));
      drawMotherboard3D(mbIn, { highlight: null });
      drawCooler3D(M4.mul(m, M4.compose(-0.48, 0.56, -0.18, Math.PI / 2, 0, 0, 0.68, 0.68, 0.68)));
      drawGPU3D(M4.mul(m, M4.compose(-0.22, -0.34, 0.02, 0, 0, 0, 0.96, 0.96, 0.96)), { spin: 6.5 });
      drawPSU3D(M4.mul(m, M4.compose(-1.05, -1.42, -0.10, 0, 0, 0, 0.92, 0.92, 0.92)));

      // 内部发光供电走线管
      push(MESH.psuCable24, m, { color: [0.14, 0.85, 1.0], emis: [0.14, 0.85, 1.0], emisStr: 1.2 });
      push(MESH.psuCableGpu, m, { color: [0.12, 0.95, 0.62], emis: [0.12, 0.95, 0.62], emisStr: 1.2 });

      // 右侧 3 把前进风冷青 RGB 3D 风扇
      for (let i = 0; i < 3; i++) {
        const fm = M4.mul(m, M4.compose(1.94, -0.78 + i * 0.96, 0.02, 0, 0, Math.PI / 2));
        push(MESH.ring, M4.mul(fm, M4.scale(0.44, 0.35, 0.44)), { color: [0.15, 0.85, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.5 });
        push(MESH.fanRotor, M4.mul(fm, M4.compose(0, 0, 0, 0, curTime * 7.5 + i, 0, 0.40, 0.3, 0.40)), { color: [0.24, 0.32, 0.44], met: 0.8, rough: 0.25 });
      }
      // 左侧 1 把后排风暖红 RGB 3D 风扇
      {
        const fm = M4.mul(m, M4.compose(-1.92, 0.56, 0.02, 0, 0, Math.PI / 2));
        push(MESH.ring, M4.mul(fm, M4.scale(0.44, 0.35, 0.44)), { color: [1.0, 0.32, 0.42], emis: [1.0, 0.30, 0.40], emisStr: 1.5 });
        push(MESH.fanRotor, M4.mul(fm, M4.compose(0, 0, 0, 0, -curTime * 7.5, 0, 0.40, 0.3, 0.40)), { color: [0.24, 0.32, 0.44], met: 0.8, rough: 0.25 });
      }
      // 顶部 2 把排风暖红 3D 风扇
      for (let i = 0; i < 2; i++) {
        const fm = M4.mul(m, M4.compose(-0.88 + i * 1.04, 1.82, 0.02));
        push(MESH.ring, M4.mul(fm, M4.scale(0.44, 0.32, 0.44)), { color: [1.0, 0.32, 0.42], emis: [1.0, 0.30, 0.40], emisStr: 1.4 });
        push(MESH.fanRotor, M4.mul(fm, M4.compose(0, 0, 0, 0, curTime * 7.0 + i, 0, 0.40, 0.3, 0.40)), { color: [0.24, 0.32, 0.44], met: 0.8, rough: 0.25 });
      }

      // 真 3D 立体流光风道管（冷青前吸 → 暖琥珀热区 → 炽红尾顶排出！）
      if (showAirflow) {
        const afMat = { color: [0.2, 0.9, 1.0], tex: 9, transparent: true, additive: true, noReflect: true };
        push(MESH.airflow1, m, afMat);
        push(MESH.airflow2, m, afMat);
        push(MESH.airflow3, m, afMat);
      }

      // 前面超薄半透明钢化玻璃微反光面
      box(m, 0, 0, 0.95, 3.92, 3.68, 0.015, {
        color: [0.45, 0.72, 0.95], met: 0.92, rough: 0.06, transparent: true, alpha: 0.075, noReflect: true
      });
    }

    // 9. 真 3D 精密磁吸螺丝刀（用于工具准备幕）
    function drawScrewdriver3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      // 人体工学琥珀/黑防滑手柄
      cyl(m, -0.72, 0, 0, 0.20, 1.25, { color: [0.95, 0.58, 0.08], met: 0.25, rough: 0.36 }, 0, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        cyl(m, -1.08 + i * 0.34, 0, 0, 0.212, 0.14, { color: [0.10, 0.13, 0.19], met: 0.2, rough: 0.55 }, 0, 0, Math.PI / 2);
      }
      // 镜面铬钒钢长杆
      cyl(m, 0.55, 0, 0, 0.055, 1.48, { color: [0.86, 0.90, 0.96], met: 0.98, rough: 0.10, tex: 2 }, 0, 0, Math.PI / 2);
      // 发黑磁吸十字批头 + 青色磁力光环
      cyl(m, 1.38, 0, 0, 0.048, 0.22, { color: [0.22, 0.26, 0.34], met: 0.9, rough: 0.25 }, 0, 0, Math.PI / 2);
      const r1 = M4.mul(m, M4.compose(1.42, 0, 0, 0, 0, Math.PI / 2, 0.22, 0.10, 0.22));
      push(MESH.ring, r1, { color: [0.15, 0.90, 1.0], emis: [0.15, 0.90, 1.0], emisStr: 1.8, transparent: true, alpha: 0.72 });
    }

    // 10. 真 3D 电源插头防呆几何微距模型（CPU 4+4Pin vs PCIe 6+2Pin 实体方孔/D孔！）
    function drawConnectorPlug3D(root, isCPU = true) {
      const accent = isCPU ? [1.0, 0.65, 0.10] : [0.10, 0.92, 0.62];
      const grid = isCPU
        ? [[0, 1, 1, 0], [1, 0, 0, 1]] // CPU EPS 4+4Pin 真实防呆拓扑
        : [[0, 1, 1, 1], [1, 1, 0, 1]]; // GPU PCIe 6+2Pin 真实防呆拓扑

      // 主插头外壳
      box(root, 0, 0, -0.35, 1.92, 1.08, 0.85, { color: [0.11, 0.15, 0.22], met: 0.42, rough: 0.34 });
      // 外壳顶部彩色防错色带 + 卡扣
      box(root, 0, 0.56, -0.35, 1.84, 0.08, 0.78, { color: accent, emis: accent, emisStr: 1.35 });
      box(root, 0, 0.66, -0.25, 0.46, 0.14, 0.44, { color: [0.22, 0.28, 0.38], met: 0.7, rough: 0.28 });

      // 8 个实体 3D 防呆孔位（方口 = 银白框，D 型倒角口 = 发光主题色！）
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const px = -0.63 + c * 0.42;
          const py = 0.21 - r * 0.42;
          const isD = grid[r][c] === 1;
          const pm = M4.mul(root, M4.compose(px, py, 0.22, 0, 0, 0, 0.34, 0.34, 0.34));
          if (isD) {
            push(MESH.dPlug, pm, { color: accent, met: 0.45, rough: 0.25, emis: accent, emisStr: 0.95 });
          } else {
            push(MESH.box, pm, { color: [0.85, 0.90, 0.96], met: 0.75, rough: 0.20, emis: [0.6, 0.7, 0.85], emisStr: 0.25 });
          }
          // 内部深黑镀金插针孔
          box(root, px, py, 0.34, 0.14, 0.14, 0.14, { color: [0.02, 0.03, 0.05], rough: 0.8 });
        }
      }
      // 后方引出的 8 根编织供电线
      for (let c = 0; c < 4; c++) {
        const px = -0.60 + c * 0.40;
        cyl(root, px, 0.18, -1.15, 0.075, 0.85, { color: [0.16, 0.20, 0.28], met: 0.35, rough: 0.55 }, Math.PI / 2, 0, 0);
        cyl(root, px, -0.18, -1.15, 0.075, 0.85, { color: [0.16, 0.20, 0.28], met: 0.35, rough: 0.55 }, Math.PI / 2, 0, 0);
      }
    }

    // 11. 真 3D 亮屏显示器（铁律 ⑤ 裸机点亮测试用）
    function drawMonitor3D(root) {
      // 极窄金属边框机身
      box(root, 0, 0.55, 0, 2.38, 1.42, 0.10, { color: [0.14, 0.18, 0.26], met: 0.88, rough: 0.20, tex: 2 });
      // 发光 POST PASS 屏幕
      box(root, 0, 0.55, 0.058, 2.24, 1.28, 0.015, { color: [0.1, 0.9, 0.6], tex: 11 });
      // 铝合金支架与底座
      box(root, 0, -0.26, -0.06, 0.26, 0.62, 0.08, { color: [0.42, 0.48, 0.58], met: 0.92, rough: 0.18, tex: 2 });
      box(root, 0, -0.56, 0.10, 1.05, 0.05, 0.56, { color: [0.34, 0.40, 0.50], met: 0.90, rough: 0.20, tex: 2 });
    }

    // 12. 真 3D 联动机构 LGA CPU 插槽特写总成（支持压杆开合 + 压盖翻转 + 黑盖自动弹飞 + 两侧防呆凸起 + 激光对位！）
    function drawSocketMechanism3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const leverOpen = opts.leverOpen ?? 0;   // 0=锁紧平放, 1=完全抬起(130°)
      const leverOut = opts.leverOut ?? 0;     // 0=卡在钩内, 1=向外拨出避开锁钩
      const plateOpen = opts.plateOpen ?? 0;   // 0=合上压住CPU, 1=打开(112°)
      const capState = opts.capState || 'on';  // 'on'(扣在压盖上) | 'pop'(弹飞动画 0..1) | 'aside'(放旁边保管) | 'off'
      const capPop = opts.capPop ?? 0;         // 0..1 弹飞进度
      const showCPU = opts.showCPU ?? false;
      const cpuLift = opts.cpuLift ?? 0;       // 0=完全落座, >0 悬浮高度
      const pinAlert = opts.pinAlert ?? false;
      const showLasers = opts.showLasers ?? false;
      const pulse = 0.6 + 0.4 * Math.sin(curTime * 6.0);

      // 局部主板底座平台（放大比例突出机械精密细节）
      box(m, 0, -0.10, 0, 3.05, 0.14, 3.05, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 周围 VRM 电感电容阵列装饰（让微距视角极其真实！）
      for (let i = 0; i < 6; i++) {
        box(m, -1.25, 0.08, -0.95 + i * 0.38, 0.26, 0.22, 0.26, { color: [0.10, 0.14, 0.20], met: 0.78, rough: 0.28, tex: 2 });
        cyl(m, -0.95, 0.08, -0.95 + i * 0.38, 0.075, 0.20, { color: [0.70, 0.76, 0.84], met: 0.94, rough: 0.16 });
      }
      for (let i = 0; i < 5; i++) {
        box(m, -0.78 + i * 0.38, 0.08, -1.24, 0.26, 0.22, 0.26, { color: [0.10, 0.14, 0.20], met: 0.78, rough: 0.28, tex: 2 });
      }

      // 底座绝缘外框（深灰尼龙塑料）
      box(m, 0, 0.02, 0, 1.54, 0.14, 1.54, { color: [0.12, 0.16, 0.22], met: 0.32, rough: 0.44 });
      // 四个边缘定位护壁
      box(m, 0, 0.12, -0.72, 1.50, 0.10, 0.10, { color: [0.18, 0.23, 0.30], met: 0.45, rough: 0.35 });
      box(m, 0, 0.12,  0.72, 1.50, 0.10, 0.10, { color: [0.18, 0.23, 0.30], met: 0.45, rough: 0.35 });
      box(m, -0.72, 0.12, 0, 0.10, 0.10, 1.38, { color: [0.18, 0.23, 0.30], met: 0.45, rough: 0.35 });
      box(m,  0.72, 0.12, 0, 0.10, 0.10, 1.38, { color: [0.18, 0.23, 0.30], met: 0.45, rough: 0.35 });

      // 两侧防呆凸起定位键 (Alignment Keys — 对应 CPU 两侧半圆凹槽！)
      const keyCol = showLasers ? [0.12, 0.92, 1.0] : [0.76, 0.82, 0.90];
      const keyEmis = showLasers ? [0.10, 0.88, 1.0] : [0, 0, 0];
      box(m, -0.65, 0.13, -0.22, 0.08, 0.09, 0.10, { color: keyCol, emis: keyEmis, emisStr: showLasers ? 1.5 : 0, met: 0.6, rough: 0.25 });
      box(m,  0.65, 0.13, -0.22, 0.08, 0.09, 0.10, { color: keyCol, emis: keyEmis, emisStr: showLasers ? 1.5 : 0, met: 0.6, rough: 0.25 });

      // LGA 精密金色微针脚阵列床（中央微凹）
      box(m, 0, 0.095, 0, 1.26, 0.03, 1.26, { color: [0.92, 0.72, 0.18], met: 0.94, rough: 0.20, tex: 3 });

      // 针脚禁止触碰红色警示激光围栏
      if (pinAlert) {
        const alertMat = { color: [1.0, 0.14, 0.22], emis: [1.0, 0.14, 0.22], emisStr: 1.9 * pulse, transparent: true, alpha: 0.78 };
        box(m, 0, 0.22, -0.64, 1.32, 0.18, 0.022, alertMat);
        box(m, 0, 0.22,  0.64, 1.32, 0.18, 0.022, alertMat);
        box(m, -0.64, 0.22, 0, 0.022, 0.18, 1.32, alertMat);
        box(m,  0.64, 0.22, 0, 0.022, 0.18, 1.32, alertMat);
      }

      // 插座左下角金色防呆三角标！
      const triM = M4.mul(m, M4.compose(-0.62, 0.175, 0.62, 0, Math.PI / 2, 0, 0.24, 0.03, 0.24));
      push(MESH.tri, triM, { color: [1.0, 0.85, 0.15], met: 0.92, rough: 0.16, emis: [1.0, 0.80, 0.08], emisStr: 1.55 });

      // 右下方金属压杆锁钩（L型卡扣）
      box(m, 0.88, 0.12, 0.68, 0.18, 0.18, 0.14, { color: [0.76, 0.82, 0.88], met: 0.96, rough: 0.15, tex: 2 });
      box(m, 0.84, 0.20, 0.68, 0.22, 0.05, 0.14, { color: [0.82, 0.88, 0.94], met: 0.96, rough: 0.14 });

      // CPU 实体落位动画
      if (showCPU) {
        const cpuM = M4.mul(m, M4.compose(0, 0.16 + cpuLift, 0, 0, 0, 0, 1.84, 1.84, 1.84));
        drawCPU3D(cpuM, { glow: cpuLift < 0.06 ? 1.1 : 0.7 });
        if (showLasers && cpuLift > 0.04) {
          // 左下角金三角对齐激光柱
          cyl(m, -0.57, 0.16 + cpuLift * 0.5, 0.57, 0.022, cpuLift, { color: [1.0, 0.86, 0.14], emis: [1.0, 0.82, 0.08], emisStr: 2.2 });
          // 左右两侧防呆凹槽青色对齐激光柱
          cyl(m, -0.63, 0.16 + cpuLift * 0.5, -0.22, 0.016, cpuLift, { color: [0.10, 0.90, 1.0], emis: [0.10, 0.90, 1.0], emisStr: 2.0 });
          cyl(m,  0.63, 0.16 + cpuLift * 0.5, -0.22, 0.016, cpuLift, { color: [0.10, 0.90, 1.0], emis: [0.10, 0.90, 1.0], emisStr: 2.0 });
        }
      }

      // ===== 可旋转不锈钢压盖 (Hinged Load Plate，枢轴位于后边缘 z = -0.78) =====
      const plateAng = -plateOpen * 1.95; // 绕 X 轴向后掀开 112°
      const platePivot = M4.mul(m, M4.compose(0, 0.22, -0.78, plateAng, 0, 0));
      const steelMat = { color: [0.76, 0.82, 0.90], met: 0.96, rough: 0.15, tex: 2 };
      // 镂空金属压框（四边围成窗口，中间露出 CPU 顶盖！）
      box(platePivot, 0, 0, 0.10, 1.56, 0.06, 0.22, steelMat);
      box(platePivot, 0, 0, 1.48, 1.56, 0.06, 0.22, steelMat);
      box(platePivot, -0.68, 0, 0.79, 0.20, 0.06, 1.24, steelMat);
      box(platePivot,  0.68, 0, 0.79, 0.20, 0.06, 1.24, steelMat);
      // 前舌压耳
      box(platePivot, 0, -0.01, 1.66, 0.48, 0.05, 0.18, steelMat);

      // ===== 黑色塑料原厂保护盖 (PnP Black Cover — 自动弹飞神级动画！) =====
      const drawBlackCap = capM => {
        box(capM, 0, 0, 0, 1.32, 0.08, 1.32, { color: [0.05, 0.06, 0.08], met: 0.18, rough: 0.32 });
        box(capM, 0, 0.055, 0, 0.86, 0.04, 0.86, { color: [0.08, 0.10, 0.13], met: 0.22, rough: 0.28 });
        // 保护盖顶部醒目琥珀金警示条（模拟 PnP Cap 丝印）
        box(capM, 0, 0.082, 0, 0.62, 0.016, 0.10, { color: [1.0, 0.72, 0.12], emis: [1.0, 0.66, 0.08], emisStr: 1.15 });
        box(capM, 0, 0.082, 0.22, 0.42, 0.014, 0.06, { color: [0.75, 0.80, 0.88], met: 0.5, rough: 0.3 });
      };

      if (capState === 'on') {
        drawBlackCap(M4.mul(platePivot, M4.translate(0, 0.06, 0.79)));
      } else if (capState === 'pop') {
        // 抛物线弹起翻转飞向右侧！
        const p = Math.max(0, Math.min(1, capPop));
        const px = p * 1.95;
        const py = 0.28 + Math.sin(p * Math.PI) * 1.45 - p * 0.22;
        const pz = 0.05 + p * 0.35;
        drawBlackCap(M4.mul(m, M4.compose(px, py, pz, p * 2.1, p * 1.4, -p * 2.6)));
      } else if (capState === 'aside') {
        drawBlackCap(M4.mul(m, M4.compose(0.10, 1.48 + Math.sin(curTime * 2.2) * 0.08, -0.20, 0.42, curTime * 0.55, 0.14, 0.84, 0.84, 0.84)));
      }

      // ===== 可旋转不锈钢压杆 (Hinged Load Lever，枢轴位于后右侧 [0.88, 0.20, -0.78]) =====
      const leverPitch = -leverOpen * 2.25; // 抬起约 129°
      const leverYaw = leverOut * 0.16;     // 向外微拨脱钩
      const leverPivot = M4.mul(m, M4.compose(0.88, 0.20, -0.78, leverPitch, leverYaw, 0));
      const chromeMat = { color: [0.88, 0.92, 0.98], met: 0.98, rough: 0.10, tex: 2 };
      // 长金属杆身
      cyl(leverPivot, 0, 0, 0.82, 0.036, 1.66, chromeMat, Math.PI / 2, 0, 0);
      // 末端弯折防滑按压手柄（电青色微光强调操作点）
      cyl(leverPivot, -0.14, 0, 1.64, 0.044, 0.32, {
        color: [0.16, 0.88, 1.0], met: 0.85, rough: 0.16,
        emis: [0.12, 0.84, 1.0], emisStr: 1.05
      }, 0, 0, Math.PI / 2);

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        socketCenter: wp(0, 0.12, 0),
        triangle: wp(-0.60, 0.18, 0.60),
        notchL: wp(-0.65, 0.14, -0.22),
        notchR: wp(0.65, 0.14, -0.22),
        leverTip: M4.transformPoint(leverPivot, [-0.14, 0, 1.64]),
        hook: wp(0.86, 0.18, 0.68),
        capAside: wp(0.10, 1.48, -0.20)
      };
    }

    // 13. 真 3D 联动四通道 DDR5 内存槽微距总成（可活动双端卡扣 + 偏心防呆隔断 + 内存精准下压锁止！）
    function drawDimmBank3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const latchOpen = opts.latchOpen ?? 0;  // 0=卡扣直立锁紧, 1=掰开 38° 等待插入
      const showSticks = opts.showSticks ?? false;
      const stickLift = opts.stickLift ?? 0;  // >0 悬停对缺口, 0=完全插到底
      const highlightA2B2 = opts.highlightA2B2 ?? true;
      const showNotchLaser = opts.showNotchLaser ?? false;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.6);

      // 局部暗黑多层主板 PCB（左侧带 CPU 边缘作参照方向：从靠近 CPU 数 1-2-3-4！）
      box(m, 0, -0.08, 0, 3.25, 0.13, 3.10, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 左侧参考：已装好的 CPU 局部边缘（帮助新手建立“离 CPU 第 2、4 槽”方向感！）
      box(m, -1.28, 0.08, 0, 0.62, 0.14, 1.20, { color: [0.68, 0.75, 0.84], met: 0.94, rough: 0.15, tex: 2 });
      box(m, -1.28, 0.17, 0, 0.44, 0.04, 0.92, { color: [0.84, 0.88, 0.94], met: 0.96, rough: 0.12, tex: 2 });

      // 4 条 3D 放大 DDR5 插槽 (A1, A2, B1, B2)
      const slotX = [-0.45, 0.05, 0.55, 1.05];
      const anchors = [];
      for (let i = 0; i < 4; i++) {
        const sx = slotX[i];
        const isPref = (i === 1 || i === 3);
        const lit = highlightA2B2 && isPref;
        const slotCol = lit ? [0.08, 0.34, 0.28] : [0.09, 0.13, 0.20];
        const eCol = lit ? [0.08, 0.96, 0.62] : [0, 0, 0];

        // 插槽本体两侧壁（中间留出真实黑色插缝！）
        box(m, sx - 0.065, 0.16, 0, 0.045, 0.30, 2.15, { color: slotCol, met: 0.4, rough: 0.32, emis: eCol, emisStr: lit ? 0.62 * pulse : 0 });
        box(m, sx + 0.065, 0.16, 0, 0.045, 0.30, 2.15, { color: slotCol, met: 0.4, rough: 0.32, emis: eCol, emisStr: lit ? 0.62 * pulse : 0 });
        box(m, sx, 0.04, 0, 0.16, 0.08, 2.15, { color: [0.03, 0.04, 0.07], rough: 0.7 });

        // 醒目偏心防呆隔断（位于 z = +0.16 处，对应 DDR5 偏心缺口！）
        box(m, sx, 0.24, 0.16, 0.13, 0.16, 0.075, {
          color: lit ? [1.0, 0.86, 0.18] : [0.70, 0.76, 0.84],
          emis: (lit && showNotchLaser) ? [1.0, 0.82, 0.12] : [0, 0, 0],
          emisStr: (lit && showNotchLaser) ? 1.6 : 0, met: 0.65, rough: 0.22
        });

        // 活动铰链卡扣（仅 A2 / B2 随 latchOpen 张开/咔哒扣回！）
        const openAmt = isPref ? latchOpen : 0;
        const latchMat = {
          color: lit ? [0.82, 0.92, 0.98] : [0.46, 0.52, 0.62], met: 0.75, rough: 0.22,
          emis: (lit && openAmt < 0.08 && showSticks && stickLift < 0.05) ? [0.10, 0.96, 0.62] : [0, 0, 0],
          emisStr: 1.4
        };
        // 前卡扣（枢轴 z = +1.10）
        const fPivot = M4.mul(m, M4.compose(sx, 0.12, 1.12, openAmt * 0.68, 0, 0));
        box(fPivot, 0, 0.14, 0.03, 0.15, 0.32, 0.10, latchMat);
        box(fPivot, 0, 0.28, 0.09, 0.17, 0.08, 0.12, latchMat);
        // 后卡扣（枢轴 z = -1.10）
        const bPivot = M4.mul(m, M4.compose(sx, 0.12, -1.12, -openAmt * 0.68, 0, 0));
        box(bPivot, 0, 0.14, -0.03, 0.15, 0.32, 0.10, latchMat);
        box(bPivot, 0, 0.28, -0.09, 0.17, 0.08, 0.12, latchMat);

        anchors.push(M4.transformPoint(m, [sx, 0.34, 1.18]));
      }

      // 两根放大版 3D RGB DDR5 内存条悬停 / 垂直插入 A2 & B2 槽！
      if (showSticks) {
        for (const sx of [slotX[1], slotX[3]]) {
          const rm = M4.mul(m, M4.compose(sx, 0.28 + stickLift, 0, 0, 0, 0, 1.72, 1.72, 1.72));
          drawRAM3D(rm);
          if (showNotchLaser && stickLift > 0.06) {
            // 金色偏心防呆对齐垂直激光束（连接槽内隔断 → 内存缺口！）
            cyl(m, sx, 0.24 + stickLift * 0.5, 0.16, 0.022, stickLift, {
              color: [1.0, 0.85, 0.15], emis: [1.0, 0.80, 0.08], emisStr: 2.2
            });
          }
        }
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        slots: anchors,
        notchA2: wp(slotX[1], 0.26, 0.16),
        latchA2: wp(slotX[1], 0.38, 1.16),
        cpuRef: wp(-1.28, 0.22, 0)
      };
    }

    // 14. 真 3D 联动 M.2 NVMe 固态 + 散热装甲 + 可撕蓝膜导热垫微距总成！
    function drawM2Bay3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const showSSD = opts.showSSD ?? false;
      const ssdSlide = opts.ssdSlide ?? 0;    // 0=插紧到底, >0 向左退出
      const ssdAngle = opts.ssdAngle ?? 0;    // 0=压平贴合螺柱, 0.52=30° 斜插姿态！
      const latchLocked = opts.latchLocked ?? false;
      const armorState = opts.armorState || 'off'; // 'on'(装回) | 'lift'(掀开) | 'flipped'(翻面展示撕蓝膜) | 'off'
      const armorLift = opts.armorLift ?? 0;
      const bluePeel = opts.bluePeel ?? 0;    // 0..1 导热垫天蓝保护膜实时 3D 卷曲撕下！
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.5);

      // 局部暗黑多层主板 PCB（上方带 CPU 插槽边、下方带钢铁 PCIe×16 槽作空间参照！）
      box(m, 0, -0.08, 0, 3.30, 0.13, 2.35, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 上方参考 CPU 扣具边
      box(m, 0, 0.08, -0.96, 1.55, 0.14, 0.36, { color: [0.68, 0.75, 0.84], met: 0.94, rough: 0.15, tex: 2 });
      // 下方参考钢铁 PCIe×16 显卡槽
      box(m, 0, 0.10, 0.86, 2.65, 0.18, 0.22, { color: [0.74, 0.80, 0.88], met: 0.95, rough: 0.14, tex: 2 });
      box(m, 0, 0.18, 0.86, 2.48, 0.05, 0.08, { color: [0.02, 0.03, 0.05], rough: 0.8 });

      // M.2_1 2280 底座框线区域（主板正中直连 CPU 高速位）
      box(m, 0, 0.005, 0, 2.24, 0.03, 0.60, {
        color: [0.08, 0.12, 0.18], met: 0.35, rough: 0.38,
        emis: [1.0, 0.62, 0.10], emisStr: 0.32 * pulse
      });
      // 右侧 M.2 M-Key 黑色连接器插座（x = +1.06）
      box(m, 1.06, 0.14, 0, 0.24, 0.24, 0.62, { color: [0.10, 0.14, 0.20], met: 0.55, rough: 0.30 });
      box(m, 0.94, 0.14, 0, 0.05, 0.10, 0.52, { color: [0.96, 0.78, 0.20], met: 0.94, rough: 0.18, tex: 4 });

      // 左侧 2280 固定黄铜螺柱 + 免工具快拆旋钮卡扣（x = -0.98）
      cyl(m, -0.98, 0.10, 0, 0.095, 0.18, { color: [0.96, 0.76, 0.22], met: 0.95, rough: 0.16 });
      const latchM = M4.mul(m, M4.compose(-0.98, 0.22, 0, 0, latchLocked ? 0 : Math.PI * 0.72, 0));
      box(latchM, 0.08, 0, 0, 0.24, 0.06, 0.14, {
        color: latchLocked ? [0.10, 0.96, 0.62] : [0.76, 0.82, 0.90],
        emis: latchLocked ? [0.10, 0.94, 0.60] : [0, 0, 0], emisStr: latchLocked ? 1.4 : 0, met: 0.85, rough: 0.2
      });

      // M.2 2280 NVMe 固态实体（以右侧金手指接口 x = +0.98 为真实铰链枢轴，支持 30° 斜插与压平！）
      if (showSSD) {
        const ssdPivot = M4.mul(m, M4.compose(0.98 - ssdSlide, 0.16 + ssdSlide * 0.45, 0, 0, 0, -ssdAngle));
        const ssdM = M4.mul(ssdPivot, M4.compose(-0.98, 0, 0, 0, 0, 0, 1.94, 1.94, 1.94));
        drawM2SSD3D(ssdM, { glow: ssdAngle < 0.05 });
      }

      // 金属拉丝 M.2 散热装甲 + 硅胶导热垫 + 可撕天蓝保护膜！
      const drawArmor = (am, withBluePeel) => {
        // 阳极拉丝暗铝散热装甲主体
        box(am, 0, 0.07, 0, 2.38, 0.14, 0.68, { color: [0.18, 0.24, 0.34], met: 0.92, rough: 0.18, tex: 2 });
        // 顶部 CNC 装饰微光斜槽
        box(am, 0.15, 0.146, 0, 1.35, 0.02, 0.07, { color: [0.14, 0.86, 1.0], emis: [0.14, 0.86, 1.0], emisStr: 1.4, tex: 5 });
        // 两端固定小螺丝
        cyl(am, -1.06, 0.15, 0, 0.055, 0.05, { color: [0.85, 0.90, 0.96], met: 0.96, rough: 0.14 });
        cyl(am,  1.06, 0.15, 0, 0.055, 0.05, { color: [0.85, 0.90, 0.96], met: 0.96, rough: 0.14 });
        // 底部深灰柔软硅胶导热垫
        box(am, 0, -0.02, 0, 1.92, 0.045, 0.50, { color: [0.28, 0.32, 0.38], met: 0.06, rough: 0.72 });
        // 导热垫底面可撕天蓝保护膜（真 3D 卷曲撕离！）
        if (withBluePeel) {
          MESH.peel.update(Math.max(0, Math.min(1, bluePeel)));
          const bm = M4.mul(am, M4.compose(0, -0.055, 0, 0, 0, 0, 1.92, 0.65, 0.50));
          push(MESH.peel, bm, { color: [0.08, 0.62, 1.0], met: 0.18, rough: 0.12, tex: 12, transparent: true, alpha: 0.86 });
        }
      };

      if (armorState === 'on') {
        drawArmor(M4.mul(m, M4.translate(0, 0.25 + armorLift, 0)), false);
      } else if (armorState === 'lift') {
        drawArmor(M4.mul(m, M4.compose(0, 0.25 + armorLift, -armorLift * 0.22, armorLift * 0.18, 0, 0)), true);
      } else if (armorState === 'flipped') {
        // 翻面朝向镜头倾斜 38°：正面清晰展示底部灰色硅胶导热垫 + 正在卷曲撕下的天蓝保护膜！
        drawArmor(M4.mul(m, M4.compose(0, 0.95, 0.12, Math.PI + 0.65, 0.12, 0)), true);
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        connector: wp(1.06, 0.20, 0),
        standoff: wp(-0.98, 0.22, 0),
        center: wp(0, 0.25, 0),
        armorFlipped: wp(0, 0.78, 0.15)
      };
    }

    // 15. 真 3D 导热硅脂针管（支持实时推杆按压挤出动作！）
    function drawThermalSyringe3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const pushAmt = opts.pushAmt ?? 0; // 0..1 推杆推进进度
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;

      // 针管主体（半透明深灰工程塑料筒 + 刻度环）
      cyl(m, 0, 0.52, 0, 0.14, 1.04, { color: [0.22, 0.28, 0.38], met: 0.45, rough: 0.24, tex: 2 });
      // 醒目冷青品牌标环
      cyl(m, 0, 0.56, 0, 0.146, 0.24, { color: [0.10, 0.78, 0.96], emis: [0.08, 0.76, 1.0], emisStr: 0.9, rough: 0.22 });
      // 指翼护耳
      box(m, 0, 1.04, 0, 0.48, 0.05, 0.26, { color: [0.76, 0.82, 0.90], met: 0.75, rough: 0.22 });
      // 细长尖嘴出料口
      cyl(m, 0, -0.10, 0, 0.05, 0.24, { color: [0.16, 0.20, 0.28], met: 0.4, rough: 0.3 });
      // 针嘴尖端微亮银灰硅脂珠
      cyl(m, 0, -0.24, 0, 0.036, 0.06, { color: [0.74, 0.78, 0.84], met: 0.35, rough: 0.28 });
      // 可移动推杆（随 pushAmt 向下推进！）
      const plY = 1.46 - pushAmt * 0.42;
      cyl(m, 0, plY, 0, 0.065, 0.82, { color: [0.85, 0.90, 0.96], met: 0.85, rough: 0.18 });
      cyl(m, 0, plY + 0.42, 0, 0.16, 0.06, { color: [0.96, 0.65, 0.12], met: 0.5, rough: 0.25, emis: [0.96, 0.60, 0.08], emisStr: 0.6 });
    }

    // 16. 真 3D 散热器扣具 + 五点涂硅脂 + 双塔落位 + 风道与 CPU_FAN 接线微距总成！
    function drawCoolerMount3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const bracketP = opts.bracketP ?? 1;     // 0..1 背板+四颗隔离柱+双钢桥落位动画
      const pasteDots = opts.pasteDots ?? 0;   // 0..5 五点梅花硅脂逐点挤出进度
      const showSyringe = opts.showSyringe ?? false;
      const showCooler = opts.showCooler ?? false;
      const coolerLift = opts.coolerLift ?? 0;
      const coolerTilt = opts.coolerTilt ?? 0;
      const peelProgress = opts.peelProgress;
      const showScrewPulse = opts.showScrewPulse ?? false;
      const showAirflow = opts.showAirflow ?? false;
      const showFanHeader = opts.showFanHeader ?? false;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.0);

      // 局部主板 PCB + 已装好 CPU + 右侧两根 DDR5 RGB 内存（明确机箱前/后方向！）
      box(m, 0, -0.08, 0, 3.30, 0.13, 3.05, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 左侧 I/O 装甲边（代表机箱尾部排风方向！）
      box(m, -1.36, 0.18, 0, 0.44, 0.36, 2.20, { color: [0.09, 0.13, 0.20], met: 0.88, rough: 0.20, tex: 2 });
      // 右侧两根已装好的 DDR5 内存条（代表机箱前部进风方向！）
      drawRAM3D(M4.mul(m, M4.compose(1.18, 0.12, 0, 0, 0, 0, 1.38, 1.38, 1.38)));
      drawRAM3D(M4.mul(m, M4.compose(1.44, 0.12, 0, 0, 0, 0, 1.38, 1.38, 1.38)));

      // 顶部主板 CPU_FAN 4-Pin 专属供电排针座（z = -1.18）
      box(m, 0.32, 0.09, -1.18, 0.38, 0.14, 0.14, {
        color: showFanHeader ? [0.08, 0.88, 1.0] : [0.14, 0.18, 0.26],
        emis: showFanHeader ? [0.08, 0.88, 1.0] : [0, 0, 0],
        emisStr: showFanHeader ? 1.6 * pulse : 0, rough: 0.3
      });
      for (let i = 0; i < 4; i++) {
        cyl(m, 0.20 + i * 0.08, 0.16, -1.18, 0.015, 0.14, { color: [0.95, 0.80, 0.24], met: 0.96, rough: 0.16 });
      }

      // 中央 LGA 扣具框 + 已完美落座的 3D CPU
      box(m, 0, 0.05, 0, 1.04, 0.09, 1.04, { color: [0.64, 0.72, 0.82], met: 0.94, rough: 0.18, tex: 2 });
      drawCPU3D(M4.mul(m, M4.compose(0, 0.10, 0, 0, 0, 0, 1.32, 1.32, 1.32)));

      // ===== 散热器金属背板（下方）+ 4 颗隔离柱 + 两条金属扣具桥 =====
      const bpLift = (1 - bracketP) * 0.85;
      // 主板背面十字金属加强背板（从主板下方升起贴合）
      box(m, 0, -0.22 - bpLift * 0.6, 0, 1.54, 0.06, 1.54, { color: [0.14, 0.18, 0.26], met: 0.85, rough: 0.26 });
      // 四角隔离螺柱（LGA/AM5 标准四孔）
      const posts = [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]];
      for (const [px, pz] of posts) {
        cyl(m, px, 0.14 + bpLift, pz, 0.075, 0.28, {
          color: [0.82, 0.88, 0.94], met: 0.95, rough: 0.16,
          emis: bracketP < 0.95 ? [0.12, 0.82, 1.0] : [0, 0, 0], emisStr: 0.45
        });
      }
      // 上下两条阳极拉丝钢扣具桥 + 中央弹簧螺柱
      const railMat = { color: [0.74, 0.80, 0.88], met: 0.95, rough: 0.16, tex: 2 };
      box(m, 0, 0.28 + bpLift * 1.3, -0.68, 1.56, 0.055, 0.18, railMat);
      box(m, 0, 0.28 + bpLift * 1.3,  0.68, 1.56, 0.055, 0.18, railMat);
      // 散热器对角紧固用的两颗中央固定螺柱（前/后对称）
      cyl(m, 0, 0.36 + bpLift * 1.3, -0.68, 0.055, 0.16, {
        color: showScrewPulse ? [0.10, 0.95, 1.0] : [0.95, 0.76, 0.22],
        emis: showScrewPulse ? [0.10, 0.92, 1.0] : [0, 0, 0], emisStr: showScrewPulse ? 1.5 * pulse : 0, met: 0.92, rough: 0.18
      });
      cyl(m, 0, 0.36 + bpLift * 1.3,  0.68, 0.055, 0.16, {
        color: showScrewPulse ? [0.10, 0.95, 1.0] : [0.95, 0.76, 0.22],
        emis: showScrewPulse ? [0.10, 0.92, 1.0] : [0, 0, 0], emisStr: showScrewPulse ? 1.5 * (1.2 - pulse * 0.6) : 0, met: 0.92, rough: 0.18
      });

      // ===== 经典五点梅花导热硅脂（1 颗中央绿豆大 + 4 颗四角小米粒！） =====
      const dots = [
        [0, 0, 0.095],
        [-0.22, -0.22, 0.058],
        [ 0.22, -0.22, 0.058],
        [-0.22,  0.22, 0.058],
        [ 0.22,  0.22, 0.058]
      ];
      for (let i = 0; i < dots.length; i++) {
        const dp = Math.max(0, Math.min(1, pasteDots - i));
        if (dp <= 0.01) continue;
        const [dx, dz, dr] = dots[i];
        cyl(m, dx, 0.245, dz, dr * dp, 0.036 * dp, {
          color: [0.68, 0.73, 0.80], met: 0.30, rough: 0.28,
          emis: [0.22, 0.55, 0.75], emisStr: 0.22
        });
      }

      // 动态移动的 3D 硅脂针管（逐点定位挤出！）
      if (showSyringe && pasteDots < 5.05) {
        const idx = Math.min(4, Math.floor(pasteDots));
        const frac = pasteDots - idx;
        const target = dots[idx];
        const syrX = target[0];
        const syrZ = target[2];
        const syrY = 0.56 - Math.sin(Math.min(1, frac) * Math.PI) * 0.08;
        drawThermalSyringe3D(M4.mul(m, M4.compose(syrX, syrY, syrZ, 0.18, 0, -0.22, 0.95, 0.95, 0.95)), {
          pushAmt: pasteDots / 5
        });
      }

      // ===== 3D 双塔 6 热管风冷散热器落位（含底座撕膜、风道气流与 CPU_FAN 接线！） =====
      if (showCooler) {
        const coolM = M4.mul(m, M4.compose(0, 0.92 + coolerLift, 0, coolerTilt, 0, 0, 1.05, 1.05, 1.05));
        drawCooler3D(coolM, { peelProgress });
      }

      if (showAirflow) {
        const afMat = { color: [0.2, 0.9, 1.0], tex: 9, transparent: true, additive: true, noReflect: true };
        push(MESH.towerFlow1, m, afMat);
        push(MESH.towerFlow2, m, afMat);
      }

      if (showFanHeader) {
        push(MESH.cpuFanWire, m, { color: [0.12, 0.88, 1.0], emis: [0.10, 0.86, 1.0], emisStr: 1.35 });
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        cpuTop: wp(0, 0.26, 0),
        fanHeader: wp(0.32, 0.16, -1.18),
        rearIO: wp(-1.36, 0.55, 0),
        ramSide: wp(1.30, 0.55, 0)
      };
    }

    // 17. 真 3D 一体式水冷防气阻结构展示（冷排高位 > 水泵冷头，彻底防气阻异响！）
    function drawAioRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;

      // 竖装主板背板
      box(m, -0.35, -0.25, -0.35, 2.45, 2.35, 0.08, { color: [0.025, 0.038, 0.064], met: 0.3, rough: 0.32, tex: 1 });
      // CPU 位置发光圆形水冷冷头（带无限镜青紫呼吸环！）
      const pumpM = M4.mul(m, M4.compose(-0.35, -0.42, 0.05, Math.PI / 2, 0, 0));
      cyl(pumpM, 0, 0, 0, 0.44, 0.48, { color: [0.12, 0.16, 0.24], met: 0.88, rough: 0.18, tex: 2 });
      push(MESH.ring, M4.mul(pumpM, M4.compose(0, 0.26, 0, 0, 0, 0, 0.38, 0.22, 0.38)), {
        color: [0.12, 0.90, 1.0], emis: [0.12, 0.90, 1.0], emisStr: 1.9, tex: 5
      });

      // 顶部高位 360mm 铝鳍冷排 + 3 把旋转冷排 RGB 风扇（明显高于水冷泵头！）
      const radM = M4.mul(m, M4.compose(0.18, 1.42, 0.02));
      box(radM, 0, 0.14, 0, 3.10, 0.24, 0.96, { color: [0.16, 0.22, 0.30], met: 0.88, rough: 0.22, tex: 2 });
      // 冷排顶部微光条（标注“气泡自然汇聚最高点”）
      box(radM, 0, 0.27, 0, 2.95, 0.035, 0.14, { color: [0.10, 0.95, 0.62], emis: [0.10, 0.95, 0.62], emisStr: 1.4 });
      for (let i = 0; i < 3; i++) {
        const fm = M4.mul(radM, M4.translate(-0.96 + i * 0.96, -0.06, 0));
        push(MESH.ring, M4.mul(fm, M4.scale(0.42, 0.28, 0.42)), { color: [0.14, 0.86, 1.0], emis: [0.12, 0.86, 1.0], emisStr: 1.4 });
        push(MESH.fanRotor, M4.mul(fm, M4.compose(0, 0, 0, 0, curTime * 7.2 + i, 0, 0.38, 0.24, 0.38)), { color: [0.22, 0.28, 0.38], met: 0.8, rough: 0.24 });
      }

      // 两根 3D 弧形编织水冷管（冷头 ↔ 顶部冷排）
      push(MESH.aioTube1, m, { color: [0.14, 0.18, 0.26], met: 0.35, rough: 0.48, emis: [0.10, 0.72, 1.0], emisStr: 0.28 });
      push(MESH.aioTube2, m, { color: [0.14, 0.18, 0.26], met: 0.35, rough: 0.48, emis: [0.95, 0.32, 0.42], emisStr: 0.28 });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        radTop: wp(0.18, 1.72, 0.02),
        pump: wp(-0.35, -0.42, 0.35)
      };
    }

    // 18. 真 3D 细牙 vs 粗牙螺丝微距对比（主板细牙伞头螺丝 vs 电源粗牙六角螺丝，新手再也不拧错滑丝！）
    function drawScrewCompare3D(root) {
      const chrome = { color: [0.84, 0.89, 0.96], met: 0.96, rough: 0.14, tex: 2 };
      // 左：主板细牙伞头螺丝（翠绿光环标定：M3 细密螺纹）
      const m1 = M4.mul(root, M4.compose(-1.05, 0.05, 0, 0.24, curTime * 0.65, 0.12));
      cyl(m1, 0, 0.62, 0, 0.44, 0.14, chrome);  // 宽檐伞头
      cyl(m1, 0, 0.72, 0, 0.28, 0.14, chrome);
      box(m1, 0, 0.80, 0, 0.34, 0.04, 0.08, { color: [0.06, 0.09, 0.14], rough: 0.7 }); // 十字槽
      box(m1, 0, 0.80, 0, 0.08, 0.04, 0.34, { color: [0.06, 0.09, 0.14], rough: 0.7 });
      cyl(m1, 0, -0.10, 0, 0.16, 1.32, chrome); // 螺杆
      // 11 圈细密螺纹环！
      for (let i = 0; i < 11; i++) {
        cyl(m1, 0, -0.66 + i * 0.105, 0, 0.205, 0.042, { color: [0.10, 0.94, 0.62], met: 0.85, rough: 0.18, emis: [0.08, 0.88, 0.56], emisStr: 0.55 });
      }

      // 右：电源/机箱粗牙六角螺丝（琥珀金标定：6-32 粗大螺纹）
      const m2 = M4.mul(root, M4.compose(1.05, 0.05, 0, 0.24, -curTime * 0.65, -0.12));
      cyl(m2, 0, 0.66, 0, 0.38, 0.26, { color: [0.22, 0.26, 0.34], met: 0.88, rough: 0.22, tex: 2 }); // 六角发黑厚帽
      box(m2, 0, 0.80, 0, 0.32, 0.04, 0.08, { color: [0.04, 0.06, 0.10], rough: 0.7 });
      box(m2, 0, 0.80, 0, 0.08, 0.04, 0.32, { color: [0.04, 0.06, 0.10], rough: 0.7 });
      cyl(m2, 0, -0.10, 0, 0.19, 1.32, { color: [0.34, 0.40, 0.48], met: 0.92, rough: 0.20 });
      // 6 圈粗壮深螺纹环！
      for (let i = 0; i < 6; i++) {
        cyl(m2, 0, -0.62 + i * 0.21, 0, 0.255, 0.085, { color: [1.0, 0.68, 0.14], met: 0.85, rough: 0.18, emis: [1.0, 0.62, 0.08], emisStr: 0.55 });
      }

      return {
        finePt: M4.transformPoint(root, [-1.05, -0.95, 0]),
        coarsePt: M4.transformPoint(root, [1.05, -0.95, 0])
      };
    }

    // 19. 真 3D 平躺中塔机箱主板托盘 + 9 颗黄铜铜柱核对 + 多余铜柱红警拆除 + I/O 挡板 + 主板斜插对角拧固总成！
    function drawCaseTray3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const showStray = opts.showStray ?? false;
      const strayRemove = opts.strayRemove ?? 0;   // 0=危险残留红闪, 1=向上旋出拆除！
      const ioShieldP = opts.ioShieldP ?? 1;       // 0=未装(机箱内侧), 1=从内向外卡紧后壁
      const showIoShield = opts.showIoShield ?? true;
      const showMobo = opts.showMobo ?? false;
      const moboProgress = opts.moboProgress ?? 1; // 0=高空悬停, 0.5=斜插对齐IO, 1=平整落座9铜柱！
      const screwCount = opts.screwCount ?? 0;     // 0..9 对角星型拧紧动画进度
      const pulse = 0.62 + 0.38 * Math.sin(curTime * 6.0);

      const steelMat = { color: [0.11, 0.15, 0.22], met: 0.82, rough: 0.28, tex: 2 };
      const rimMat   = { color: [0.18, 0.24, 0.34], met: 0.88, rough: 0.22, tex: 2 };

      // 机箱平躺于桌面（背板朝 -Y，敞开主舱朝 +Y，主板正面朝上，最符合真实装机手法！）
      // 1) 主板安装托盘底钢板 + 过线孔视觉凹槽
      box(m, 0, -0.10, 0, 3.85, 0.12, 4.10, steelMat);
      // 右侧三个理线橡胶过线孔（体现真实机箱托盘工业感）
      for (let i = 0; i < 3; i++) {
        box(m, 1.56, -0.02, -1.05 + i * 1.05, 0.34, 0.05, 0.62, { color: [0.03, 0.04, 0.07], rough: 0.8 });
      }
      // 机箱四面低矮侧壁围框（顶部/尾部/前部/底部电源仓）
      box(m, 0, 0.42, -2.02, 3.92, 1.08, 0.10, rimMat); // 顶部面板
      box(m, 0, 0.42,  2.02, 3.92, 1.08, 0.10, rimMat); // 底部电源仓隔壁
      box(m, 1.92, 0.42, 0,  0.10, 1.08, 4.04, rimMat); // 前面板侧壁
      // 左侧后壁（留出标准矩形 I/O 挡板窗口！）
      box(m, -1.92, 0.42,  0.96, 0.10, 1.08, 2.12, rimMat);
      box(m, -1.92, 0.42, -1.78, 0.10, 1.08, 0.48, rimMat);
      box(m, -1.92, 0.86, -0.82, 0.10, 0.22, 1.46, rimMat);

      // 2) 分体式不锈钢后置 I/O 挡板（从机箱内侧向右往左卡入后壁开口！）
      if (showIoShield) {
        const ioX = -1.90 + (1 - ioShieldP) * 0.95;
        const ioY = 0.36 + (1 - ioShieldP) * 0.35;
        const ioCol = ioShieldP > 0.92 ? [0.76, 0.84, 0.92] : [0.14, 0.88, 1.0];
        box(m, ioX, ioY, -0.82, 0.06, 0.64, 1.38, {
          color: ioCol, met: 0.94, rough: 0.16, tex: 2,
          emis: ioShieldP > 0.92 ? [0.10, 0.92, 0.62] : [0.12, 0.82, 1.0],
          emisStr: ioShieldP > 0.92 ? 0.35 : 0.75 * pulse
        });
        // I/O 挡板上精致的 USB / 网口 / 音频镂空细节
        for (let k = 0; k < 5; k++) {
          box(m, ioX + 0.035, ioY, -1.32 + k * 0.25, 0.02, 0.24, 0.14, { color: [0.03, 0.05, 0.08], rough: 0.75 });
        }
      }

      // 3) 标准 ATX 9 颗黄铜六角铜柱（3×3 矩阵，与 ATX 主板 9 颗螺丝孔 100% 一一对应！）
      const mbCX = -0.35, mbCZ = 0.0;
      // 对角星型拧螺丝顺序：先中心定位柱(0) → 四角(1..4) → 四边中点(5..8)
      const standoffs = [
        [0, 0],           // 0: 中心定位柱（先挂稳！）
        [-1.06, -1.32],   // 1: 左上角
        [ 1.06,  1.32],   // 2: 右下角（对角！）
        [ 1.06, -1.32],   // 3: 右上角
        [-1.06,  1.32],   // 4: 左下角（对角！）
        [ 0,    -1.32],   // 5: 上中
        [ 0,     1.32],   // 6: 下中
        [-1.06,  0],      // 7: 左中
        [ 1.06,  0]       // 8: 右中
      ];
      const brassMat = { color: [0.96, 0.74, 0.18], met: 0.96, rough: 0.16, emis: [0.92, 0.65, 0.10], emisStr: 0.38 };
      for (let i = 0; i < standoffs.length; i++) {
        const [ox, oz] = standoffs[i];
        cyl(m, mbCX + ox, 0.06, mbCZ + oz, 0.065, 0.22, brassMat);
        // 顶部定位翠绿小环（无主板时高亮展示 9 个标准孔位）
        if (!showMobo) {
          push(MESH.ring, M4.mul(m, M4.compose(mbCX + ox, 0.18, mbCZ + oz, 0, 0, 0, 0.11, 0.08, 0.11)), {
            color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 1.4
          });
        }
      }

      // 4) 危险的多余铜柱（红闪警告 + 拧出拆除动画！）
      const strayX = mbCX + 0.42, strayZ = mbCZ + 0.62;
      if (showStray && strayRemove < 0.99) {
        const sy = 0.06 + strayRemove * 1.45;
        cyl(m, strayX, sy, strayZ, 0.075, 0.24, {
          color: [1.0, 0.18, 0.26], met: 0.75, rough: 0.2,
          emis: [1.0, 0.14, 0.22], emisStr: 2.0 * pulse
        });
        push(MESH.ring, M4.mul(m, M4.compose(strayX, sy + 0.13, strayZ, 0, 0, 0, 0.22 + (1 - strayRemove) * 0.08, 0.12, 0.22 + (1 - strayRemove) * 0.08)), {
          color: [1.0, 0.16, 0.24], emis: [1.0, 0.14, 0.22], emisStr: 2.0 * pulse, transparent: true, alpha: 0.85 * (1 - strayRemove)
        });
      }

      // 5) 已预装好 CPU + 双 RGB 内存 + M.2 固态 + 双塔散热器的主板，先斜插对齐 I/O 口再落平！
      if (showMobo) {
        // 两段式入箱运动：0..0.55 斜着滑入让左缘 I/O 先贴合后壁开口，0.55..1.0 右侧平稳放平落座 9 铜柱！
        const p1 = Math.min(1, moboProgress / 0.55);
        const p2 = Math.max(0, (moboProgress - 0.55) / 0.45);
        const ease1 = 1 - Math.pow(1 - p1, 3);
        const ease2 = p2 < 0.5 ? 4 * p2 * p2 * p2 : 1 - Math.pow(-2 * p2 + 2, 3) / 2;

        const mx = mbCX + (1 - ease1) * 0.85;
        const my = 0.22 + (1 - ease1) * 0.95 + (1 - ease2) * 0.22;
        const rollZ = (1 - ease2) * 0.24; // 左侧 I/O 先下探对齐后壁，右侧微翘斜插！

        const mbM = M4.mul(m, M4.compose(mx, my, mbCZ, 0, 0, rollZ, 1.0, 1.0, 1.0));
        gl3dDrawDressedMobo(mbM);

        // 6) 对角星型拧紧 9 颗 3D 细牙主板螺丝！
        if (screwCount > 0 && moboProgress > 0.96) {
          for (let i = 0; i < standoffs.length; i++) {
            const sp = Math.max(0, Math.min(1, screwCount - i));
            if (sp <= 0.01) continue;
            const [ox, oz] = standoffs[i];
            const lift = (1 - sp) * 0.65;
            const locked = sp > 0.92;
            cyl(m, mbCX + ox, 0.30 + lift, mbCZ + oz, 0.068, 0.06, {
              color: locked ? [0.10, 0.96, 0.62] : [0.92, 0.96, 1.0],
              emis: locked ? [0.10, 0.94, 0.60] : [0.14, 0.85, 1.0],
              emisStr: locked ? 1.5 : 0.9, met: 0.94, rough: 0.14
            });
            if (!locked) {
              // 正在拧入的那颗螺丝垂直对齐引导光束
              cyl(m, mbCX + ox, 0.26 + lift * 0.5, mbCZ + oz, 0.014, lift, {
                color: [0.14, 0.88, 1.0], emis: [0.14, 0.88, 1.0], emisStr: 2.0
              });
            }
          }
        }
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        strayPt: wp(strayX, 0.22, strayZ),
        ioPt: wp(-1.88, 0.42, -0.82),
        centerPt: wp(mbCX, 0.22, mbCZ)
      };
    }

    // 辅助：已装齐前四集全部硬件的完整主板平台（CPU + 双 RGB 内存 + M.2 固态 + 双塔散热器！）
    function gl3dDrawDressedMobo(mbM) {
      drawMotherboard3D(mbM, { highlight: null, ramA2B2: true });
      drawCPU3D(M4.mul(mbM, M4.compose(-0.18, 0.14, -0.48)));
      drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 1, 0.18, -0.50)));
      drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 3, 0.18, -0.50)));
      drawM2SSD3D(M4.mul(mbM, M4.compose(-0.22, 0.11, 0.24)));
      drawCooler3D(M4.mul(mbM, M4.compose(-0.18, 0.72, -0.48, 0, 0, 0, 0.76, 0.76, 0.76)));
    }

    // 20. EP06 专属：高精度 3D 全模组 ATX 3.1 电源总成（支持正面模组面板接口 + 旋转 120mm 进风扇 + 3 根核心模组线插拔动画！）
    function drawModularPsuRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const fanDown = opts.fanDown ?? false;
      const plug24P = opts.plug24P ?? 0;   // 0=未插, 0..1 滑入锁定
      const plugCpuP = opts.plugCpuP ?? 0;
      const plugGpuP = opts.plugGpuP ?? 0;
      const showPlugs = opts.showPlugs ?? false;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.2);

      // 枪灰阳极金属全模组主机身（宽 2.25 X，高 1.10 Y，深 1.80 Z；模组接口面板朝 +Z！）
      box(m, 0, 0, 0, 2.25, 1.10, 1.80, { color: [0.09, 0.12, 0.18], met: 0.86, rough: 0.24, tex: 2 });
      // 外壳金属倒角装饰边条
      box(m, 0, 0.555, 0, 2.28, 0.03, 1.82, { color: [0.22, 0.28, 0.38], met: 0.92, rough: 0.18 });
      box(m, 0, -0.555, 0, 2.28, 0.03, 1.82, { color: [0.22, 0.28, 0.38], met: 0.92, rough: 0.18 });

      // 侧面 80+ GOLD 旗舰金属徽标腰线（左右两侧对称可见）
      for (const sx of [-1.135, 1.135]) {
        box(m, sx, 0.14, 0, 0.025, 0.20, 1.38, { color: [0.14, 0.19, 0.28], met: 0.88, rough: 0.20 });
        box(m, sx, -0.06, 0, 0.028, 0.075, 1.28, { color: [1.0, 0.78, 0.16], emis: [1.0, 0.68, 0.10], emisStr: 1.15 });
        box(m, sx, -0.22, -0.18, 0.024, 0.12, 0.72, { color: [0.85, 0.90, 0.96], met: 0.92, rough: 0.18 });
      }

      // 120mm 轴流静音进风扇（默认朝上方便展示，fanDown=true 时翻转至底面独立进风！）
      const fanY = fanDown ? -0.56 : 0.56;
      const fanBase = M4.mul(m, M4.translate(0, fanY, -0.04));
      cyl(fanBase, 0, fanDown ? 0.02 : -0.02, 0, 0.68, 0.03, { color: [0.02, 0.03, 0.05], met: 0.2, rough: 0.8 });
      push(MESH.ring, M4.mul(fanBase, M4.scale(0.70, 0.22, 0.70)), {
        color: [0.36, 0.44, 0.56], met: 0.92, rough: 0.18,
        emis: fanDown ? [0.10, 0.88, 1.0] : [1.0, 0.72, 0.12], emisStr: 0.55
      });
      push(MESH.fanRotor, M4.mul(fanBase, M4.compose(0, 0, 0, 0, curTime * 6.8, 0, 0.64, 0.28, 0.64)), {
        color: [0.16, 0.22, 0.30], met: 0.82, rough: 0.24
      });
      cyl(fanBase, 0, 0, 0, 0.16, 0.07, {
        color: [0.88, 0.72, 0.24], met: 0.95, rough: 0.16, emis: [1.0, 0.72, 0.14], emisStr: 0.65
      });
      // 防护散热金属格栅条
      for (let g = -3; g <= 3; g++) {
        box(fanBase, 0, fanDown ? -0.03 : 0.03, g * 0.19, 1.32, 0.016, 0.024, { color: [0.24, 0.30, 0.40], met: 0.9, rough: 0.22 });
      }

      // 背面（-Z）蜂窝排风网 + AC 品字电源口 + 红色 I/O 翘板总开关
      box(m, 0.18, 0, -0.908, 1.48, 0.84, 0.02, { color: [0.20, 0.26, 0.36], met: 0.84, rough: 0.32, tex: 7 });
      box(m, -0.78, -0.14, -0.915, 0.38, 0.28, 0.05, { color: [0.05, 0.07, 0.10], met: 0.4, rough: 0.4 });
      box(m, -0.78, 0.24, -0.925, 0.26, 0.18, 0.06, { color: [0.95, 0.20, 0.28], emis: [1.0, 0.18, 0.24], emisStr: 0.85 });

      // 正面（+Z）全模组清晰分区背板！
      box(m, 0, 0, 0.904, 2.12, 0.96, 0.022, { color: [0.05, 0.07, 0.12], met: 0.55, rough: 0.32 });

      // 模组接口区：左 = 24-Pin MB (18+10P, 青色) / 中上 = CPU 8P (琥珀) / 右上 = 12V-2x6 600W (翡翠) / 下排 = SATA/外设 (暗灰)
      const p24X = -0.62, p24Y = 0.16;
      const pCpuX = 0.08, pCpuY = 0.22;
      const pGpuX = 0.68, pGpuY = 0.22;

      // 1) MB 24-Pin 模组座（18+10 双拼青色描边）
      box(m, p24X, p24Y, 0.93, 0.68, 0.26, 0.08, {
        color: [0.05, 0.08, 0.14], emis: [0.12, 0.84, 1.0], emisStr: (plug24P > 0.92 ? 1.55 : 0.95) * pulse, rough: 0.30
      });
      // 2) CPU 8-Pin 模组座（琥珀描边，2 组）
      box(m, pCpuX, pCpuY, 0.93, 0.38, 0.24, 0.08, {
        color: [0.06, 0.08, 0.12], emis: [1.0, 0.64, 0.10], emisStr: (plugCpuP > 0.92 ? 1.55 : 0.95) * pulse, rough: 0.30
      });
      // 3) 12V-2x6 / PCIe 600W 原生显卡模组座（翡翠描边）
      box(m, pGpuX, pGpuY, 0.93, 0.44, 0.24, 0.08, {
        color: [0.05, 0.09, 0.12], emis: [0.10, 0.94, 0.62], emisStr: (plugGpuP > 0.92 ? 1.55 : 0.95) * pulse, rough: 0.30
      });
      // 4) 下排预留 SATA / PERIPHERAL 6-Pin 接口（不用的空着！）
      for (let i = 0; i < 4; i++) {
        box(m, -0.72 + i * 0.48, -0.24, 0.93, 0.30, 0.20, 0.07, {
          color: [0.12, 0.16, 0.22], met: 0.4, rough: 0.45
        });
      }

      // 动画插头：机箱外依次插齐 3 根核心模组线！
      if (showPlugs) {
        const drawAnimatedPlug = (px, py, pw, ph, col, pVal, tailMesh) => {
          if (pVal <= 0.005) return;
          const dist = (1 - Math.max(0, Math.min(1, pVal))) * 0.92;
          const locked = pVal > 0.92;
          const pz = 1.04 + dist;
          // 模组线端子头 + 锁定光圈
          box(m, px, py, pz, pw, ph, 0.26, { color: [0.12, 0.16, 0.24], met: 0.55, rough: 0.30 });
          box(m, px, py + ph * 0.5 + 0.02, pz, pw * 0.88, 0.045, 0.22, {
            color: col, emis: col, emisStr: locked ? 2.0 : 1.2
          });
          // 尾端优雅下垂的 3D 编织供电线束
          const tailM = M4.mul(m, M4.translate(px, py, pz + 0.10));
          push(tailMesh, tailM, { color: [0.14, 0.18, 0.26], met: 0.38, rough: 0.46, emis: col, emisStr: locked ? 0.55 : 0.28 });
          // 未锁定前的对准导引光束
          if (!locked && dist > 0.06) {
            cyl(m, px, py, 0.95 + dist * 0.5, 0.018, dist, { color: col, emis: col, emisStr: 2.0 }, Math.PI / 2, 0, 0);
          }
        };
        drawAnimatedPlug(p24X, p24Y, 0.64, 0.24, [0.12, 0.86, 1.0], plug24P, MESH.modTail24);
        drawAnimatedPlug(pCpuX, pCpuY, 0.36, 0.22, [1.0, 0.66, 0.12], plugCpuP, MESH.modTailCpu);
        drawAnimatedPlug(pGpuX, pGpuY, 0.42, 0.22, [0.10, 0.94, 0.62], plugGpuP, MESH.modTailGpu);
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        mbPt: wp(p24X, p24Y + 0.22, 0.98),
        cpuPt: wp(pCpuX, pCpuY + 0.22, 0.98),
        gpuPt: wp(pGpuX, pGpuY + 0.22, 0.98),
        sataPt: wp(0.0, -0.26, 0.98),
        fanPt: wp(0, fanY, 0)
      };
    }

    // 21. EP06 专属：全模组线「严禁跨品牌混用」3D 电源端针脚定义冲突短路演示！
    function drawCrossBrandWarn3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const collideP = opts.collideP ?? 0.5; // 0=分开对比线序, 1=误插瞬间红爆短路！
      const pulse = 0.6 + 0.4 * Math.sin(curTime * 8.5);
      const isShort = collideP > 0.72;

      // 左侧：品牌 A 原装电源模组母座（上排 +12V 琥珀金 / 下排 GND 冷青）
      const leftX = -1.25 + collideP * 0.42;
      box(m, leftX, 0, 0, 1.38, 1.24, 0.92, { color: [0.08, 0.12, 0.19], met: 0.85, rough: 0.24, tex: 2 });
      box(m, leftX, 0.64, 0, 1.34, 0.06, 0.86, { color: [0.14, 0.84, 1.0], emis: [0.14, 0.84, 1.0], emisStr: 1.35 });
      // A 端 4×2 针脚（上排 +12V 琥珀，下排 GND 冷青）
      for (let c = 0; c < 4; c++) {
        const z = -0.27 + c * 0.18;
        cyl(m, leftX + 0.76, 0.18, z, 0.042, 0.24, {
          color: [1.0, 0.68, 0.10], emis: [1.0, 0.64, 0.08], emisStr: 1.5, met: 0.92, rough: 0.18
        }, 0, 0, Math.PI / 2);
        cyl(m, leftX + 0.76, -0.18, z, 0.042, 0.24, {
          color: [0.14, 0.86, 1.0], emis: [0.14, 0.86, 1.0], emisStr: 1.35, met: 0.92, rough: 0.18
        }, 0, 0, Math.PI / 2);
      }

      // 右侧：品牌 B 异牌模组线公头（电源端线序完全反了：上排 GND / 下排 +12V 错位！）
      const rightX = 1.25 - collideP * 0.42;
      box(m, rightX, 0, 0, 1.18, 1.08, 0.82, { color: [0.14, 0.11, 0.18], met: 0.72, rough: 0.28, tex: 2 });
      box(m, rightX, 0.56, 0, 1.14, 0.06, 0.76, { color: [1.0, 0.24, 0.34], emis: [1.0, 0.20, 0.30], emisStr: 1.45 });
      // B 端反序针脚（上排冷青 GND 对撞 A 端 +12V，下排琥珀 +12V 对撞 A 端 GND！）
      for (let c = 0; c < 4; c++) {
        const z = -0.27 + c * 0.18;
        cyl(m, rightX - 0.66, 0.18, z, 0.042, 0.24, {
          color: [0.14, 0.86, 1.0], emis: [0.14, 0.86, 1.0], emisStr: 1.35, met: 0.92, rough: 0.18
        }, 0, 0, Math.PI / 2);
        cyl(m, rightX - 0.66, -0.18, z, 0.042, 0.24, {
          color: [1.0, 0.68, 0.10], emis: [1.0, 0.64, 0.08], emisStr: 1.5, met: 0.92, rough: 0.18
        }, 0, 0, Math.PI / 2);
        // 后方引出的黑色线缆
        cyl(m, rightX + 0.88, 0.18, z, 0.044, 0.66, { color: [0.16, 0.20, 0.28], rough: 0.5 }, 0, 0, Math.PI / 2);
        cyl(m, rightX + 0.88, -0.18, z, 0.044, 0.66, { color: [0.16, 0.20, 0.28], rough: 0.5 }, 0, 0, Math.PI / 2);
      }

      // 中央短路预警电弧环 + 交叉红光警报！
      if (isShort) {
        const ringM = M4.mul(m, M4.compose(0, 0, 0, 0, 0, Math.PI / 2, 0.75 + pulse * 0.25, 0.18, 0.75 + pulse * 0.25));
        push(MESH.ring, ringM, { color: [1.0, 0.14, 0.22], emis: [1.0, 0.12, 0.20], emisStr: 2.6 * pulse, transparent: true, alpha: 0.90 });
        box(m, 0, 0, 0, 0.10, 0.82, 0.72, { color: [1.0, 0.18, 0.24], emis: [1.0, 0.15, 0.20], emisStr: 2.2 * pulse, transparent: true, alpha: 0.55 });
      } else {
        // 错位交叉虚线警示条（说明 +12V 与 GND 交叉短路！）
        box(m, 0, 0, 0, 0.85, 0.045, 0.045, { color: [1.0, 0.22, 0.30], emis: [1.0, 0.20, 0.28], emisStr: 1.7 }, 0, 0, 0.52);
        box(m, 0, 0, 0, 0.85, 0.045, 0.045, { color: [1.0, 0.22, 0.30], emis: [1.0, 0.20, 0.28], emisStr: 1.7 }, 0, 0, -0.52);
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        brandAPt: wp(leftX, -0.78, 0),
        brandBPt: wp(rightX, -0.78, 0),
        shortPt: wp(0, 0.68, 0)
      };
    }

    // 22. EP06 专属：CPU 4+4Pin vs PCIe 6+2Pin 动态拆分防呆 3D 微距双端子模型！
    function drawModularPlugDuo3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const splitP = opts.splitP ?? 0.65; // 0=并拢 8Pin, 1=明显拆分成 4+4 与 6+2！
      const show12v = opts.show12v ?? false;
      const yaw = Math.sin(curTime * 0.75) * 0.18;

      // ---- 左侧：CPU EPS 4+4Pin（等分 2列 + 2列，琥珀金主题）----
      const cpuRoot = M4.mul(m, M4.compose(-1.42, 0.22, 0, 0.14, 0.22 + yaw, 0, 0.72, 0.72, 0.72));
      const cpuGap = splitP * 0.24;
      const cpuGrid = [[0, 1, 1, 0], [1, 0, 0, 1]];
      const cpuAccent = [1.0, 0.66, 0.10];
      // 左 4-Pin 半壳 & 右 4-Pin 半壳
      box(cpuRoot, -0.46 - cpuGap, 0, -0.35, 0.94, 1.08, 0.85, { color: [0.11, 0.15, 0.22], met: 0.45, rough: 0.32 });
      box(cpuRoot,  0.46 + cpuGap, 0, -0.35, 0.94, 1.08, 0.85, { color: [0.11, 0.15, 0.22], met: 0.45, rough: 0.32 });
      box(cpuRoot, -0.46 - cpuGap, 0.56, -0.35, 0.88, 0.08, 0.78, { color: cpuAccent, emis: cpuAccent, emisStr: 1.45 });
      box(cpuRoot,  0.46 + cpuGap, 0.56, -0.35, 0.88, 0.08, 0.78, { color: cpuAccent, emis: cpuAccent, emisStr: 1.45 });
      // 中央大卡扣耳
      box(cpuRoot, -0.14 - cpuGap, 0.66, -0.25, 0.24, 0.14, 0.44, { color: [0.24, 0.30, 0.40], met: 0.72, rough: 0.26 });
      box(cpuRoot,  0.14 + cpuGap, 0.66, -0.25, 0.24, 0.14, 0.44, { color: [0.24, 0.30, 0.40], met: 0.72, rough: 0.26 });
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const shift = c < 2 ? -cpuGap : cpuGap;
          const px = -0.63 + c * 0.42 + shift;
          const py = 0.21 - r * 0.42;
          const pm = M4.mul(cpuRoot, M4.compose(px, py, 0.22, 0, 0, 0, 0.34, 0.34, 0.34));
          if (cpuGrid[r][c] === 1) {
            push(MESH.dPlug, pm, { color: cpuAccent, met: 0.45, rough: 0.24, emis: cpuAccent, emisStr: 1.05 });
          } else {
            push(MESH.box, pm, { color: [0.88, 0.92, 0.97], met: 0.76, rough: 0.18, emis: [0.6, 0.72, 0.88], emisStr: 0.25 });
          }
          box(cpuRoot, px, py, 0.34, 0.14, 0.14, 0.14, { color: [0.02, 0.03, 0.05], rough: 0.8 });
          cyl(cpuRoot, px, py, -1.12, 0.072, 0.80, { color: [0.16, 0.20, 0.28], rough: 0.5 }, Math.PI / 2, 0, 0);
        }
      }

      // ---- 右侧：GPU PCIe 6+2Pin（不对称 3列 + 1列，翡翠绿主题）----
      const gpuRoot = M4.mul(m, M4.compose(1.38, 0.22, 0, 0.14, -0.22 + yaw, 0, 0.72, 0.72, 0.72));
      const gpuGap = splitP * 0.32;
      const gpuGrid = [[0, 1, 1, 1], [1, 1, 0, 1]];
      const gpuAccent = [0.10, 0.94, 0.62];
      // 左 6-Pin 主壳（3 列）& 右 2-Pin 独立小副壳（1 列）
      box(gpuRoot, -0.22 - gpuGap * 0.3, 0, -0.35, 1.38, 1.08, 0.85, { color: [0.11, 0.15, 0.22], met: 0.45, rough: 0.32 });
      box(gpuRoot,  0.65 + gpuGap * 0.9, 0, -0.35, 0.48, 1.08, 0.85, { color: [0.11, 0.15, 0.22], met: 0.45, rough: 0.32 });
      box(gpuRoot, -0.22 - gpuGap * 0.3, 0.56, -0.35, 1.32, 0.08, 0.78, { color: gpuAccent, emis: gpuAccent, emisStr: 1.45 });
      box(gpuRoot,  0.65 + gpuGap * 0.9, 0.56, -0.35, 0.42, 0.08, 0.78, { color: gpuAccent, emis: gpuAccent, emisStr: 1.45 });
      // 6-Pin 顶部的卡扣
      box(gpuRoot, -0.22 - gpuGap * 0.3, 0.66, -0.25, 0.42, 0.14, 0.44, { color: [0.24, 0.30, 0.40], met: 0.72, rough: 0.26 });
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const shift = c < 3 ? -gpuGap * 0.3 : gpuGap * 0.9;
          const px = -0.63 + c * 0.42 + shift;
          const py = 0.21 - r * 0.42;
          const pm = M4.mul(gpuRoot, M4.compose(px, py, 0.22, 0, 0, 0, 0.34, 0.34, 0.34));
          if (gpuGrid[r][c] === 1) {
            push(MESH.dPlug, pm, { color: gpuAccent, met: 0.45, rough: 0.24, emis: gpuAccent, emisStr: 1.05 });
          } else {
            push(MESH.box, pm, { color: [0.88, 0.92, 0.97], met: 0.76, rough: 0.18, emis: [0.6, 0.72, 0.88], emisStr: 0.25 });
          }
          box(gpuRoot, px, py, 0.34, 0.14, 0.14, 0.14, { color: [0.02, 0.03, 0.05], rough: 0.8 });
          cyl(gpuRoot, px, py, -1.12, 0.072, 0.80, { color: [0.16, 0.20, 0.28], rough: 0.5 }, Math.PI / 2, 0, 0);
        }
      }

      // 下方可选展示：ATX 3.1 新世代 12V-2x6 (12+4Pin) 原生单线显卡接头
      if (show12v) {
        const v12 = M4.mul(m, M4.compose(0.0, -0.96, 0.22, 0.12, yaw * 1.1, 0, 0.72, 0.72, 0.72));
        box(v12, 0, 0, -0.25, 1.56, 0.66, 0.72, { color: [0.10, 0.14, 0.22], met: 0.55, rough: 0.28 });
        box(v12, 0, 0.35, -0.25, 1.48, 0.06, 0.64, { color: [0.12, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.5 });
        // 12 个粗供电孔（2×6）
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 6; c++) {
            box(v12, -0.55 + c * 0.22, 0.10 - r * 0.22, 0.16, 0.16, 0.16, 0.16, {
              color: [0.12, 0.92, 0.74], emis: [0.10, 0.88, 0.68], emisStr: 0.95
            });
          }
        }
        // 顶部 4 根细感测信号小针（Sense Pins）
        for (let c = 0; c < 4; c++) {
          box(v12, -0.21 + c * 0.14, 0.27, 0.16, 0.08, 0.08, 0.16, {
            color: [1.0, 0.82, 0.20], emis: [1.0, 0.78, 0.14], emisStr: 1.35
          });
        }
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        cpuPt: wp(-1.42, -0.45, 0.2),
        gpuPt: wp(1.38, -0.45, 0.2),
        v12Pt: wp(0.0, -1.38, 0.25)
      };
    }

    // 23. EP06 专属：电源下置进风仓 3D 剖面总成（支脚垫高 + 底部防尘网 + 风扇朝下独立进风气流 + 尾部 4 颗粗牙六角螺丝！）
    function drawPsuShroudMount3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const insertP = opts.insertP ?? 1.0; // 0=准备推入, 1=完全入仓就位
      const screwP = opts.screwP ?? 0;     // 0..1 尾部 4 颗 6-32 粗牙六角螺丝锁紧
      const showAirflow = opts.showAirflow ?? true;

      // 机箱底部金属结构框架（宽 3.6 X，电源仓高 1.45 Y，深 1.85 Z）
      const chassisMat = { color: [0.12, 0.16, 0.24], met: 0.84, rough: 0.26, tex: 2 };
      // 底板左右实体 + 中央电源进风镂空金属防尘网！
      box(m, 0.88, -0.34, 0, 1.84, 0.06, 1.86, chassisMat);
      box(m, -1.42, -0.34, 0, 0.72, 0.06, 1.86, chassisMat);
      // 底部电源正下方可抽拉蜂窝防尘网！
      box(m, -0.35, -0.35, 0, 1.44, 0.03, 1.42, {
        color: [0.14, 0.62, 0.86], met: 0.75, rough: 0.30, tex: 7,
        emis: [0.10, 0.72, 0.96], emisStr: showAirflow ? 0.55 : 0.15
      });
      // 机箱四个高脚避震支脚（把机箱垫高留出冷风进气缝！）
      for (const fx of [-1.45, 1.45]) {
        for (const fz of [-0.68, 0.68]) {
          cyl(m, fx, -0.58, fz, 0.18, 0.42, { color: [0.26, 0.32, 0.42], met: 0.88, rough: 0.22 });
          cyl(m, fx, -0.78, fz, 0.18, 0.06, { color: [0.06, 0.08, 0.12], rough: 0.8 });
        }
      }
      // 机箱背部电源安装框（-X 侧面，留出电源尾部开口）
      box(m, -1.72, 0.38, -0.76, 0.07, 1.48, 0.34, chassisMat);
      box(m, -1.72, 0.38,  0.76, 0.07, 1.48, 0.34, chassisMat);
      box(m, -1.72, 0.96, 0, 0.07, 0.34, 1.86, chassisMat);
      // 背舱钢板与半透明电源仓顶盖（让观众清晰看穿内部！）
      box(m, 0, 0.38, -0.92, 3.48, 1.48, 0.06, { color: [0.08, 0.11, 0.18], met: 0.7, rough: 0.35 });
      box(m, 0, 1.12, 0, 3.48, 0.04, 1.84, {
        color: [0.22, 0.42, 0.68], met: 0.88, rough: 0.12, transparent: true, alpha: 0.18, noReflect: true
      });

      // 全模组电源本体：风扇朝下（fanDown: true），从右侧滑入电源仓最左端对齐尾部安装孔！
      const slideX = -0.52 + (1 - insertP) * 1.45;
      const psuM = M4.mul(m, M4.compose(slideX, 0.18, 0, 0, Math.PI / 2, 0, 0.78, 0.78, 0.78));
      drawModularPsuRig3D(psuM, { fanDown: true, showPlugs: true, plug24P: 1, plugCpuP: 1, plugGpuP: 1 });

      // 尾部 4 颗 6-32 粗牙六角螺丝（从 -X 方向旋入机箱尾部锁死电源！）
      if (screwP > 0.01 && insertP > 0.94) {
        const scPos = [[-0.48, 0.50], [0.48, 0.50], [-0.48, -0.14], [0.48, -0.14]];
        for (let i = 0; i < scPos.length; i++) {
          const sp = Math.max(0, Math.min(1, screwP * 4 - i));
          if (sp <= 0.01) continue;
          const [sz, sy] = scPos[i];
          const offX = (1 - sp) * 0.55;
          const locked = sp > 0.9;
          cyl(m, -1.80 - offX, 0.20 + sy, sz, 0.068, 0.12, {
            color: locked ? [0.10, 0.95, 0.62] : [1.0, 0.74, 0.14],
            emis: locked ? [0.10, 0.94, 0.60] : [1.0, 0.68, 0.10],
            emisStr: locked ? 1.6 : 1.1, met: 0.94, rough: 0.15
          }, 0, 0, Math.PI / 2);
        }
      }

      // 3D 独立进风气流管（冷青从底网吸入 → 经电源后排风口热风直接排出机箱外！）
      if (showAirflow && insertP > 0.85) {
        const afMat = { color: [0.14, 0.88, 1.0], tex: 9, transparent: true, additive: true, noReflect: true };
        push(MESH.psuIntake1, m, afMat);
        push(MESH.psuIntake2, m, afMat);
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        intakePt: wp(0.05, -0.68, 0.18),
        exhaustPt: wp(-1.92, 0.16, 0),
        screwPt: wp(-1.82, 0.62, 0.48)
      };
    }

    // 24. EP06 专属：机箱背线三通道预穿 3D 立体透视总成（完整主板 + 下置电源 + 3 根发光 3D 供电线穿橡胶过线孔！）
    function drawCaseCableRoute3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const cpuP = opts.cpuP ?? 1.0; // CPU 4+4Pin 预穿亮度
      const atxP = opts.atxP ?? 1.0; // 24-Pin ATX 预穿亮度
      const gpuP = opts.gpuP ?? 1.0; // GPU 线预穿亮度
      const pulse = 0.72 + 0.28 * Math.sin(curTime * 5.0);
      const frameMat = { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 };

      // 中塔机箱清晰结构骨架（半开放无前玻璃，一眼看穿背板过线孔与电源仓！）
      box(m, 0, 1.90, 0, 4.10, 0.10, 1.96, frameMat);
      box(m, 0, -1.90, 0, 4.10, 0.12, 1.96, frameMat);
      box(m, -2.02, 0, 0, 0.08, 3.80, 1.94, { color: [0.11, 0.15, 0.22], met: 0.82, rough: 0.30, tex: 7 });
      box(m, 2.00, 0, 0.94, 0.09, 3.82, 0.09, frameMat);
      box(m, -2.00, 0, 0.94, 0.09, 3.82, 0.09, frameMat);
      box(m, 2.00, 0, -0.94, 0.09, 3.82, 0.09, frameMat);
      // 主板托盘背板（半透科技蓝钢板，既能看到背板又能透视背面走线路径！）
      box(m, 0, 0.15, -0.68, 3.96, 3.45, 0.05, {
        color: [0.07, 0.11, 0.18], met: 0.65, rough: 0.36, transparent: true, alpha: 0.72
      });
      // 底部电源仓隔板
      box(m, -0.35, -0.98, -0.04, 3.24, 0.06, 1.82, { color: [0.10, 0.14, 0.22], met: 0.75, rough: 0.28 });

      // 3 个醒目橡胶过线孔（Grommets）：左上 CPU 孔 / 中右 24P 孔 / 电源仓顶显卡孔！
      box(m, -0.94, 1.56, -0.65, 0.38, 0.22, 0.08, { color: [0.03, 0.04, 0.06], emis: [1.0, 0.64, 0.10], emisStr: cpuP > 0.1 ? 1.15 : 0.2 });
      box(m,  1.02, 0.62, -0.65, 0.26, 0.56, 0.08, { color: [0.03, 0.04, 0.06], emis: [0.12, 0.84, 1.0], emisStr: atxP > 0.1 ? 1.15 : 0.2 });
      box(m,  0.28, -0.95, 0.24, 0.42, 0.09, 0.28, { color: [0.03, 0.04, 0.06], emis: [0.10, 0.94, 0.62], emisStr: gpuP > 0.1 ? 1.15 : 0.2 });

      // 机箱内已装好的 EP05 完整主板总成 + 底部全模组电源！
      const mbM = M4.mul(m, M4.compose(-0.28, 0.25, -0.58, Math.PI / 2, 0, 0, 0.78, 0.78, 0.78));
      gl3dDrawDressedMobo(mbM);
      drawPSU3D(M4.mul(m, M4.compose(-1.05, -1.42, -0.10, 0, 0, 0, 0.94, 0.94, 0.94)));

      // 1) CPU 4+4Pin 琥珀金 3D 背线管（从电源穿左上角过线孔插进主板顶部 8-Pin！）
      if (cpuP > 0.02) {
        push(MESH.routeCpu8, m, {
          color: [1.0, 0.66, 0.10], emis: [1.0, 0.62, 0.08], emisStr: (0.8 + 1.1 * cpuP) * pulse, met: 0.4, rough: 0.35
        });
        box(m, -0.92, 1.34, -0.40, 0.28, 0.16, 0.18, {
          color: [1.0, 0.68, 0.12], emis: [1.0, 0.65, 0.10], emisStr: 1.6 * cpuP
        });
      }
      // 2) 24-Pin ATX 电青 3D 背线管（穿右侧主过线孔紧锁主板 24-Pin 插座！）
      if (atxP > 0.02) {
        push(MESH.routeAtx24, m, {
          color: [0.12, 0.86, 1.0], emis: [0.12, 0.84, 1.0], emisStr: (0.8 + 1.1 * atxP) * pulse, met: 0.4, rough: 0.35
        });
        box(m, 0.64, 0.60, -0.36, 0.18, 0.72, 0.20, {
          color: [0.14, 0.88, 1.0], emis: [0.12, 0.86, 1.0], emisStr: 1.6 * atxP
        });
      }
      // 3) GPU 12V-2x6 / PCIe 翡翠 3D 预穿线（从电源仓顶过线孔穿出整齐待命！）
      if (gpuP > 0.02) {
        push(MESH.routeGpu16, m, {
          color: [0.10, 0.94, 0.62], emis: [0.10, 0.92, 0.60], emisStr: (0.8 + 1.1 * gpuP) * pulse, met: 0.4, rough: 0.35
        });
        box(m, 0.28, -0.42, 0.36, 0.26, 0.16, 0.18, {
          color: [0.10, 0.94, 0.62], emis: [0.10, 0.92, 0.60], emisStr: 1.6 * gpuP
        });
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        cpuHdr: wp(-0.92, 1.46, -0.40),
        atxHdr: wp(0.86, 0.62, -0.36),
        gpuWait: wp(0.28, -0.38, 0.42),
        psuPt: wp(-1.05, -1.42, 0.25)
      };
    }

    // 25. EP07 专属：PCIe ×16 钢铁装甲主槽 + 机箱背部可拆挡板 + 可动金色尾扣 3D 准备总成！
    function drawPciePrepRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const coverRemoveP = opts.coverRemoveP ?? 0; // 0..1 拆下对应第 2、3 条 PCIe 挡板
      const latchOpenP = opts.latchOpenP ?? 0;     // 0..1 掰开 PCIe 插槽右侧金色锁止尾扣
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.6);

      // 局部主板 PCIe 区域（暗黑 PCB，横放平视清晰展示上下两条槽位区别！）
      box(m, 0.22, -0.10, 0, 2.75, 0.12, 2.25, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // M.2 散热装甲装饰（位于第一条 PCIe ×16 槽上方，帮观众建立真实空间参照！）
      box(m, 0.15, 0.04, -0.74, 1.72, 0.14, 0.34, { color: [0.14, 0.19, 0.28], met: 0.88, rough: 0.20, tex: 2 });

      // ★ 第一条：CPU 直连钢铁装甲 PCIe ×16 主槽（翡翠高光锁定！）
      const mainZ = -0.18;
      box(m, 0.10, 0.10, mainZ, 1.98, 0.24, 0.22, {
        color: [0.76, 0.84, 0.92], met: 0.95, rough: 0.14, tex: 2,
        emis: [0.08, 0.94, 0.62], emisStr: 0.55 * pulse
      });
      // 黑色插槽金手指缝 + 防呆短隔断
      box(m, 0.10, 0.21, mainZ, 1.84, 0.06, 0.07, { color: [0.02, 0.03, 0.05], rough: 0.85 });
      box(m, -0.52, 0.215, mainZ, 0.08, 0.07, 0.09, { color: [0.85, 0.90, 0.96], met: 0.7, rough: 0.25 });

      // 可动 3D 金色锁止尾扣（铰链在插槽右端 x = +1.12，掰开向外旋转 42°！）
      const latchPivot = M4.mul(m, M4.compose(1.12, 0.10, mainZ, 0, 0, -latchOpenP * 0.72));
      box(latchPivot, 0.14, 0.06, 0, 0.30, 0.16, 0.20, {
        color: [1.0, 0.78, 0.16], met: 0.75, rough: 0.22,
        emis: latchOpenP > 0.7 ? [0.10, 0.95, 0.62] : [1.0, 0.68, 0.08],
        emisStr: (latchOpenP > 0.7 ? 1.55 : 1.15) * pulse
      });
      // 尾扣按压宽耳片
      box(latchPivot, 0.26, 0.14, 0, 0.10, 0.14, 0.24, {
        color: [1.0, 0.84, 0.26], met: 0.82, rough: 0.18,
        emis: latchOpenP > 0.7 ? [0.10, 0.95, 0.62] : [1.0, 0.72, 0.10], emisStr: 1.3
      });

      // 第二条：下方副槽（无装甲暗黑塑料槽，刻意压暗对比！）
      box(m, 0.10, 0.08, 0.54, 1.98, 0.18, 0.18, { color: [0.12, 0.16, 0.22], met: 0.32, rough: 0.48 });
      box(m, 0.10, 0.16, 0.54, 1.84, 0.05, 0.06, { color: [0.02, 0.03, 0.05], rough: 0.85 });

      // 左侧机箱后壁 PCIe 挡板墙（x = -1.36，共 4 条挡板，拆下对齐主槽的 2、3 号挡板！）
      const wallX = -1.36;
      box(m, wallX, 0.42, -0.96, 0.12, 1.16, 0.36, { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 });
      box(m, wallX, 0.42,  0.96, 0.12, 1.16, 0.36, { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 });
      box(m, wallX, 0.94, 0, 0.14, 0.14, 2.25, { color: [0.18, 0.24, 0.34], met: 0.88, rough: 0.22 });
      // 4 条挡板：index 1 和 2 对应第一条主槽（2.5 槽显卡需拆 2 条挡板！）
      const slotZs = [-0.56, -0.18, 0.20, 0.58];
      for (let i = 0; i < 4; i++) {
        const isTarget = (i === 1 || i === 2);
        const pull = isTarget ? coverRemoveP : 0;
        const cz = slotZs[i];
        const liftY = pull * 0.78;
        const outX = -pull * 0.46;
        box(m, wallX + outX, 0.38 + liftY, cz, 0.07, 0.96, 0.32, {
          color: isTarget ? [0.14, 0.82, 1.0] : [0.22, 0.28, 0.38],
          met: 0.88, rough: 0.22, tex: 7,
          emis: isTarget ? [0.12, 0.82, 1.0] : [0, 0, 0],
          emisStr: isTarget ? (0.45 + 0.65 * (1 - pull)) : 0
        }, 0, 0, pull * 0.28);
        // 顶部固定挡板的粗牙螺丝
        cyl(m, wallX + outX - 0.06, 0.92 + liftY, cz, 0.048, 0.09, {
          color: isTarget ? [1.0, 0.76, 0.18] : [0.58, 0.66, 0.76], met: 0.94, rough: 0.16
        }, 0, 0, Math.PI / 2);
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        coverPt: wp(wallX - 0.15, 0.62, 0.0),
        slotPt: wp(0.05, 0.24, mainZ),
        latchPt: wp(1.25, 0.28, mainZ)
      };
    }

    // 26. EP07 专属：独立显卡平行入槽 → 尾扣自动咔哒回弹锁死 → 后挡板双粗牙螺丝锁固 3D 动画！
    function drawGpuInsertRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const seatP = opts.seatP ?? 0.0;   // 0=悬停对准槽口, 1=垂直落槽咔哒锁死
      const screwP = opts.screwP ?? 0.0; // 0..1 拧紧左侧挡板 2 颗 6-32 粗牙螺丝
      const locked = seatP > 0.90;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.0);

      // 主板平放底座 + 钢铁装甲 PCIe ×16 槽 + 机箱左壁挡板法兰
      box(m, 0.15, -0.14, 0, 3.05, 0.12, 2.25, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 主板上方散热器/内存背景轮廓（营造真实装机环境）
      box(m, 0.10, 0.04, -0.78, 1.80, 0.14, 0.34, { color: [0.13, 0.18, 0.26], met: 0.86, rough: 0.22, tex: 2 });
      // 钢铁装甲 PCIe ×16 插槽
      box(m, 0.05, 0.06, -0.05, 1.66, 0.20, 0.20, {
        color: [0.76, 0.84, 0.92], met: 0.95, rough: 0.14, tex: 2,
        emis: locked ? [0.10, 0.96, 0.62] : [0.14, 0.82, 1.0], emisStr: (locked ? 1.15 : 0.45) * pulse
      });
      // 自动回弹尾扣（入槽前保持 42° 掰开，入槽瞬间咔哒自动回弹 0° 锁紧！）
      const latchAng = locked ? 0.0 : -0.70 * (1 - Math.max(0, (seatP - 0.78) / 0.12));
      const lp = M4.mul(m, M4.compose(0.94, 0.06, -0.05, 0, 0, latchAng));
      box(lp, 0.12, 0.06, 0, 0.26, 0.14, 0.18, {
        color: locked ? [0.10, 0.96, 0.62] : [1.0, 0.78, 0.16],
        emis: locked ? [0.10, 0.96, 0.62] : [1.0, 0.72, 0.10],
        emisStr: locked ? 2.0 : 1.1, met: 0.82, rough: 0.18
      });
      // 锁止成功光环
      if (locked) {
        const ringM = M4.mul(m, M4.compose(1.06, 0.16, -0.05, Math.PI / 2, 0, 0, 0.34 + 0.08 * pulse, 0.12, 0.34 + 0.08 * pulse));
        push(MESH.ring, ringM, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 2.0, transparent: true, alpha: 0.85 });
      }

      // 机箱尾部 PCIe 固定法兰立柱
      box(m, -1.42, 0.48, -0.05, 0.12, 1.32, 1.68, { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 });
      box(m, -1.30, 0.96, -0.05, 0.28, 0.10, 1.48, { color: [0.22, 0.28, 0.38], met: 0.90, rough: 0.20 });

      // 旗舰三风扇 RTX 3D 显卡（平行垂直降落入槽，严禁斜插！）
      const liftY = (1 - seatP) * 1.15;
      const gpuM = M4.mul(m, M4.compose(-0.08, 0.56 + liftY, 0.28, Math.PI / 2, 0, 0, 1.12, 1.12, 1.12));
      drawGPU3D(gpuM, { fansOnBoth: true, spin: locked ? 6.8 : 1.2 });

      // 对准引导垂直激光柱（未落槽前显示金手指与槽口精准平行对齐！）
      if (!locked && liftY > 0.08) {
        for (const gx of [-0.62, 0.52]) {
          cyl(m, gx, 0.16 + liftY * 0.5, -0.05, 0.016, liftY, {
            color: [0.12, 0.90, 1.0], emis: [0.12, 0.90, 1.0], emisStr: 2.1
          });
        }
      }

      // 2 颗 6-32 粗牙六角螺丝锁紧左侧显卡挡板（防止显卡下坠拉伤插槽！）
      if (screwP > 0.01 && locked) {
        const scZs = [-0.24, 0.20];
        for (let i = 0; i < 2; i++) {
          const sp = Math.max(0, Math.min(1, screwP * 2 - i));
          if (sp <= 0.01) continue;
          const offY = (1 - sp) * 0.62;
          const done = sp > 0.92;
          cyl(m, -1.28, 1.06 + offY, scZs[i], 0.068, 0.12, {
            color: done ? [0.10, 0.96, 0.62] : [1.0, 0.76, 0.16],
            emis: done ? [0.10, 0.95, 0.60] : [1.0, 0.68, 0.10],
            emisStr: done ? 1.8 : 1.2, met: 0.94, rough: 0.14
          });
        }
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        latchPt: wp(1.12, 0.26, -0.05),
        screwPt: wp(-1.28, 1.14, 0.0),
        gpuTopPt: wp(-0.08, 1.08 + liftY, 0.28)
      };
    }

    // 27. EP07 专属：12V-2x6 显卡供电防烧微距 3D 演示（醒目黄色防呆色环：露黄=虚接红警烧毁，完全埋没+35mm留直=安全！）
    function draw12v2x6MacroRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const seatP = opts.seatP ?? 0.35; // 0.35=露黄缝隙危险态，1.0=完全插到底零缝隙安全态！
      const showStraightZone = opts.showStraightZone ?? false;
      const isSafe = seatP > 0.94;
      const pulse = 0.6 + 0.4 * Math.sin(curTime * 7.5);

      // 后方（-Z）：显卡本体局部厚重金属边框与 12V-2x6 凹陷供电母座
      box(m, 0, 0, -1.05, 2.85, 1.48, 0.92, { color: [0.09, 0.12, 0.18], met: 0.88, rough: 0.20, tex: 2 });
      // 显卡散热铜管局部细节
      for (let i = -1; i <= 1; i++) {
        cyl(m, 0, i * 0.38, -1.05, 0.055, 2.95, { color: [0.90, 0.42, 0.12], met: 0.96, rough: 0.14 }, 0, 0, Math.PI / 2);
      }
      // 12V-2x6 母座外壳（黑灰耐高温尼龙）
      box(m, 0, 0, -0.42, 1.24, 0.64, 0.42, { color: [0.05, 0.07, 0.11], met: 0.45, rough: 0.34 });
      // 顶部母座锁扣凸耳
      box(m, 0, 0.36, -0.44, 0.36, 0.10, 0.16, {
        color: isSafe ? [0.10, 0.96, 0.62] : [0.72, 0.78, 0.86],
        emis: isSafe ? [0.10, 0.95, 0.60] : [0, 0, 0], emisStr: isSafe ? 1.7 : 0
      });

      // 前方（+Z）：12V-2x6 公头插头 + 标志性「亮黄防呆检测色环」！
      // seatP=1 时公头前缘贴死 z = -0.21，黄色色环完全吞入母座彻底看不见！
      // seatP<0.94 时公头退后留出缝隙，亮黄检测环 + 警示红过热光环刺眼暴露！
      const gap = (1 - Math.max(0, Math.min(1, seatP))) * 0.42;
      const plugZ = 0.04 + gap;

      // 黄色防呆色环段（位于插头前端，正常插到底应 100% 被母座遮住！）
      if (gap > 0.02) {
        box(m, 0, 0, -0.21 + gap * 0.5, 1.12, 0.52, gap + 0.04, {
          color: [1.0, 0.84, 0.06], emis: [1.0, 0.76, 0.04], emisStr: 1.85 * pulse, rough: 0.22
        });
        // 缝隙处过热红警电弧光环！
        const warnRing = M4.mul(m, M4.compose(0, 0, -0.20 + gap * 0.5, Math.PI / 2, 0, 0, 0.82 + 0.14 * pulse, 0.14, 0.82 + 0.14 * pulse));
        push(MESH.ring, warnRing, {
          color: [1.0, 0.14, 0.22], emis: [1.0, 0.12, 0.20], emisStr: 2.3 * pulse, transparent: true, alpha: 0.88
        });
      }

      // 插头黑色主体与顶部弹片卡扣
      box(m, 0, 0, plugZ + 0.14, 1.18, 0.58, 0.56, { color: [0.11, 0.15, 0.22], met: 0.52, rough: 0.30 });
      box(m, 0, 0.34, plugZ + 0.04, 0.38, 0.10, 0.48, {
        color: isSafe ? [0.10, 0.96, 0.62] : [0.24, 0.30, 0.40],
        emis: isSafe ? [0.10, 0.96, 0.62] : [0, 0, 0], emisStr: isSafe ? 1.5 : 0
      });
      // 安全插到底零缝隙翠绿环！
      if (isSafe) {
        const okRing = M4.mul(m, M4.compose(0, 0, -0.20, Math.PI / 2, 0, 0, 0.78, 0.10, 0.78));
        push(MESH.ring, okRing, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 2.0, transparent: true, alpha: 0.82 });
      }

      // 从插头尾部引出的粗编织 12V-2x6 供电线（前段笔直延伸 35mm 再优雅下弯！）
      const cableM = M4.mul(m, M4.translate(0, 0, plugZ + 0.40));
      push(MESH.gpu12vStraight, cableM, {
        color: isSafe ? [0.14, 0.22, 0.32] : [0.28, 0.14, 0.16],
        emis: isSafe ? [0.10, 0.88, 0.68] : [1.0, 0.22, 0.18],
        emisStr: isSafe ? 0.42 : 0.75 * pulse, met: 0.4, rough: 0.42
      });

      // 35mm 禁止弯折直线安全标尺框（在直线段两侧悬浮两条冷青标尺激光线！）
      if (showStraightZone) {
        const z0 = plugZ + 0.42;
        box(m, 0, 0.26, z0 + 0.68, 0.03, 0.03, 1.32, { color: [0.12, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.9 });
        box(m, 0, 0.26, z0 + 0.04, 0.03, 0.18, 0.03, { color: [0.12, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.9 });
        box(m, 0, 0.26, z0 + 1.32, 0.03, 0.18, 0.03, { color: [0.12, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.9 });
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        gapPt: wp(0, 0.42, -0.18 + gap * 0.5),
        straightPt: wp(0, 0.38, plugZ + 1.08)
      };
    }

    // 28. EP07 专属：大显卡防下垂 CNC 伸缩千斤顶支架 3D 调平演示！
    function drawGpuSagBraceRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const braceP = opts.braceP ?? 0; // 0=无支架右端下垂警告, 1=伸缩支架顶稳水平 0.0°！
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.5);

      // 机箱电源仓顶面金属平台（支撑支架的坚实底座）
      box(m, 0, -1.12, 0, 3.65, 0.10, 1.48, { color: [0.12, 0.16, 0.24], met: 0.84, rough: 0.26, tex: 2 });
      // 左侧机箱后壁固定柱（显卡左端被双螺丝锁死在此处，作为旋转支点！）
      box(m, -1.58, 0.06, 0, 0.16, 2.38, 1.48, { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 });

      // 显卡本体：围绕左端支点 (-1.45, 0.15) 在 braceP=0 时明显向右下方下垂 (-0.11 rad ≈ -6.3°)，随支架顶起平滑归零！
      const sagAngle = -(1 - braceP) * 0.115;
      const gpuPivot = M4.mul(m, M4.compose(-1.42, 0.18, 0, 0, 0, sagAngle));
      drawGPU3D(M4.mul(gpuPivot, M4.compose(1.38, 0, 0.02, 0, 0, 0, 1.18, 1.18, 1.18)), { spin: 6.4 });

      // 水平参考激光线（y = 0.18，无支架时直观对比右端低了多少，顶平后全线亮翠绿！）
      box(m, 0.0, -0.05, 0.62, 3.02, 0.022, 0.022, {
        color: braceP > 0.9 ? [0.10, 0.96, 0.62] : [1.0, 0.22, 0.30],
        emis: braceP > 0.9 ? [0.10, 0.96, 0.62] : [1.0, 0.18, 0.26],
        emisStr: 1.8
      });

      // 右端 PCIe/PCB 受力预警红圈（无支架时闪烁，有支架后消失）
      if (braceP < 0.75) {
        const sr = M4.mul(m, M4.compose(-1.12, 0.05, 0.58, Math.PI / 2, 0, 0, 0.38 + 0.08 * pulse, 0.10, 0.38 + 0.08 * pulse));
        push(MESH.ring, sr, { color: [1.0, 0.16, 0.24], emis: [1.0, 0.14, 0.22], emisStr: 2.2 * pulse, transparent: true, alpha: 0.88 });
      }

      // CNC 阳极铝磁吸伸缩显卡千斤顶支架（精准顶在显卡最右下角金属外框，绝不碰到风扇叶片！）
      if (braceP > 0.02) {
        const bx = 1.14, bz = 0.32;
        const baseH = 0.56;
        const topY = -0.08 - (1 - braceP) * 0.28;
        const shaftH = Math.max(0.12, topY - (-1.07 + baseH));
        // 磁吸防滑底座 + 外筒
        cyl(m, bx, -1.04, bz, 0.22, 0.08, { color: [0.20, 0.26, 0.36], met: 0.9, rough: 0.22 });
        cyl(m, bx, -1.07 + baseH * 0.5, bz, 0.12, baseH, { color: [0.16, 0.22, 0.32], met: 0.92, rough: 0.18, tex: 2 });
        // 旋升螺杆（带翡翠发光锁紧环）
        cyl(m, bx, -1.07 + baseH + shaftH * 0.5, bz, 0.085, shaftH, { color: [0.76, 0.82, 0.90], met: 0.96, rough: 0.14 });
        cyl(m, bx, -1.07 + baseH + 0.05, bz, 0.135, 0.08, {
          color: [0.10, 0.96, 0.62], emis: [0.10, 0.94, 0.60], emisStr: 1.6, met: 0.9, rough: 0.18
        });
        // 顶部减震硅胶托垫（稳托外框！）
        cyl(m, bx, topY - 0.02, bz, 0.17, 0.06, { color: [0.06, 0.08, 0.12], rough: 0.78 });
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        stressPt: wp(-1.12, 0.45, 0.56),
        bracePt: wp(1.14, -0.58, 0.42),
        levelPt: wp(0.85, 0.42, 0.58)
      };
    }

    // 29. EP07 专属：双 8Pin 传统显卡供电「严禁一分二单线」vs「两根独立 PCIe 线」3D 对比！
    function drawDualPcieCableRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.5);

      const drawCardMini = (cx, isGood) => {
        const col = isGood ? [0.10, 0.95, 0.62] : [1.0, 0.18, 0.28];
        // 显卡局部外壳与双 8-Pin 供电座
        box(m, cx, 0.62, 0, 1.48, 0.62, 0.56, { color: [0.10, 0.14, 0.21], met: 0.86, rough: 0.22, tex: 2 });
        box(m, cx, 0.94, 0, 1.42, 0.05, 0.50, { color: col, emis: col, emisStr: 1.45 });
        // 左右两个 8Pin 插座
        box(m, cx - 0.36, 0.26, 0, 0.42, 0.22, 0.26, { color: [0.05, 0.07, 0.10], emis: col, emisStr: 1.1 });
        box(m, cx + 0.36, 0.26, 0, 0.42, 0.22, 0.26, { color: [0.05, 0.07, 0.10], emis: col, emisStr: 1.1 });
        // 下方电源模组背板底座
        box(m, cx, -1.42, 0, 1.44, 0.32, 0.54, { color: [0.08, 0.11, 0.17], met: 0.82, rough: 0.26 });

        const cM = M4.mul(m, M4.translate(cx, 0, 0));
        if (!isGood) {
          // ✗ 错误：一根主线从电源单口引出，中途再分出辫子线一拖二（红光过载发烫！）
          push(MESH.gpuDaisyMain, cM, { color: [0.95, 0.18, 0.26], emis: [1.0, 0.14, 0.22], emisStr: 1.45 * pulse, rough: 0.38 });
          push(MESH.gpuDaisyBranch, cM, { color: [0.95, 0.18, 0.26], emis: [1.0, 0.14, 0.22], emisStr: 1.45 * pulse, rough: 0.38 });
          // 单口过载警示环
          const wr = M4.mul(m, M4.compose(cx, -1.24, 0, 0, 0, 0, 0.26 + 0.06 * pulse, 0.12, 0.26 + 0.06 * pulse));
          push(MESH.ring, wr, { color: [1.0, 0.14, 0.22], emis: [1.0, 0.12, 0.20], emisStr: 2.2 * pulse, transparent: true, alpha: 0.9 });
        } else {
          // ✓ 正确：从电源 2 个独立 PCIe 口拉出 2 根独立 6+2Pin 线分担电流！
          push(MESH.gpuIndepL, cM, { color: [0.10, 0.94, 0.62], emis: [0.10, 0.92, 0.60], emisStr: 1.05, rough: 0.36 });
          push(MESH.gpuIndepR, cM, { color: [0.10, 0.94, 0.62], emis: [0.10, 0.92, 0.60], emisStr: 1.05, rough: 0.36 });
        }
      };

      drawCardMini(-1.05, false);
      drawCardMini(1.05, true);

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        badPt: wp(-1.05, -1.72, 0),
        goodPt: wp(1.05, -1.72, 0)
      };
    }

    // 30. EP07 片尾 / EP08 预告：主板底边前置跳线排针 3D 特写（HD_AUDIO / USB 2.0 / USB 3.0 / F_PANEL）
    function drawFrontPanelPreview3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const pulse = 0.7 + 0.3 * Math.sin(curTime * 4.5);

      // 主板底边局部 PCB
      box(m, 0, -0.06, 0, 2.75, 0.12, 1.35, { color: [0.024, 0.036, 0.062], met: 0.3, rough: 0.30, tex: 1 });
      // 1) HD_AUDIO（紫罗兰防呆空第 8 针）
      box(m, -0.92, 0.12, 0.18, 0.52, 0.24, 0.28, { color: [0.08, 0.11, 0.18], emis: [0.68, 0.36, 1.0], emisStr: 0.95 * pulse });
      // 2) USB 2.0（电青防呆空第 9 针）
      box(m, -0.22, 0.12, 0.18, 0.52, 0.24, 0.28, { color: [0.08, 0.11, 0.18], emis: [0.12, 0.84, 1.0], emisStr: 0.95 * pulse });
      // 3) F_PANEL 彩色分区排针（琥珀/翠绿/红：POWER SW / RESET / LED）
      box(m, 0.52, 0.12, 0.18, 0.62, 0.24, 0.28, { color: [0.08, 0.11, 0.18], emis: [1.0, 0.68, 0.12], emisStr: 1.25 * pulse });
      // 4) 19-Pin USB 3.0 蓝色高墙插槽
      box(m, 1.04, 0.18, -0.26, 0.32, 0.36, 0.62, { color: [0.08, 0.36, 0.92], emis: [0.14, 0.64, 1.0], emisStr: 1.25 * pulse });
      // 排针内部金色微针阵列
      for (let g = 0; g < 3; g++) {
        const gx = [-0.92, -0.22, 0.52][g];
        for (let c = 0; c < 5; c++) {
          cyl(m, gx - 0.18 + c * 0.09, 0.24, 0.12, 0.016, 0.20, { color: [0.96, 0.78, 0.20], met: 0.96, rough: 0.16 });
          if (!(g === 0 && c === 3) && !(g === 1 && c === 4) && !(g === 2 && c === 4)) {
            cyl(m, gx - 0.18 + c * 0.09, 0.24, 0.24, 0.016, 0.20, { color: [0.96, 0.78, 0.20], met: 0.96, rough: 0.16 });
          }
        }
      }
    }

    // 31. EP08 专属：F_PANEL 9 针开机跳线微距 3D 总成（右上角空针防呆定位 + 4 组彩色 2Pin 跳线精准落座！）
    function drawFpanelMacro3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const plugP = opts.plugP ?? 0.0; // 0=悬停展示9针排布与右上角空针，1=四组彩色跳线逐一落座！
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.8);

      // 主板右下角 PCB 基板 + F_PANEL 塑料底座
      box(m, 0, -0.16, 0, 3.15, 0.14, 1.85, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      box(m, 0, -0.02, 0, 2.48, 0.18, 1.12, { color: [0.09, 0.13, 0.20], met: 0.45, rough: 0.36 });

      // 4 组底座色块分区（与真实主板丝印完全一致！）
      // 上排左 2 针 (cols 0,1): PLED +/- (电青) | 上排右 2 针 (cols 2,3): POWER SW (琥珀) | 上排第 5 位 (col 4): 空针！
      // 下排左 2 针 (cols 0,1): HDD LED +/- (翠绿) | 下排右 2 针 (cols 2,3): RESET SW (紫罗兰) | 下排第 5 位 (col 4): 保留 NC
      const colX = [-0.90, -0.45, 0.00, 0.45, 0.90];
      const rowZ = [-0.24, 0.24];
      const zoneCol = (r, c) => {
        if (r === 0 && c < 2) return [0.12, 0.86, 1.0];
        if (r === 0 && (c === 2 || c === 3)) return [1.0, 0.68, 0.12];
        if (r === 1 && c < 2) return [0.10, 0.94, 0.62];
        if (r === 1 && (c === 2 || c === 3)) return [0.68, 0.38, 1.0];
        return [0.45, 0.52, 0.64];
      };

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 5; c++) {
          const px = colX[c], pz = rowZ[r];
          // ★ 右上角第 9/5 位空针（r === 0 && c === 4）绘制红金警示空位环！
          if (r === 0 && c === 4) {
            const kr = M4.mul(m, M4.compose(px, 0.10, pz, 0, 0, 0, 0.18 + 0.03 * pulse, 0.08, 0.18 + 0.03 * pulse));
            push(MESH.ring, kr, { color: [1.0, 0.22, 0.30], emis: [1.0, 0.18, 0.26], emisStr: 2.0 * pulse, transparent: true, alpha: 0.92 });
            continue;
          }
          const zc = zoneCol(r, c);
          // 底座彩色区分小垫圈
          box(m, px, 0.08, pz, 0.36, 0.04, 0.36, { color: zc, emis: zc, emisStr: 0.65 });
          // 镀金立式方插针
          cyl(m, px, 0.28, pz, 0.046, 0.42, { color: [0.98, 0.80, 0.20], met: 0.96, rough: 0.14 });
        }
      }

      // 4 组迷你 2-Pin 跳线母插头依次从上方垂直落座！
      const plugs = [
        { cx: -0.675, cz: -0.24, col: [0.12, 0.86, 1.0], delay: 0.00 }, // POWER LED +/-
        { cx:  0.225, cz: -0.24, col: [1.0, 0.68, 0.12], delay: 0.22 }, // POWER SW (紧挨右上角空针！)
        { cx: -0.675, cz:  0.24, col: [0.10, 0.94, 0.62], delay: 0.46 }, // HDD LED +/-
        { cx:  0.225, cz:  0.24, col: [0.68, 0.38, 1.0], delay: 0.68 }  // RESET SW
      ];
      for (const pl of plugs) {
        const sp = Math.max(0, Math.min(1, (plugP - pl.delay) / 0.30));
        const lift = (1 - sp) * 0.92 + 0.30;
        const done = sp > 0.92;
        // 黑色 2-Pin 插头外壳 + 顶部彩色标识帽 + 两根细跳线
        box(m, pl.cx, lift, pl.cz, 0.82, 0.44, 0.36, { color: [0.10, 0.14, 0.21], met: 0.48, rough: 0.32 });
        box(m, pl.cx, lift + 0.23, pl.cz, 0.78, 0.06, 0.32, { color: pl.col, emis: pl.col, emisStr: done ? 1.85 : 1.15 });
        cyl(m, pl.cx - 0.18, lift + 0.56, pl.cz, 0.036, 0.64, { color: [0.18, 0.22, 0.30], rough: 0.5 });
        cyl(m, pl.cx + 0.18, lift + 0.56, pl.cz, 0.036, 0.64, { color: [0.18, 0.22, 0.30], rough: 0.5 });
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        keyPt: wp(0.90, 0.22, -0.24),
        pwrPt: wp(0.225, 0.75, -0.24),
        ledPt: wp(-0.675, 0.75, 0.24)
      };
    }

    // 32. EP08 专属：HD_AUDIO（缺第 8 针）vs USB 2.0（缺第 9 针）双胞胎 9 针防呆 3D 对比！
    function drawAudioUsb2Duo3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const seatP = opts.seatP ?? 0.35;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.0);

      const drawHeaderUnit = (cx, missingCol, accentCol) => {
        // 局部 PCB + 彩色边框底座
        box(m, cx, -0.18, 0, 1.85, 0.14, 1.48, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
        box(m, cx, -0.02, 0, 1.56, 0.18, 0.74, { color: [0.09, 0.13, 0.20], met: 0.50, rough: 0.32 });
        box(m, cx, -0.02, 0.38, 1.56, 0.18, 0.04, { color: accentCol, emis: accentCol, emisStr: 1.25 });

        // 2×5 金针排（上排缺失 1 根防呆空针：HD_AUDIO 缺 col=3 第 8 针；USB 2.0 缺 col=4 第 9 针！）
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 5; c++) {
            const px = cx - 0.56 + c * 0.28;
            const pz = -0.15 + r * 0.30;
            if (r === 0 && c === missingCol) {
              // 醒目防呆空针位置红金光环！
              const kr = M4.mul(m, M4.compose(px, 0.10, pz, 0, 0, 0, 0.13 + 0.025 * pulse, 0.08, 0.13 + 0.025 * pulse));
              push(MESH.ring, kr, { color: [1.0, 0.76, 0.14], emis: [1.0, 0.72, 0.08], emisStr: 2.1 * pulse, transparent: true, alpha: 0.92 });
              continue;
            }
            cyl(m, px, 0.24, pz, 0.032, 0.36, { color: [0.98, 0.80, 0.20], met: 0.96, rough: 0.14 });
          }
        }

        // 上方对应母插头（带防呆实心封死孔位对齐激光柱！）
        const lift = 0.34 + (1 - seatP) * 0.78;
        box(m, cx, lift + 0.22, 0, 1.48, 0.42, 0.66, { color: [0.11, 0.15, 0.22], met: 0.48, rough: 0.32 });
        box(m, cx, lift + 0.45, 0, 1.42, 0.06, 0.60, { color: accentCol, emis: accentCol, emisStr: 1.55 });
        // 实心封死盲孔高亮标记（直接对齐下方的缺针位置！）
        const missX = cx - 0.56 + missingCol * 0.28;
        box(m, missX, lift + 0.01, -0.15, 0.18, 0.06, 0.18, { color: [1.0, 0.78, 0.14], emis: [1.0, 0.74, 0.10], emisStr: 1.8 });
        if (seatP < 0.85) {
          cyl(m, missX, 0.12 + (lift - 0.12) * 0.5, -0.15, 0.016, lift - 0.12, {
            color: [1.0, 0.82, 0.16], emis: [1.0, 0.78, 0.10], emisStr: 2.2
          });
        }
        // 后方粗线缆
        cyl(m, cx, lift + 0.78, 0, 0.11, 0.68, { color: [0.16, 0.20, 0.28], rough: 0.48 });
      };

      drawHeaderUnit(-1.12, 3, [0.68, 0.38, 1.0]); // 左：HD_AUDIO（缺倒数第 2 列第 8 针）
      drawHeaderUnit( 1.12, 4, [0.12, 0.86, 1.0]); // 右：USB 2.0（缺最右边角落第 9 针）

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        audioPt: wp(-1.12, -0.45, 0.55),
        usb2Pt: wp(1.12, -0.45, 0.55)
      };
    }

    // 33. EP08 专属：19-Pin USB 3.0 蓝色高墙防弯针垂直慢插 + 前置 Type-E (USB-C) 钢铁接口 3D 特写！
    function drawUsb3TypeCRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const insertP = opts.insertP ?? 0.35; // 0=垂直对准防呆豁口，1=水平慢插到底！
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.5);

      // 主板右侧边局部 PCB
      box(m, 0, -0.22, 0, 3.25, 0.14, 1.65, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });

      // ---- 左侧主主角：19-Pin 蓝色 USB 3.0 围墙插座（缺口朝前 + 内部 19 根纤细易弯金针！）----
      const ux = -0.58;
      const wallMat = { color: [0.06, 0.38, 0.94], met: 0.38, rough: 0.26, emis: [0.08, 0.54, 1.0], emisStr: 0.72 };
      // 后墙 + 左右侧墙 + 带防呆豁口的前墙（两段留出中央豁口！）
      box(m, ux, 0.08, -0.32, 1.72, 0.52, 0.08, wallMat);
      box(m, ux - 0.82, 0.08, 0, 0.08, 0.52, 0.68, wallMat);
      box(m, ux + 0.82, 0.08, 0, 0.08, 0.52, 0.68, wallMat);
      box(m, ux - 0.52, 0.08, 0.32, 0.66, 0.52, 0.08, wallMat);
      box(m, ux + 0.52, 0.08, 0.32, 0.66, 0.52, 0.08, wallMat);
      // 豁口底边发光防呆提示条
      box(m, ux, -0.12, 0.34, 0.36, 0.08, 0.08, { color: [1.0, 0.80, 0.14], emis: [1.0, 0.76, 0.10], emisStr: 1.8 * pulse });

      // 内部 19 根极细金针（2×10 缺右下角第 20 针！）
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 10; c++) {
          if (r === 1 && c === 9) continue;
          cyl(m, ux - 0.68 + c * 0.15, 0.12, -0.10 + r * 0.20, 0.018, 0.44, { color: [0.98, 0.80, 0.20], met: 0.96, rough: 0.14 });
        }
      }

      // 蓝色 USB 3.0 粗硬母插头（带前侧金色防呆凸键，垂直 0° 缓慢降落！）
      const uLift = 0.22 + (1 - insertP) * 0.95;
      box(m, ux, uLift + 0.34, 0, 1.54, 0.56, 0.52, { color: [0.06, 0.36, 0.92], met: 0.36, rough: 0.28, emis: [0.08, 0.56, 1.0], emisStr: 0.55 });
      // 前侧中央防呆凸块（必须严格对准下方豁口！）
      box(m, ux, uLift + 0.24, 0.28, 0.30, 0.34, 0.09, { color: [1.0, 0.82, 0.16], emis: [1.0, 0.76, 0.10], emisStr: 1.55 });
      // 顶部粗硬双股蓝色线缆
      cyl(m, ux - 0.24, uLift + 0.92, 0, 0.11, 0.66, { color: [0.14, 0.20, 0.30], rough: 0.45 });
      cyl(m, ux + 0.24, uLift + 0.92, 0, 0.11, 0.66, { color: [0.14, 0.20, 0.30], rough: 0.45 });
      if (insertP < 0.88) {
        // 垂直 0.0° 防弯针引导光柱
        cyl(m, ux, 0.16 + uLift * 0.5, 0.34, 0.018, uLift, { color: [1.0, 0.82, 0.16], emis: [1.0, 0.78, 0.10], emisStr: 2.1 });
      }

      // ---- 右侧：USB 3.2 Type-E (Key-A) 前置 Type-C 钢铁装甲小接口 ----
      const tx = 1.02;
      box(m, tx, 0.08, 0, 0.64, 0.48, 0.34, { color: [0.76, 0.82, 0.90], met: 0.95, rough: 0.16, tex: 2 });
      box(m, tx, 0.28, 0, 0.50, 0.12, 0.18, { color: [0.03, 0.04, 0.07], rough: 0.85 });
      const tLift = 0.24 + (1 - insertP) * 0.88;
      box(m, tx, tLift + 0.24, 0, 0.54, 0.42, 0.26, { color: [0.14, 0.19, 0.28], met: 0.62, rough: 0.28 });
      box(m, tx, tLift + 0.46, 0, 0.50, 0.05, 0.22, { color: [0.10, 0.95, 0.62], emis: [0.10, 0.95, 0.62], emisStr: 1.5 });
      cyl(m, tx, tLift + 0.78, 0, 0.08, 0.58, { color: [0.16, 0.20, 0.28], rough: 0.45 });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        usb3Pt: wp(ux, -0.46, 0.45),
        typecPt: wp(tx, -0.46, 0.45),
        keyPt: wp(ux, 0.10, 0.44)
      };
    }

    // 34. EP08 专属：5V 3针 ARGB（两连一空）vs 12V 4针 RGB（连续四针）防烧灯珠 3D 微距对比！
    function drawRgbHeaderWarn3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.5);

      // 左侧：5V 3-Pin ARGB（1, 2, [空], 4 —— 幻彩流光！）
      const lx = -1.08;
      box(m, lx, -0.18, 0, 1.82, 0.14, 1.42, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      box(m, lx, 0.00, 0, 1.48, 0.22, 0.46, { color: [0.85, 0.90, 0.96], met: 0.25, rough: 0.32 });
      // 幻彩灯效示范条
      box(m, lx, 0.02, -0.48, 1.48, 0.12, 0.14, { color: [0.2, 0.9, 1.0], emis: [0.2, 0.9, 1.0], emisStr: 2.0, tex: 5 });
      for (let i = 0; i < 4; i++) {
        const px = lx - 0.48 + i * 0.32;
        if (i === 2) {
          // 标志性「空第 3 针」翠绿防呆定位环！
          const gr = M4.mul(m, M4.compose(px, 0.16, 0, 0, 0, 0, 0.14 + 0.025 * pulse, 0.08, 0.14 + 0.025 * pulse));
          push(MESH.ring, gr, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 2.1, transparent: true, alpha: 0.92 });
          continue;
        }
        cyl(m, px, 0.34, 0, 0.044, 0.50, { color: [0.98, 0.80, 0.20], met: 0.96, rough: 0.14 });
      }

      // 右侧：12V 4-Pin RGB（连续 4 针无空隙 —— 红光 12V 高压警示！）
      const rx = 1.08;
      box(m, rx, -0.18, 0, 1.82, 0.14, 1.42, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      box(m, rx, 0.00, 0, 1.48, 0.22, 0.46, { color: [0.14, 0.12, 0.18], met: 0.35, rough: 0.36 });
      box(m, rx, 0.02, -0.48, 1.48, 0.12, 0.14, { color: [1.0, 0.18, 0.26], emis: [1.0, 0.14, 0.22], emisStr: 1.9 * pulse });
      for (let i = 0; i < 4; i++) {
        const px = rx - 0.48 + i * 0.32;
        cyl(m, px, 0.34, 0, 0.044, 0.50, { color: [0.98, 0.80, 0.20], met: 0.96, rough: 0.14 });
      }
      const wr = M4.mul(m, M4.compose(rx, 0.36, 0, Math.PI / 2, 0, 0, 0.86 + 0.06 * pulse, 0.08, 0.46));
      push(MESH.ring, wr, { color: [1.0, 0.16, 0.24], emis: [1.0, 0.14, 0.22], emisStr: 2.0 * pulse, transparent: true, alpha: 0.82 });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        argbPt: wp(lx, -0.52, 0.52),
        rgb12Pt: wp(rx, -0.52, 0.52)
      };
    }

    // 35. EP08 专属：机箱背舱视角「三通道极简魔术贴理线」3D 立体总成！
    function drawBackPanelTidyRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const strapP = opts.strapP ?? 1.0; // 0..1 魔术贴依次收紧高亮！
      const pulse = 0.72 + 0.28 * Math.sin(curTime * 4.8);
      const frameMat = { color: [0.14, 0.19, 0.28], met: 0.86, rough: 0.24, tex: 2 };

      // 机箱背面框架与钢制托盘背板（含 CPU 散热背板大镂空窗 + 底部开放电源仓！）
      box(m, 0, 1.90, 0, 3.85, 0.10, 0.72, frameMat);
      box(m, 0, -1.90, 0, 3.85, 0.12, 0.72, frameMat);
      box(m, -1.90, 0, 0, 0.10, 3.82, 0.72, frameMat);
      box(m,  1.90, 0, 0, 0.10, 3.82, 0.72, frameMat);
      // 主板背面钢板（深枪灰拉丝金属）
      box(m, 0, 0.34, -0.14, 3.74, 3.04, 0.06, { color: [0.08, 0.12, 0.19], met: 0.78, rough: 0.32, tex: 2 });
      // CPU 散热器背面大镂空方形检修窗（让你立刻认出这是机箱背面！）
      box(m, 0.32, 0.68, -0.10, 1.06, 1.06, 0.08, { color: [0.03, 0.05, 0.09], met: 0.4, rough: 0.5 });
      box(m, 0.32, 0.68, -0.08, 0.78, 0.78, 0.06, { color: [0.16, 0.22, 0.32], met: 0.88, rough: 0.22 });
      // 底部电源本体（右侧为电源，左侧是宽敞的余线收纳藏线舱！）
      drawPSU3D(M4.mul(m, M4.compose(0.95, -1.42, -0.02, 0, Math.PI, 0, 0.84, 0.84, 0.84)));
      // 3 个醒目过线橡胶孔
      box(m,  0.96, 1.56, -0.09, 0.38, 0.22, 0.08, { color: [0.03, 0.04, 0.06], emis: [1.0, 0.64, 0.10], emisStr: 1.1 });
      box(m, -1.00, 0.62, -0.09, 0.26, 0.58, 0.08, { color: [0.03, 0.04, 0.06], emis: [0.12, 0.84, 1.0], emisStr: 1.1 });
      box(m,  0.12, -0.82, -0.09, 0.44, 0.20, 0.08, { color: [0.03, 0.04, 0.06], emis: [0.68, 0.38, 1.0], emisStr: 1.1 });

      // 4 条整洁规整的三通道 3D 线束！
      push(MESH.tidyCpuLane, m, { color: [1.0, 0.66, 0.10], emis: [1.0, 0.62, 0.08], emisStr: 1.05 * pulse, rough: 0.36 });
      push(MESH.tidyMainLane, m, { color: [0.12, 0.86, 1.0], emis: [0.12, 0.84, 1.0], emisStr: 1.05 * pulse, rough: 0.36 });
      push(MESH.tidyFpLane, m, { color: [0.68, 0.38, 1.0], emis: [0.64, 0.34, 1.0], emisStr: 0.95 * pulse, rough: 0.36 });
      push(MESH.tidyGpuLane, m, { color: [0.10, 0.94, 0.62], emis: [0.10, 0.92, 0.60], emisStr: 0.95 * pulse, rough: 0.36 });

      // 6 条发光翡翠魔术贴扎带（Velcro Straps），可随时松开返工，绝不先死绑扎带！
      if (strapP > 0.05) {
        const straps = [
          [-0.86,  0.52, 0.16, 0.56, 0.10],
          [-0.86, -0.18, 0.16, 0.56, 0.10],
          [-0.82, -0.78, 0.16, 0.52, 0.10],
          [ 1.26,  0.88, 0.16, 0.28, 0.10],
          [ 1.26, -0.22, 0.16, 0.28, 0.10],
          [-0.25, -1.42, 0.16, 0.12, 0.42]
        ];
        for (let i = 0; i < straps.length; i++) {
          const sp = Math.max(0, Math.min(1, strapP * 6 - i));
          if (sp <= 0.01) continue;
          const [sx, sy, sz, sw, sh] = straps[i];
          box(m, sx, sy, sz, sw, sh, 0.12, {
            color: [0.10, 0.96, 0.62], emis: [0.10, 0.94, 0.60], emisStr: 1.75 * sp
          });
        }
      }

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        cpuLanePt: wp(1.26, 0.85, 0.22),
        mainLanePt: wp(-0.86, 0.18, 0.22),
        tuckPt: wp(-0.35, -1.42, 0.22)
      };
    }

    // 36. EP08 片尾 / EP09 预告：3D 点亮显示器 + 主板右上角 EZ Debug 四色自检灯特写！
    function drawDebugBootPreview3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const activeIdx = Math.floor(curTime * 1.6) % 4;
      drawMonitor3D(M4.mul(m, M4.compose(0.18, 0.22, -0.22, 0, -0.26, 0, 0.94, 0.94, 0.94)));
      // 前方悬浮一块高对比 EZ Debug 四色自检灯模块（CPU 红 / DRAM 琥珀 / VGA 白 / BOOT 翠绿！）
      const dbg = M4.mul(m, M4.compose(-0.78, -0.58, 0.56, 0.18, 0.22, 0));
      box(dbg, 0, 0, 0, 1.38, 0.34, 0.16, { color: [0.06, 0.09, 0.15], met: 0.72, rough: 0.26 });
      const leds = [
        [1.0, 0.20, 0.28],
        [1.0, 0.72, 0.12],
        [0.88, 0.94, 1.0],
        [0.10, 0.96, 0.62]
      ];
      for (let i = 0; i < 4; i++) {
        const lit = i === activeIdx;
        cyl(dbg, -0.45 + i * 0.30, 0, 0.10, 0.075, 0.08, {
          color: leds[i], emis: leds[i], emisStr: lit ? 2.6 : 0.45
        }, Math.PI / 2, 0, 0);
      }
    }

    // 37. EP09 专属：电源尾部可动「I / O」翘板总开关 + AC 电源线插入 3D 微距总成！
    function drawPsuSwitchMacro3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const switchOnP = opts.switchOnP ?? 0; // 0=O 断电状态, 1=拨向 I 接通总电源！
      const cordP = opts.cordP ?? 1.0;       // 0..1 AC 品字电源线插牢
      const isOn = switchOnP > 0.65;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.5);

      // 电源尾部厚重金属背壳（+Z 朝向观众）
      box(m, 0, 0, -0.48, 2.85, 1.56, 1.12, { color: [0.09, 0.12, 0.19], met: 0.86, rough: 0.24, tex: 2 });
      // 右侧六边形蜂窝散热排风口
      box(m, 0.56, 0, 0.09, 1.48, 1.16, 0.03, { color: [0.22, 0.28, 0.38], met: 0.84, rough: 0.30, tex: 7 });

      // 左下方 AC 三孔品字电源输入口 + 可插拔电源线插头
      const acX = -0.78, acY = -0.32;
      box(m, acX, acY, 0.12, 0.72, 0.48, 0.12, { color: [0.04, 0.06, 0.10], met: 0.38, rough: 0.44 });
      const cordGap = (1 - Math.max(0, Math.min(1, cordP))) * 0.65;
      box(m, acX, acY, 0.28 + cordGap, 0.62, 0.40, 0.44, { color: [0.11, 0.15, 0.22], met: 0.46, rough: 0.34 });
      box(m, acX, acY + 0.22, 0.28 + cordGap, 0.56, 0.04, 0.38, {
        color: isOn ? [0.10, 0.95, 0.62] : [0.50, 0.58, 0.68],
        emis: isOn ? [0.10, 0.94, 0.60] : [0, 0, 0], emisStr: isOn ? 1.4 : 0
      });
      push(MESH.acCordTail, M4.mul(m, M4.translate(acX, acY, 0.48 + cordGap)), {
        color: [0.14, 0.18, 0.26], emis: isOn ? [0.10, 0.92, 0.60] : [0, 0, 0], emisStr: isOn ? 0.55 : 0, rough: 0.45
      });

      // 左上方巨型可动「I / O」翘板总开关（绕 X 轴或 Y 轴真实翘起切换！）
      const swX = -0.78, swY = 0.34;
      // 开关黑色凹框
      box(m, swX, swY, 0.12, 0.66, 0.42, 0.14, { color: [0.03, 0.05, 0.08], met: 0.35, rough: 0.45 });
      // 可翘动按钮本体（switchOnP=0 压向左 O 侧；switchOnP=1 压向右 I 侧通电亮绿！）
      const tiltY = (switchOnP - 0.5) * 0.48;
      const swM = M4.mul(m, M4.compose(swX, swY, 0.22, 0, tiltY, 0));
      box(swM, 0, 0, 0, 0.54, 0.32, 0.16, {
        color: isOn ? [0.08, 0.88, 0.58] : [0.92, 0.16, 0.24],
        emis: isOn ? [0.08, 0.92, 0.60] : [1.0, 0.14, 0.22],
        emisStr: (isOn ? 1.55 : 1.25) * pulse, met: 0.30, rough: 0.26
      });
      // 左侧「O」断电圆环浮雕 & 右侧「I」通电竖杠浮雕！
      const oRing = M4.mul(swM, M4.compose(-0.14, 0, 0.095, Math.PI / 2, 0, 0, 0.095, 0.06, 0.095));
      push(MESH.ring, oRing, { color: [1, 1, 1], emis: [1, 1, 1], emisStr: isOn ? 0.5 : 1.6 });
      box(swM, 0.15, 0, 0.095, 0.036, 0.17, 0.03, { color: [1, 1, 1], emis: [1, 1, 1], emisStr: isOn ? 2.0 : 0.6 });

      // 开关外围状态提示光圈
      const sr = M4.mul(m, M4.compose(swX, swY, 0.24, Math.PI / 2, 0, 0, 0.52 + 0.06 * pulse, 0.08, 0.52 + 0.06 * pulse));
      push(MESH.ring, sr, {
        color: isOn ? [0.10, 0.96, 0.62] : [1.0, 0.18, 0.26],
        emis: isOn ? [0.10, 0.96, 0.62] : [1.0, 0.16, 0.24],
        emisStr: 2.0 * pulse, transparent: true, alpha: 0.88
      });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        switchPt: wp(swX, swY + 0.34, 0.25),
        acPt: wp(acX, acY - 0.34, 0.32)
      };
    }

    // 38. EP09 专属：机箱背面视角「显示器线必插独立显卡口（✗ 勿插主板口）」3D 立体对比！
    function drawRearIoDisplayRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const plugP = opts.plugP ?? 1.0; // 0..1 DP 线滑入下方独立显卡显示输出口
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.0);

      // 中塔机箱背面钢板（宽 2.25 X，高 3.95 Y，厚 0.72 Z；+Z 朝向观众！）
      box(m, 0, 0, -0.32, 2.28, 3.95, 0.64, { color: [0.10, 0.14, 0.21], met: 0.84, rough: 0.26, tex: 2 });
      // 右上角 120mm 后排风网孔
      box(m, 0.42, 1.08, 0.01, 1.06, 1.06, 0.03, { color: [0.18, 0.24, 0.34], met: 0.82, rough: 0.32, tex: 7 });

      // ① 上方竖排：主板后置 I/O 面板（带 USB / 网口 / 核显 HDMI —— 贴上警示红框 ✗ 勿插！）
      const mbX = -0.58, mbY = 0.86;
      box(m, mbX, mbY, 0.03, 0.62, 1.62, 0.06, { color: [0.14, 0.18, 0.26], met: 0.88, rough: 0.22, tex: 2 });
      // 主板核显 HDMI 口（红警闪烁禁止插入！）
      box(m, mbX, mbY + 0.42, 0.075, 0.28, 0.12, 0.05, { color: [0.03, 0.04, 0.07], emis: [1.0, 0.18, 0.26], emisStr: 1.6 * pulse });
      // 几个 USB 与音频装饰小孔
      for (let i = 0; i < 4; i++) {
        box(m, mbX, mbY + 0.12 - i * 0.24, 0.07, 0.26, 0.11, 0.04, { color: [0.04, 0.18, 0.38], met: 0.6, rough: 0.35 });
      }
      // 主板核显口大红叉警示光环！
      const badR = M4.mul(m, M4.compose(mbX, mbY + 0.42, 0.14, Math.PI / 2, 0, 0, 0.34 + 0.04 * pulse, 0.06, 0.34 + 0.04 * pulse));
      push(MESH.ring, badR, { color: [1.0, 0.16, 0.24], emis: [1.0, 0.14, 0.22], emisStr: 2.2 * pulse, transparent: true, alpha: 0.90 });

      // ② 中下方横排：独立显卡不锈钢后置输出面板（3×DP + 1×HDMI 翡翠高亮 ✓ 必插此处！）
      const gpuY = -0.42;
      box(m, -0.08, gpuY, 0.04, 1.56, 0.42, 0.07, { color: [0.68, 0.75, 0.84], met: 0.94, rough: 0.16, tex: 2 });
      for (let i = 0; i < 4; i++) {
        const px = -0.58 + i * 0.34;
        box(m, px, gpuY, 0.085, 0.24, 0.12, 0.04, {
          color: [0.03, 0.05, 0.08], emis: [0.10, 0.96, 0.62], emisStr: (i === 1 ? 2.0 : 0.95) * pulse
        });
      }
      // 显卡口安全翡翠光环 + DP 视频线插头动态插入！
      const dpX = -0.24;
      const okR = M4.mul(m, M4.compose(dpX, gpuY, 0.14, Math.PI / 2, 0, 0, 0.34 + 0.04 * pulse, 0.06, 0.34 + 0.04 * pulse));
      push(MESH.ring, okR, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 2.0, transparent: true, alpha: 0.88 });

      const dpDist = (1 - Math.max(0, Math.min(1, plugP))) * 0.72;
      box(m, dpX, gpuY, 0.26 + dpDist, 0.28, 0.18, 0.38, { color: [0.12, 0.16, 0.24], met: 0.55, rough: 0.30 });
      box(m, dpX, gpuY + 0.10, 0.26 + dpDist, 0.24, 0.04, 0.32, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 1.8 });
      push(MESH.dpCableGpu, M4.mul(m, M4.translate(dpX, gpuY, 0.44 + dpDist)), {
        color: [0.12, 0.94, 0.66], emis: [0.10, 0.92, 0.62], emisStr: 1.15, rough: 0.36
      });

      // ③ 底部电源尾部装饰框
      box(m, 0, -1.46, 0.03, 1.68, 0.76, 0.05, { color: [0.07, 0.10, 0.16], met: 0.75, rough: 0.30, tex: 7 });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        moboIoPt: wp(mbX + 0.12, mbY + 0.48, 0.18),
        gpuIoPt: wp(dpX + 0.20, gpuY - 0.30, 0.22)
      };
    }

    // 39. EP09 专属：DDR5 新平台首次通电「内存自检训练」3D 动态信号演示（CPU <-> A2/B2 双通道训练光波！）
    function drawDdr5TrainRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const trainP = opts.trainP ?? 0.5; // 0..0.9=琥珀训练中, >0.9=绿灯通过 POST！
      const done = trainP > 0.90;
      const pulse = 0.55 + 0.45 * Math.sin(curTime * 7.2);

      // 主板局部 CPU + 4 槽内存区域
      box(m, 0, -0.06, 0, 2.95, 0.12, 2.35, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 左侧 CPU 处理器（镀镍金属顶盖 + 训练脉动光圈）
      drawCPU3D(M4.mul(m, M4.compose(-0.72, 0.08, 0, 0, 0, 0, 1.25, 1.25, 1.25)), { glow: done ? 1.2 : 0.8 * pulse });

      // 右侧 4 条 DDR5 槽 + A2/B2 双条马甲内存
      for (let i = 0; i < 4; i++) {
        const sx = 0.18 + i * 0.28;
        box(m, sx, 0.09, 0, 0.11, 0.18, 1.62, { color: [0.10, 0.14, 0.21], met: 0.45, rough: 0.32 });
        if (i === 1 || i === 3) {
          drawRAM3D(M4.mul(m, M4.compose(sx, 0.16, 0, 0, 0, 0, 1.24, 1.24, 1.24)));
        }
      }

      // 中央 CPU ↔ DDR5 双向高速自检数据光柱（训练期琥珀脉冲，完成后变翠绿常亮！）
      const waveCol = done ? [0.10, 0.96, 0.62] : [1.0, 0.68, 0.10];
      for (let k = -2; k <= 2; k++) {
        const wave = 0.45 + 0.55 * Math.sin(curTime * 9.0 + k * 0.9);
        box(m, -0.05, 0.12, k * 0.24, 0.72, 0.032, 0.045, {
          color: waveCol, emis: waveCol, emisStr: done ? 1.5 : 1.9 * wave
        });
      }

      // 主板边缘 DRAM 指示灯粒（训练期琥珀常亮，通过瞬间转翡翠绿！）
      box(m, 1.24, 0.10, -0.78, 0.22, 0.16, 0.42, { color: [0.06, 0.09, 0.14], met: 0.6, rough: 0.3 });
      cyl(m, 1.24, 0.22, -0.78, 0.075, 0.08, {
        color: waveCol, emis: waveCol, emisStr: (done ? 2.2 : 2.4 * pulse)
      });

      const wp = (x, y, z) => M4.transformPoint(m, [x, y, z]);
      return {
        ledPt: wp(1.24, 0.36, -0.78),
        busPt: wp(-0.05, 0.30, 0.85)
      };
    }

    // 40. EP09 专属：主板右上角 EZ Debug 四色自检灯 3D 特写排障板（CPU 红 / DRAM 黄 / VGA 白 / BOOT 绿！）
    function drawDebugBoardRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const activeLed = opts.activeLed ?? 0; // 0=CPU, 1=DRAM, 2=VGA, 3=BOOT
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.8);

      // 主板右上角局部 PCB（含 24-Pin 供电座与 4 颗高亮度 SMD 自检灯阵列！）
      box(m, 0, -0.14, 0, 3.15, 0.14, 2.05, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 旁边 24-Pin 主供电座作空间锚点（帮助观众一眼定位主板右上角！）
      box(m, 1.18, 0.10, 0.15, 0.32, 0.34, 1.38, { color: [0.10, 0.14, 0.22], met: 0.55, rough: 0.32 });
      box(m, 1.18, 0.28, 0.15, 0.26, 0.04, 1.30, { color: [0.14, 0.84, 1.0], emis: [0.14, 0.84, 1.0], emisStr: 0.85 });

      // EZ Debug LED 精密模块底座
      box(m, -0.28, 0.04, 0, 2.15, 0.22, 0.88, { color: [0.07, 0.10, 0.17], met: 0.74, rough: 0.24, tex: 2 });

      const specs = [
        { x: -1.04, col: [1.0, 0.18, 0.26] }, // 0: CPU 红
        { x: -0.54, col: [1.0, 0.72, 0.10] }, // 1: DRAM 琥珀黄
        { x: -0.04, col: [0.88, 0.95, 1.0] }, // 2: VGA 冰白
        { x:  0.46, col: [0.10, 0.96, 0.62] } // 3: BOOT 翡翠绿
      ];
      const ledPts = [];
      for (let i = 0; i < 4; i++) {
        const sp = specs[i];
        const isLit = i === activeLed;
        // 金属焊盘外框
        box(m, sp.x, 0.17, 0, 0.34, 0.05, 0.42, { color: [0.22, 0.28, 0.38], met: 0.86, rough: 0.22 });
        // 发光 LED 透镜穹顶
        cyl(m, sp.x, 0.26, 0, isLit ? 0.12 : 0.095, 0.14, {
          color: isLit ? sp.col : [0.16, 0.20, 0.28],
          emis: sp.col,
          emisStr: isLit ? 2.6 * pulse : 0.22
        });
        if (isLit) {
          // 当前点亮灯珠的 3D 雷达扩散光环 + 垂直光柱！
          const lr = M4.mul(m, M4.compose(sp.x, 0.26, 0, 0, 0, 0, 0.28 + 0.06 * pulse, 0.08, 0.28 + 0.06 * pulse));
          push(MESH.ring, lr, { color: sp.col, emis: sp.col, emisStr: 2.3 * pulse, transparent: true, alpha: 0.90 });
          cyl(m, sp.x, 0.68, 0, 0.025, 0.72, { color: sp.col, emis: sp.col, emisStr: 2.0, transparent: true, alpha: 0.72 });
        }
        ledPts.push(M4.transformPoint(m, [sp.x, 0.32, 0.56]));
      }

      return { ledPts };
    }

    // 41. EP09 片尾 / EP10 大结局预告：3D BIOS 亮屏显示器 + 金属 Win11 系统安装 U 盘！
    function drawBiosUsbPreview3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      drawMonitor3D(M4.mul(m, M4.compose(0.18, 0.18, -0.18, 0, -0.24, 0, 0.94, 0.94, 0.94)));
      // 前方悬浮一根阳极钛灰 + 发光电青尾环的 3D Win11 启动安装 U 盘！
      const usbM = M4.mul(m, M4.compose(-0.88, -0.44 + Math.sin(curTime * 2.0) * 0.06, 0.68, 0.22, 0.42 + curTime * 0.35, -0.15));
      // 金属拉丝机身
      box(usbM, 0, 0, 0, 0.92, 0.22, 0.38, { color: [0.22, 0.28, 0.38], met: 0.92, rough: 0.18, tex: 2 });
      // USB-A 不锈钢接口头 + 蓝色舌片
      box(usbM, 0.62, 0, 0, 0.36, 0.14, 0.30, { color: [0.80, 0.85, 0.92], met: 0.96, rough: 0.14 });
      box(usbM, 0.68, 0.03, 0, 0.24, 0.04, 0.22, { color: [0.08, 0.52, 1.0], emis: [0.10, 0.64, 1.0], emisStr: 1.4 });
      // 尾部发光科技蓝 LED 灯带
      box(usbM, -0.46, 0, 0, 0.06, 0.18, 0.32, { color: [0.12, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 2.1 });
    }

    // 42. EP10 专属：BIOS 必改 ① —— DDR5 XMP / EXPO 一键满血超频（4800 → 6000 MT/s 3D 频率跃升台！）
    function drawXmpBoostRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const boostP = opts.boostP ?? 1.0; // 0=默频4800(琥珀), 1=开启XMP/EXPO 6000+(翡翠电青满血!)
      const boosted = boostP > 0.72;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * (boosted ? 7.5 : 3.2));

      // 主板局部内存区 PCB 底座
      box(m, 0, -0.10, 0, 2.75, 0.12, 2.35, { color: [0.022, 0.034, 0.058], met: 0.28, rough: 0.30, tex: 1 });
      // 4 条 DDR5 槽 + A2/B2 双条满血 RGB 内存
      for (let i = 0; i < 4; i++) {
        const sx = -0.62 + i * 0.42;
        box(m, sx, 0.06, 0, 0.14, 0.18, 1.88, { color: [0.10, 0.14, 0.22], met: 0.48, rough: 0.30 });
        if (i === 1 || i === 3) {
          drawRAM3D(M4.mul(m, M4.compose(sx, 0.16, 0, 0, 0, 0, 1.42, 1.42, 1.42)));
        }
      }

      // 两侧 3D 频率能量柱（随 boostP 从 52% 升至 100% 满血光柱！）
      const barH = 0.55 + boostP * 0.85;
      const barCol = boosted ? [0.10, 0.96, 0.68] : [1.0, 0.68, 0.12];
      for (const bx of [-1.08, 1.08]) {
        box(m, bx, 0.68, -0.58, 0.16, 1.48, 0.16, { color: [0.08, 0.12, 0.20], met: 0.5, rough: 0.35, transparent: true, alpha: 0.45 });
        box(m, bx, barH * 0.5, -0.58, 0.12, barH, 0.12, { color: barCol, emis: barCol, emisStr: 1.75 * pulse });
      }
      // 底部满血环形光晕
      const br = M4.mul(m, M4.compose(0.0, 0.02, 0.0, 0, 0, 0, 1.28 + 0.06 * pulse, 0.08, 1.28 + 0.06 * pulse));
      push(MESH.ring, br, { color: barCol, emis: barCol, emisStr: boosted ? 2.0 : 0.9, transparent: true, alpha: 0.72 });
    }

    // 43. EP10 专属：BIOS 必改 ②③ —— Resizable BAR 显存直通高速总线 + PWM 温控旋转风扇！
    function drawRebarFanRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const rebarOn = opts.rebarOn ?? true;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 6.5);

      // 上半区：CPU → 显卡全显存直通高速 3D 隧道（Resizable BAR！）
      drawCPU3D(M4.mul(m, M4.compose(-1.18, 0.55, 0, 0.32, 0.22, 0, 1.05, 1.05, 1.05)), { glow: 1.1 });
      drawGPU3D(M4.mul(m, M4.compose(0.75, 0.55, 0, Math.PI / 2 - 0.38, -0.25, 0, 0.66, 0.66, 0.66)), { fansOnBoth: true, spin: 6.2 });

      // 4 条并行高速直通显存通道光束（开启 ReBAR 后宽幅绿青满速贯通！）
      const busCol = rebarOn ? [0.10, 0.96, 0.62] : [1.0, 0.55, 0.12];
      for (let i = 0; i < 4; i++) {
        const py = 0.34 + i * 0.14;
        const wv = 0.5 + 0.5 * Math.sin(curTime * 10.0 - i * 1.1);
        box(m, -0.35, py, 0.05, 0.96, 0.042, 0.042, {
          color: busCol, emis: busCol, emisStr: (rebarOn ? 1.85 : 0.75) * (0.55 + 0.45 * wv)
        });
      }

      // 左下方：高精 3D PWM 温控机箱风扇（镂空四边框，让旋转 9 叶扇叶与发光青色光环 100% 清晰可见！）
      const fanM = M4.mul(m, M4.compose(-1.26, -0.62, 0.20, Math.PI / 2 - 0.16, 0.14, 0));
      const fMat = { color: [0.12, 0.16, 0.24], met: 0.78, rough: 0.24 };
      box(fanM, 0, 0, -0.49, 1.04, 0.22, 0.08, fMat);
      box(fanM, 0, 0,  0.49, 1.04, 0.22, 0.08, fMat);
      box(fanM, -0.49, 0, 0, 0.08, 0.22, 0.92, fMat);
      box(fanM,  0.49, 0, 0, 0.08, 0.22, 0.92, fMat);
      push(MESH.ring, M4.mul(fanM, M4.scale(0.45, 0.34, 0.45)), {
        color: [0.14, 0.86, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.65 * pulse
      });
      push(MESH.fanRotor, M4.mul(fanM, M4.compose(0, 0.02, 0, 0, curTime * 5.8, 0, 0.42, 0.32, 0.42)), {
        color: [0.28, 0.36, 0.48], met: 0.84, rough: 0.22
      });
      cyl(fanM, 0, 0.03, 0, 0.12, 0.08, { color: [0.14, 0.88, 1.0], emis: [0.12, 0.88, 1.0], emisStr: 1.4 });
    }

    // 44. EP10 专属：微软官方原版 Win11 启动 U 盘插入主板背部 USB 3.0 口 3D 动画！
    function drawUsbBootInstallRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const plugP = opts.plugP ?? 0.8; // 0=对准 USB 3.0 蓝口, 1=插紧启动安装！
      const locked = plugP > 0.90;
      const pulse = 0.65 + 0.35 * Math.sin(curTime * 5.5);

      // 左侧：主板后置金属 I/O 面板与蓝色 USB 3.0 插孔
      box(m, -1.05, 0, 0, 0.72, 1.95, 1.24, { color: [0.11, 0.15, 0.23], met: 0.88, rough: 0.22, tex: 2 });
      // 3 个蓝色高速 USB 3.0 接口（最中间这个高亮引导插入！）
      for (let i = -1; i <= 1; i++) {
        const isMid = i === 0;
        box(m, -0.66, i * 0.46, 0, 0.10, 0.24, 0.56, {
          color: [0.04, 0.08, 0.16],
          emis: isMid ? [0.10, 0.72, 1.0] : [0.04, 0.25, 0.55],
          emisStr: isMid ? 1.55 * pulse : 0.4
        });
        box(m, -0.64, i * 0.46 + 0.04, 0, 0.08, 0.06, 0.44, { color: [0.08, 0.52, 1.0], emis: [0.10, 0.62, 1.0], emisStr: 1.2 });
      }

      // 右侧滑入的阳极金属 Win11 原版启动 U 盘！
      const dist = (1 - Math.max(0, Math.min(1, plugP))) * 1.15;
      const ux = 0.18 + dist;
      // USB-A 不锈钢插头
      box(m, ux - 0.66, 0, 0, 0.44, 0.18, 0.44, { color: [0.82, 0.87, 0.94], met: 0.96, rough: 0.14 });
      // 金属机身
      box(m, ux, 0, 0, 1.12, 0.28, 0.54, { color: [0.16, 0.22, 0.32], met: 0.92, rough: 0.18, tex: 2 });
      // Windows 11 标志性四格电青窗徽标浮雕！
      const wCol = locked ? [0.10, 0.96, 0.62] : [0.14, 0.84, 1.0];
      for (const dx of [-0.11, 0.11]) {
        for (const dz of [-0.11, 0.11]) {
          box(m, ux + dx, 0.15, dz, 0.18, 0.025, 0.18, { color: wCol, emis: wCol, emisStr: 1.85 });
        }
      }
      // U 盘尾部状态呼吸灯
      box(m, ux + 0.58, 0, 0, 0.08, 0.22, 0.44, { color: wCol, emis: wCol, emisStr: 2.1 * pulse });
      if (locked) {
        const sr = M4.mul(m, M4.compose(-0.62, 0, 0, 0, 0, Math.PI / 2, 0.44 + 0.05 * pulse, 0.08, 0.44 + 0.05 * pulse));
        push(MESH.ring, sr, { color: [0.10, 0.96, 0.62], emis: [0.10, 0.96, 0.62], emisStr: 2.0, transparent: true, alpha: 0.88 });
      }
    }

    // 45. EP10 专属：进桌面后「四层黄金驱动与高刷栈」3D 发光层叠架构！
    function drawDriverStackRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      const stageP = opts.stageP ?? 4; // 1..4 依次点亮四层！
      const pulse = 0.70 + 0.30 * Math.sin(curTime * 5.2);

      const layers = [
        { y: -0.96, col: [1.0, 0.68, 0.12] }, // ① 芯片组 + 网卡驱动
        { y: -0.32, col: [0.10, 0.95, 0.62] }, // ② 官网独显驱动
        { y:  0.32, col: [0.14, 0.84, 1.0] }, // ③ Windows Update 补全
        { y:  0.96, col: [0.68, 0.38, 1.0] }  // ④ 显示器切满高刷新率！
      ];
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const ly = layers[i];
        const active = stageP >= i + 0.5;
        const floatY = ly.y + Math.sin(curTime * 2.0 + i * 0.9) * 0.03;
        // 3D 玻璃金属芯片层板
        box(m, 0, floatY, 0, 2.35, 0.22, 1.48, {
          color: active ? [0.10, 0.15, 0.24] : [0.06, 0.08, 0.14],
          met: 0.86, rough: 0.22, tex: 2
        });
        // 环绕发光霓虹边带
        box(m, 0, floatY + 0.12, 0.72, 2.28, 0.045, 0.06, {
          color: ly.col, emis: ly.col, emisStr: active ? 2.0 * pulse : 0.25
        });
        box(m, 0, floatY + 0.12, -0.72, 2.28, 0.045, 0.06, {
          color: ly.col, emis: ly.col, emisStr: active ? 1.4 * pulse : 0.20
        });
        // 顶部中央微型芯片装饰核
        box(m, -0.78, floatY + 0.14, 0, 0.38, 0.06, 0.38, {
          color: ly.col, emis: ly.col, emisStr: active ? 1.5 : 0.18, met: 0.9, rough: 0.18
        });
        pts.push(M4.transformPoint(m, [0.15, floatY + 0.04, 0.78]));
      }
      return { layerPts: pts };
    }

    // 46. EP10 终章大圆满合影：完整 3D 风道神机 + 亮屏 3D 显示器！
    function drawGrandFinaleRig3D(root, opts = {}) {
      const s = opts.scale ?? 1.0;
      const m = s !== 1 ? M4.mul(root, M4.scale(s, s, s)) : root;
      drawCase3D(M4.mul(m, M4.compose(0.95, 0.08, -0.15, 0.04, -0.36 + Math.sin(curTime * 0.42) * 0.10, 0, 0.64, 0.64, 0.64)), { showAirflow: true });
      drawMonitor3D(M4.mul(m, M4.compose(-0.98, -0.35, 0.38, 0.02, 0.24, 0, 0.86, 0.86, 0.86)));
    }

    /* ---------- 5. 渲染执行引擎（支持黑镜地板实时倒影 Pass！） ---------- */
    function beginFrame(opts = {}) {
      drawQueue = [];
      curTime = opts.t || 0;
      curFloorY = opts.floorY ?? -2.25;
      curAccent = opts.accent || [0.22, 0.74, 0.97];
      camPos = opts.eye || [0, 2.8, 7.6];
      const target = opts.target || [0, 0, 0];
      const fov = (opts.fov ?? 36) * Math.PI / 180;
      const proj = M4.perspective(fov, canvas.width / canvas.height, 0.15, 80);
      const view = M4.lookAt(camPos, target, opts.up || [0, 1, 0]);
      viewProj = M4.mul(proj, view);
    }

    function project3D(worldPt) {
      const x = worldPt[0], y = worldPt[1], z = worldPt[2];
      const cx = viewProj[0] * x + viewProj[4] * y + viewProj[8] * z + viewProj[12];
      const cy = viewProj[1] * x + viewProj[5] * y + viewProj[9] * z + viewProj[13];
      const cz = viewProj[2] * x + viewProj[6] * y + viewProj[10] * z + viewProj[14];
      const cw = viewProj[3] * x + viewProj[7] * y + viewProj[11] * z + viewProj[15];
      if (cw <= 0.001) return { x: -9999, y: -9999, visible: false };
      return {
        x: (cx / cw * 0.5 + 0.5) * canvas.width,
        y: (0.5 - cy / cw * 0.5) * canvas.height,
        depth: cz / cw,
        visible: true
      };
    }

    function renderPass(items, mirrorMatrix, isMirrorPass) {
      gl.uniform1i(U.uMirrorPass, isMirrorPass ? 1 : 0);
      for (const it of items) {
        if (isMirrorPass && it.noReflect) continue;
        const m = mirrorMatrix ? M4.mul(mirrorMatrix, it.model) : it.model;
        gl.uniformMatrix4fv(U.uModel, false, m);
        gl.uniformMatrix3fv(U.uNormalMat, false, M4.normalMat3(m));
        gl.uniform3fv(U.uBaseColor, it.color);
        gl.uniform1f(U.uMetallic, it.met);
        gl.uniform1f(U.uRoughness, it.rough);
        gl.uniform3fv(U.uEmissive, it.emis);
        gl.uniform1f(U.uEmissiveStr, it.emisStr);
        gl.uniform1f(U.uAlpha, it.alpha);
        gl.uniform1i(U.uTexMode, it.tex);

        if (it.additive) {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        } else {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        }

        gl.bindVertexArray(it.mesh.vao);
        gl.drawElements(gl.TRIANGLES, it.mesh.count, gl.UNSIGNED_INT, 0);
      }
    }

    function endFrame(opts = {}) {
      const showFloor = opts.showFloor ?? true;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.018, 0.027, 0.048, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);

      gl.uniformMatrix4fv(U.uViewProj, false, viewProj);
      gl.uniform3fv(U.uCamPos, camPos);
      gl.uniform1f(U.uTime, curTime);
      gl.uniform1f(U.uFloorY, curFloorY);
      gl.uniform3fv(U.uAccentColor, curAccent);

      const opaques = drawQueue.filter(i => !i.transparent);
      const transps = drawQueue.filter(i => i.transparent);

      // 1) 黑镜摄影棚地板 + 精密发光蓝图网格
      if (showFloor) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false); // 让倒影自然叠绘在黑镜表面
        gl.disable(gl.BLEND);
        const floorM = M4.compose(0, curFloorY, 0, 0, 0, 0, 48, 0.01, 48);
        renderPass([{
          mesh: MESH.box, model: floorM, color: [0.02, 0.03, 0.05],
          met: 0.9, rough: 0.15, emis: [0, 0, 0], emisStr: 0, alpha: 1, tex: 6, noReflect: true
        }], null, false);

        // 2) 实时黑镜平面倒影 Pass（垂直镜像于 y = curFloorY）
        const mirrorM = M4.mul(M4.translate(0, curFloorY * 2, 0), M4.scale(1, -1, 1));
        gl.enable(gl.BLEND);
        gl.depthMask(true);
        renderPass(opaques, mirrorM, true);
        gl.clear(gl.DEPTH_BUFFER_BIT); // 清空深度缓冲，保证主体 100% 位于地板上方
      }

      // 3) 正常不透明 3D 硬件实体 Pass
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      renderPass(opaques, null, false);

      // 4) 半透明 3D 钢化玻璃 / 3D 立体流光风道 / 可撕保护膜 Pass
      if (transps.length > 0) {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        renderPass(transps, null, false);
        gl.depthMask(true);
      }
      gl.bindVertexArray(null);
    }

    return {
      M4,
      MESH,
      push,
      box,
      cyl,
      beginFrame,
      endFrame,
      project3D,
      drawMotherboard3D,
      drawCPU3D,
      drawRAM3D,
      drawM2SSD3D,
      drawGPU3D,
      drawCooler3D,
      drawPSU3D,
      drawCase3D,
      drawScrewdriver3D,
      drawConnectorPlug3D,
      drawMonitor3D,
      drawSocketMechanism3D,
      drawDimmBank3D,
      drawM2Bay3D,
      drawThermalSyringe3D,
      drawCoolerMount3D,
      drawAioRig3D,
      drawScrewCompare3D,
      drawCaseTray3D,
      drawDressedMobo: gl3dDrawDressedMobo,
      drawModularPsuRig3D,
      drawCrossBrandWarn3D,
      drawModularPlugDuo3D,
      drawPsuShroudMount3D,
      drawCaseCableRoute3D,
      drawPciePrepRig3D,
      drawGpuInsertRig3D,
      draw12v2x6MacroRig3D,
      drawGpuSagBraceRig3D,
      drawDualPcieCableRig3D,
      drawFrontPanelPreview3D,
      drawFpanelMacro3D,
      drawAudioUsb2Duo3D,
      drawUsb3TypeCRig3D,
      drawRgbHeaderWarn3D,
      drawBackPanelTidyRig3D,
      drawDebugBootPreview3D,
      drawPsuSwitchMacro3D,
      drawRearIoDisplayRig3D,
      drawDdr5TrainRig3D,
      drawDebugBoardRig3D,
      drawBiosUsbPreview3D,
      drawXmpBoostRig3D,
      drawRebarFanRig3D,
      drawUsbBootInstallRig3D,
      drawDriverStackRig3D,
      drawGrandFinaleRig3D
    };
  };
})();
