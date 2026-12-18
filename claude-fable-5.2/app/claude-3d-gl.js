/* =========================================================================
   claude-3d-gl.js —— Anthropic · Claude Fable 5.2 · RTX WebGL2 3D PBR 引擎
   - 100% 独属 Claude 品牌视觉语言：暖羊皮纸 (#F4F1EA) × 陶土橙 (#D97757) × 暖炭墨 (#141413) × 鼠尾草绿 (#788C5D) × 岩板蓝 (#6A9BCC)
   - R16F 浮点 512×512 SDF 雕刻 3D 窑变陶釉官方 Claude 星芒 + 拉丝黄铜子午环 + 无缝暗石倒影
   - 3D 陶瓷思维强度推杆 (LOW -> XHIGH) -> 3D 黄铜表圈与三层 Anthropic 釉彩思考环
   - 3D 暖羊皮纸日光展厅两根立体陶釉基准柱（SWE-bench Pro 93.0% / Terminal-Bench Science 74.6%）
   ========================================================================= */
window.createClaude3DGL = function (canvas) {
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
  uniform sampler2D uClaudeSDF;

  const float PI = 3.14159265359;
  const float BEAT = 60.0 / 118.0; // 118 BPM —— Anthropic 暖调人文工程黄金节奏

  mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  float springVal(float t, float w, float z) {
    if (t <= 0.0) return 0.0;
    float wd = w * sqrt(max(0.001, 1.0 - z * z));
    return 1.0 - exp(-z * w * t) * (cos(wd * t) + (z * w / wd) * sin(wd * t));
  }
  float outExpo(float x) { x = clamp(x, 0.0, 1.0); return x >= 1.0 ? 1.0 : (x <= 0.0 ? 0.0 : 1.0 - pow(2.0, -10.0 * x)); }
  float inOutCubic(float x) { x = clamp(x, 0.0, 1.0); return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }

  float smax(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(a, b, h) + k * h * (1.0 - h);
  }

  /* 细腻手工棉纸微纹理（Anthropic 暖羊皮纸专属肌理） */
  float paperGrain(vec2 uv) {
    vec2 p = floor(uv * 540.0);
    float h = fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    return (h - 0.5) * 0.015;
  }

  /* 硬件线性读取 512×512 R16F 浮点官方 Claude 星芒精确 SDF（零 8-bit 阶梯纹！） */
  float sampleClaude2D(vec2 p, float scale) {
    vec2 q = p / scale;
    vec2 uv = vec2(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5);
    vec2 clamped = clamp(uv, 0.002, 0.998);
    float eps = 0.0016;
    float s0 = texture(uClaudeSDF, clamped).r;
    float s1 = texture(uClaudeSDF, clamped + vec2(eps, 0.0)).r;
    float s2 = texture(uClaudeSDF, clamped - vec2(eps, 0.0)).r;
    float s3 = texture(uClaudeSDF, clamped + vec2(0.0, eps)).r;
    float s4 = texture(uClaudeSDF, clamped - vec2(0.0, eps)).r;
    float dTex = (s0 * 2.0 + s1 + s2 + s3 + s4) / 6.0;
    vec2 outBox = max(abs(uv - 0.5) - 0.495, 0.0);
    return (dTex + length(outBox)) * (2.0 * scale);
  }

  /* 3D 窑变陶釉官方 Claude 星芒雕塑（超采样平滑陶体 + 饱满圆润釉面倒角，如手工精烧陶艺雕塑！） */
  float sdClaudeStarburst3D(vec3 p, float scale) {
    float d2 = sampleClaude2D(p.xy, scale);
    float dome = 0.132 * scale + 0.044 * scale * smoothstep(0.0, -0.15 * scale, d2);
    float bev = 0.040 * scale;
    vec2 w = vec2(d2 + bev * 0.45, abs(p.z) - max(0.018 * scale, dome - bev));
    return (min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - bev) * 0.84;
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

  /* Anthropic 暖光美术馆摄影棚环境贴图（温润钨丝柔光箱 + 陶土暖反光，绝无冰冷蓝青！） */
  vec3 claudeWarmStudioEnv(vec3 rd, float t) {
    vec3 col = vec3(0.045, 0.038, 0.033);
    // 顶部暖白美术馆天窗柔光箱
    float topBox = smoothstep(0.40, 0.72, rd.y) * smoothstep(0.72, 0.14, abs(rd.x));
    col += vec3(1.16, 1.08, 0.96) * topBox * 1.42;
    // 右侧陶土暖光板 (#D97757)
    vec3 rDir = normalize(vec3(cos(t * 0.55), 0.28, sin(t * 0.55)));
    col += vec3(1.05, 0.52, 0.34) * pow(max(0.0, dot(rd, rDir)), 4.5) * 1.35;
    // 左侧暖米金补光板
    vec3 lDir = normalize(vec3(-cos(t * 0.45), -0.08, -sin(t * 0.45)));
    col += vec3(0.86, 0.74, 0.58) * pow(max(0.0, dot(rd, lDir)), 4.0) * 0.92;
    // 地平线暖木色微光
    col += vec3(0.32, 0.22, 0.16) * exp(-abs(rd.y) * 9.0);
    return col;
  }

  vec3 parchmentStudioEnv(vec3 rd) {
    vec3 col = mix(vec3(0.91, 0.89, 0.84), vec3(0.99, 0.985, 0.965), smoothstep(-0.2, 0.7, rd.y));
    float topStrip = smoothstep(0.54, 0.84, rd.y) * smoothstep(0.55, 0.10, abs(rd.x));
    col += vec3(0.44, 0.40, 0.34) * topStrip;
    col -= vec3(0.14, 0.12, 0.10) * exp(-abs(rd.y + 0.04) * 14.0);
    return col;
  }

  /* 优雅克制的暖陶土边缘微光（绝不浮夸，极具 Anthropic 书卷高级感！） */
  vec3 claudeWarmRimGlow(vec2 uv, float t, float strength) {
    if (strength <= 0.005) return vec3(0.0);
    vec2 p = abs(uv - 0.5);
    vec2 q = p - vec2(0.42);
    float rd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.08;
    float edge = smoothstep(-0.10, 0.004, rd);
    float crisp = smoothstep(-0.018, 0.002, rd);
    float ang = atan(uv.y - 0.5, uv.x - 0.5) + t * 0.65;
    float wave = 0.5 + 0.5 * sin(ang * 2.0);
    vec3 cTerracotta = vec3(0.85, 0.467, 0.341); // #D97757
    vec3 cAmber      = vec3(0.92, 0.65, 0.46);   // Warm sunlit clay
    vec3 cSienna     = vec3(0.72, 0.34, 0.22);   // Deep kiln sienna
    vec3 col = mix(cSienna, mix(cTerracotta, cAmber, wave), 0.6 + 0.4 * cos(ang));
    return col * (edge * edge * 0.42 + crisp * 0.62) * strength;
  }

  /* =========================================================================
     SCENE A (Act 2 & Act 7): 3D 窑变陶釉官方 Claude 星芒 + 拉丝黄铜子午环 + 无缝黑石倒影！
     ========================================================================= */
  float mapClaudeHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc, out int matId) {
    vec3 q = p - vec3(0.0, yOff, 0.0);
    vec3 qStar = q;
    qStar.xz = rot2(yaw) * qStar.xz;
    qStar.yz = rot2(pitch) * qStar.yz;
    // 星芒如真实 Claude 思考动画般优雅缓旋
    qStar.xy = rot2(t * 0.24) * qStar.xy;
    float dStar = sdClaudeStarburst3D(qStar, sc);

    // 围绕星芒的极细拉丝黄铜子午环 + 鼠尾草/暖象牙双珠
    vec3 qRing = q;
    qRing.xz = rot2(yaw * 0.6 - t * 0.36) * qRing.xz;
    qRing.xy = rot2(0.46) * qRing.xy;
    qRing.yz = rot2(0.52) * qRing.yz;
    float ringR = 1.18 * sc;
    float dRing = sdTorus(qRing, vec2(ringR, 0.015 * sc));

    float a0 = t * 0.85;
    float dPearl1 = length(qRing - vec3(cos(a0) * ringR, 0.0, sin(a0) * ringR)) - 0.056 * sc;
    float dPearl2 = length(qRing - vec3(cos(a0 + PI) * ringR, 0.0, sin(a0 + PI) * ringR)) - 0.048 * sc;

    float d = dStar; matId = 1;
    if (dRing < d) { d = dRing; matId = 2; }
    if (dPearl1 < d) { d = dPearl1; matId = 3; }
    if (dPearl2 < d) { d = dPearl2; matId = 4; }
    return d;
  }

  vec3 normClaudeHero(vec3 p, float t, float yOff, float pitch, float yaw, float sc) {
    vec2 e = vec2(0.0024, 0.0); int m;
    return normalize(vec3(
      mapClaudeHero(p + e.xyy, t, yOff, pitch, yaw, sc, m) - mapClaudeHero(p - e.xyy, t, yOff, pitch, yaw, sc, m),
      mapClaudeHero(p + e.yxy, t, yOff, pitch, yaw, sc, m) - mapClaudeHero(p - e.yxy, t, yOff, pitch, yaw, sc, m),
      mapClaudeHero(p + e.yyx, t, yOff, pitch, yaw, sc, m) - mapClaudeHero(p - e.yyx, t, yOff, pitch, yaw, sc, m)
    ));
  }

  vec3 shadeClaudeCeramic(vec3 hp, vec3 rayD, int matId, float t, float yOff, float pitch, float yaw, float sc) {
    vec3 n = normClaudeHero(hp, t, yOff, pitch, yaw, sc);
    vec3 rDir = reflect(rayD, n);
    vec3 env = claudeWarmStudioEnv(rDir, t);
    float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 3.0);
    vec3 keyDir = normalize(vec3(0.45, 0.86, 0.56));
    vec3 fillDir = normalize(vec3(-0.65, 0.25, 0.45));
    float diff = max(0.0, dot(n, keyDir));
    float fill = max(0.0, dot(n, fillDir));
    float spec = pow(max(0.0, dot(rDir, keyDir)), 64.0);

    if (matId == 2) {
      // 拉丝香槟黄铜环
      vec3 brass = vec3(0.84, 0.68, 0.46);
      return brass * (0.45 + 0.40 * diff) + env * (0.55 + 0.55 * fres) + vec3(1.0, 0.96, 0.88) * spec * 1.8;
    }
    if (matId == 3) {
      // 暖象牙瓷珠
      return vec3(0.96, 0.93, 0.86) * (0.62 + 0.38 * diff) + env * fres * 0.45 + vec3(1.0) * spec * 1.5;
    }
    if (matId == 4) {
      // 鼠尾草绿陶珠 (#788C5D)
      return vec3(0.47, 0.55, 0.36) * (0.62 + 0.42 * diff) + env * fres * 0.48 + vec3(1.0, 0.98, 0.92) * spec * 1.5;
    }
    // 核心材质：Claude 标志性温润陶土釉面 (#D97757)，带清漆层高光与暖光次表面散射感！
    vec3 baseClay = vec3(0.851, 0.467, 0.341); // 精准 #D97757
    vec3 deepKiln = vec3(0.62, 0.28, 0.18);
    vec3 warmCream = vec3(0.98, 0.84, 0.74);
    vec3 albedo = mix(deepKiln, baseClay, 0.48 + 0.52 * diff);
    // 釉面清漆反射（清晰但不抢掉陶土本身浓郁的标志性色泽）
    vec3 col = albedo * (0.68 + 0.46 * diff + 0.18 * fill)
             + env * (0.20 + 0.46 * fres)
             + warmCream * fres * 0.32
             + vec3(1.0, 0.96, 0.90) * spec * 1.55;
    return col;
  }

  vec3 render3DClaudeHero(vec2 uv, float t, float lt, bool isFinale) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float beatPulse = exp(-fract(t / BEAT) * 7.5);

    float spIn = springVal(lt, 10.0, 0.66);
    float sc = (isFinale ? 1.06 : 1.10) * max(0.01, spIn) * (1.0 + beatPulse * 0.020);
    float yOff = 0.54;
    float yaw = isFinale
      ? sin(lt * 0.90 - 0.30) * 0.50
      : mix(-0.74, 0.40, outExpo(lt / 3.6)) + sin(lt * 1.25) * 0.12;
    float pitch = isFinale
      ? 0.14 + sin(lt * 0.95) * 0.06
      : mix(0.28, 0.10, outExpo(lt / 3.2));

    vec3 ro = vec3(0.0, 0.28, 4.35);
    vec3 ta = vec3(0.0, 0.12, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    // 暖炭墨展厅背景 (#141413) + 温润陶土背光漫射光晕
    vec3 bg = vec3(0.078, 0.075, 0.068) * 0.55;
    float halo = exp(-length(sp - vec2(0.0, 0.24)) * 1.95);
    vec3 haloTint = vec3(0.85, 0.45, 0.30);
    bg += haloTint * halo * (0.28 + beatPulse * 0.09);

    float floorY = -0.82;
    float tFloor = rd.y < -0.002 ? (floorY - ro.y) / rd.y : 1e5;

    float dist = 0.0; bool hit = false; int hitMat = 0; vec3 hp = vec3(0.0);
    float glow = 0.0;
    float maxDist = min(10.0, tFloor);

    for (int i = 0; i < 72; i++) {
      vec3 pos = ro + rd * dist;
      int m;
      float d = mapClaudeHero(pos, t, yOff, pitch, yaw, sc, m);
      glow += 0.0038 / (0.042 + max(0.0, d) * max(0.0, d) * 24.0);
      if (d < 0.0016) { hit = true; hitMat = m; hp = pos; break; }
      dist += clamp(d * 0.85, 0.008, 0.35);
      if (dist > maxDist) break;
    }

    vec3 col = bg;
    if (hit) {
      col = shadeClaudeCeramic(hp, rd, hitMat, t, yOff, pitch, yaw, sc);
    } else if (tFloor < 22.0) {
      vec3 fp = ro + rd * tFloor;
      vec3 rO = fp + vec3(0.0, 0.01, 0.0);
      vec3 rD = reflect(rd, vec3(0.0, 1.0, 0.0));
      float fres = pow(1.0 - max(0.0, -rd.y), 2.8);
      float sh = smoothstep(0.15, 1.85, length(fp.xz));
      float rAtten = mix(0.16, 0.42, fres) * exp(-tFloor * 0.11) * (0.55 + 0.45 * sh);

      float rdTot = 0.0; bool rHit = false; int rMat = 0; vec3 rHp = vec3(0.0);
      for (int j = 0; j < 44; j++) {
        vec3 rp = rO + rD * rdTot;
        int m;
        float d = mapClaudeHero(rp, t, yOff, pitch, yaw, sc, m);
        if (d < 0.003) { rHit = true; rMat = m; rHp = rp; break; }
        rdTot += clamp(d * 0.9, 0.012, 0.4);
        if (rdTot > 8.0) break;
      }
      vec3 floorBase = vec3(0.036, 0.033, 0.030) + haloTint * exp(-length(fp.xz) * 0.58) * 0.075;
      vec3 floorCol = rHit ? mix(floorBase, shadeClaudeCeramic(rHp, rD, rMat, t, yOff, pitch, yaw, sc), rAtten) : floorBase;
      float floorFade = exp(-max(0.0, tFloor - 3.6) * 0.34);
      col = mix(bg, floorCol, floorFade);
    }

    col += vec3(0.90, 0.50, 0.34) * glow * 0.24;
    col += claudeWarmRimGlow(uv, t, isFinale ? 0.85 : 0.78 + beatPulse * 0.12);
    return col;
  }

  /* =========================================================================
     SCENE B (Act 4 | Beats 28..40): 3D 陶瓷思考强度推杆 (LOW -> XHIGH) -> 3D 黄铜与三色釉环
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
    float dBezel = sdTorus(qB, vec2(1.42, 0.060));
    // 三层 Z 深度错落 Anthropic 官方色釉环：陶土橙 (#D97757) / 鼠尾草绿 (#788C5D) / 岩板蓝 (#6A9BCC)
    float dR1 = sdArcTorus(q - vec3(0.0, 0.0, 0.12), 1.20, 0.088, prog);
    float dR2 = sdArcTorus(q - vec3(0.0, 0.0, 0.00), 0.98, 0.082, prog * 1.15);
    float dR3 = sdArcTorus(q - vec3(0.0, 0.0, -0.12), 0.77, 0.076, prog * 1.30);

    vec3 qT1 = q - vec3(0.0, 0.0, 0.12); qT1.yz = rot2(PI * 0.5) * qT1.yz;
    float dTr1 = sdTorus(qT1, vec2(1.20, 0.050));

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
    float beatPulse = exp(-fract(t / BEAT) * 7.5);
    vec3 col = vec3(0.056, 0.053, 0.048);
    col += vec3(0.68, 0.36, 0.24) * exp(-length(sp) * 2.15) * 0.30;

    float phaseB = inOutCubic(clamp((lt - 1.68) / 0.45, 0.0, 1.0));

    if (phaseB < 0.5) {
      float step1 = springVal(lt - 0.22, 20.0, 0.64) * 0.333;
      float step2 = springVal(lt - 0.58, 20.0, 0.64) * 0.333;
      float step3 = springVal(lt - 0.94, 18.5, 0.60) * 0.334;
      float slidePos = clamp(step1 + step2 + step3, 0.0, 1.04);

      float sc = springVal(lt - 0.02, 13.5, 0.68) * (1.0 - phaseB * 1.4);
      float camYaw = mix(-0.54, 0.24, outExpo(lt / 1.72));
      float camPitch = mix(0.40, 0.14, outExpo(lt / 1.72));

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
        vec3 env = claudeWarmStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.8, 0.6)))), 56.0);
        if (mat == 2) {
          // 暖象牙瓷质推钮 (#FAF9F5)
          col = vec3(0.97, 0.95, 0.90) * (0.60 + 0.40 * max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.6)))))
              + env * fres * 0.45 + vec3(1.0, 0.98, 0.94) * spec * 1.45;
        } else {
          float u = clamp((hp.x + 1.05) / 2.1, 0.0, 1.0);
          float lit = smoothstep(slidePos + 0.08, slidePos - 0.08, u);
          vec3 offMat = env * 0.32 + vec3(0.14, 0.13, 0.12);
          vec3 onGrad = mix(vec3(0.76, 0.36, 0.24), vec3(0.92, 0.56, 0.40), u);
          vec3 onMat = onGrad * 0.90 + env * fres * 0.55 + vec3(1.0, 0.96, 0.90) * spec * 1.25;
          col = mix(offMat, onMat, lit);
        }
      }
    } else {
      float ltB = lt - 1.84;
      float prog = outExpo(clamp(ltB / 3.4, 0.0, 1.0));
      float sc = springVal(ltB, 10.5, 0.68);
      float camYaw = mix(-0.68, 0.30, inOutCubic(clamp(ltB / 4.0, 0.0, 1.0)));
      float camPitch = mix(0.34, -0.05, inOutCubic(clamp(ltB / 4.0, 0.0, 1.0)));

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
          vec3 gc = mat == 2 ? vec3(0.85, 0.47, 0.34) : (mat == 3 ? vec3(0.47, 0.55, 0.36) : vec3(0.42, 0.61, 0.80));
          glowAcc += gc * (0.0024 / (0.028 + max(0.0, d) * 20.0));
        }
        if (d < 0.002) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.01, 0.35);
        if (dTot > 11.0) break;
      }
      if (hit) {
        vec3 n = normThinkRings3D(hp, prog);
        vec3 rDir = reflect(rd, n);
        vec3 env = claudeWarmStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.85, 0.55)))), 56.0);
        if (mat == 1) {
          // 暖香槟黄铜表圈
          col = vec3(0.76, 0.62, 0.44) * 0.42 + env * 0.82 + vec3(0.95, 0.84, 0.68) * fres * 0.45 + vec3(1.0, 0.96, 0.90) * spec * 1.65;
        } else if (mat == 5) {
          col = vec3(0.11, 0.10, 0.09) + env * 0.22;
        } else {
          vec3 baseC = mat == 2 ? mix(vec3(0.78, 0.38, 0.26), vec3(0.94, 0.58, 0.42), 0.5 + 0.5 * hp.x)   // Terracotta
                     : mat == 3 ? mix(vec3(0.42, 0.50, 0.32), vec3(0.64, 0.72, 0.50), 0.5 + 0.5 * hp.y)   // Sage
                     :            mix(vec3(0.35, 0.54, 0.74), vec3(0.56, 0.75, 0.90), 0.5 + 0.5 * hp.x);  // Slate
          col = baseC * (0.72 + 0.36 * max(0.0, dot(n, normalize(vec3(0.3, 0.7, 0.7)))))
              + env * fres * 0.52 + vec3(1.0, 0.97, 0.92) * spec * 1.65;
        }
      }
      col += glowAcc * 0.36;
    }

    col += claudeWarmRimGlow(uv, t, 0.54 + beatPulse * 0.14);
    return col;
  }

  /* =========================================================================
     SCENE C (Act 6 | Beats 52..58): 暖羊皮纸日光美术馆 3D 陶釉基准柱（93.0% / 74.6%）
     ========================================================================= */
  float mapBench3D(vec3 p, float p1, float p2, out int m) {
    float dFloor = p.y + 0.95;
    float tr1 = sdCapsule(p, vec3(-1.45, 0.22, 0.0), vec3(1.45, 0.22, 0.0), 0.24);
    float tr2 = sdCapsule(p, vec3(-1.45, -0.46, 0.0), vec3(1.45, -0.46, 0.0), 0.24);
    float xEnd1 = mix(-1.38, -1.45 + 2.90 * 0.930, p1); // 93.0% SWE-bench Pro
    float xEnd2 = mix(-1.38, -1.45 + 2.90 * 0.746, p2); // 74.6% Terminal-Bench-Science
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
    float p1 = outExpo(clamp((lt - 0.14) / 1.11, 0.0, 1.0));
    float p2 = outExpo(clamp((lt - 0.76) / 1.14, 0.0, 1.0));

    float camYaw = mix(-0.34, 0.22, inOutCubic(clamp(lt / 3.0, 0.0, 1.0)));
    float camPitch = mix(0.24, 0.10, inOutCubic(clamp(lt / 3.0, 0.0, 1.0)));
    vec3 ro = vec3(sin(camYaw) * 4.5, 0.15 + sin(camPitch) * 3.8, cos(camYaw) * 4.5);
    vec3 ta = vec3(0.0, -0.04, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    vec3 col = mix(vec3(0.957, 0.945, 0.918), vec3(0.980, 0.976, 0.960), smoothstep(-0.2, 0.6, sp.y));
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
      float spec = pow(max(0.0, dot(rDir, keyL)), 60.0);
      float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);

      if (mat == 1) {
        float sh = smoothstep(0.0, 1.45, length(hp.xz - vec2(-0.10, 0.0)));
        float barGlow = exp(-abs(hp.z) * 2.2) * smoothstep(1.8, -1.5, hp.x);
        col = vec3(0.955, 0.942, 0.912) * (0.90 + 0.10 * sh);
        col = mix(col, vec3(0.87, 0.84, 0.78), (1.0 - sh) * 0.36);
        col += vec3(0.85, 0.47, 0.34) * barGlow * 0.08;
      } else if (mat == 2) {
        col = vec3(0.89, 0.87, 0.82) * (0.76 + 0.24 * diff) + vec3(1.0, 0.98, 0.95) * spec * 0.55;
      } else {
        float u = clamp((hp.x + 1.45) / 2.75, 0.0, 1.0);
        vec3 baseC = mat == 3
          ? mix(vec3(0.78, 0.38, 0.25), vec3(0.91, 0.55, 0.40), u)    // Signature Claude Terracotta Glaze
          : mix(vec3(0.38, 0.56, 0.74), vec3(0.47, 0.57, 0.38), u);   // Anthropic Slate -> Sage Glaze
        vec3 env = parchmentStudioEnv(rDir);
        col = baseC * (0.68 + 0.38 * diff) + env * fres * 0.42 + vec3(1.0, 0.98, 0.94) * spec * 1.35;
      }
    }
    return col + paperGrain(uv) * 0.6;
  }

  vec3 renderParchmentStudio(vec2 uv, float t) {
    vec2 d = uv - vec2(0.5, 0.44);
    vec3 col = mix(vec3(0.976, 0.969, 0.949), vec3(0.922, 0.906, 0.868), clamp(length(d) * 1.12, 0.0, 1.0));
    float a1 = exp(-length(uv - vec2(0.20 + sin(t * 0.55) * 0.06, 0.18)) * 2.6);
    float a2 = exp(-length(uv - vec2(0.82 + cos(t * 0.50) * 0.06, 0.84)) * 2.6);
    col += vec3(0.85, 0.47, 0.34) * a1 * 0.075 + vec3(0.47, 0.55, 0.36) * a2 * 0.055;
    return col + paperGrain(uv);
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float t = uTime;
    float b = t / BEAT;
    vec3 col = vec3(0.0);

    if (b < 8.0) {
      int bi = int(floor(b));
      if (b >= 7.0) {
        col = render3DClaudeHero(uv, t, (b - 7.0) * BEAT * 3.0, false);
      } else if (b >= 5.0) {
        int sub = int(floor((b - 5.0) * 2.0));
        col = sub == 0 ? vec3(0.078, 0.078, 0.075)
            : sub == 1 ? vec3(0.851, 0.467, 0.341)                    // Full-bleed Claude Terracotta!
            : sub == 2 ? vec3(0.965, 0.957, 0.933) + paperGrain(uv)   // Warm Parchment
            :            vec3(0.910, 0.890, 0.847) + paperGrain(uv);  // Warm Oat
      } else if (bi == 0 || bi == 2 || bi == 4) {
        col = vec3(0.965, 0.957, 0.933) + paperGrain(uv);             // #F4F1EA 暖羊皮纸
      } else if (bi == 3) {
        col = vec3(0.851, 0.467, 0.341) + paperGrain(uv) * 0.5;       // #D97757 满屏标志陶土橙！
      } else {
        col = vec3(0.078, 0.078, 0.075) + claudeWarmRimGlow(uv, t, 0.82); // #141413 暖炭墨
      }
    } else if (b < 16.0) {
      col = render3DClaudeHero(uv, t, t - 8.0 * BEAT, false);
    } else if (b < 28.0) {
      col = renderParchmentStudio(uv, t);
    } else if (b < 40.0) {
      col = renderAct43D(uv, t, t - 28.0 * BEAT);
    } else if (b < 52.0) {
      col = renderParchmentStudio(uv, t);
    } else if (b < 60.0) {
      if (b < 58.0) col = renderAct63D(uv, t, t - 52.0 * BEAT);
      else col = b < 59.0
        ? (vec3(0.078, 0.078, 0.075) + claudeWarmRimGlow(uv, t, 0.92))
        : (vec3(0.851, 0.467, 0.341) + paperGrain(uv) * 0.5);
    } else {
      if (b < 67.5) col = render3DClaudeHero(uv, t, t - 60.0 * BEAT, true);
      else col = vec3(0.980, 0.976, 0.961) + paperGrain(uv) * 0.7;    // #FAF9F5 Anthropic 官方暖白谢幕页！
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

  /* 上传 768×768 超采样平滑 IEEE-754 R16F 浮点单通道高精度 SDF（WebGL2 核心原生支持 gl.LINEAR！） */
  const sdf = window.CLAUDE_BRAND.buildSDF16F(768);
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, sdf.size, sdf.size, 0, gl.RED, gl.HALF_FLOAT, sdf.halfData);

  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uClaudeSDF'), 0);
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
