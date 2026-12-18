/* =========================================================================
   cinema-gl.js —— GPT-6.3 Astra 1080×1080 WebGL2 / GLSL 院线大片级特效引擎 v2
   RTX GPU 实时渲染：3 幕 8K 影视概念实拍底板特效 + 3 幕纯 GPU 3D Raymarching 奇观
   ========================================================================= */
window.createCinemaGL = async function (canvas, plates) {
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
  uniform vec2 uRes;
  uniform sampler2D uTex1;
  uniform sampler2D uTex2;
  uniform sampler2D uTex4;

  const float PI = 3.14159265359;

  /* ---------- 基础噪声与精确几何函数 ---------- */
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

  /* 锐利天文针点星空（彻底杜绝方块噪点！） */
  vec3 pinpointStars(vec2 p, float scale, float t) {
    vec2 g = p * scale;
    vec2 id = floor(g);
    vec2 gv = fract(g) - 0.5;
    vec2 rnd = hash22(id);
    vec2 off = (rnd - 0.5) * 0.72;
    float d = length(gv - off);
    float bright = step(0.84, hash21(id + 3.17));
    float sz = mix(0.025, 0.085, pow(rnd.x, 3.0));
    float tw = 0.65 + 0.35 * sin(t * (1.8 + rnd.y * 4.5) + rnd.x * 40.0);
    float s = smoothstep(sz, 0.0, d) + smoothstep(sz * 3.0, 0.0, d) * 0.25;
    vec3 tint = mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.88, 0.72), rnd.y);
    return tint * s * bright * tw;
  }

  /* 3D 线段胶囊距离场（用于平滑无缝 3D ∞ 丝带雕塑） */
  float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }

  float sdOrbitalRing(vec3 p, float r, float th) {
    vec2 q = vec2(length(p.xz) - r, p.y);
    return length(q) - th;
  }

  /* 变形宽银幕水平镜头眩光 */
  vec3 anamorphicFlare(vec2 uv, vec2 pos, float intensity, vec3 tint) {
    vec2 d = uv - pos;
    float hStreak = exp(-abs(d.y) * 60.0) * exp(-abs(d.x) * 2.4);
    float hWide = exp(-abs(d.y) * 16.0) * exp(-abs(d.x) * 1.5) * 0.24;
    float core = exp(-length(d) * 11.0) * 0.75;
    float ghost = exp(-length(uv - (1.0 - pos)) * 9.0) * 0.16;
    return tint * (hStreak + hWide + core) * intensity
         + vec3(1.0, 0.72, 0.36) * ghost * intensity;
  }

  /* 3D 飘浮发光星尘 / 余烬粒子 */
  vec3 floatingEmbers(vec2 uv, float t, float speed, vec3 cA, vec3 cB, float density) {
    vec3 col = vec3(0.0);
    for (int layer = 0; layer < 3; layer++) {
      float fl = float(layer);
      float sc = 10.0 + fl * 8.0;
      vec2 p = uv * sc;
      p.y -= t * speed * (0.45 + fl * 0.35);
      p.x += sin(t * 0.55 + fl * 2.1 + p.y * 0.35) * 0.42;
      vec2 id = floor(p);
      vec2 gv = fract(p) - 0.5;
      float rnd = hash21(id + fl * 31.7);
      if (rnd > (1.0 - density)) {
        vec2 off = (hash22(id + 11.3) - 0.5) * 0.64;
        float dist = length(gv - off);
        float tw = 0.55 + 0.45 * sin(t * (2.6 + rnd * 4.5) + rnd * 40.0);
        float rad = (0.012 + 0.024 * hash21(id + 5.1)) * (1.15 - fl * 0.22);
        float spark = smoothstep(rad * 4.2, 0.0, dist) * 0.38 + smoothstep(rad, 0.0, dist);
        vec3 pCol = mix(cA, cB, fract(rnd * 17.3));
        col += pCol * spark * tw * (0.95 - fl * 0.24);
      }
    }
    return col;
  }

  /* ====================================================================
     SHOT 1 (0.0 - 7.5s): 奇点苏醒 · kf01 + 动态黑海倒影 + 精控体积丁达尔光
     ==================================================================== */
  vec3 renderShot1(vec2 uv, float lt) {
    float p = lt / 7.5;
    float zoom = mix(1.01, 1.18, smoothstep(0.0, 1.0, p));
    float shakeAmp = exp(-abs(lt - 0.6) * 6.0) * 0.0045 + exp(-abs(lt - 4.4) * 5.0) * 0.0035;
    vec2 shake = vec2(sin(lt * 53.0), cos(lt * 61.0)) * shakeAmp;

    vec2 center = vec2(0.52, 0.43);
    vec2 suv = (uv - center) / zoom + center + shake;

    // 底部黑海流动波纹
    float waterMask = smoothstep(0.74, 0.80, suv.y);
    if (waterMask > 0.001) {
      float depth = max(0.02, suv.y - 0.74);
      float rip1 = sin(suv.x * 44.0 + lt * 2.5 + depth * 92.0) * 0.0042;
      float rip2 = cos(suv.x * 88.0 - lt * 3.6 + depth * 140.0) * 0.0020;
      suv.x += (rip1 + rip2) * waterMask * (0.35 + depth * 3.4);
      suv.y += sin(depth * 130.0 - lt * 3.8) * 0.0016 * waterMask;
    }

    vec3 base = texture(uTex1, clamp(suv, 0.002, 0.998)).rgb;

    // 精控 24 步体积丁达尔光束（保留黑曜石厚重深邃对比度！）
    vec2 lightPos = (vec2(0.54, 0.39) - center) * zoom + center;
    vec2 rayStep = (suv - lightPos) * (0.24 / 22.0);
    vec2 cur = suv;
    vec3 godRays = vec3(0.0);
    float decay = 1.0;
    for (int i = 0; i < 22; i++) {
      cur -= rayStep;
      vec3 sCol = texture(uTex1, clamp(cur, 0.002, 0.998)).rgb;
      float hi = smoothstep(0.68, 0.99, luma(sCol));
      godRays += sCol * hi * decay;
      decay *= 0.92;
    }
    godRays /= 22.0;

    float pulse = 0.70 + 0.30 * sin(lt * 2.4) + 0.35 * smoothstep(3.5, 7.2, lt);
    vec3 col = base * 1.04 + godRays * (0.72 * pulse);
    float crackGlow = smoothstep(0.72, 0.99, luma(base));
    col += base * crackGlow * (0.22 + 0.20 * sin(lt * 4.5));

    col += anamorphicFlare(uv, vec2(0.54, 0.385), 0.30 + 0.32 * pulse, vec3(0.38, 0.86, 1.0));
    col += floatingEmbers(uv, lt, 0.42, vec3(1.0, 0.70, 0.28), vec3(0.45, 0.90, 1.0), 0.14) * (0.55 + 0.45 * p);

    col *= smoothstep(0.0, 1.15, lt);
    return col;
  }

  /* ====================================================================
     SHOT 2 (7.5 - 16.0s): 原生视听 · kf02 + 实时声波畸变 + 锐利雨丝 + 光学色散
     ==================================================================== */
  vec3 renderShot2(vec2 uv, float lt) {
    float p = lt / 8.5;
    float zoom = mix(1.02, 1.20, smoothstep(0.0, 1.0, p));
    float angle = sin(lt * 0.55) * 0.04;
    vec2 d = (uv - 0.5) / zoom;
    d = rot2(angle) * d;

    float r = length(d);
    float wave1 = fract(lt * 0.50);
    float ring1 = exp(-pow((r - wave1 * 0.60) * 28.0, 2.0)) * (1.0 - wave1);
    float wave2 = fract(lt * 0.50 + 0.5);
    float ring2 = exp(-pow((r - wave2 * 0.60) * 28.0, 2.0)) * (1.0 - wave2);
    float ripple = ring1 + ring2;

    vec2 dir = r > 0.0001 ? d / r : vec2(0.0);
    vec2 suv = 0.5 + d + dir * ripple * 0.013;

    float ca = 0.0018 + ripple * 0.0052;
    vec3 base;
    base.r = texture(uTex2, clamp(suv + dir * ca, 0.002, 0.998)).r;
    base.g = texture(uTex2, clamp(suv, 0.002, 0.998)).g;
    base.b = texture(uTex2, clamp(suv - dir * ca, 0.002, 0.998)).b;

    vec3 col = base * 1.05;
    col += mix(vec3(0.32, 0.86, 1.0), vec3(1.0, 0.74, 0.32), ring2 / max(0.001, ripple)) * ripple * 0.45;

    // 电影斜向 3D 雨丝（避开中央都市晶体核心，保持都市锐度）
    float rainSpeed = mix(0.65, 2.2, smoothstep(2.5, 6.5, lt));
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      vec2 ruv = rot2(0.18) * uv;
      ruv.x *= 62.0 + fk * 44.0;
      ruv.y *= 5.8 + fk * 3.5;
      ruv.y -= lt * rainSpeed * (2.5 + fk * 1.3);
      vec2 rid = floor(ruv);
      vec2 rgv = fract(ruv);
      float h = hash21(rid + fk * 19.1);
      if (h > 0.83) {
        float streak = smoothstep(0.08, 0.0, abs(rgv.x - 0.5))
                     * smoothstep(0.0, 0.3, rgv.y) * smoothstep(1.0, 0.55, rgv.y);
        float edgeMask = smoothstep(0.22, 0.46, r);
        col += vec3(0.65, 0.90, 1.0) * streak * (0.26 - fk * 0.08) * edgeMask;
      }
    }

    col += anamorphicFlare(uv, vec2(0.5, 0.5), 0.18 + 0.16 * sin(lt * 3.1), vec3(0.42, 0.88, 1.0));
    col += floatingEmbers(uv, lt, 0.30, vec3(0.48, 0.90, 1.0), vec3(1.0, 0.76, 0.36), 0.10);
    return col;
  }

  /* ====================================================================
     SHOT 3 (16.0 - 25.5s): 纯 GPU 3D RAYMARCHING — 24H 持久无限 ∞ 熔金液态雕塑 + 黑海天文台
     ==================================================================== */
  vec3 lemPt(float a, float t) {
    float s = sin(a), c = cos(a);
    float denom = 1.0 + s * s;
    return vec3(
      2.25 * c / denom,
      0.92 * s * c / denom + 0.18 * sin(a * 2.0 + t * 0.85),
      0.56 * sin(a) * cos(a + t * 0.35)
    );
  }

  float sdInfinityRibbon(vec3 p, float t) {
    float dMin = 1e5;
    const int SEG = 40;
    vec3 prev = lemPt(0.0, t);
    for (int i = 1; i <= SEG; i++) {
      float a = (float(i) / float(SEG)) * 2.0 * PI;
      vec3 cur = lemPt(a, t);
      float r = 0.082 + 0.022 * sin(a * 3.0 - t * 3.0);
      dMin = min(dMin, sdCapsule(p, prev, cur, r));
      prev = cur;
    }
    return dMin;
  }

  float mapShot3(vec3 p, float t, out int matId) {
    vec3 rp = p - vec3(0.0, 0.96, 0.0);
    float dInf = sdInfinityRibbon(rp, t);

    vec3 rp1 = rp; rp1.xy = rot2(0.28 + t * 0.22) * rp1.xy; rp1.yz = rot2(0.88) * rp1.yz;
    float dR1 = sdOrbitalRing(rp1, 1.95, 0.017);

    vec3 rp2 = rp; rp2.xy = rot2(-0.34 - t * 0.18) * rp2.xy; rp2.yz = rot2(-0.78) * rp2.yz;
    float dR2 = sdOrbitalRing(rp2, 1.42, 0.014);

    float dRings = min(dR1, dR2);
    if (dInf < dRings) { matId = 1; return dInf; }
    matId = 2;
    return dRings;
  }

  vec3 normShot3(vec3 p, float t) {
    vec2 e = vec2(0.004, 0.0);
    int m;
    return normalize(vec3(
      mapShot3(p + e.xyy, t, m) - mapShot3(p - e.xyy, t, m),
      mapShot3(p + e.yxy, t, m) - mapShot3(p - e.yxy, t, m),
      mapShot3(p + e.yyx, t, m) - mapShot3(p - e.yyx, t, m)
    ));
  }

  vec3 skyShot3(vec3 rd, float cycle, float lt) {
    // 24H 昼夜流转深空：暮光琥珀 → 午夜深蓝星穹 → 黎明冰蓝金光
    vec3 zenith = mix(vec3(0.008, 0.018, 0.048), vec3(0.003, 0.007, 0.020), sin(cycle * PI));
    vec3 sky = mix(vec3(0.024, 0.042, 0.088), zenith, smoothstep(-0.05, 0.65, rd.y));

    float hor = exp(-abs(rd.y) * 9.0);
    vec3 horCol = mix(vec3(0.95, 0.54, 0.18), vec3(0.22, 0.68, 0.96), sin(cycle * PI));
    sky += horCol * hor * (0.42 + 0.18 * cos(cycle * 2.0 * PI));

    // 高空体积极光云霭
    vec2 cloudUv = rd.xz / max(0.18, abs(rd.y) + 0.25);
    float cl = fbm(cloudUv * 0.75 + vec2(lt * 0.08, 0.0));
    sky += mix(vec3(0.12, 0.42, 0.68), vec3(0.85, 0.52, 0.22), 0.35) * smoothstep(0.42, 0.85, cl) * smoothstep(0.02, 0.35, rd.y) * 0.32;

    // 锐利针点星空
    vec2 sp = rd.xy / (abs(rd.z) + 0.45);
    vec3 st = pinpointStars(sp, 22.0, lt) + pinpointStars(sp + 7.1, 44.0, lt) * 0.65;
    sky += st * smoothstep(0.03, 0.30, rd.y);
    return sky;
  }

  vec3 renderShot3(vec2 uv, float lt) {
    float p = lt / 9.5;
    // 正确朝上坐标：sp.y = +1 在顶部（天空），sp.y = -1 在底部（黑海）！
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;

    float camAng = mix(-0.42, 0.48, smoothstep(0.0, 1.0, p));
    float camRad = mix(6.2, 5.1, smoothstep(0.0, 1.0, p));
    vec3 ro = vec3(sin(camAng) * camRad, mix(0.28, 0.65, p), cos(camAng) * camRad);
    vec3 ta = vec3(0.0, 0.42, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.65 * ww);

    vec3 rayO = ro, rayD = rd;
    float reflAtten = 1.0;
    float waterY = -0.95;
    float tWater = (waterY - ro.y) / rd.y;

    if (rd.y < -0.002 && tWater > 0.0 && tWater < 45.0) {
      vec3 wp = ro + rd * tWater;
      float w1 = fbm(wp.xz * 1.4 + vec2(lt * 0.35, -lt * 0.2));
      float w2 = fbm(wp.xz * 3.4 - vec2(lt * 0.55, lt * 0.4));
      vec3 wn = normalize(vec3((w1 - 0.5) * 0.11 + (w2 - 0.5) * 0.05, 1.0, (w2 - 0.5) * 0.11));
      float fres = pow(1.0 - max(0.0, dot(-rd, wn)), 3.6);
      rayO = wp + wn * 0.02;
      rayD = reflect(rd, wn);
      reflAtten = mix(0.28, 0.85, fres) * exp(-tWater * 0.045);
    }

    vec3 col = skyShot3(rayD, p, lt) * reflAtten;

    // 实体金属雕塑 + 体积熔金等离子辉光
    float t = 0.0;
    vec3 glowAcc = vec3(0.0);
    bool hit = false;
    int hitMat = 0;
    vec3 hitPos = vec3(0.0);

    for (int i = 0; i < 52; i++) {
      vec3 pos = rayO + rayD * t;
      int m;
      float d = mapShot3(pos, lt, m);
      float flow = 0.5 + 0.5 * sin(pos.x * 2.2 - lt * 4.5 + pos.y * 1.8);
      vec3 gCol = mix(vec3(0.22, 0.82, 1.0), vec3(1.0, 0.72, 0.24), flow);
      if (m == 1) glowAcc += gCol * (0.010 / (0.026 + max(0.0, d) * max(0.0, d) * 14.0));
      else glowAcc += vec3(0.45, 0.86, 1.0) * (0.0028 / (0.016 + max(0.0, d) * 18.0));

      if (d < 0.003) { hit = true; hitMat = m; hitPos = pos; break; }
      t += clamp(d * 0.75, 0.025, 0.45);
      if (t > 13.0) break;
    }

    if (hit) {
      vec3 n = normShot3(hitPos, lt);
      vec3 rDir = reflect(rayD, n);
      float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 2.8);
      float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.5, 0.8, 0.6)))), 36.0);
      float flow = 0.5 + 0.5 * sin(hitPos.x * 2.2 - lt * 4.5 + hitPos.y * 1.8);
      vec3 surfCol = hitMat == 1
        ? mix(vec3(0.45, 0.92, 1.0), vec3(1.0, 0.78, 0.34), flow) * (0.85 + 0.8 * fres) + vec3(1.0, 0.96, 0.86) * spec * 1.6
        : skyShot3(rDir, p, lt) * 1.6 + vec3(0.65, 0.92, 1.0) * (fres * 1.2 + spec * 1.4);
      col = mix(col, surfCol * reflAtten, 0.95);
    }

    col += glowAcc * reflAtten * 0.62;
    col += anamorphicFlare(uv, vec2(0.5, 0.41), 0.42 + 0.20 * sin(lt * 2.4), vec3(1.0, 0.76, 0.36));
    col += floatingEmbers(uv, lt, 0.45, vec3(1.0, 0.76, 0.34), vec3(0.45, 0.90, 1.0), 0.14);
    return col;
  }

  /* ====================================================================
     SHOT 4 (25.5 - 32.0s): 百万上下文星海 · kf04 + 精控超光速穿梭 + 星光流线
     ==================================================================== */
  vec3 renderShot4(vec2 uv, float lt) {
    float p = lt / 6.5;
    float surge = pow(p, 1.15);
    float zoom = mix(1.00, 1.48, surge);
    float microShake = (0.0018 + 0.004 * surge) * (0.5 + 0.5 * sin(lt * 34.0));
    vec2 shake = vec2(sin(lt * 67.0), cos(lt * 73.0)) * microShake;

    vec2 d = uv - 0.5;
    float rad = length(d);
    vec2 suv = 0.5 + d / zoom + shake;

    // 保留黑曜石巨柱建筑细节，只在画面外缘做高速径向运动模糊
    vec3 col = vec3(0.0);
    float blurAmt = (0.010 + 0.024 * surge) * smoothstep(0.14, 0.58, rad);
    for (int i = 0; i < 10; i++) {
      float fi = float(i) / 9.0;
      vec2 sampleUv = mix(suv, vec2(0.5), fi * blurAmt * 1.5);
      col += texture(uTex4, clamp(sampleUv, 0.002, 0.998)).rgb;
    }
    col /= 10.0;

    float ca = 0.002 + 0.006 * surge * rad;
    vec2 dir = rad > 0.0001 ? d / rad : vec2(0.0);
    col.r = mix(col.r, texture(uTex4, clamp(suv + dir * ca, 0.002, 0.998)).r, 0.5);
    col.b = mix(col.b, texture(uTex4, clamp(suv - dir * ca, 0.002, 0.998)).b, 0.5);

    // 精致锐利的超光速星光线（不过曝）
    float ang = atan(d.y, d.x);
    float rayId = floor((ang + PI) / (2.0 * PI) * 90.0);
    float rHash = hash12(vec2(rayId, 17.3));
    float flow = fract(log(max(0.015, rad)) * 1.35 - lt * (1.7 + rHash * 2.0) + rHash * 10.0);
    float streak = smoothstep(0.0, 0.14, flow) * smoothstep(0.48, 0.14, flow) * smoothstep(0.09, 0.30, rad);
    float raySharp = pow(0.5 + 0.5 * cos(ang * 90.0), 12.0);
    vec3 streakCol = mix(vec3(0.42, 0.90, 1.0), vec3(1.0, 0.78, 0.38), step(0.65, rHash));
    col += streakCol * streak * raySharp * (0.65 + 0.45 * surge);

    col += anamorphicFlare(uv, vec2(0.5, 0.5), 0.36 + 0.48 * surge, vec3(1.0, 0.80, 0.42));
    return col;
  }

  /* ====================================================================
     SHOT 5 (32.0 - 36.5s): 纯 GPU 3D RAYMARCHING — 星际穿越 Gargantua 相对论黑洞奇观
     ==================================================================== */
  vec3 renderShot5(vec2 uv, float lt) {
    float p = lt / 4.5;
    // 正确朝上坐标 + 微微将黑洞中心抬升至画幅黄金上方，给下方巨型 67.3% / 71.7% 留出纯黑深空！
    vec2 sp = vec2(uv.x - 0.5, (0.43 - uv.y)) * 2.0;

    float hit1 = exp(-abs(lt - 0.30) * 10.0);
    float hit2 = exp(-abs(lt - 2.35) * 10.0);
    sp += vec2(sin(lt * 88.0), cos(lt * 95.0)) * (hit1 + hit2) * 0.014;

    float orbit = mix(-0.35, 0.42, p);
    float distCam = mix(8.8, 7.3, p);
    vec3 ro = vec3(sin(orbit) * distCam, mix(1.35, 0.78, p), cos(orbit) * distCam);
    vec3 ta = vec3(0.0, 0.0, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 2.05 * ww);
    rd.xy = rot2(-0.14) * rd.xy;

    vec3 pos = ro;
    vec3 dir = rd;
    vec3 diskAcc = vec3(0.0);
    float minR = 100.0;
    bool swallowed = false;

    for (int i = 0; i < 84; i++) {
      float r = length(pos);
      minR = min(minR, r);
      if (r < 0.92) { swallowed = true; break; }
      if (r > 18.0) break;

      // 真实相对论引力偏折：形成上下完美爱因斯坦引力透镜光环！
      vec3 accel = -pos * (1.72 / (r * r * r));
      float stepLen = clamp(r * 0.075, 0.04, 0.32);
      dir = normalize(dir + accel * stepLen);
      pos += dir * stepLen;

      float diskH = abs(pos.y);
      if (diskH < 0.26 && r > 1.25 && r < 5.0) {
        float ang = atan(pos.z, pos.x);
        float swirl = fbm(vec2(r * 2.8 - lt * 1.6, ang * 3.0 + r * 2.6 - lt * 3.0));
        float bands = 0.55 + 0.45 * sin(r * 16.0 - lt * 5.5 + swirl * 4.5);
        float radial = smoothstep(1.25, 1.72, r) * smoothstep(5.0, 2.0, r);
        float vert = exp(-diskH * diskH * 95.0);
        // 多普勒蓝移/红移真实感
        float doppler = 0.62 + 0.58 * clamp(-pos.x / max(1.0, r), -0.65, 1.0);
        vec3 innerC = vec3(0.70, 0.94, 1.0);
        vec3 outerC = vec3(1.0, 0.58, 0.16);
        vec3 dCol = mix(innerC, outerC, smoothstep(1.4, 3.8, r));
        dCol = mix(dCol, vec3(1.0, 0.97, 0.90), smoothstep(0.62, 0.95, swirl) * 0.72);
        diskAcc += dCol * (0.35 + 0.65 * swirl) * bands * radial * vert * doppler * stepLen * 3.6;
      }
    }

    vec3 col = vec3(0.0);
    if (!swallowed) {
      vec2 skyUv = vec2(atan(dir.z, dir.x), asin(clamp(dir.y, -1.0, 1.0)));
      vec3 st = pinpointStars(skyUv, 14.0, lt) + pinpointStars(skyUv + 4.3, 28.0, lt) * 0.55;
      float neb = fbm(skyUv * 2.4);
      col += vec3(0.015, 0.032, 0.070) * neb + st * 0.95;
      // 紧贴事件视界外缘的锐利光子球高光环
      float photonHalo = exp(-max(0.0, minR - 0.93) * 14.0) * 0.95;
      col += vec3(0.88, 0.95, 1.0) * photonHalo;
    }

    col += diskAcc;
    col += anamorphicFlare(uv, vec2(0.5, 0.43), 0.36 + (hit1 + hit2) * 0.65, vec3(0.82, 0.92, 1.0));
    return col;
  }

  /* ====================================================================
     SHOT 6 (36.5 - 46.0s): 纯 GPU 3D RAYMARCHING — 星辰降临：液态铬金六芒星雕塑 + 极光海镜
     ==================================================================== */
  float sdOcta(vec3 p, float s) {
    p = abs(p);
    return (p.x + p.y + p.z - s) * 0.57735027;
  }

  float sdAstraSculpture(vec3 p, float t) {
    vec3 q = p;
    q.xz = rot2(t * 0.38) * q.xz;
    q.xy = rot2(sin(t * 0.55) * 0.12) * q.xy;

    // 雕塑级交错六芒星核心（双八面体 + 星芒尖锐倒角）
    float s1 = sdOcta(q, 0.58);
    vec3 q2 = q; q2.xy = rot2(PI * 0.25) * q2.xy; q2.yz = rot2(PI * 0.25) * q2.yz;
    float s2 = sdOcta(q2, 0.54);
    float core = min(s1, s2);

    // 三道精致液态铂金星轨环
    vec3 r1 = q; r1.xy = rot2(0.52) * r1.xy;
    float o1 = sdOrbitalRing(r1, 0.88, 0.017);
    vec3 r2 = q; r2.xy = rot2(-0.52) * r2.xy; r2.yz = rot2(0.45) * r2.yz;
    float o2 = sdOrbitalRing(r2, 0.88, 0.017);
    vec3 r3 = q; r3.yz = rot2(PI * 0.5) * r3.yz;
    float o3 = sdOrbitalRing(r3, 1.02, 0.013);

    return min(core, min(o1, min(o2, o3)));
  }

  vec3 calcAstraNormal(vec3 p, float t) {
    vec2 e = vec2(0.0025, 0.0);
    return normalize(vec3(
      sdAstraSculpture(p + e.xyy, t) - sdAstraSculpture(p - e.xyy, t),
      sdAstraSculpture(p + e.yxy, t) - sdAstraSculpture(p - e.yxy, t),
      sdAstraSculpture(p + e.yyx, t) - sdAstraSculpture(p - e.yyx, t)
    ));
  }

  vec3 sampleAuroraSky(vec3 rd, float t) {
    vec3 col = mix(vec3(0.010, 0.022, 0.052), vec3(0.002, 0.006, 0.016), clamp(rd.y * 1.4, 0.0, 1.0));
    vec2 auv = rd.xz / max(0.16, abs(rd.y) + 0.28);
    float a1 = fbm(auv * 0.80 + vec2(t * 0.12, -t * 0.06));
    float a2 = fbm(auv * 1.30 - vec2(t * 0.09, t * 0.10) + a1 * 1.15);
    float band = smoothstep(0.34, 0.84, a2) * smoothstep(0.01, 0.24, abs(rd.y)) * smoothstep(0.92, 0.24, abs(rd.y));
    vec3 aurCol = mix(vec3(0.12, 0.82, 0.98), vec3(0.48, 0.38, 1.0), a1);
    aurCol = mix(aurCol, vec3(1.0, 0.78, 0.42), smoothstep(0.70, 0.95, a2) * 0.42);
    col += aurCol * band * 0.72;

    // 锐利针点星空（无任何方块）
    vec2 sp = rd.xy / (abs(rd.z) + 0.42);
    vec3 st = pinpointStars(sp, 24.0, t) + pinpointStars(sp + 5.7, 48.0, t) * 0.6;
    col += st * smoothstep(0.02, 0.28, rd.y);
    return col;
  }

  vec3 renderShot6(vec2 uv, float lt) {
    float p = lt / 9.5;
    // 正确朝上坐标：sp.y = +1 为极光星穹与星辰雕塑，sp.y = -1 为镜面黑海！
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;

    vec3 ro = vec3(sin(lt * 0.16) * 0.28, 0.24, mix(4.3, 5.1, smoothstep(0.0, 1.0, p)));
    vec3 ta = vec3(0.0, 0.22, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.65 * ww);

    vec3 rayO = ro, rayD = rd;
    float reflAtten = 1.0;
    float waterRippleGlow = 0.0;
    float waterY = -0.78;
    float tWater = (waterY - ro.y) / rd.y;

    if (rd.y < -0.002 && tWater > 0.0 && tWater < 45.0) {
      vec3 wp = ro + rd * tWater;
      float wr = length(wp.xz);
      float conc = sin(wr * 9.5 - lt * 3.0) * exp(-wr * 0.34);
      float micro = (fbm(wp.xz * 2.4 + lt * 0.22) - 0.5) * 0.05;
      vec3 wn = normalize(vec3(wp.x / max(0.2, wr) * conc * 0.045 + micro, 1.0, wp.z / max(0.2, wr) * conc * 0.045 + micro));
      float fres = pow(1.0 - max(0.0, dot(-rd, wn)), 3.4);
      rayO = wp + wn * 0.02;
      rayD = reflect(rd, wn);
      reflAtten = mix(0.28, 0.82, fres) * exp(-tWater * 0.042);
      waterRippleGlow = max(0.0, conc) * exp(-wr * 0.32) * 0.52;
    }

    vec3 col = sampleAuroraSky(rayD, lt) * reflAtten;

    // 雕塑庄严悬停于画幅黄金上方 (0.0, 1.32, 0.0)，与下方 OPENAI · GPT-6.3 Astra 留出宽阔呼吸感
    vec3 scCenter = vec3(0.0, 1.32 + sin(lt * 1.4) * 0.035, 0.0);
    float t = 0.0, glow = 0.0;
    bool hit = false;
    vec3 hitPos = vec3(0.0);

    for (int i = 0; i < 60; i++) {
      vec3 pos = rayO + rayD * t;
      float d = sdAstraSculpture(pos - scCenter, lt);
      glow += 0.0062 / (0.026 + max(0.0, d) * max(0.0, d) * 18.0);
      if (d < 0.0022) { hit = true; hitPos = pos; break; }
      t += clamp(d * 0.78, 0.018, 0.42);
      if (t > 14.0) break;
    }

    if (hit) {
      vec3 n = calcAstraNormal(hitPos - scCenter, lt);
      vec3 rDir = reflect(rayD, n);
      vec3 env = sampleAuroraSky(rDir, lt);
      float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 3.0);
      float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.55, 0.85, 0.45)))), 52.0);
      float spec2 = pow(max(0.0, dot(rDir, normalize(vec3(-0.7, 0.25, -0.4)))), 22.0);
      vec3 chrome = env * 1.5 + vec3(0.42, 0.90, 1.0) * fres * 1.35
                  + vec3(1.0, 0.96, 0.88) * spec * 2.0
                  + vec3(0.55, 0.86, 1.0) * spec2 * 0.95;
      col = mix(col, chrome * reflAtten, 0.96);
    }

    col += mix(vec3(0.32, 0.86, 1.0), vec3(0.95, 0.82, 0.52), 0.28) * glow * reflAtten * 0.50;
    col += vec3(0.35, 0.86, 1.0) * waterRippleGlow;

    col += anamorphicFlare(uv, vec2(0.5, 0.26), 0.55 + 0.18 * sin(lt * 2.0), vec3(0.50, 0.92, 1.0));
    col += floatingEmbers(uv, lt, 0.26, vec3(0.55, 0.94, 1.0), vec3(1.0, 0.82, 0.46), 0.12);

    col *= 1.0 - smoothstep(8.1, 9.5, lt);
    return col;
  }

  vec3 acesToneMap(vec3 x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float t = uTime;
    vec3 col;

    float cutFlash = 0.0;
    float cuts[5] = float[5](7.5, 16.0, 25.5, 32.0, 36.5);
    for (int i = 0; i < 5; i++) {
      cutFlash = max(cutFlash, exp(-abs(t - cuts[i]) * 11.5));
    }

    if (t < 7.5) col = renderShot1(uv, t);
    else if (t < 16.0) col = renderShot2(uv, t - 7.5);
    else if (t < 25.5) col = renderShot3(uv, t - 16.0);
    else if (t < 32.0) col = renderShot4(uv, t - 25.5);
    else if (t < 36.5) col = renderShot5(uv, t - 32.0);
    else col = renderShot6(uv, t - 36.5);

    col += mix(vec3(0.55, 0.90, 1.0), vec3(1.0, 0.95, 0.85), 0.5) * cutFlash * 1.25;
    col = acesToneMap(col * 1.12);

    float vig = 1.0 - dot((uv - 0.5) * 1.25, (uv - 0.5) * 1.25) * 0.40;
    col *= clamp(vig, 0.56, 1.0);

    float grain = (hash12(gl_FragCoord.xy + fract(t * 17.3) * 511.0) - 0.5) * 0.024;
    col = clamp(col + grain, 0.0, 1.0);

    float edgeDark = smoothstep(0.0, 0.04, uv.y) * smoothstep(1.0, 0.96, uv.y);
    col *= mix(0.75, 1.0, edgeDark);

    fragColor = vec4(col, 1.0);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('GLSL compile error:\n' + gl.getShaderInfoLog(s));
    }
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error('GLSL link error:\n' + gl.getProgramInfoLog(prog));
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  function loadTex(dataUrl, unit) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        res(tex);
      };
      img.onerror = rej;
      img.src = dataUrl;
    });
  }

  await Promise.all([
    loadTex(plates.kf01, 0),
    loadTex(plates.kf02, 1),
    loadTex(plates.kf04, 2)
  ]);

  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTex1'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTex2'), 1);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTex4'), 2);
  gl.uniform2f(gl.getUniformLocation(prog, 'uRes'), canvas.width, canvas.height);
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
