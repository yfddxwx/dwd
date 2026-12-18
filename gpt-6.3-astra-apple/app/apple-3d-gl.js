/* =========================================================================
   apple-3d-gl.js —— RTX GPU 实时 WebGL2 3D 苹果发布会 PBR 渲染引擎
   真正 3D 实体雕塑与棚拍光影：
   - Act 1 (0..3.75s):   3D 液态钛金 OpenAI 官方花结高速旋转切镜背景
   - Act 2 (3.75..7.5s): 3D 精工拉丝钛金 + 虹彩玻璃官方 OpenAI 花结雕塑 + 棚拍软箱高光 + 黑镜地面倒影
   - Act 3 (7.5..13.1s): 3D 柔光棚拍空间底景 + 悬浮微景深光斑（配合上层真 3D 倾斜悬浮钛金屏）
   - Act 4 (13.1..18.7s): 真 3D 精工玻璃拨动开关 -> 真 3D Apple Watch 钛金环 + 3 层错落 Z 深度发光玻璃圆环（40° 3D 轨道运镜！）
   - Act 5 (18.7..24.4s): 苹果浅灰 3D 柔光摄影棚底景（配合上层真 3D 倾斜穿行 Bento Grid 墙！）
   - Act 6 (24.4..28.1s): 真 3D 苹果白棚无影墙 + 2 根 3D 玻璃液态发光柱状体在钛金凹槽内立体挤出 + 真实地面投影与 3D 环绕相机！
   - Act 7 (28.1..33.75s): 3D 液态铬金官方 OpenAI 花结史诗旋转终章 -> 经典纯白谢幕页
   ========================================================================= */
