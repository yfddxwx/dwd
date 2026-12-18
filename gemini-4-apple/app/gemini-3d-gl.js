/* =========================================================================
   gemini-3d-gl.js —— Google DeepMind Gemini 4 · RTX WebGL2 3D PBR 苹果风引擎
   - 3D 蓝宝石晶雕官方 Gemini 四角星芒（圆润微拱曲面 + 镜面软箱高光 + 黑镜舞台倒影！）
   - 3D 思维强度推杆（LOW → MED → HIGH → XHIGH 实体玻璃推块）→ 3D 三层谷歌色谱玻璃光环
   - 3D 纯白无影摄影棚 2 根立体液态玻璃基准柱（HLE 77.4% / Vals Index 70.9%）
   ========================================================================= */
window.createGemini3DGL = function (canvas) {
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
  uniform sampler2D uGeminiSDF;

  const float PI = 3.14159265359;
  const float BEAT = 60.0 / 128.0; // 0.46875s

  mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  float springVal(float t, float w, float z) {
    if (t <= 0.0) return 0.0;
    float wd = w * sqrt(max(0.001, 1.0 - z * z));
    return 1.0 - exp(-z * w * t) * (cos(wd * t) + (z * w / wd) * sin(wd * t));
  }
  float outExpo(float x) { x = clamp(x, 0.0, 1.0); return x >= 1.0 ? 1.0 : (x <= 0.0 ? 0.0 : 1.0 - pow(2.0, -10.0 * x)); }
  float inOutCubic(float x) { x = clamp(x, 0.0, 1.0); return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }

  /* 100% 精确解析几何 Google Gemini 官方四角星芒 2D SDF（四段精确四分之一圆弧，零纹理阶梯量化！） */
  float sdGemini2D(vec2 p, float S) {
    // 极细微圆滑轴脊（0.0016），让中心四向宝石棱线拥有丝滑光学倒角高光，绝无硬锯齿
    vec2 q = sqrt(p * p + vec2(0.0016 * S * S));
    if (q.x < S && q.y < S) {
      return S - length(q - vec2(S));
    }
    return min(length(q - vec2(S, 0.0)), length(q - vec2(0.0, S)));
  }

  /* 3D 液态蓝宝石晶雕 Gemini 星芒（纯解析 float32 枕形光学凸透镜曲面：星尖锐利不截断、曲面如真玻璃丝滑！） */
  float sdGeminiSparkle3D(vec3 p, float scale) {
    float S = scale * 0.98;
    float tipR = 0.022 * S;
    float d2 = sdGemini2D(p.xy, S - tipR) - tipR;
    // 解析双凸宝石透镜 SDF：在边缘 d2=0 处完美圆角收薄，在中心处鼓起至 ±rz 的立体宝石厚身！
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

  /* Google Gemini 专属蓝紫玫金软箱摄影棚环境贴图 */
  vec3 geminiDarkStudioEnv(vec3 rd, float t) {
    vec3 col = vec3(0.014, 0.020, 0.036);
    // 顶部纯净白银软箱条
    float topBox = smoothstep(0.42, 0.72, rd.y) * smoothstep(0.68, 0.14, abs(rd.x));
    col += vec3(1.12, 1.18, 1.28) * topBox * 1.48;
    // 右侧 Google 宝石蓝光板 (#4285F4)
    vec3 rDir = normalize(vec3(cos(t * 0.85), 0.25, sin(t * 0.85)));
    col += vec3(0.18, 0.54, 1.38) * pow(max(0.0, dot(rd, rDir)), 5.0) * 1.55;
    // 左侧 Gemini 紫罗兰-玫瑰粉光板 (#9B72CB -> #D96570)
    vec3 lDir = normalize(vec3(-cos(t * 0.65), -0.12, -sin(t * 0.65)));
    col += vec3(0.95, 0.34, 0.68) * pow(max(0.0, dot(rd, lDir)), 4.5) * 1.25;
    // 地平线微蓝光带
    col += vec3(0.16, 0.28, 0.48) * exp(-abs(rd.y) * 9.0);
    return col;
  }

  vec3 whiteStudioEnv(vec3 rd) {
    vec3 col = mix(vec3(0.86, 0.89, 0.94), vec3(0.98, 0.99, 1.0), smoothstep(-0.2, 0.7, rd.y));
    float topStrip = smoothstep(0.56, 0.85, rd.y) * smoothstep(0.5, 0.1, abs(rd.x));
    col += vec3(0.46) * topStrip;
    col -= vec3(0.16, 0.14, 0.10) * exp(-abs(rd.y + 0.05) * 14.0);
    return col;
  }

  /* Gemini 圆角全屏流动星光边（Google 蓝 #4285F4 -> 紫 #8E68E6 -> 玫瑰 #E0607E -> 青 #24D2FF） */
  vec3 gpuGeminiEdgeGlow(vec2 uv, float t, float strength) {
    if (strength <= 0.005) return vec3(0.0);
    vec2 p = abs(uv - 0.5);
    vec2 q = p - vec2(0.415);
    float rd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.085;
    float edge = smoothstep(-0.11, 0.005, rd);
    float crisp = smoothstep(-0.022, 0.002, rd);
    float ang = atan(uv.y - 0.5, uv.x - 0.5) + t * 1.3;
    vec3 c1 = vec3(0.22, 0.54, 1.0);   // Google Blue
    vec3 c2 = vec3(0.60, 0.42, 0.96);  // Gemini Amethyst
    vec3 c3 = vec3(0.92, 0.36, 0.52);  // Gemini Coral-Rose
    vec3 c4 = vec3(0.14, 0.84, 0.96);  // Cyan Starlight
    float m = fract(ang / (2.0 * PI));
    vec3 col = m < 0.25 ? mix(c1, c2, m * 4.0)
             : m < 0.50 ? mix(c2, c3, (m - 0.25) * 4.0)
             : m < 0.75 ? mix(c3, c4, (m - 0.50) * 4.0)
             :            mix(c4, c1, (m - 0.75) * 4.0);
    return col * (edge * edge * 0.56 + crisp * 0.84) * strength;
  }

  /* =========================================================================
     SCENE A (Act 2 & Act 7): 3D 蓝宝石晶雕官方 Gemini 星芒 + 旋转元素轨道环与三元素光珠 + 无缝黑镜倒影！
     ========================================================================= */
  float mapGeminiHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc, out int matId) {
    vec3 q = p - vec3(0.0, yOff, 0.0);
    vec3 qStar = q;
    qStar.xz = rot2(yaw) * qStar.xz;
    qStar.yz = rot2(pitch) * qStar.yz;
    float dStar = sdGeminiSparkle3D(qStar, sc);

    // 围绕星芒优雅偏心旋转的极细液态铂金元素轨道环 + 三颗公转元素光珠（Carbon · Neon · Hydrogen）
    vec3 qRing = q;
    qRing.xz = rot2(yaw * 0.65 - t * 0.45) * qRing.xz;
    qRing.xy = rot2(0.54) * qRing.xy;
    qRing.yz = rot2(0.46) * qRing.yz;
    float ringR = 1.20 * sc;
    float dRing = sdTorus(qRing, vec2(ringR, 0.015 * sc));

    float a0 = t * 1.15;
    float dOrbC = length(qRing - vec3(cos(a0) * ringR, 0.0, sin(a0) * ringR)) - 0.062 * sc;
    float dOrbN = length(qRing - vec3(cos(a0 + 2.0944) * ringR, 0.0, sin(a0 + 2.0944) * ringR)) - 0.056 * sc;
    float dOrbH = length(qRing - vec3(cos(a0 + 4.1888) * ringR, 0.0, sin(a0 + 4.1888) * ringR)) - 0.050 * sc;

    float d = dStar; matId = 1;
    if (dRing < d) { d = dRing; matId = 2; }
    if (dOrbC < d) { d = dOrbC; matId = 3; }
    if (dOrbN < d) { d = dOrbN; matId = 4; }
    if (dOrbH < d) { d = dOrbH; matId = 5; }
    return d;
  }

  vec3 normGeminiHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc) {
    vec2 e = vec2(0.0018, 0.0); int m;
    return normalize(vec3(
      mapGeminiHero(p + e.xyy, t, yOff, pitch, yaw, sc, m) - mapGeminiHero(p - e.xyy, t, yOff, pitch, yaw, sc, m),
      mapGeminiHero(p + e.yxy, t, yOff, pitch, yaw, sc, m) - mapGeminiHero(p - e.yxy, t, yOff, pitch, yaw, sc, m),
      mapGeminiHero(p + e.yyx, t, yOff, pitch, yaw, sc, m) - mapGeminiHero(p - e.yyx, t, yOff, pitch, yaw, sc, m)
    ));
  }

  vec3 shadeGeminiCrystal(vec3 hp, vec3 rayD, int matId, float t, float yOff, float pitch, float yaw, float sc) {
    vec3 n = normGeminiHero(hp, t, yOff, pitch, yaw, sc);
    vec3 rDir = reflect(rayD, n);
    vec3 env = geminiDarkStudioEnv(rDir, t);
    float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 2.7);
    vec3 keyDir = normalize(vec3(0.42, 0.85, 0.55));
    float spec = pow(max(0.0, dot(rDir, keyDir)), 88.0);
    float diff = max(0.0, dot(n, keyDir));

    if (matId == 2) {
      return env * 1.05 + vec3(0.45, 0.78, 1.0) * fres + vec3(1.0) * spec * 1.9;
    }
    if (matId >= 3) {
      vec3 orbCol = matId == 3 ? vec3(0.24, 0.58, 1.0)
                  : matId == 4 ? vec3(0.76, 0.42, 0.98)
                  :              vec3(0.18, 0.90, 1.0);
      return orbCol * (0.72 + 0.42 * diff) + env * (0.45 + 0.55 * fres) + vec3(1.0) * spec * 2.2;
    }
    // 蓝宝石液态水晶主星芒（由左上 Google 蓝渐变为右下紫罗兰-玫瑰红，丝滑高折射光泽！）
    vec3 localP = hp - vec3(0.0, yOff, 0.0);
    float gradU = clamp((localP.x - localP.y) / (1.35 * sc) + 0.5, 0.0, 1.0);
    vec3 jewelTint = mix(vec3(0.18, 0.54, 1.0), vec3(0.62, 0.40, 0.92), smoothstep(0.05, 0.62, gradU));
    jewelTint = mix(jewelTint, vec3(0.92, 0.38, 0.52), smoothstep(0.58, 0.98, gradU));
    vec3 irid = 0.55 + 0.45 * cos(6.2831 * (fres * 0.85 + t * 0.22 + vec3(0.55, 0.75, 0.95)));
    return jewelTint * (0.44 + 0.36 * diff) + env * (0.52 + 0.62 * fres) + irid * fres * 0.62 + vec3(1.0, 0.99, 1.0) * spec * 2.3;
  }

  vec3 render3DGeminiHero(vec2 uv, float t, float lt, bool isFinale) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float beatPulse = exp(-fract(t / BEAT) * 8.0);

    float spIn = springVal(lt, 10.5, 0.64);
    float sc = (isFinale ? 1.08 : 1.12) * max(0.01, spIn) * (1.0 + beatPulse * 0.025);
    float yOff = 0.56;
    float yaw = isFinale
      ? sin(lt * 1.05 - 0.35) * 0.54
      : mix(-0.76, 0.42, outExpo(lt / 3.4)) + sin(lt * 1.45) * 0.14;
    float pitch = isFinale
      ? 0.14 + sin(lt * 1.1) * 0.07
      : mix(0.30, 0.10, outExpo(lt / 3.0));

    vec3 ro = vec3(0.0, 0.28, 4.35);
    vec3 ta = vec3(0.0, 0.12, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    vec3 bg = vec3(0.006, 0.010, 0.020);
    float halo = exp(-length(sp - vec2(0.0, 0.24)) * 2.0);
    vec3 haloTint = mix(vec3(0.12, 0.38, 0.85), vec3(0.55, 0.22, 0.68), 0.5 + 0.5 * sin(t * 1.3));
    bg += haloTint * halo * (0.50 + beatPulse * 0.18);

    float floorY = -0.82;
    float tFloor = rd.y < -0.002 ? (floorY - ro.y) / rd.y : 1e5;

    float dist = 0.0; bool hit = false; int hitMat = 0; vec3 hp = vec3(0.0);
    float glow = 0.0;
    float maxDist = min(10.0, tFloor);

    for (int i = 0; i < 72; i++) {
      vec3 pos = ro + rd * dist;
      int m;
      float d = mapGeminiHero(pos, t, yOff, pitch, yaw, sc, m);
      glow += 0.0046 / (0.036 + max(0.0, d) * max(0.0, d) * 26.0);
      if (d < 0.0016) { hit = true; hitMat = m; hp = pos; break; }
      dist += clamp(d * 0.85, 0.008, 0.35);
      if (dist > maxDist) break;
    }

    vec3 col = bg;
    if (hit) {
      col = shadeGeminiCrystal(hp, rd, hitMat, t, yOff, pitch, yaw, sc);
    } else if (tFloor < 22.0) {
      vec3 fp = ro + rd * tFloor;
      vec3 rO = fp + vec3(0.0, 0.01, 0.0);
      vec3 rD = reflect(rd, vec3(0.0, 1.0, 0.0));
      float fres = pow(1.0 - max(0.0, -rd.y), 2.8);
      float sh = smoothstep(0.15, 1.75, length(fp.xz));
      float rAtten = mix(0.16, 0.44, fres) * exp(-tFloor * 0.11) * (0.55 + 0.45 * sh);

      float rdTot = 0.0; bool rHit = false; int rMat = 0; vec3 rHp = vec3(0.0);
      for (int j = 0; j < 44; j++) {
        vec3 rp = rO + rD * rdTot;
        int m;
        float d = mapGeminiHero(rp, t, yOff, pitch, yaw, sc, m);
        if (d < 0.003) { rHit = true; rMat = m; rHp = rp; break; }
        rdTot += clamp(d * 0.9, 0.012, 0.4);
        if (rdTot > 8.0) break;
      }
      vec3 floorBase = vec3(0.005, 0.008, 0.016) + haloTint * exp(-length(fp.xz) * 0.55) * 0.09;
      vec3 floorCol = rHit ? mix(floorBase, shadeGeminiCrystal(rHp, rD, rMat, t, yOff, pitch, yaw, sc), rAtten) : floorBase;
      // 无缝无影黑棚远景雾化，彻底消除水平地平线割裂感！
      float floorFade = exp(-max(0.0, tFloor - 3.6) * 0.34);
      col = mix(bg, floorCol, floorFade);
    }

    col += mix(vec3(0.24, 0.56, 1.0), vec3(0.82, 0.36, 0.62), 0.5 + 0.5 * sin(t * 1.5)) * glow * 0.30;
    col += gpuGeminiEdgeGlow(uv, t, isFinale ? 0.95 : 0.88 + beatPulse * 0.14);
    return col;
  }

  /* =========================================================================
     SCENE B (Act 4 | 13.125s - 18.75s): 3D Thinking Level 玻璃推杆 (LOW -> XHIGH) -> 3D 谷歌三色推理光环！
     ========================================================================= */
  float mapSlider3D(vec3 p, float slidePos, out int m) {
    float dTrack = sdCapsule(p, vec3(-1.05, 0.0, 0.0), vec3(1.05, 0.0, 0.0), 0.38);
    float dGroove = sdCapsule(p - vec3(0.0, 0.0, 0.14), vec3(-1.02, 0.0, 0.0), vec3(1.02, 0.0, 0.0), 0.29);
    float chassis = smax(dTrack, -dGroove, 0.055);
    float tx = mix(-0.98, 0.98, clamp(slidePos, 0.0, 1.04));
    float dKnob = length(p - vec3(tx, 0.0, 0.14)) - 0.34;
    if (dKnob < chassis) { m = 2; return dKnob; }
    m = 1;
    return chassis;
  }

  vec3 normSlider3D(vec3 p, float slidePos) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapSlider3D(p + e.xyy, slidePos, m) - mapSlider3D(p - e.xyy, slidePos, m),
      mapSlider3D(p + e.yxy, slidePos, m) - mapSlider3D(p - e.yxy, slidePos, m),
      mapSlider3D(p + e.yyx, slidePos, m) - mapSlider3D(p - e.yyx, slidePos, m)
    ));
  }

  float mapThinkRings3D(vec3 p, float prog, out int m) {
    vec3 q = p - vec3(0.0, 0.04, 0.0);
    vec3 qB = q; qB.yz = rot2(PI * 0.5) * qB.yz;
    float dBezel = sdTorus(qB, vec2(1.42, 0.062));
    // 三层 Z 深度错落发光玻璃环：Google Blue / Gemini Amethyst / Solar Coral-Gold
    float dR1 = sdArcTorus(q - vec3(0.0, 0.0, 0.12), 1.20, 0.088, prog);
    float dR2 = sdArcTorus(q - vec3(0.0, 0.0, 0.00), 0.98, 0.082, prog * 1.15);
    float dR3 = sdArcTorus(q - vec3(0.0, 0.0, -0.12), 0.77, 0.076, prog * 1.30);

    vec3 qT1 = q - vec3(0.0, 0.0, 0.12); qT1.yz = rot2(PI * 0.5) * qT1.yz;
    float dTr1 = sdTorus(qT1, vec2(1.20, 0.052));

    float d = dBezel; m = 1;
    if (dR1 < d) { d = dR1; m = 2; }
    if (dR2 < d) { d = dR2; m = 3; }
    if (dR3 < d) { d = dR3; m = 4; }
    if (dTr1 < d) { d = dTr1; m = 5; }
    return d;
  }

  vec3 normThinkRings3D(vec3 p, float prog) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapThinkRings3D(p + e.xyy, prog, m) - mapThinkRings3D(p - e.xyy, prog, m),
      mapThinkRings3D(p + e.yxy, prog, m) - mapThinkRings3D(p - e.yxy, prog, m),
      mapThinkRings3D(p + e.yyx, prog, m) - mapThinkRings3D(p - e.yyx, prog, m)
    ));
  }

  vec3 renderAct43D(vec2 uv, float t, float lt) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float beatPulse = exp(-fract(t / BEAT) * 8.0);
    vec3 col = vec3(0.008, 0.012, 0.024);
    col += vec3(0.10, 0.24, 0.52) * exp(-length(sp) * 2.2) * 0.45;

    float phaseB = inOutCubic(clamp((lt - 1.50) / 0.42, 0.0, 1.0));

    if (phaseB < 0.5) {
      // 四档级进弹簧推杆：LOW (0) -> MED (0.33) -> HIGH (0.66) -> XHIGH (1.0)！
      float step1 = springVal(lt - 0.20, 22.0, 0.62) * 0.333;
      float step2 = springVal(lt - 0.52, 22.0, 0.62) * 0.333;
      float step3 = springVal(lt - 0.86, 20.0, 0.58) * 0.334;
      float slidePos = clamp(step1 + step2 + step3, 0.0, 1.04);

      float sc = springVal(lt - 0.02, 14.0, 0.66) * (1.0 - phaseB * 1.4);
      float camYaw = mix(-0.56, 0.26, outExpo(lt / 1.55));
      float camPitch = mix(0.42, 0.14, outExpo(lt / 1.55));

      vec3 ro = vec3(sin(camYaw) * 4.4, sin(camPitch) * 4.4, cos(camYaw) * cos(camPitch) * 4.4);
      vec3 ww = normalize(-ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.85 * ww);

      float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);
      for (int i = 0; i < 64; i++) {
        vec3 p = (ro + rd * dTot) / max(0.05, sc);
        float d = mapSlider3D(p, slidePos, mat) * max(0.05, sc);
        if (d < 0.002) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.01, 0.35);
        if (dTot > 10.0) break;
      }
      if (hit) {
        vec3 n = normSlider3D(hp, slidePos);
        vec3 rDir = reflect(rd, n);
        vec3 env = geminiDarkStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.8, 0.6)))), 52.0);
        if (mat == 2) {
          col = vec3(0.94, 0.96, 1.0) * (0.58 + 0.42 * max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.6)))))
              + env * fres * 0.55 + vec3(1.0) * spec * 1.5;
        } else {
          float u = clamp((hp.x + 1.05) / 2.1, 0.0, 1.0);
          float lit = smoothstep(slidePos + 0.08, slidePos - 0.08, u);
          vec3 offMat = env * 0.40 + vec3(0.10, 0.12, 0.18);
          vec3 onGrad = mix(vec3(0.20, 0.54, 1.0), vec3(0.88, 0.34, 0.58), u);
          vec3 onMat = onGrad * 0.88 + env * fres * 0.72 + vec3(1.0) * spec * 1.2;
          col = mix(offMat, onMat, lit);
        }
      }
    } else {
      float ltB = lt - 1.65;
      float prog = outExpo(clamp(ltB / 3.2, 0.0, 1.0));
      float sc = springVal(ltB, 11.0, 0.68);
      float camYaw = mix(-0.72, 0.32, inOutCubic(clamp(ltB / 3.8, 0.0, 1.0)));
      float camPitch = mix(0.36, -0.06, inOutCubic(clamp(ltB / 3.8, 0.0, 1.0)));

      vec3 ro = vec3(sin(camYaw) * 4.4, sin(camPitch) * 4.4, cos(camYaw) * cos(camPitch) * 4.4);
      vec3 ww = normalize(-ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.85 * ww);

      float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);
      vec3 glowAcc = vec3(0.0);
      for (int i = 0; i < 68; i++) {
        vec3 p = (ro + rd * dTot) / max(0.05, sc);
        float d = mapThinkRings3D(p, prog, mat) * max(0.05, sc);
        if (mat >= 2 && mat <= 4) {
          vec3 gc = mat == 2 ? vec3(0.24, 0.56, 1.0) : (mat == 3 ? vec3(0.66, 0.40, 0.96) : vec3(0.92, 0.38, 0.48));
          glowAcc += gc * (0.0028 / (0.025 + max(0.0, d) * 20.0));
        }
        if (d < 0.002) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.01, 0.35);
        if (dTot > 11.0) break;
      }
      if (hit) {
        vec3 n = normThinkRings3D(hp, prog);
        vec3 rDir = reflect(rd, n);
        vec3 env = geminiDarkStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.85, 0.55)))), 56.0);
        if (mat == 1) {
          col = env * 0.88 + vec3(0.35, 0.42, 0.52) * fres + vec3(1.0) * spec * 1.75;
        } else if (mat == 5) {
          col = vec3(0.07, 0.09, 0.14) + env * 0.25;
        } else {
          vec3 baseC = mat == 2 ? mix(vec3(0.18, 0.52, 1.0), vec3(0.20, 0.88, 1.0), 0.5 + 0.5 * hp.x)
                     : mat == 3 ? mix(vec3(0.54, 0.36, 0.96), vec3(0.84, 0.38, 0.72), 0.5 + 0.5 * hp.y)
                     :            mix(vec3(0.92, 0.34, 0.44), vec3(0.98, 0.74, 0.16), 0.5 + 0.5 * hp.x);
          col = baseC * (0.72 + 0.38 * max(0.0, dot(n, normalize(vec3(0.3, 0.7, 0.7)))))
              + env * fres * 0.65 + vec3(1.0) * spec * 1.85;
        }
      }
      col += glowAcc * 0.42;
    }

    col += gpuGeminiEdgeGlow(uv, t, 0.52 + beatPulse * 0.18);
    return col;
  }

  /* =========================================================================
     SCENE C (Act 6 | 24.375s - 28.125s): 纯白 3D 摄影棚玻璃基准柱（HLE 77.4% / Vals 70.9%）
     ========================================================================= */
  float mapBench3D(vec3 p, float p1, float p2, out int m) {
    float dFloor = p.y + 0.95;
    float tr1 = sdCapsule(p, vec3(-1.45, 0.22, 0.0), vec3(1.45, 0.22, 0.0), 0.24);
    float tr2 = sdCapsule(p, vec3(-1.45, -0.46, 0.0), vec3(1.45, -0.46, 0.0), 0.24);
    float xEnd1 = mix(-1.38, -1.45 + 2.90 * 0.774, p1); // 77.4% HLE (Carbon)
    float xEnd2 = mix(-1.38, -1.45 + 2.90 * 0.709, p2); // 70.9% Vals Index (Neon)
    float bar1 = sdCapsule(p, vec3(-1.42, 0.22, 0.06), vec3(xEnd1, 0.22, 0.06), 0.265);
    float bar2 = sdCapsule(p, vec3(-1.42, -0.46, 0.06), vec3(xEnd2, -0.46, 0.06), 0.265);

    float d = dFloor; m = 1;
    if (tr1 < d) { d = tr1; m = 2; }
    if (tr2 < d) { d = tr2; m = 2; }
    if (bar1 < d) { d = bar1; m = 3; }
    if (bar2 < d) { d = bar2; m = 4; }
    return d;
  }

  vec3 normBench3D(vec3 p, float p1, float p2) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapBench3D(p + e.xyy, p1, p2, m) - mapBench3D(p - e.xyy, p1, p2, m),
      mapBench3D(p + e.yxy, p1, p2, m) - mapBench3D(p - e.yxy, p1, p2, m),
      mapBench3D(p + e.yyx, p1, p2, m) - mapBench3D(p - e.yyx, p1, p2, m)
    ));
  }

  vec3 renderAct63D(vec2 uv, float t, float lt) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float p1 = outExpo(clamp((lt - 0.12) / 1.15, 0.0, 1.0));
    float p2 = outExpo(clamp((lt - 0.85) / 1.15, 0.0, 1.0));

    float camYaw = mix(-0.36, 0.24, inOutCubic(clamp(lt / 2.8, 0.0, 1.0)));
    float camPitch = mix(0.24, 0.10, inOutCubic(clamp(lt / 2.8, 0.0, 1.0)));
    vec3 ro = vec3(sin(camYaw) * 4.5, 0.15 + sin(camPitch) * 3.8, cos(camYaw) * 4.5);
    vec3 ta = vec3(0.0, -0.04, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    vec3 col = mix(vec3(0.95, 0.965, 0.99), vec3(1.0), smoothstep(-0.2, 0.6, sp.y));
    float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);

    for (int i = 0; i < 68; i++) {
      vec3 p = ro + rd * dTot;
      float d = mapBench3D(p, p1, p2, mat);
      if (d < 0.002) { hit = true; hp = p; break; }
      dTot += clamp(d * 0.85, 0.01, 0.4);
      if (dTot > 14.0) break;
    }

    if (hit) {
      vec3 n = normBench3D(hp, p1, p2);
      vec3 rDir = reflect(rd, n);
      vec3 keyL = normalize(vec3(0.35, 0.88, 0.50));
      float diff = max(0.0, dot(n, keyL));
      float spec = pow(max(0.0, dot(rDir, keyL)), 64.0);
      float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);

      if (mat == 1) {
        float sh = smoothstep(0.0, 1.4, length(hp.xz - vec2(-0.15, 0.0)));
        float barGlow = exp(-abs(hp.z) * 2.2) * smoothstep(1.8, -1.5, hp.x);
        col = vec3(0.96, 0.97, 0.995) * (0.88 + 0.12 * sh);
        col = mix(col, vec3(0.84, 0.89, 0.98), (1.0 - sh) * 0.35);
        col += mix(vec3(0.24, 0.52, 1.0), vec3(0.85, 0.38, 0.55), 0.5) * barGlow * 0.10;
      } else if (mat == 2) {
        col = vec3(0.88, 0.90, 0.94) * (0.72 + 0.28 * diff) + vec3(1.0) * spec * 0.65;
      } else {
        float u = clamp((hp.x + 1.45) / 2.3, 0.0, 1.0);
        vec3 baseC = mat == 3
          ? mix(vec3(0.16, 0.46, 0.96), vec3(0.20, 0.84, 1.0), u)     // Google Sapphire -> Cyan
          : mix(vec3(0.56, 0.38, 0.94), vec3(0.90, 0.36, 0.48), u);    // Gemini Amethyst -> Rose
        vec3 env = whiteStudioEnv(rDir);
        col = baseC * (0.65 + 0.42 * diff) + env * fres * 0.48 + vec3(1.0) * spec * 1.45;
      }
    }
    return col;
  }

  vec3 renderLight3DStudio(vec2 uv, float t) {
    vec2 d = uv - vec2(0.5, 0.42);
    vec3 col = mix(vec3(0.975, 0.982, 0.995), vec3(0.89, 0.92, 0.965), clamp(length(d) * 1.15, 0.0, 1.0));
    float a1 = exp(-length(uv - vec2(0.20 + sin(t * 0.7) * 0.08, 0.20)) * 2.8);
    float a2 = exp(-length(uv - vec2(0.82 + cos(t * 0.6) * 0.08, 0.82)) * 2.8);
    col += vec3(0.10, 0.26, 0.52) * a1 * 0.16 + vec3(0.36, 0.14, 0.32) * a2 * 0.14;
    return col;
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float t = uTime;
    float b = t / BEAT;
    vec3 col = vec3(0.0);

    if (b < 8.0) {
      int bi = int(floor(b));
      if (b >= 7.0) {
        col = render3DGeminiHero(uv, t, (b - 7.0) * BEAT * 3.0, false);
      } else if (b >= 5.0) {
        int sub = int(floor((b - 5.0) * 2.0));
        col = sub == 1 ? vec3(0.10, 0.45, 0.91) : (sub == 2 ? vec3(1.0) : vec3(0.02));
      } else if (bi == 0 || bi == 2 || bi == 4) {
        col = vec3(0.988, 0.992, 1.0);
      } else {
        col = vec3(0.008, 0.012, 0.024) + gpuGeminiEdgeGlow(uv, t, 0.88);
      }
    } else if (b < 16.0) {
      col = render3DGeminiHero(uv, t, t - 8.0 * BEAT, false);
    } else if (b < 28.0) {
      col = renderLight3DStudio(uv, t);
    } else if (b < 40.0) {
      col = renderAct43D(uv, t, t - 28.0 * BEAT);
    } else if (b < 52.0) {
      col = renderLight3DStudio(uv, t);
    } else if (b < 60.0) {
      if (b < 58.0) col = renderAct63D(uv, t, t - 52.0 * BEAT);
      else col = b < 59.0 ? (vec3(0.008, 0.012, 0.024) + gpuGeminiEdgeGlow(uv, t, 1.0)) : vec3(1.0);
    } else {
      if (b < 67.5) col = render3DGeminiHero(uv, t, t - 60.0 * BEAT, true);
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

  const sdf = window.GEMINI_LOGO.buildSDF(512);
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sdf.size, sdf.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, sdf.data);

  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uGeminiSDF'), 0);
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
