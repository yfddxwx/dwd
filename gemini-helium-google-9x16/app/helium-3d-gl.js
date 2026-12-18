/* =========================================================================
   helium-3d-gl.js —— Google DeepMind Gemini Helium · 原生 1080×1920 (9:16) WebGL2 3D PBR 引擎
   - 精确 9:16 等比例投影（零拉伸变形）
   - Act 2 & Act 7: 3D 氦晶蓝宝石 Gemini 星芒 + 氦元素 1s² 双电子轨道 + 浮力气泡 + 镜面舞台倒影
   - Act 4: 3D 五档思维推杆（MINIMAL → LOW → MEDIUM → HIGH → XHIGH）→ 3D 五环谷歌色谱陀螺仪
   - Act 6: 纯白谷歌无影棚 3 座竖向液态玻璃基准塔（AA v5.1 55 / Zapier 52% / Coding 2×）
   ========================================================================= */
window.createHelium3DGL = function (canvas) {
  'use strict';

  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  if (!gl) throw new Error('WebGL2 unavailable');

  const VS = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;

  in vec2 vUv;
  out vec4 fragColor;

  uniform float uTime;

  const float PI = 3.14159265359;
  const float BEAT = 60.0 / 132.0; // 0.454545s (132 BPM)
  const float ASPECT = 1080.0 / 1920.0; // 0.5625

  mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  float springVal(float t, float w, float z) {
    if (t <= 0.0) return 0.0;
    float wd = w * sqrt(max(0.001, 1.0 - z * z));
    return 1.0 - exp(-z * w * t) * (cos(wd * t) + (z * w / wd) * sin(wd * t));
  }
  float outExpo(float x) { x = clamp(x, 0.0, 1.0); return x >= 1.0 ? 1.0 : (x <= 0.0 ? 0.0 : 1.0 - pow(2.0, -10.0 * x)); }
  float inOutCubic(float x) { x = clamp(x, 0.0, 1.0); return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }

  /* 精确解析 Google Gemini 四角星芒 2D SDF（四段精确 1/4 圆弧，零锯齿） */
  float sdGemini2D(vec2 p, float S) {
    vec2 q = sqrt(p * p + vec2(0.0014 * S * S));
    if (q.x < S && q.y < S) {
      return S - length(q - vec2(S));
    }
    return min(length(q - vec2(S, 0.0)), length(q - vec2(0.0, S)));
  }

  /* 3D 氦晶双凸宝石星芒（边缘圆润倒角 + 饱满立体折射面） */
  float sdHeliumSparkle3D(vec3 p, float scale) {
    float S = scale * 0.98;
    float tipR = 0.022 * S;
    float d2 = sdGemini2D(p.xy, S - tipR) - tipR;
    float rx = 0.41421356 * (S - tipR) + tipR;
    float rz = 0.30 * S;
    float k = rx / rz;
    return (length(vec2(max(d2 + rx, 0.0), p.z * k)) - rx) / k;
  }

  float smax(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(a, b, h) + k * h * (1.0 - h);
  }

  float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
  }

  float sdArcTorus(vec3 p, float r, float thick, float progress) {
    float ang = atan(p.x, p.y);
    if (ang < 0.0) ang += 2.0 * PI;
    float maxA = max(0.02, clamp(progress, 0.0, 1.0) * 2.0 * PI);
    if (ang <= maxA) {
      vec2 q = vec2(length(p.xy) - r, p.z);
      return length(q) - thick;
    }
    vec3 pStart = vec3(0.0, r, 0.0);
    vec3 pEnd = vec3(sin(maxA) * r, cos(maxA) * r, 0.0);
    return min(length(p - pStart), length(p - pEnd)) - thick;
  }

  float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }

  /* Google DeepMind Helium 专属摄影棚环境反射（纯净白柔光箱 + 谷歌四色光学灯板） */
  vec3 heliumDarkEnv(vec3 rd, float t) {
    vec3 col = vec3(0.015, 0.025, 0.048);
    // 顶部纯净白银软箱条
    float topBox = smoothstep(0.38, 0.72, rd.y) * smoothstep(0.68, 0.14, abs(rd.x));
    col += vec3(1.18, 1.24, 1.32) * topBox * 1.55;
    // 右侧 Google 蓝-氦青主光板 (#4285F4 -> #24C1E0)
    vec3 rDir = normalize(vec3(cos(t * 0.8), 0.24, sin(t * 0.8)));
    col += vec3(0.14, 0.66, 1.42) * pow(max(0.0, dot(rd, rDir)), 4.6) * 1.65;
    // 左侧 Google 翠绿-暖金补光板 (#34A853 / #FBBC04)
    vec3 lDir = normalize(vec3(-cos(t * 0.65), -0.06, -sin(t * 0.65)));
    col += vec3(0.32, 0.84, 0.62) * pow(max(0.0, dot(rd, lDir)), 4.8) * 0.95;
    // 背面珊瑚红高光边缘 (#EA4335)
    vec3 bDir = normalize(vec3(sin(t * 0.55), -0.22, -cos(t * 0.55)));
    col += vec3(1.05, 0.34, 0.42) * pow(max(0.0, dot(rd, bDir)), 5.5) * 0.90;
    // 地平线氦青微光带
    col += vec3(0.14, 0.36, 0.58) * exp(-abs(rd.y) * 9.0);
    return col;
  }

  vec3 whiteGoogleStudioEnv(vec3 rd) {
    vec3 col = mix(vec3(0.89, 0.92, 0.96), vec3(0.99, 0.995, 1.0), smoothstep(-0.2, 0.7, rd.y));
    float topStrip = smoothstep(0.50, 0.85, rd.y) * smoothstep(0.55, 0.10, abs(rd.x));
    col += vec3(0.52) * topStrip;
    // 微弱谷歌蓝青边缘环境反光
    col += vec3(0.06, 0.16, 0.32) * smoothstep(0.2, 0.85, rd.x) * 0.35;
    col -= vec3(0.14, 0.12, 0.09) * exp(-abs(rd.y + 0.04) * 14.0);
    return col;
  }

  /* 9:16 竖屏圆角谷歌四色流光边（#4285F4 -> #24C1E0 -> #34A853 -> #FBBC04 -> #EA4335） */
  vec3 gpuGoogleEdgeGlow(vec2 uv, float t, float strength) {
    if (strength <= 0.005) return vec3(0.0);
    // 归一化到等比例边界框
    vec2 p = abs(uv - 0.5) * vec2(1.0, 1.0 / ASPECT);
    vec2 halfBox = vec2(0.5, 0.5 / ASPECT);
    vec2 q = p - (halfBox - vec2(0.085));
    float rd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.085;
    float edge = smoothstep(-0.10, 0.004, rd);
    float crisp = smoothstep(-0.020, 0.002, rd);
    float ang = atan((uv.y - 0.5) / ASPECT, uv.x - 0.5) + t * 1.15;
    vec3 c1 = vec3(0.26, 0.52, 0.96); // Google Blue
    vec3 c2 = vec3(0.14, 0.76, 0.88); // Helium Cyan
    vec3 c3 = vec3(0.20, 0.66, 0.33); // Google Green
    vec3 c4 = vec3(0.98, 0.74, 0.02); // Google Yellow
    vec3 c5 = vec3(0.92, 0.26, 0.21); // Google Red
    float m = fract(ang / (2.0 * PI));
    vec3 col = m < 0.20 ? mix(c1, c2, m * 5.0)
             : m < 0.40 ? mix(c2, c3, (m - 0.20) * 5.0)
             : m < 0.60 ? mix(c3, c4, (m - 0.40) * 5.0)
             : m < 0.80 ? mix(c4, c5, (m - 0.60) * 5.0)
             :            mix(c5, c1, (m - 0.80) * 5.0);
    return col * (edge * edge * 0.48 + crisp * 0.76) * strength;
  }

  /* =========================================================================
     SCENE A (Act 2 & Act 7): 3D 氦晶蓝宝石 Gemini 星芒 + 氦原子 1s² 双轨道电子 + 浮力氦气泡
     ========================================================================= */
  float mapHeliumHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc, out int matId) {
    vec3 q = p - vec3(0.0, yOff, 0.0);

    // 1. 中心 3D 氦晶 Gemini 四角星芒
    vec3 qStar = q;
    qStar.xz = rot2(yaw) * qStar.xz;
    qStar.yz = rot2(pitch) * qStar.yz;
    float dStar = sdHeliumSparkle3D(qStar, sc);

    // 2. 氦原子 He (Z=2) 第一交叉轨道环 + 电子 #1 (Google Blue)
    vec3 qR1 = q;
    qR1.xz = rot2(yaw * 0.5 + t * 0.42) * qR1.xz;
    qR1.xy = rot2(0.56) * qR1.xy;
    qR1.yz = rot2(0.42) * qR1.yz;
    float r1 = 1.24 * sc;
    float dR1 = sdTorus(qR1, vec2(r1, 0.014 * sc));
    float a1 = t * 1.45;
    float dE1 = length(qR1 - vec3(cos(a1) * r1, 0.0, sin(a1) * r1)) - 0.068 * sc;

    // 3. 氦原子 He (Z=2) 第二交叉轨道环 + 电子 #2 (Helium Cyan)
    vec3 qR2 = q;
    qR2.xz = rot2(-yaw * 0.5 - t * 0.36) * qR2.xz;
    qR2.xy = rot2(-0.56) * qR2.xy;
    qR2.yz = rot2(-0.48) * qR2.yz;
    float r2 = 1.24 * sc;
    float dR2 = sdTorus(qR2, vec2(r2, 0.014 * sc));
    float a2 = -t * 1.45 + 1.85;
    float dE2 = length(qR2 - vec3(cos(a2) * r2, 0.0, sin(a2) * r2)) - 0.068 * sc;

    // 4. 轻盈上浮的透明氦气泡（象征 Helium 零重力高速升腾）
    vec3 b1 = vec3(-0.98 * sc, sin(t * 1.2) * 0.22 + 0.55 * sc, -0.35);
    vec3 b2 = vec3( 1.06 * sc, cos(t * 1.05 + 1.2) * 0.24 - 0.28 * sc, -0.20);
    vec3 b3 = vec3( 0.72 * sc, sin(t * 1.35 + 2.4) * 0.18 + 0.92 * sc, -0.45);
    float dBub = min(length(q - b1) - 0.11 * sc,
                 min(length(q - b2) - 0.09 * sc,
                     length(q - b3) - 0.065 * sc));

    float d = dStar; matId = 1;
    if (dR1 < d) { d = dR1; matId = 2; }
    if (dR2 < d) { d = dR2; matId = 2; }
    if (dE1 < d) { d = dE1; matId = 3; }
    if (dE2 < d) { d = dE2; matId = 4; }
    if (dBub < d) { d = dBub; matId = 5; }
    return d;
  }

  vec3 normHeliumHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc) {
    vec2 e = vec2(0.0020, 0.0); int m;
    return normalize(vec3(
      mapHeliumHero(p + e.xyy, t, yOff, pitch, yaw, sc, m) - mapHeliumHero(p - e.xyy, t, yOff, pitch, yaw, sc, m),
      mapHeliumHero(p + e.yxy, t, yOff, pitch, yaw, sc, m) - mapHeliumHero(p - e.yxy, t, yOff, pitch, yaw, sc, m),
      mapHeliumHero(p + e.yyx, t, yOff, pitch, yaw, sc, m) - mapHeliumHero(p - e.yyx, t, yOff, pitch, yaw, sc, m)
    ));
  }

  vec3 shadeHeliumCrystal(vec3 hp, vec3 rayD, int matId, float t, float yOff, float pitch, float yaw, float sc) {
    vec3 n = normHeliumHero(hp, t, yOff, pitch, yaw, sc);
    vec3 rDir = reflect(rayD, n);
    vec3 env = heliumDarkEnv(rDir, t);
    float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 2.6);
    vec3 keyDir = normalize(vec3(0.40, 0.86, 0.56));
    float spec = pow(max(0.0, dot(rDir, keyDir)), 92.0);
    float diff = max(0.0, dot(n, keyDir));

    if (matId == 2) {
      return env * 0.92 + vec3(0.46, 0.82, 1.0) * fres + vec3(1.0) * spec * 1.85;
    }
    if (matId == 3) {
      // 电子 #1: Electric Google Blue
      return vec3(0.24, 0.56, 1.0) * (0.78 + 0.42 * diff) + env * (0.45 + 0.60 * fres) + vec3(1.0) * spec * 2.4;
    }
    if (matId == 4) {
      // 电子 #2: Luminous Helium Cyan
      return vec3(0.14, 0.88, 0.96) * (0.78 + 0.42 * diff) + env * (0.45 + 0.60 * fres) + vec3(1.0) * spec * 2.4;
    }
    if (matId == 5) {
      // 浮力氦气玻璃泡：高度透明边缘彩虹色散
      vec3 iridB = 0.55 + 0.45 * cos(6.2831 * (fres * 1.1 + t * 0.3 + vec3(0.0, 0.33, 0.67)));
      return env * (0.35 + 0.78 * fres) + iridB * fres * 0.82 + vec3(1.0) * spec * 2.5;
    }

    // 氦晶蓝宝石主星芒：氦青 -> 谷歌蓝 -> 冰晶紫 -> 暖红微光边缘
    vec3 localP = hp - vec3(0.0, yOff, 0.0);
    float gradU = clamp((localP.x - localP.y) / (1.42 * sc) + 0.5, 0.0, 1.0);
    vec3 jewelTint = mix(vec3(0.14, 0.82, 0.96), vec3(0.26, 0.52, 0.98), smoothstep(0.02, 0.48, gradU));
    jewelTint = mix(jewelTint, vec3(0.58, 0.44, 0.94), smoothstep(0.48, 0.82, gradU));
    jewelTint = mix(jewelTint, vec3(0.94, 0.34, 0.40), smoothstep(0.78, 1.00, gradU));
    vec3 irid = 0.55 + 0.45 * cos(6.2831 * (fres * 0.95 + t * 0.25 + vec3(0.45, 0.68, 0.92)));
    return jewelTint * (0.48 + 0.38 * diff) + env * (0.50 + 0.66 * fres) + irid * fres * 0.66 + vec3(1.0, 0.99, 1.0) * spec * 2.4;
  }

  vec3 render3DHeliumHero(vec2 uv, float t, float lt, bool isFinale) {
    vec2 sp = vec2((uv.x - 0.5) * 2.0, (0.5 - uv.y) * 2.0 / ASPECT);
    float beatPulse = exp(-fract(t / BEAT) * 8.0);

    float spIn = springVal(lt, 10.5, 0.64);
    float sc = (isFinale ? 1.06 : 1.12) * max(0.01, spIn) * (1.0 + beatPulse * 0.024);
    float yOff = 1.02 + sin(lt * 1.6) * 0.055; // 浮力感微浮，投影在屏幕上部黄金位 (~690px)
    float yaw = isFinale
      ? sin(lt * 1.0 - 0.3) * 0.52
      : mix(-0.74, 0.38, outExpo(lt / 3.4)) + sin(lt * 1.45) * 0.14;
    float pitch = isFinale
      ? 0.12 + sin(lt * 1.1) * 0.06
      : mix(0.28, 0.08, outExpo(lt / 3.0));

    vec3 ro = vec3(0.0, 0.05, 5.10);
    vec3 ta = vec3(0.0, 0.05, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 2.18 * ww);

    vec3 bg = vec3(0.008, 0.015, 0.032);
    // 顶部氦青-谷歌蓝柔光晕
    float halo = exp(-length(sp - vec2(0.0, 0.44)) * 1.55);
    vec3 haloTint = mix(vec3(0.10, 0.56, 0.95), vec3(0.14, 0.78, 0.88), 0.5 + 0.5 * sin(t * 1.3));
    bg += haloTint * halo * (0.54 + beatPulse * 0.16);
    // 谷歌四色氛围微芒
    bg += vec3(0.55, 0.22, 0.68) * exp(-length(sp - vec2(0.55, 0.78)) * 2.1) * 0.24;
    bg += vec3(0.12, 0.62, 0.36) * exp(-length(sp - vec2(-0.62, 0.25)) * 2.2) * 0.18;

    float floorY = -0.58;
    float tFloor = rd.y < -0.002 ? (floorY - ro.y) / rd.y : 1e5;

    float dist = 0.0; bool hit = false; int hitMat = 0; vec3 hp = vec3(0.0);
    float glow = 0.0;
    float maxDist = min(11.0, tFloor);

    for (int i = 0; i < 72; i++) {
      vec3 pos = ro + rd * dist;
      int m;
      float d = mapHeliumHero(pos, t, yOff, pitch, yaw, sc, m);
      glow += 0.0044 / (0.036 + max(0.0, d) * max(0.0, d) * 24.0);
      if (d < 0.0018) { hit = true; hitMat = m; hp = pos; break; }
      dist += clamp(d * 0.85, 0.009, 0.36);
      if (dist > maxDist) break;
    }

    vec3 col = bg;
    if (hit) {
      col = shadeHeliumCrystal(hp, rd, hitMat, t, yOff, pitch, yaw, sc);
    } else if (tFloor < 26.0) {
      vec3 fp = ro + rd * tFloor;
      vec3 rO = fp + vec3(0.0, 0.01, 0.0);
      vec3 rD = reflect(rd, vec3(0.0, 1.0, 0.0));
      float fres = pow(1.0 - max(0.0, -rd.y), 2.8);
      float sh = smoothstep(0.18, 1.9, length(fp.xz));
      float rAtten = mix(0.10, 0.27, fres) * exp(-tFloor * 0.11) * (0.48 + 0.52 * sh);

      float rdTot = 0.0; bool rHit = false; int rMat = 0; vec3 rHp = vec3(0.0);
      for (int j = 0; j < 44; j++) {
        vec3 rp = rO + rD * rdTot;
        int m;
        float d = mapHeliumHero(rp, t, yOff, pitch, yaw, sc, m);
        if (d < 0.0032) { rHit = true; rMat = m; rHp = rp; break; }
        rdTot += clamp(d * 0.9, 0.014, 0.42);
        if (rdTot > 9.0) break;
      }
      vec3 floorBase = vec3(0.007, 0.013, 0.028) + haloTint * exp(-length(fp.xz) * 0.52) * 0.10;
      vec3 floorCol = rHit ? mix(floorBase, shadeHeliumCrystal(rHp, rD, rMat, t, yOff, pitch, yaw, sc), rAtten) : floorBase;
      float floorFade = exp(-max(0.0, tFloor - 4.2) * 0.28);
      col = mix(bg, floorCol, floorFade);
    }

    col += mix(vec3(0.14, 0.78, 0.94), vec3(0.28, 0.54, 1.0), 0.5 + 0.5 * sin(t * 1.4)) * glow * 0.28;
    col += gpuGoogleEdgeGlow(uv, t, isFinale ? 0.88 : 0.78 + beatPulse * 0.14);
    return col;
  }

  /* =========================================================================
     SCENE B (Act 4 | Beats 30..42): 3D 五档思维推杆 (MINIMAL..XHIGH) -> 3D 五环谷歌陀螺仪
     ========================================================================= */
  float mapSlider5D(vec3 p, float slidePos, out int m) {
    float dTrack = sdCapsule(p, vec3(-1.18, 0.0, 0.0), vec3(1.18, 0.0, 0.0), 0.34);
    float dGroove = sdCapsule(p - vec3(0.0, 0.0, 0.13), vec3(-1.14, 0.0, 0.0), vec3(1.14, 0.0, 0.0), 0.25);
    float chassis = smax(dTrack, -dGroove, 0.05);
    float tx = mix(-1.08, 1.08, clamp(slidePos, 0.0, 1.04));
    float dKnob = length(p - vec3(tx, 0.0, 0.14)) - 0.30;

    // 5 个微微凸起的档位晶点
    float dDots = 1e5;
    for (int k = 0; k < 5; k++) {
      float gx = mix(-1.08, 1.08, float(k) / 4.0);
      dDots = min(dDots, length(p - vec3(gx, -0.44, 0.04)) - 0.055);
    }

    float d = chassis; m = 1;
    if (dKnob < d) { d = dKnob; m = 2; }
    if (dDots < d) { d = dDots; m = 3; }
    return d;
  }

  vec3 normSlider5D(vec3 p, float slidePos) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapSlider5D(p + e.xyy, slidePos, m) - mapSlider5D(p - e.xyy, slidePos, m),
      mapSlider5D(p + e.yxy, slidePos, m) - mapSlider5D(p - e.yxy, slidePos, m),
      mapSlider5D(p + e.yyx, slidePos, m) - mapSlider5D(p - e.yyx, slidePos, m)
    ));
  }

  float mapFiveRings3D(vec3 p, float prog, out int m) {
    vec3 q = p - vec3(0.0, 0.14, 0.0);
    vec3 qB = q; qB.yz = rot2(PI * 0.5) * qB.yz;
    float dBezel = sdTorus(qB, vec2(1.48, 0.044));

    // 五层 Z 深度错落谷歌色谱环（加宽内环空径，让 XHIGH 居中零压线！）
    float dR1 = sdArcTorus(q - vec3(0.0, 0.0,  0.18), 1.32, 0.056, prog * 1.00);
    float dR2 = sdArcTorus(q - vec3(0.0, 0.0,  0.09), 1.17, 0.054, prog * 1.08);
    float dR3 = sdArcTorus(q - vec3(0.0, 0.0,  0.00), 1.02, 0.052, prog * 1.16);
    float dR4 = sdArcTorus(q - vec3(0.0, 0.0, -0.09), 0.87, 0.050, prog * 1.24);
    float dR5 = sdArcTorus(q - vec3(0.0, 0.0, -0.18), 0.72, 0.048, prog * 1.32);

    float d = dBezel; m = 1;
    if (dR1 < d) { d = dR1; m = 2; }
    if (dR2 < d) { d = dR2; m = 3; }
    if (dR3 < d) { d = dR3; m = 4; }
    if (dR4 < d) { d = dR4; m = 5; }
    if (dR5 < d) { d = dR5; m = 6; }
    return d;
  }

  vec3 normFiveRings3D(vec3 p, float prog) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapFiveRings3D(p + e.xyy, prog, m) - mapFiveRings3D(p - e.xyy, prog, m),
      mapFiveRings3D(p + e.yxy, prog, m) - mapFiveRings3D(p - e.yxy, prog, m),
      mapFiveRings3D(p + e.yyx, prog, m) - mapFiveRings3D(p - e.yyx, prog, m)
    ));
  }

  vec3 fiveGearColor(float u) {
    // 0: Green -> 0.25: Cyan -> 0.5: Google Blue -> 0.75: Violet -> 1.0: Google Coral-Red
    vec3 g0 = vec3(0.20, 0.72, 0.42);
    vec3 g1 = vec3(0.14, 0.80, 0.90);
    vec3 g2 = vec3(0.26, 0.52, 0.96);
    vec3 g3 = vec3(0.62, 0.44, 0.94);
    vec3 g4 = vec3(0.94, 0.30, 0.28);
    if (u < 0.25) return mix(g0, g1, u * 4.0);
    if (u < 0.50) return mix(g1, g2, (u - 0.25) * 4.0);
    if (u < 0.75) return mix(g2, g3, (u - 0.50) * 4.0);
    return mix(g3, g4, (u - 0.75) * 4.0);
  }

  vec3 renderAct43D(vec2 uv, float t, float lt) {
    vec2 sp = vec2((uv.x - 0.5) * 2.0, (0.5 - uv.y) * 2.0 / ASPECT);
    float beatPulse = exp(-fract(t / BEAT) * 8.0);
    vec3 col = vec3(0.009, 0.015, 0.032);
    col += vec3(0.10, 0.32, 0.62) * exp(-length(sp - vec2(0.0, 0.14)) * 1.7) * 0.46;

    float phaseB = inOutCubic(clamp((lt - 2.15) / 0.40, 0.0, 1.0));

    if (phaseB < 0.5) {
      // 5 档阶梯弹簧推杆：MINIMAL(0) -> LOW(0.25) -> MED(0.50) -> HIGH(0.75) -> XHIGH(1.0)
      float s1 = springVal(lt - 0.42, 22.0, 0.62) * 0.25;
      float s2 = springVal(lt - 0.84, 22.0, 0.62) * 0.25;
      float s3 = springVal(lt - 1.26, 22.0, 0.62) * 0.25;
      float s4 = springVal(lt - 1.66, 20.0, 0.58) * 0.25;
      float slidePos = clamp(s1 + s2 + s3 + s4, 0.0, 1.04);

      float sc = springVal(lt - 0.02, 14.0, 0.66) * (1.0 - phaseB * 1.45);
      float camYaw = mix(-0.48, 0.24, outExpo(lt / 2.05));
      float camPitch = mix(0.36, 0.10, outExpo(lt / 2.05));

      vec3 ro = vec3(sin(camYaw) * 5.6, sin(camPitch) * 5.6 - 0.18, cos(camYaw) * cos(camPitch) * 5.6);
      vec3 ta = vec3(0.0, -0.18, 0.0);
      vec3 ww = normalize(ta - ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 rd = normalize(sp.x * uu + sp.y * vv + 2.10 * ww);

      float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);
      for (int i = 0; i < 64; i++) {
        vec3 p = (ro + rd * dTot - vec3(0.0, 0.22, 0.0)) / max(0.05, sc);
        float d = mapSlider5D(p, slidePos, mat) * max(0.05, sc);
        if (d < 0.0022) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.012, 0.36);
        if (dTot > 12.0) break;
      }
      if (hit) {
        vec3 n = normSlider5D(hp, slidePos);
        vec3 rDir = reflect(rd, n);
        vec3 env = heliumDarkEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 2.8);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.8, 0.6)))), 56.0);
        if (mat == 2) {
          vec3 knobGlow = fiveGearColor(clamp(slidePos, 0.0, 1.0));
          col = mix(vec3(0.95, 0.97, 1.0), knobGlow, 0.16) * (0.62 + 0.40 * max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.6)))))
              + env * fres * 0.56 + vec3(1.0) * spec * 1.65;
        } else if (mat == 3) {
          float du = clamp((hp.x + 1.08) / 2.16, 0.0, 1.0);
          float on = smoothstep(slidePos + 0.06, slidePos - 0.02, du);
          col = mix(vec3(0.18, 0.22, 0.30), fiveGearColor(du) * 1.25, on) + vec3(1.0) * spec * 0.9;
        } else {
          float u = clamp((hp.x + 1.18) / 2.36, 0.0, 1.0);
          float lit = smoothstep(slidePos + 0.06, slidePos - 0.06, u);
          vec3 offMat = env * 0.36 + vec3(0.10, 0.14, 0.22);
          vec3 onMat = fiveGearColor(u) * 0.92 + env * fres * 0.72 + vec3(1.0) * spec * 1.25;
          col = mix(offMat, onMat, lit);
        }
      }
    } else {
      float ltB = lt - 2.30;
      float prog = outExpo(clamp(ltB / 2.6, 0.0, 1.0));
      float sc = springVal(ltB, 11.5, 0.68);
      float camYaw = mix(-0.62, 0.28, inOutCubic(clamp(ltB / 3.1, 0.0, 1.0)));
      float camPitch = mix(0.32, -0.05, inOutCubic(clamp(ltB / 3.1, 0.0, 1.0)));

      vec3 ro = vec3(sin(camYaw) * 5.2, sin(camPitch) * 5.2, cos(camYaw) * cos(camPitch) * 5.2);
      vec3 ww = normalize(-ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 rd = normalize(sp.x * uu + sp.y * vv + 2.08 * ww);

      float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);
      vec3 glowAcc = vec3(0.0);
      for (int i = 0; i < 68; i++) {
        vec3 p = (ro + rd * dTot) / max(0.05, sc);
        float d = mapFiveRings3D(p, prog, mat) * max(0.05, sc);
        if (mat >= 2 && mat <= 6) {
          vec3 gc = fiveGearColor(float(mat - 2) / 4.0);
          glowAcc += gc * (0.0022 / (0.026 + max(0.0, d) * 22.0));
        }
        if (d < 0.0022) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.012, 0.36);
        if (dTot > 12.0) break;
      }
      if (hit) {
        vec3 n = normFiveRings3D(hp, prog);
        vec3 rDir = reflect(rd, n);
        vec3 env = heliumDarkEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 2.9);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.85, 0.55)))), 60.0);
        if (mat == 1) {
          col = env * 0.86 + vec3(0.38, 0.48, 0.62) * fres + vec3(1.0) * spec * 1.8;
        } else {
          vec3 baseC = fiveGearColor(float(mat - 2) / 4.0);
          col = baseC * (0.74 + 0.38 * max(0.0, dot(n, normalize(vec3(0.3, 0.7, 0.7)))))
              + env * fres * 0.68 + vec3(1.0) * spec * 1.95;
        }
      }
      col += glowAcc * 0.38;
    }

    col += gpuGoogleEdgeGlow(uv, t, 0.48 + beatPulse * 0.16);
    return col;
  }

  /* =========================================================================
     SCENE C (Act 6 | Beats 56..66): 纯白谷歌无影棚 3 座竖向 3D 液态玻璃基准塔
     - Tower 1 (Left, Blue):  Artificial Analysis v5.1  (50 -> 55)
     - Tower 2 (Mid,  Green): Zapier AutomationBench    (44% -> 52%)
     - Tower 3 (Right,Cyan):  Coding Turn Speedup       (1.0x -> 2.0x)
     ========================================================================= */
  float mapTowers3D(vec3 p, float p1, float p2, float p3, out int m) {
    float floorY = -0.96;
    float dFloor = p.y - floorY;

    // 三个对称并排对比的 Hydrogen 磨砂基准柱（每组偏左微后，清晰对比！）
    float ghost1 = sdCapsule(p, vec3(-1.12, floorY + 0.18, -0.14), vec3(-1.12, floorY + 1.32, -0.14), 0.140);
    float ghost2 = sdCapsule(p, vec3(-0.16, floorY + 0.18, -0.14), vec3(-0.16, floorY + 1.16, -0.14), 0.140);
    float ghost3 = sdCapsule(p, vec3( 0.80, floorY + 0.18, -0.14), vec3( 0.80, floorY + 0.90, -0.14), 0.140);

    // 三座升腾的 Gemini Helium 彩色液态玻璃塔（每组偏右前景，更高更通透！）
    float h1 = mix(floorY + 0.22, floorY + 1.66, p1); // 55 AA Index
    float h2 = mix(floorY + 0.22, floorY + 1.56, p2); // 52% Zapier
    float h3 = mix(floorY + 0.22, floorY + 1.88, p3); // 2.0x Coding Speed

    float t1 = sdCapsule(p, vec3(-0.80, floorY + 0.22, 0.16), vec3(-0.80, h1, 0.16), 0.205);
    float t2 = sdCapsule(p, vec3( 0.16, floorY + 0.22, 0.16), vec3( 0.16, h2, 0.16), 0.205);
    float t3 = sdCapsule(p, vec3( 1.12, floorY + 0.22, 0.16), vec3( 1.12, h3, 0.16), 0.205);

    float d = dFloor; m = 1;
    if (ghost1 < d) { d = ghost1; m = 2; }
    if (ghost2 < d) { d = ghost2; m = 2; }
    if (ghost3 < d) { d = ghost3; m = 2; }
    if (t1 < d) { d = t1; m = 3; }
    if (t2 < d) { d = t2; m = 4; }
    if (t3 < d) { d = t3; m = 5; }
    return d;
  }

  vec3 normTowers3D(vec3 p, float p1, float p2, float p3) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapTowers3D(p + e.xyy, p1, p2, p3, m) - mapTowers3D(p - e.xyy, p1, p2, p3, m),
      mapTowers3D(p + e.yxy, p1, p2, p3, m) - mapTowers3D(p - e.yxy, p1, p2, p3, m),
      mapTowers3D(p + e.yyx, p1, p2, p3, m) - mapTowers3D(p - e.yyx, p1, p2, p3, m)
    ));
  }

  vec3 renderAct63D(vec2 uv, float t, float lt) {
    vec2 sp = vec2((uv.x - 0.5) * 2.0, (0.5 - uv.y) * 2.0 / ASPECT);
    float p1 = outExpo(clamp((lt - 0.14) / 1.05, 0.0, 1.0));
    float p2 = outExpo(clamp((lt - 0.56) / 1.05, 0.0, 1.0));
    float p3 = outExpo(clamp((lt - 0.98) / 1.05, 0.0, 1.0));

    float camYaw = mix(-0.32, 0.24, inOutCubic(clamp(lt / 3.8, 0.0, 1.0)));
    float camPitch = mix(0.22, 0.10, inOutCubic(clamp(lt / 3.8, 0.0, 1.0)));
    vec3 ro = vec3(sin(camYaw) * 5.6, 0.18 + sin(camPitch) * 3.2, cos(camYaw) * 5.6);
    vec3 ta = vec3(0.0, -0.06, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 2.15 * ww);

    vec3 col = mix(vec3(0.955, 0.972, 0.996), vec3(1.0), smoothstep(-0.3, 0.7, sp.y));
    float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);

    for (int i = 0; i < 68; i++) {
      vec3 p = ro + rd * dTot;
      float d = mapTowers3D(p, p1, p2, p3, mat);
      if (d < 0.0022) { hit = true; hp = p; break; }
      dTot += clamp(d * 0.85, 0.012, 0.40);
      if (dTot > 16.0) break;
    }

    if (hit) {
      vec3 n = normTowers3D(hp, p1, p2, p3);
      vec3 rDir = reflect(rd, n);
      vec3 keyL = normalize(vec3(0.34, 0.88, 0.52));
      float diff = max(0.0, dot(n, keyL));
      float spec = pow(max(0.0, dot(rDir, keyL)), 68.0);
      float fres = pow(1.0 - max(0.0, dot(-rd, n)), 2.9);

      if (mat == 1) {
        float sh1 = smoothstep(0.0, 0.65, length(hp.xz - vec2(-0.80, 0.16)));
        float sh2 = smoothstep(0.0, 0.65, length(hp.xz - vec2( 0.16, 0.16)));
        float sh3 = smoothstep(0.0, 0.65, length(hp.xz - vec2( 1.12, 0.16)));
        float sh = min(sh1, min(sh2, sh3));
        col = vec3(0.968, 0.978, 0.996) * (0.88 + 0.12 * sh);
        // 彩光玻璃塔在纯白地面投下的柔和焦散色晕
        col += vec3(0.18, 0.52, 0.96) * (1.0 - sh1) * 0.14;
        col += vec3(0.18, 0.72, 0.36) * (1.0 - sh2) * 0.14;
        col += vec3(0.14, 0.78, 0.92) * (1.0 - sh3) * 0.15;
        // 远景无缝纯白雾化
        col = mix(col, vec3(0.985, 0.99, 1.0), smoothstep(5.5, 13.5, dTot));
      } else if (mat == 2) {
        // Hydrogen 对比基准玻璃柱（素雅磨砂银灰）
        col = vec3(0.84, 0.87, 0.92) * (0.76 + 0.24 * diff) + vec3(1.0) * spec * 0.55;
      } else {
        float u = clamp((hp.y + 0.96) / 1.90, 0.0, 1.0);
        vec3 baseC = mat == 3
          ? mix(vec3(0.16, 0.48, 0.96), vec3(0.24, 0.80, 0.98), u) // Google Blue -> Helium Cyan
          : mat == 4
          ? mix(vec3(0.14, 0.62, 0.30), vec3(0.32, 0.84, 0.50), u) // Google Green -> Mint
          : mix(vec3(0.46, 0.38, 0.96), vec3(0.14, 0.84, 0.96), u); // Indigo -> Electric Helium
        vec3 env = whiteGoogleStudioEnv(rDir);
        col = baseC * (0.64 + 0.42 * diff) + env * fres * 0.52 + vec3(1.0) * spec * 1.55;
      }
    }
    return col;
  }

  /* 明亮通透的 Google Material 3 浅色画布（柔和谷歌四色漫反射极光点） */
  vec3 renderGoogleLightCanvas(vec2 uv, float t) {
    vec2 sp = vec2((uv.x - 0.5) * 2.0, (0.5 - uv.y) * 2.0 / ASPECT);
    vec3 col = mix(vec3(0.982, 0.988, 1.0), vec3(0.935, 0.955, 0.992), clamp(length(sp) * 0.45, 0.0, 1.0));
    float aB = exp(-length(sp - vec2(-0.65 + sin(t * 0.7) * 0.16,  1.10)) * 1.35);
    float aC = exp(-length(sp - vec2( 0.70 + cos(t * 0.6) * 0.16,  0.40)) * 1.45);
    float aG = exp(-length(sp - vec2(-0.55 + cos(t * 0.5) * 0.14, -0.95)) * 1.45);
    float aY = exp(-length(sp - vec2( 0.62 + sin(t * 0.8) * 0.14, -1.15)) * 1.55);
    col += vec3(0.26, 0.52, 0.96) * aB * 0.11;
    col += vec3(0.14, 0.76, 0.88) * aC * 0.10;
    col += vec3(0.20, 0.66, 0.33) * aG * 0.08;
    col += vec3(0.98, 0.74, 0.02) * aY * 0.07;
    return col;
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float t = uTime;
    float b = t / BEAT;
    vec3 col = vec3(1.0);

    if (b < 8.0) {
      int bi = int(floor(b));
      if (b >= 6.0) {
        // Beats 6..8: 收缩汇聚入深邃谷歌蓝黑宇宙 -> 爆闪进入 Act 2
        float p = clamp((b - 6.0) / 2.0, 0.0, 1.0);
        vec3 darkBg = vec3(0.008, 0.015, 0.032) + gpuGoogleEdgeGlow(uv, t, 0.55 + p * 0.45);
        col = mix(vec3(0.985, 0.99, 1.0), darkBg, smoothstep(0.0, 0.32, p));
      } else if (b >= 4.0) {
        // Beats 4..6: 4 次半拍快切卡点
        int sub = int(floor((b - 4.0) * 2.0));
        if (sub == 0) col = mix(vec3(0.10, 0.45, 0.91), vec3(0.14, 0.70, 0.88), uv.y);
        else if (sub == 1) col = vec3(0.992, 0.995, 1.0);
        else if (sub == 2) col = vec3(0.045, 0.065, 0.125) + gpuGoogleEdgeGlow(uv, t, 0.90);
        else col = mix(vec3(0.94, 0.99, 0.96), vec3(1.0), uv.y);
      } else if (bi == 0 || bi == 2) {
        col = renderGoogleLightCanvas(uv, t);
      } else if (bi == 1) {
        col = mix(vec3(0.26, 0.52, 0.96), vec3(0.10, 0.42, 0.88), uv.y);
      } else {
        col = vec3(0.009, 0.015, 0.032) + gpuGoogleEdgeGlow(uv, t, 0.86);
      }
    } else if (b < 18.0) {
      col = render3DHeliumHero(uv, t, t - 8.0 * BEAT, false);
    } else if (b < 30.0) {
      col = renderGoogleLightCanvas(uv, t);
    } else if (b < 42.0) {
      col = renderAct43D(uv, t, t - 30.0 * BEAT);
    } else if (b < 56.0) {
      col = renderGoogleLightCanvas(uv, t);
    } else if (b < 68.0) {
      if (b < 66.0) col = renderAct63D(uv, t, t - 56.0 * BEAT);
      else col = b < 67.0 ? mix(vec3(0.10, 0.45, 0.91), vec3(0.14, 0.72, 0.92), uv.y) : vec3(1.0);
    } else {
      if (b < 75.0) col = render3DHeliumHero(uv, t, t - 68.0 * BEAT, true);
      else col = vec3(1.0);
    }

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'uTime');
  gl.viewport(0, 0, canvas.width, canvas.height);

  return {
    render(t) {
      gl.useProgram(prog);
      gl.uniform1f(uTime, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
};