window.createApple3DGL = function (canvas) {
  'use strict';

  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  if (!gl) throw new Error('WebGL2 required for 3D Apple Engine');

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
  uniform sampler2D uLogoSDF; // 官方 OpenAI 花结精确欧氏 SDF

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

  /* ---------- 精确读取官方 OpenAI 花结 512×512 丝滑 2D SDF 并 3D 镜面倒角挤出！ ---------- */
  float sampleOpenAI2D(vec2 p, float scale) {
    vec2 q = p / scale;
    vec2 uv = vec2(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5);
    vec2 clamped = clamp(uv, 0.002, 0.998);
    // 5-tap 极细平滑采样，让 3D 侧壁倒角达到 Blender 级镜面光滑！
    float eps = 0.0022;
    float s0 = texture(uLogoSDF, clamped).r;
    float s1 = texture(uLogoSDF, clamped + vec2(eps, 0.0)).r;
    float s2 = texture(uLogoSDF, clamped - vec2(eps, 0.0)).r;
    float s3 = texture(uLogoSDF, clamped + vec2(0.0, eps)).r;
    float s4 = texture(uLogoSDF, clamped - vec2(0.0, eps)).r;
    float norm = (s0 * 2.0 + s1 + s2 + s3 + s4) / 6.0;
    float dTex = (norm - 0.5) * 0.32; // rangeNorm = 0.16 * 2
    vec2 outBox = max(abs(uv - 0.5) - 0.495, 0.0);
    return (dTex + length(outBox)) * (2.0 * scale);
  }

  float sdOpenAI3D(vec3 p, float scale, float halfThick, float bevel) {
    float d2 = sampleOpenAI2D(p.xy, scale);
    vec2 w = vec2(d2 + bevel, abs(p.z) - (halfThick - bevel));
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - bevel;
  }

  /* ---------- 标准 3D 几何原语 ---------- */
  float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
  }

  /* 带角度截断的 3D 发光进度圆环（Apple Activity Ring 实体 3D 玻璃管！） */
  float sdArcTorus(vec3 p, float r, float thick, float progress) {
    // 绕 Z 轴平面（正面面向相机）从 12 点顺时针扫过
    float ang = atan(p.x, p.y); // -PI..PI, 0 在正上方
    if (ang < 0.0) ang += 2.0 * PI;
    float maxA = max(0.02, clamp(progress, 0.0, 1.0) * 2.0 * PI);
    if (ang <= maxA) {
      vec2 q = vec2(length(p.xy) - r, p.z);
      return length(q) - thick;
    }
    // 弧段两端圆帽端点距离
    vec3 pStart = vec3(0.0, r, 0.0);
    vec3 pEnd = vec3(sin(maxA) * r, cos(maxA) * r, 0.0);
    return min(length(p - pStart), length(p - pEnd)) - thick;
  }

  float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
  }

  float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
    return length(pa - ba * h) - r;
  }

  /* ---------- 苹果深色专业软箱摄影棚环境贴图（真实液态铬金反射灵魂！） ---------- */
  vec3 appleDarkStudioEnv(vec3 rd, float t) {
    vec3 col = vec3(0.018, 0.020, 0.030);
    // 顶部巨型柔光软箱条（制造苹果产品表面那条极具质感的银白高光带！）
    float topBox = smoothstep(0.45, 0.72, rd.y) * smoothstep(0.65, 0.15, abs(rd.x));
    col += vec3(1.15, 1.18, 1.25) * topBox * 1.45;
    // 右侧 Apple Intelligence 冰蓝-紫罗兰动态软箱
    vec3 rDir = normalize(vec3(cos(t * 0.9), 0.25, sin(t * 0.9)));
    float side1 = pow(max(0.0, dot(rd, rDir)), 6.0);
    col += vec3(0.12, 0.65, 1.35) * side1 * 1.5;
    // 左侧珊瑚粉-暖橙虹彩反光板
    vec3 lDir = normalize(vec3(-cos(t * 0.7), -0.15, -sin(t * 0.7)));
    float side2 = pow(max(0.0, dot(rd, lDir)), 5.0);
    col += vec3(1.25, 0.28, 0.68) * side2 * 1.25;
    // 柔和水平地平线银灰反射带
    col += vec3(0.20, 0.24, 0.34) * exp(-abs(rd.y) * 9.0);
    return col;
  }

  /* 苹果纯白摄影棚环境贴图（给 Act 6 白棚 3D 玻璃柱提供极度高级的明暗反射！） */
  vec3 appleWhiteStudioEnv(vec3 rd) {
    vec3 col = mix(vec3(0.86, 0.88, 0.92), vec3(0.98, 0.99, 1.0), smoothstep(-0.2, 0.7, rd.y));
    float topStrip = smoothstep(0.58, 0.85, rd.y) * smoothstep(0.5, 0.1, abs(rd.x));
    col += vec3(0.45) * topStrip;
    float sideEdge = exp(-abs(rd.x - 0.75) * 8.0) * 0.25;
    col -= vec3(0.18, 0.16, 0.12) * exp(-abs(rd.y + 0.05) * 14.0); // 优雅暗边凸显玻璃轮廓
    col += vec3(0.12, 0.22, 0.35) * sideEdge;
    return col;
  }

  /* 苹果圆角全屏流动虹彩光边（圆润无对角接缝，复刻 iPhone 16 Pro 屏幕光晕！） */
  vec3 gpuAppleEdgeGlow(vec2 uv, float t, float strength) {
    if (strength <= 0.005) return vec3(0.0);
    vec2 p = abs(uv - 0.5);
    // 圆角矩形有向距离（r = 0.08 柔和圆角）
    vec2 q = p - vec2(0.415);
    float rd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.085;
    // rd = 0 位于屏幕边缘，内部为负
    float edge = smoothstep(-0.11, 0.005, rd);
    float crisp = smoothstep(-0.022, 0.002, rd);
    float ang = atan(uv.y - 0.5, uv.x - 0.5) + t * 1.35;
    vec3 c1 = vec3(0.0, 0.58, 1.0);
    vec3 c2 = vec3(0.68, 0.32, 1.0);
    vec3 c3 = vec3(1.0, 0.22, 0.52);
    vec3 c4 = vec3(1.0, 0.58, 0.18);
    float m = fract(ang / (2.0 * PI));
    vec3 rainbow = m < 0.25 ? mix(c1, c2, m * 4.0)
                 : m < 0.50 ? mix(c2, c3, (m - 0.25) * 4.0)
                 : m < 0.75 ? mix(c3, c4, (m - 0.50) * 4.0)
                 :            mix(c4, c1, (m - 0.75) * 4.0);
    return rainbow * (edge * edge * 0.58 + crisp * 0.85) * strength;
  }

  /* =========================================================================
     SCENE A (Act 2 & Act 7): 真 3D 精工液态钛金官方 OpenAI 花结雕塑 + 苹果黑镜棚拍！
     ========================================================================= */
  vec3 transformLogoPos(vec3 p, float t, float yOff, float pitch, float yaw) {
    vec3 q = p - vec3(0.0, yOff, 0.0);
    q.xz = rot2(yaw) * q.xz;
    q.yz = rot2(pitch) * q.yz;
    return q;
  }

  float mapOpenAIScene(vec3 p, float t, float yOff, float pitch, float yaw, float sc) {
    vec3 q = transformLogoPos(p, t, yOff, pitch, yaw);
    return sdOpenAI3D(q, sc, 0.20 * sc, 0.045 * sc);
  }

  vec3 normOpenAIScene(vec3 p, float t, float yOff, float pitch, float yaw, float sc) {
    vec2 e = vec2(0.003, 0.0);
    return normalize(vec3(
      mapOpenAIScene(p + e.xyy, t, yOff, pitch, yaw, sc) - mapOpenAIScene(p - e.xyy, t, yOff, pitch, yaw, sc),
      mapOpenAIScene(p + e.yxy, t, yOff, pitch, yaw, sc) - mapOpenAIScene(p - e.yxy, t, yOff, pitch, yaw, sc),
      mapOpenAIScene(p + e.yyx, t, yOff, pitch, yaw, sc) - mapOpenAIScene(p - e.yyx, t, yOff, pitch, yaw, sc)
    ));
  }

  vec3 shadeOpenAIMetal(vec3 hp, vec3 rayD, float t, float yOff, float pitch, float yaw, float sc) {
    vec3 n = normOpenAIScene(hp, t, yOff, pitch, yaw, sc);
    vec3 rDir = reflect(rayD, n);
    vec3 env = appleDarkStudioEnv(rDir, t);
    float fres = pow(1.0 - max(0.0, dot(-rayD, n)), 3.0);
    vec3 keyDir = normalize(vec3(0.45, 0.82, 0.55));
    float spec = pow(max(0.0, dot(rDir, keyDir)), 64.0);
    float diff = max(0.0, dot(n, keyDir));
    vec3 irid = 0.55 + 0.45 * cos(6.2831 * (fres * 1.10 + t * 0.25 + vec3(0.0, 0.33, 0.67)));
    return env * 0.95 + vec3(0.76, 0.82, 0.90) * diff * 0.26
         + irid * fres * 1.05
         + vec3(1.0, 0.98, 0.96) * spec * 1.95;
  }

  vec3 render3DOpenAIHero(vec2 uv, float t, float lt, bool isFinale) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float beatPulse = exp(-fract(t / BEAT) * 8.0);

    // 弹性入场 + 始终保持在最帅的 3D 英雄三分之四侧角（±36°），正面花结与 3D 侧面厚度完美同框！
    float spIn = springVal(lt, 10.5, 0.64);
    float sc = (isFinale ? 1.08 : 1.12) * max(0.01, spIn) * (1.0 + beatPulse * 0.025);
    float yOff = 0.56;
    float yaw = isFinale
      ? sin(lt * 1.05 - 0.4) * 0.56
      : mix(-0.78, 0.42, outExpo(lt / 3.4)) + sin(lt * 1.5) * 0.14;
    float pitch = isFinale
      ? 0.14 + sin(lt * 1.1) * 0.07
      : mix(0.32, 0.10, outExpo(lt / 3.0));

    vec3 ro = vec3(0.0, 0.28, 4.35);
    vec3 ta = vec3(0.0, 0.12, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    vec3 bg = vec3(0.008, 0.010, 0.018);
    float halo = exp(-length(sp - vec2(0.0, 0.24)) * 2.0);
    vec3 haloTint = mix(vec3(0.06, 0.28, 0.55), vec3(0.45, 0.14, 0.52), 0.5 + 0.5 * sin(t * 1.3));
    bg += haloTint * halo * (0.48 + beatPulse * 0.18);

    float floorY = -0.82;
    float tFloor = rd.y < -0.002 ? (floorY - ro.y) / rd.y : 1e5;

    // 1. 优先从相机直接步进主 3D OpenAI 雕塑（彻底杜绝地平线切掉底部花瓣！）
    float dist = 0.0;
    bool hitLogo = false;
    vec3 hp = vec3(0.0);
    float glow = 0.0;
    float maxDist = min(10.0, tFloor);

    for (int i = 0; i < 72; i++) {
      vec3 pos = ro + rd * dist;
      float d = mapOpenAIScene(pos, t, yOff, pitch, yaw, sc);
      glow += 0.0042 / (0.036 + max(0.0, d) * max(0.0, d) * 26.0);
      if (d < 0.0016) { hitLogo = true; hp = pos; break; }
      dist += clamp(d * 0.85, 0.008, 0.35);
      if (dist > maxDist) break;
    }

    vec3 col = bg;
    if (hitLogo) {
      col = shadeOpenAIMetal(hp, rd, t, yOff, pitch, yaw, sc);
    } else if (tFloor < 22.0) {
      // 2. 命中黑曜石镜面舞台地板 -> 真实反射追踪完整 3D OpenAI 雕塑倒影！
      vec3 fp = ro + rd * tFloor;
      vec3 rO = fp + vec3(0.0, 0.01, 0.0);
      vec3 rD = reflect(rd, vec3(0.0, 1.0, 0.0));
      float fres = pow(1.0 - max(0.0, -rd.y), 2.8);
      float sh = smoothstep(0.15, 1.75, length(fp.xz));
      float rAtten = mix(0.14, 0.42, fres) * exp(-tFloor * 0.11) * (0.55 + 0.45 * sh);

      float rdTot = 0.0; bool rHit = false; vec3 rHp = vec3(0.0);
      for (int j = 0; j < 44; j++) {
        vec3 rp = rO + rD * rdTot;
        float d = mapOpenAIScene(rp, t, yOff, pitch, yaw, sc);
        if (d < 0.003) { rHit = true; rHp = rp; break; }
        rdTot += clamp(d * 0.9, 0.012, 0.4);
        if (rdTot > 8.0) break;
      }
      vec3 floorBase = vec3(0.006, 0.008, 0.014) + haloTint * exp(-length(fp.xz) * 0.55) * 0.08;
      col = rHit ? mix(floorBase, shadeOpenAIMetal(rHp, rD, t, yOff, pitch, yaw, sc), rAtten) : floorBase;
    }

    col += mix(vec3(0.25, 0.72, 1.0), vec3(0.95, 0.36, 0.78), 0.5 + 0.5 * sin(t * 1.6)) * glow * 0.28;
    col += gpuAppleEdgeGlow(uv, t, isFinale ? 0.95 : 0.88 + beatPulse * 0.14);
    return col;
  }

  /* =========================================================================
     SCENE B (Act 4 | 13.125s - 18.75s): 真 3D 钛金玻璃 iOS 开关 -> 3D Apple Watch 发光玻璃三环！
     ========================================================================= */
  float mapToggle3D(vec3 p, float togOn, out int m) {
    // 旋转斜角呈现超强 3D 立体厚度！
    float dTrack = sdCapsule(p, vec3(-0.68, 0.0, 0.0), vec3(0.68, 0.0, 0.0), 0.52);
    // 顶部凹槽雕刻
    float dGroove = sdCapsule(p - vec3(0.0, 0.0, 0.18), vec3(-0.66, 0.0, 0.0), vec3(0.66, 0.0, 0.0), 0.43);
    float chassis = max(dTrack, -dGroove);
    // 实心 3D 发光液态玻璃滑块球
    float tx = mix(-0.66, 0.66, clamp(togOn, 0.0, 1.06));
    float dKnob = length(p - vec3(tx, 0.0, 0.16)) - 0.40;
    if (dKnob < chassis) { m = 2; return dKnob; }
    m = 1;
    return chassis;
  }

  vec3 normToggle3D(vec3 p, float togOn) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapToggle3D(p + e.xyy, togOn, m) - mapToggle3D(p - e.xyy, togOn, m),
      mapToggle3D(p + e.yxy, togOn, m) - mapToggle3D(p - e.yxy, togOn, m),
      mapToggle3D(p + e.yyx, togOn, m) - mapToggle3D(p - e.yyx, togOn, m)
    ));
  }

  float mapChrono3D(vec3 p, float hrsProg, out int m) {
    vec3 q = p - vec3(0.0, 0.04, 0.0);
    // 外层精工拉丝钛金表圈（真 3D 立体倒角圆环）
    vec3 qB = q; qB.yz = rot2(PI * 0.5) * qB.yz;
    float dBezel = sdTorus(qB, vec2(1.42, 0.065));
    // 三层 Z 深度错落悬浮的 Apple Activity 3D 实体玻璃发光管！
    float dR1 = sdArcTorus(q - vec3(0.0, 0.0, 0.12), 1.20, 0.088, hrsProg);
    float dR2 = sdArcTorus(q - vec3(0.0, 0.0, 0.00), 0.98, 0.082, hrsProg * 1.15);
    float dR3 = sdArcTorus(q - vec3(0.0, 0.0, -0.12), 0.77, 0.076, hrsProg * 1.30);

    // 暗底凹槽轨道
    vec3 qT1 = q - vec3(0.0, 0.0, 0.12); qT1.yz = rot2(PI * 0.5) * qT1.yz;
    float dTr1 = sdTorus(qT1, vec2(1.20, 0.052));

    float d = dBezel; m = 1;
    if (dR1 < d) { d = dR1; m = 2; }
    if (dR2 < d) { d = dR2; m = 3; }
    if (dR3 < d) { d = dR3; m = 4; }
    if (dTr1 < d) { d = dTr1; m = 5; }
    return d;
  }

  vec3 normChrono3D(vec3 p, float hrsProg) {
    vec2 e = vec2(0.003, 0.0); int m;
    return normalize(vec3(
      mapChrono3D(p + e.xyy, hrsProg, m) - mapChrono3D(p - e.xyy, hrsProg, m),
      mapChrono3D(p + e.yxy, hrsProg, m) - mapChrono3D(p - e.yxy, hrsProg, m),
      mapChrono3D(p + e.yyx, hrsProg, m) - mapChrono3D(p - e.yyx, hrsProg, m)
    ));
  }

  vec3 renderAct43D(vec2 uv, float t, float lt) {
    vec2 sp = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0;
    float beatPulse = exp(-fract(t / BEAT) * 8.0);
    vec3 col = vec3(0.012, 0.014, 0.022);
    col += vec3(0.08, 0.18, 0.36) * exp(-length(sp) * 2.2) * 0.45;

    float phaseB = inOutCubic(clamp((lt - 1.48) / 0.42, 0.0, 1.0));

    if (phaseB < 0.5) {
      // 真 3D 钛金 iOS 拨动开关（从 35° 斜角高速摆正并啪嗒拨开！）
      float togOn = springVal(lt - 0.46, 18.0, 0.58);
      float sc = springVal(lt - 0.04, 14.0, 0.64) * (1.0 - phaseB * 1.4);
      float camYaw = mix(-0.62, 0.28, outExpo(lt / 1.55));
      float camPitch = mix(0.45, 0.16, outExpo(lt / 1.55));

      vec3 ro = vec3(sin(camYaw) * 4.2, sin(camPitch) * 4.2, cos(camYaw) * cos(camPitch) * 4.2);
      vec3 ww = normalize(-ro);
      vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
      vec3 vv = cross(uu, ww);
      vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.85 * ww);

      float dTot = 0.0; bool hit = false; int mat = 0; vec3 hp = vec3(0.0);
      for (int i = 0; i < 64; i++) {
        vec3 p = (ro + rd * dTot) / max(0.05, sc);
        float d = mapToggle3D(p, togOn, mat) * max(0.05, sc);
        if (d < 0.002) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.01, 0.35);
        if (dTot > 10.0) break;
      }
      if (hit) {
        vec3 n = normToggle3D(hp, togOn);
        vec3 rDir = reflect(rd, n);
        vec3 env = appleDarkStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.8, 0.6)))), 48.0);
        if (mat == 2) {
          // 瓷白精工 3D 球形滑块
          col = vec3(0.92, 0.94, 0.98) * (0.55 + 0.45 * max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.6)))))
              + env * fres * 0.55 + vec3(1.0) * spec * 1.4;
        } else {
          // 开关拨开后槽体亮起 Apple 虹彩发光！
          vec3 offMat = env * 0.45 + vec3(0.14, 0.15, 0.18);
          vec3 onGrad = mix(vec3(1.0, 0.32, 0.58), vec3(0.0, 0.72, 1.0), clamp(hp.x * 0.65 + 0.5, 0.0, 1.0));
          vec3 onMat = onGrad * 0.85 + env * fres * 0.75 + vec3(1.0) * spec * 1.1;
          col = mix(offMat, onMat, clamp(togOn, 0.0, 1.0));
        }
      }
    } else {
      // 真 3D Apple Watch Ultra 钛金圈 + 三层 Z 深度错落发光玻璃圆环（40° 3D 轨道运镜！）
      float ltB = lt - 1.65;
      float hrsProg = outExpo(clamp(ltB / 3.4, 0.0, 1.0));
      float sc = springVal(ltB, 11.0, 0.68);
      //  dramatic 3D camera orbit from 40° side -> sleek 12° angle!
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
        float d = mapChrono3D(p, hrsProg, mat) * max(0.05, sc);
        if (mat >= 2 && mat <= 4) {
          vec3 gc = mat == 2 ? vec3(0.05, 0.78, 1.0) : (mat == 3 ? vec3(0.85, 0.25, 0.75) : vec3(1.0, 0.68, 0.12));
          glowAcc += gc * (0.0028 / (0.025 + max(0.0, d) * 20.0));
        }
        if (d < 0.002) { hit = true; hp = p; break; }
        dTot += clamp(d * 0.85, 0.01, 0.35);
        if (dTot > 11.0) break;
      }
      if (hit) {
        vec3 n = normChrono3D(hp, hrsProg);
        vec3 rDir = reflect(rd, n);
        vec3 env = appleDarkStudioEnv(rDir, t);
        float fres = pow(1.0 - max(0.0, dot(-rd, n)), 3.0);
        float spec = pow(max(0.0, dot(rDir, normalize(vec3(0.4, 0.85, 0.55)))), 55.0);
        if (mat == 1) {
          // 拉丝钛金表圈
          col = env * 0.85 + vec3(0.35, 0.38, 0.42) * fres + vec3(1.0) * spec * 1.7;
        } else if (mat == 5) {
          col = vec3(0.08, 0.09, 0.12) + env * 0.25;
        } else {
          vec3 baseC = mat == 2 ? mix(vec3(0.0, 0.58, 1.0), vec3(0.22, 0.96, 1.0), 0.5 + 0.5 * hp.x)
                     : mat == 3 ? mix(vec3(0.62, 0.32, 1.0), vec3(1.0, 0.22, 0.52), 0.5 + 0.5 * hp.y)
                     :            mix(vec3(1.0, 0.54, 0.14), vec3(1.0, 0.86, 0.12), 0.5 + 0.5 * hp.x);
          // 发光玻璃管 3D 立体高光材质！
          col = baseC * (0.72 + 0.38 * max(0.0, dot(n, normalize(vec3(0.3, 0.7, 0.7)))))
              + env * fres * 0.65 + vec3(1.0) * spec * 1.8;
        }
      }
      col += glowAcc * 0.42;
    }

    col += gpuAppleEdgeGlow(uv, t, 0.48 + beatPulse * 0.18);
    return col;
  }

  /* =========================================================================
     SCENE C (Act 6 | 24.375s - 28.125s): 真 3D 苹果白棚无影墙 + 2 根 3D 玻璃液态发光柱状体！
     ========================================================================= */
  float mapBench3D(vec3 p, float p1, float p2, out int m) {
    // 地面 y = -0.95
    float dFloor = p.y + 0.95;
    // 凹槽底轨（浅银铝合金胶囊底座）
    float tr1 = sdCapsule(p, vec3(-1.45, 0.22, 0.0), vec3(1.45, 0.22, 0.0), 0.24);
    float tr2 = sdCapsule(p, vec3(-1.45, -0.46, 0.0), vec3(1.45, -0.46, 0.0), 0.24);
    // 两根 3D 悬浮发光玻璃圆柱体（从左向右真实立体挤出！）
    float xEnd1 = mix(-1.38, -1.45 + 2.90 * 0.673, p1);
    float xEnd2 = mix(-1.38, -1.45 + 2.90 * 0.717, p2);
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

    // 真实 3D 环绕推拉相机（凸显白棚里的实体圆柱玻璃厚度与地面柔和阴影！）
    float camYaw = mix(-0.36, 0.24, inOutCubic(clamp(lt / 2.8, 0.0, 1.0)));
    float camPitch = mix(0.24, 0.10, inOutCubic(clamp(lt / 2.8, 0.0, 1.0)));
    vec3 ro = vec3(sin(camYaw) * 4.5, 0.15 + sin(camPitch) * 3.8, cos(camYaw) * 4.5);
    vec3 ta = vec3(0.0, -0.04, 0.0);
    vec3 ww = normalize(ta - ro);
    vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
    vec3 vv = cross(uu, ww);
    vec3 rd = normalize(sp.x * uu + sp.y * vv + 1.90 * ww);

    vec3 col = mix(vec3(0.95, 0.96, 0.98), vec3(1.0), smoothstep(-0.2, 0.6, sp.y));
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
        // 苹果白棚柔光地面 + 柔和真实投影 + 彩色散射反射光！
        float sh = smoothstep(0.0, 1.4, length(hp.xz - vec2(-0.2, 0.0)));
        float barGlow = exp(-abs(hp.z) * 2.2) * smoothstep(1.8, -1.5, hp.x);
        col = vec3(0.96, 0.97, 0.99) * (0.88 + 0.12 * sh);
        col = mix(col, vec3(0.84, 0.88, 0.96), (1.0 - sh) * 0.35);
        col += mix(vec3(0.0, 0.55, 1.0), vec3(0.95, 0.28, 0.62), 0.5) * barGlow * 0.09;
      } else if (mat == 2) {
        // 浅银拉丝铝合金凹槽轨
        col = vec3(0.88, 0.90, 0.93) * (0.72 + 0.28 * diff) + vec3(1.0) * spec * 0.65;
      } else {
        // 3D 实体晶莹液态玻璃柱（Apple Electric Blue & Orchid-Pink）
        float u = clamp((hp.x + 1.45) / 2.2, 0.0, 1.0);
        vec3 baseC = mat == 3
          ? mix(vec3(0.0, 0.44, 0.92), vec3(0.14, 0.86, 1.0), u)
          : mix(vec3(0.52, 0.26, 0.98), vec3(1.0, 0.22, 0.50), u);
        vec3 env = appleWhiteStudioEnv(rDir);
        col = baseC * (0.65 + 0.42 * diff) + env * fres * 0.48 + vec3(1.0) * spec * 1.45;
      }
    }
    return col;
  }

  /* 浅色苹果 3D 柔光棚拍空间底景（给 Act 3 & Act 5 的真 3D 悬浮屏幕和 3D Bento 墙提供纵深空间感！） */
  vec3 renderAppleLight3DStudio(vec2 uv, float t) {
    vec2 d = uv - vec2(0.5, 0.42);
    vec3 col = mix(vec3(0.975, 0.978, 0.988), vec3(0.89, 0.91, 0.945), clamp(length(d) * 1.15, 0.0, 1.0));
    // 微妙移动的棚拍彩色环境反光晕（增添空间通透感）
    float a1 = exp(-length(uv - vec2(0.22 + sin(t * 0.7) * 0.08, 0.20)) * 2.8);
    float a2 = exp(-length(uv - vec2(0.80 + cos(t * 0.6) * 0.08, 0.82)) * 2.8);
    col += vec3(0.04, 0.14, 0.28) * a1 * 0.22 + vec3(0.24, 0.06, 0.22) * a2 * 0.18;
    return col;
  }

  void main() {
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    float t = uTime;
    float b = t / BEAT;
    vec3 col = vec3(0.0);

    if (b < 8.0) {
      // Act 1: Don't Blink 快剪背景（偶数拍纯白，奇数拍纯黑 + 3D 旋转 OpenAI 花结剪影光影！）
      int bi = int(floor(b));
      if (b >= 7.0) {
        // Beat 7: 3D OpenAI 花结旋转放大冲击进入 Act 2!
        col = render3DOpenAIHero(uv, t, (b - 7.0) * BEAT * 3.0, false);
      } else if (b >= 5.0) {
        int sub = int(floor((b - 5.0) * 2.0));
        col = sub == 1 ? vec3(0.0, 0.44, 0.89) : (sub == 2 ? vec3(1.0) : vec3(0.02));
      } else if (bi == 0 || bi == 2 || bi == 4) {
        col = vec3(0.985, 0.988, 0.995);
      } else {
        col = vec3(0.012, 0.014, 0.022) + gpuAppleEdgeGlow(uv, t, 0.85);
      }
    } else if (b < 16.0) {
      // Act 2: 真 3D 精工拉丝钛金官方 OpenAI 花结雕塑！
      col = render3DOpenAIHero(uv, t, t - 8.0 * BEAT, false);
    } else if (b < 28.0) {
      // Act 3: 苹果 3D 浅灰柔光棚拍底景（前景叠加真 3D 倾斜悬浮钛金屏）
      col = renderAppleLight3DStudio(uv, t);
    } else if (b < 40.0) {
      // Act 4: 真 3D 钛金开关 -> 真 3D 发光玻璃三环 Apple Watch 计时盘！
      col = renderAct43D(uv, t, t - 28.0 * BEAT);
    } else if (b < 52.0) {
      // Act 5: 苹果 3D 浅灰柔光棚拍底景（前景叠加真 3D 倾斜穿行 Bento Grid 墙）
      col = renderAppleLight3DStudio(uv, t);
    } else if (b < 60.0) {
      // Act 6: Beats 52..57.9 真 3D 白棚玻璃液态基准柱；Beats 58..59 黑白快剪
      if (b < 58.0) {
        col = renderAct63D(uv, t, t - 52.0 * BEAT);
      } else {
        col = b < 59.0 ? (vec3(0.01) + gpuAppleEdgeGlow(uv, t, 1.0)) : vec3(1.0);
      }
    } else {
      // Act 7: Beats 60..67.5 真 3D 液态铬金官方 OpenAI 花结终章；Beats 67.5..72 经典纯白谢幕页！
      if (b < 67.5) {
        col = render3DOpenAIHero(uv, t, t - 60.0 * BEAT, true);
      } else {
        col = vec3(1.0);
      }
    }

    // 轻微胶片防色带与柔滑色彩映射
    col = clamp(col, 0.0, 1.0);
    fragColor = vec4(col, 1.0);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error('Apple 3D GLSL error:\n' + gl.getShaderInfoLog(s));
    }
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error('Apple 3D Link error:\n' + gl.getProgramInfoLog(prog));
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  /* 毫秒级现场生成官方 OpenAI 花结 512×512 丝滑单通道 SDF 纹理并上传 RTX GPU！ */
  const sdf = window.OPENAI_LOGO.buildSDF(512);
  const sdfTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sdfTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sdf.size, sdf.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, sdf.data);

  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uLogoSDF'), 0);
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
