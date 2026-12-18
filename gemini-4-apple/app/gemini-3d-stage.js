/* =========================================================================
   gemini-3d-stage.js —— Google DeepMind Gemini 4 真 3D 空间硬件层 + 3D Bento Wall
   ========================================================================= */
window.createGemini3DStage = function (stageEl, overlayCanvas) {
  'use strict';

  const ctx = overlayCanvas.getContext('2d');
  const W = 1080, H = 1080;
  const BEAT = 60 / 128; // 0.46875s
  const TOTAL = 72 * BEAT;

  const FONT_EN = '"Google Sans","SF Pro Display","Segoe UI","Helvetica Neue",Arial,sans-serif';
  const FONT_CN = '"PingFang SC","Microsoft YaHei UI","HarmonyOS Sans SC","Segoe UI",sans-serif';
  const FONT_MONO = '"SF Mono","Cascadia Mono","JetBrains Mono",Consolas,monospace';

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const outExpo = x => x >= 1 ? 1 : (x <= 0 ? 0 : 1 - Math.pow(2, -10 * x));
  const inOutCubic = x => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

  function spring(t, w = 13.5, z = 0.66) {
    if (t <= 0) return 0;
    const wd = w * Math.sqrt(Math.max(0.001, 1 - z * z));
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  }

  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function geminiSpectrum(c, x0, y0, x1, y1, shift = 0) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    const cols = ['#4285F4', '#6E72F0', '#9B72CB', '#D96570', '#F59E3E', '#24D2FF'];
    for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, cols[(i + Math.floor(shift)) % cols.length]);
    return g;
  }

  /* ================== 真 CSS 3D 硬件结构（Act 3 元素展示台 + Act 5 3D Gemini Bento 墙） ================== */
  stageEl.innerHTML = `
    <!-- ACT 3: 真 3D 倾斜悬浮铝合金元素工作站（Carbon · Neon · Hydrogen） -->
    <div id="g3-scene" class="s3d-scene">
      <div id="g3-slab" class="s3d-slab">
        <div class="slab-back" style="transform:translateZ(-18px)"></div>
        <div class="slab-back" style="transform:translateZ(-14px)"></div>
        <div class="slab-back" style="transform:translateZ(-10px)"></div>
        <div class="slab-back" style="transform:translateZ(-6px)"></div>
        <div class="slab-back" style="transform:translateZ(-2px)"></div>
        <div class="slab-front">
          <canvas id="g3-screen" width="820" height="540"></canvas>
          <div id="g3-glare" class="slab-glare"></div>
        </div>
        <div class="g3-float-badge"><i></i>ELEMENTAL ARCHITECTURE · 4.0</div>
        <div class="g3-pills">
          <div id="g3-p0" class="g3-pill"><span style="background:#4285F4"></span><div><b>Carbon · 深度推理</b><em>FRONTIER · 77.4% HLE</em></div></div>
          <div id="g3-p1" class="g3-pill"><span style="background:#9B72CB"></span><div><b>Neon · 工程旗舰</b><em>PRODUCTION · 70.9% VALS</em></div></div>
          <div id="g3-p2" class="g3-pill"><span style="background:#24C6DC"></span><div><b>Hydrogen · 极速引擎</b><em>HIGH-THROUGHPUT AGENT</em></div></div>
        </div>
      </div>
    </div>

    <!-- ACT 5: 真 3D 倾斜飞越 Google Gemini 4 BENTO WALL -->
    <div id="g5-scene" class="s3d-scene">
      <div id="g5-wall" class="bento-wall">
        <div id="gb1" class="bento-card b-hero">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">UNIFIED MULTIMODAL CONTEXT</div>
            <div id="gb1-num" class="b-big-grad">1,048,576</div>
            <div class="b-sub">全系标配 1M 统一上下文 · 文本 / 图像 / 音频 / 视频原生贯通</div>
          </div>
        </div>
        <div id="gb2" class="bento-card b-gblue">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">ELEMENT 06 · CARBON</div>
            <div class="b-big-w">77.4%</div>
            <div class="b-sub-sm">HLE 深度科研推理</div>
          </div>
        </div>
        <div id="gb3" class="bento-card b-white">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">THINKING EFFORT</div>
            <div class="b-xhigh">XHIGH</div>
            <div class="b-big-d">4-Level Adaptive</div>
          </div>
        </div>
        <div id="gb4" class="bento-card b-gemini">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">ELEMENT 10 · NEON</div>
            <div class="b-big-w">65.2%</div>
            <div class="b-sub">Terminal-Bench 4.1 代理编程 · 兼顾深度与效率</div>
          </div>
        </div>
        <div id="gb5" class="bento-card b-white">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">IMPLICIT CONTEXT CACHING</div>
            <div id="gb5-bars" class="b-bars">${Array.from({ length: 11 }, () => '<i></i>').join('')}</div>
            <div class="b-cn-d">4K+ 自动上下文缓存加速</div>
          </div>
        </div>
        <div id="gb6" class="bento-card b-dark">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">ELEMENT 01 · HYDROGEN</div>
            <div class="b-big-w">1M</div>
            <div class="b-cyan">极速高并发 · 后台超长解码</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const g3Scene = stageEl.querySelector('#g3-scene');
  const g3Slab = stageEl.querySelector('#g3-slab');
  const g3Glare = stageEl.querySelector('#g3-glare');
  const g3Screen = stageEl.querySelector('#g3-screen');
  const s3Ctx = g3Screen.getContext('2d');
  const g3Pills = [stageEl.querySelector('#g3-p0'), stageEl.querySelector('#g3-p1'), stageEl.querySelector('#g3-p2')];

  const g5Scene = stageEl.querySelector('#g5-scene');
  const g5Wall = stageEl.querySelector('#g5-wall');
  const gb1Num = stageEl.querySelector('#gb1-num');
  const gb5Bars = Array.from(stageEl.querySelectorAll('#gb5-bars i'));
  const gbCards = [1, 2, 3, 4, 5, 6].map(i => stageEl.querySelector('#gb' + i));
  const gbGlares = Array.from(stageEl.querySelectorAll('.b-glare'));

  /* Act 3 屏幕内：Carbon / Neon / Hydrogen 三大元素 3D 原子轨道实时演示！ */
  function drawAct3Screen(t, lt, kickPulse) {
    const sw = 820, sh = 540;
    s3Ctx.fillStyle = '#070B16';
    s3Ctx.fillRect(0, 0, sw, sh);

    const vpX = 20, vpY = 20, vpW = sw - 40, vpH = 356;
    const vg = s3Ctx.createLinearGradient(vpX, vpY, vpX + vpW, vpY + vpH);
    vg.addColorStop(0, '#071430'); vg.addColorStop(0.5, '#11163A'); vg.addColorStop(1, '#1D1032');
    s3Ctx.fillStyle = vg;
    rrect(s3Ctx, vpX, vpY, vpW, vpH, 24); s3Ctx.fill();

    s3Ctx.save();
    rrect(s3Ctx, vpX, vpY, vpW, vpH, 24); s3Ctx.clip();

    /* 3D 透视网格底面 */
    s3Ctx.strokeStyle = 'rgba(100,175,255,0.12)';
    s3Ctx.lineWidth = 1;
    const horY = vpY + 195;
    for (let i = -8; i <= 8; i++) {
      s3Ctx.beginPath();
      s3Ctx.moveTo(vpX + vpW / 2 + i * 28, horY);
      s3Ctx.lineTo(vpX + vpW / 2 + i * 165, vpY + vpH + 10);
      s3Ctx.stroke();
    }
    for (let k = 0; k < 6; k++) {
      const f = ((k / 6) + lt * 0.42) % 1;
      const y = horY + Math.pow(f, 1.8) * (vpY + vpH - horY);
      s3Ctx.beginPath(); s3Ctx.moveTo(vpX, y); s3Ctx.lineTo(vpX + vpW, y); s3Ctx.stroke();
    }

    /* 三大元素 3D 轨道球（Hydrogen · Neon · Carbon）按 Z 深度旋转公转！ */
    const elements = [
      { sym: 'H',  no: '01', name: 'Hydrogen', ph: 0.0,           c1: '#52F2FF', c2: '#0077ED', r: 44 },
      { sym: 'Ne', no: '10', name: 'Neon',     ph: Math.PI * 2/3, c1: '#C878FF', c2: '#5B42F3', r: 52 },
      { sym: 'C',  no: '06', name: 'Carbon',   ph: Math.PI * 4/3, c1: '#FF7EA2', c2: '#4285F4', r: 58 }
    ];
    const items = elements.map(el => {
      const a = el.ph + lt * 1.15;
      const z = Math.cos(a); // -1..1
      const sc = 0.80 + (z + 1) * 0.22;
      return {
        ...el,
        x: vpX + vpW / 2 + Math.sin(a) * 235,
        y: vpY + 186 + Math.sin(a * 2) * 26 - z * 18,
        r: el.r * sc * (1 + kickPulse * 0.04),
        z
      };
    }).sort((a, b) => a.z - b.z);

    /* 连接三元素的星光引力轨道椭圆 */
    s3Ctx.strokeStyle = 'rgba(130,190,255,0.22)';
    s3Ctx.lineWidth = 2;
    s3Ctx.beginPath();
    s3Ctx.ellipse(vpX + vpW / 2, vpY + 188, 240, 62, 0, 0, Math.PI * 2);
    s3Ctx.stroke();

    items.forEach(it => {
      /* 地面投影 */
      s3Ctx.fillStyle = 'rgba(0,0,0,0.42)';
      s3Ctx.beginPath();
      s3Ctx.ellipse(it.x, vpY + vpH - 34, it.r * 0.95, it.r * 0.22, 0, 0, Math.PI * 2);
      s3Ctx.fill();

      /* 3D 金属玻璃球体 */
      const g = s3Ctx.createRadialGradient(it.x - it.r * 0.34, it.y - it.r * 0.36, it.r * 0.06, it.x, it.y, it.r);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.28, it.c1);
      g.addColorStop(0.75, it.c2);
      g.addColorStop(1, '#080C20');
      s3Ctx.fillStyle = g;
      s3Ctx.beginPath(); s3Ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); s3Ctx.fill();

      /* 元素符号与原子序数 */
      s3Ctx.textAlign = 'center'; s3Ctx.textBaseline = 'middle';
      s3Ctx.fillStyle = '#FFFFFF';
      s3Ctx.font = `800 ${Math.round(it.r * 0.68)}px ${FONT_EN}`;
      s3Ctx.fillText(it.sym, it.x, it.y + 2);

      s3Ctx.fillStyle = 'rgba(255,255,255,0.72)';
      s3Ctx.font = `600 ${Math.round(it.r * 0.24)}px ${FONT_MONO}`;
      s3Ctx.fillText(it.no, it.x, it.y - it.r * 0.56);
    });

    s3Ctx.fillStyle = 'rgba(255,255,255,0.72)';
    s3Ctx.font = `600 13px ${FONT_MONO}`;
    s3Ctx.textAlign = 'right';
    s3Ctx.fillText('1M UNIFIED CONTEXT  ·  ALL TIERS', vpX + vpW - 22, vpY + 34);
    s3Ctx.restore();

    /* 下半部多模态流条（Text · Code · Image · Audio · Video 同步律动） */
    const dockY = vpY + vpH + 16;
    s3Ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rrect(s3Ctx, vpX, dockY, vpW, 128, 22); s3Ctx.fill();

    s3Ctx.fillStyle = 'rgba(255,255,255,0.54)';
    s3Ctx.font = `600 12px ${FONT_MONO}`;
    s3Ctx.textAlign = 'left';
    s3Ctx.fillText('NATIVE MULTIMODAL STREAM · TEXT · CODE · IMAGE · AUDIO · VIDEO', vpX + 22, dockY + 26);

    const bCols = ['#4285F4', '#6E72F0', '#9B72CB', '#D96570', '#FBBC05', '#34A853'];
    for (let i = 0; i < 30; i++) {
      const env = Math.sin((i / 29) * Math.PI);
      const wv = 0.25 + 0.75 * Math.abs(Math.sin(t * 9.8 + i * 0.52) * Math.cos(t * 4.0 - i * 0.28));
      const bh = 14 + (62 * wv + kickPulse * 22) * (0.35 + 0.65 * env);
      const cx = vpX + 26 + i * ((vpW - 52) / 29);
      s3Ctx.fillStyle = bCols[i % bCols.length];
      rrect(s3Ctx, cx - 5, dockY + 78 - bh / 2, 10, bh, 5); s3Ctx.fill();
    }
  }

  return {
    duration: TOTAL,
    render(t) {
      t = clamp(t, 0, TOTAL - 0.0001);
      const b = t / BEAT;
      const kickPulse = Math.exp(-(b % 1) * 8.0);

      ctx.clearRect(0, 0, W, H);
      g3Scene.style.display = 'none';
      g5Scene.style.display = 'none';

      /* ---------- ACT 1 (Beats 0..8): "Don't Blink" 元素级快剪开场 ---------- */
      if (b < 8.0) {
        const bi = Math.floor(b);
        const bt = t - bi * BEAT;
        const sp = spring(bt, 24, 0.62);

        if (b < 5.0) {
          const words = [
            { txt: 'Meet', fg: '#1D1D1F', sparkle: true },
            { txt: 'the elements', fg: 'grad' },
            { txt: 'of intelligence.', fg: '#1D1D1F', ring: true },
            { txt: 'Think deeper.', fg: '#FFFFFF', bars: true },
            { txt: 'Move faster.', fg: '#1D1D1F', lines: true }
          ];
          const w = words[bi];

          if (w.ring) {
            ctx.save();
            ctx.strokeStyle = geminiSpectrum(ctx, 120, 120, 960, 960, 1);
            ctx.lineWidth = lerp(64, 10, outExpo(bt / BEAT));
            ctx.globalAlpha = 0.26;
            ctx.beginPath(); ctx.arc(W / 2, H / 2, lerp(40, 470, outExpo(bt / BEAT)), 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (w.bars) {
            const cols = ['#4285F4', '#5A78F6', '#846CE2', '#A867C6', '#D96570', '#F08054', '#FBBC05', '#34A853', '#4285F4'];
            for (let i = 0; i < 9; i++) {
              const bx = W / 2 + (i - 4) * 58;
              const bh = 60 + 240 * Math.abs(Math.sin(t * 14 + i * 0.72)) * clamp(sp, 0, 1.2);
              ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.30;
              rrect(ctx, bx - 16, H / 2 - bh / 2, 32, bh, 16); ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          if (w.lines) {
            ctx.save();
            const p = outExpo(bt / BEAT);
            for (let k = 0; k < 5; k++) {
              const y = 340 + k * 100;
              const x0 = lerp(-300, 1080, clamp(p * 1.4 - k * 0.08, 0, 1));
              ctx.fillStyle = geminiSpectrum(ctx, x0 - 360, y, x0, y, k);
              ctx.globalAlpha = 0.22;
              rrect(ctx, x0 - 360, y - 7, 360, 14, 7); ctx.fill();
            }
            ctx.restore();
          }

          const sc = lerp(bi % 2 === 0 ? 1.46 : 0.68, 1.0, sp);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = w.fg === 'grad' ? geminiSpectrum(ctx, -440, 0, 440, 0, t * 3) : w.fg;
          ctx.font = `700 ${bi === 0 ? 180 : (bi === 2 ? 124 : 138)}px ${FONT_EN}`;
          ctx.fillText(w.txt, w.sparkle ? -34 : 0, 0);
          if (w.sparkle) {
            const dy = -120 * Math.pow(Math.max(0, 1 - bt * 4.5), 2);
            const rotIn = lerp(-Math.PI * 0.42, 0, clamp(sp, 0, 1.05));
            window.GEMINI_LOGO.draw(ctx, 240, 34 + dy, 68 * clamp(sp, 0, 1.2), 'brand', rotIn, 1);
          }
          ctx.restore();
        } else if (b < 7.0) {
          const subIdx = clamp(Math.floor((b - 5) * 2), 0, 3);
          const subT = ((b - 5) * 2 - subIdx) * (BEAT * 0.5);
          const ssp = spring(subT, 32, 0.65);
          const flashes = [
            { fg: '#FFFFFF', big: 'Carbon', sub: 'ELEMENT 06 · 77.4% HLE' },
            { fg: '#FFFFFF', big: 'Neon', sub: 'ELEMENT 10 · 70.9% VALS' },
            { fg: '#1D1D1F', big: 'Hydrogen', sub: 'ELEMENT 01 · ULTRA FAST' },
            { fg: '#5AA8FF', big: '1M', sub: 'UNIFIED MULTIMODAL CONTEXT' }
          ];
          const f = flashes[subIdx];
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.36, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = f.fg;
          ctx.font = `800 ${subIdx === 2 ? 156 : 186}px ${FONT_EN}`;
          ctx.fillText(f.big, 0, -16);
          ctx.globalAlpha = 0.74;
          ctx.font = `600 24px ${FONT_MONO}`;
          ctx.fillText(f.sub, 0, 108);
          ctx.restore();
        } else {
          const p = b - 7.0;
          if (p > 0.74) {
            ctx.fillStyle = `rgba(255,255,255,${((p - 0.74) / 0.26) * 0.82})`;
            ctx.fillRect(0, 0, W, H);
          }
        }
      }

      /* ---------- ACT 2 (Beats 8..16): 3D 蓝宝石晶雕 Gemini 星芒主标 ---------- */
      else if (b < 16.0) {
        const lt = t - 8 * BEAT;
        const tSp = spring(lt - 0.28, 12, 0.74);
        if (tSp > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 76;
          ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 24;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 120px ${FONT_EN}`;
          ctx.fillText('Gemini 4', W / 2, 718 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.60, 12, 0.76);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            const gSub = ctx.createLinearGradient(250, 804, 830, 804);
            gSub.addColorStop(0.0, '#4C93FF');
            gSub.addColorStop(0.5, '#A978E8');
            gSub.addColorStop(1.0, '#EB6B88');
            ctx.fillStyle = gSub;
            ctx.font = `600 34px ${FONT_CN}`;
            ctx.fillText('新一代元素级多模态智能家族', W / 2, 804 + (1 - sSp) * 36);
            ctx.fillStyle = 'rgba(245,245,247,0.56)';
            ctx.font = `500 16.5px ${FONT_MONO}`;
            ctx.fillText('CARBON  ·  NEON  ·  HYDROGEN  ·  GOOGLE DEEPMIND', W / 2, 864 + (1 - sSp) * 26);
          }
          ctx.restore();
        }
        const flash = Math.exp(-lt * 9.0);
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(255,255,255,${flash * 0.78})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      /* ---------- ACT 3 (Beats 16..28): 真 3D 倾斜悬浮元素工作站 ---------- */
      else if (b < 28.0) {
        const lt = t - 16 * BEAT;
        const hSp = spring(lt - 0.04, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `700 62px ${FONT_EN}`;
        ctx.fillText('Three elements. Infinite scale.', W / 2, 114 + (1 - hSp) * 40);
        ctx.fillStyle = '#5F6368';
        ctx.font = `500 25px ${FONT_CN}`;
        ctx.fillText('Carbon 深度科研 · Neon 工程旗舰 · Hydrogen 极速执行', W / 2, 174 + (1 - hSp) * 28);
        ctx.restore();

        g3Scene.style.display = 'flex';
        drawAct3Screen(t, lt, kickPulse);

        const inSp = spring(lt - 0.08, 10.5, 0.68);
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotY = lerp(-24, 16, prog);
        const rotX = lerp(16, 5, prog);
        const rotZ = lerp(-2.5, 1.8, prog);
        const zFly = lerp(-420, 0, clamp(inSp, 0, 1.05));
        const sc = lerp(0.75, 0.94, clamp(inSp, 0, 1.05));

        g3Slab.style.opacity = clamp(inSp * 1.8, 0, 1);
        g3Slab.style.transform = `translate3d(0px, 54px, ${zFly.toFixed(1)}px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
        g3Glare.style.transform = `translateX(${lerp(-45, 55, prog).toFixed(1)}%) skewX(-24deg)`;

        [0.95, 1.35, 1.75].forEach((at, i) => {
          const ps = spring(lt - at, 15, 0.64);
          g3Pills[i].style.opacity = clamp(ps * 1.6, 0, 1);
          g3Pills[i].style.transform = `translate3d(0px, ${((1 - ps) * 65).toFixed(1)}px, 68px)`;
        });
      }

      /* ---------- ACT 4 (Beats 28..40): 3D 思维强度推杆 (LOW -> XHIGH) & 3D 推理三环 ---------- */
      else if (b < 40.0) {
        const lt = t - 28 * BEAT;
        const hSp = spring(lt - 0.06, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#F5F5F7';
        ctx.font = `700 64px ${FONT_EN}`;
        ctx.fillText('Dial up the thinking.', W / 2, 118 + (1 - hSp) * 38);
        ctx.fillStyle = 'rgba(245,245,247,0.58)';
        ctx.font = `500 24px ${FONT_CN}`;
        ctx.fillText('四档自适应思考深度 · 按需拉满 XHIGH 深度推理算力', W / 2, 178 + (1 - hSp) * 26);
        ctx.restore();

        if (lt < 1.65) {
          const lvls = ['LOW', 'MEDIUM', 'HIGH', 'XHIGH'];
          const curIdx = lt < 0.22 ? 0 : (lt < 0.54 ? 1 : (lt < 0.88 ? 2 : 3));
          ctx.save();
          ctx.globalAlpha = 1 - inv(1.38, 1.65, lt);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          lvls.forEach((lv, i) => {
            const x = W / 2 + (i - 1.5) * 184;
            const act = i === curIdx;
            ctx.fillStyle = act ? (i === 3 ? '#FF6B9E' : '#5AA8FF') : 'rgba(245,245,247,0.34)';
            ctx.font = `${act ? 700 : 500} ${act ? 24 : 18}px ${FONT_MONO}`;
            ctx.fillText(lv, x, 756);
          });
          ctx.restore();
        } else {
          const ltB = lt - 1.65;
          const dSp = spring(ltB, 12, 0.70);
          ctx.save();
          ctx.globalAlpha = clamp(dSp * 1.5, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.82)'; ctx.shadowBlur = 22;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 68px ${FONT_EN}`;
          ctx.fillText('XHIGH', W / 2, 526);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
          ctx.fillStyle = '#6FB2FF';
          ctx.font = `600 15px ${FONT_MONO}`;
          ctx.fillText('ADAPTIVE REASONING ENGINE', W / 2, 580);
          ctx.restore();

          const steps = [
            { cn: '1M 上下文', en: 'CONTEXT', at: 0.45 },
            { cn: '隐式缓存', en: 'CACHING', at: 1.15 },
            { cn: '多步推演', en: 'THINKING', at: 1.85 },
            { cn: '长程解码', en: 'DECODE', at: 2.55 }
          ];
          steps.forEach((st, i) => {
            const sSp = spring(ltB - st.at, 16, 0.62);
            if (sSp <= 0) return;
            const bw = 216, bh = 84, gap = 22;
            const bx = W / 2 - (bw * 4 + gap * 3) / 2 + i * (bw + gap);
            const by = 876 + (1 - sSp) * 65;
            ctx.save();
            ctx.globalAlpha = clamp(sSp * 1.5, 0, 1);
            ctx.fillStyle = 'rgba(255,255,255,0.09)';
            ctx.strokeStyle = 'rgba(255,255,255,0.20)';
            ctx.lineWidth = 1.2;
            rrect(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#4285F4';
            ctx.beginPath(); ctx.arc(bx + 32, by + bh / 2, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(bx + 26, by + bh / 2); ctx.lineTo(bx + 30.5, by + bh / 2 + 4.5); ctx.lineTo(bx + 38.5, by + bh / 2 - 4.5);
            ctx.stroke();
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF'; ctx.font = `600 20px ${FONT_CN}`;
            ctx.fillText(st.cn, bx + 58, by + 32);
            ctx.fillStyle = 'rgba(255,255,255,0.48)'; ctx.font = `600 11px ${FONT_MONO}`;
            ctx.fillText(st.en + ' · ON', bx + 58, by + 56);
            ctx.restore();
          });
        }
      }

      /* ---------- ACT 5 (Beats 40..52): 真 3D 倾斜飞越 Google Gemini 4 Bento Wall ---------- */
      else if (b < 52.0) {
        const lt = t - 40 * BEAT;
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `700 44px ${FONT_EN}`;
        ctx.fillText('Every modality. One architecture.', W / 2, 74);
        ctx.restore();

        g5Scene.style.display = 'flex';
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotX = lerp(26, 8, prog);
        const rotY = lerp(-24, 16, prog);
        const rotZ = lerp(-4.5, 2.5, prog);
        const sc = lerp(0.96, 0.90, prog);

        g5Wall.style.transform = `translate3d(0px, 34px, -40px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        const ats = [0.02, 0.20, 0.38, 0.56, 0.74, 0.92];
        gbCards.forEach((card, i) => {
          const sp = spring(lt - ats[i], 13, 0.66);
          const z = lerp(-360, 0, clamp(sp, 0, 1.08));
          const y = lerp(70, 0, clamp(sp, 0, 1.06));
          card.style.opacity = clamp(sp * 1.8, 0, 1);
          card.style.transform = `translate3d(0px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
        });

        const glPos = lerp(-120, 140, prog);
        gbGlares.forEach((g, i) => {
          g.style.transform = `translateX(${(glPos + i * 18).toFixed(1)}%) skewX(-24deg)`;
        });

        gb1Num.textContent = Math.round(1048576 * outExpo(inv(0.1, 2.0, lt))).toLocaleString('en-US');
        gb5Bars.forEach((bar, i) => {
          const h = 22 + 72 * Math.abs(Math.sin(t * 10.5 + i * 0.65)) + kickPulse * 14;
          bar.style.height = h.toFixed(1) + 'px';
        });
      }

      /* ---------- ACT 6 (Beats 52..60): 白棚 3D 玻璃基准柱 + 两拍快切 ---------- */
      else if (b < 60.0) {
        const lt = t - 52 * BEAT;
        if (b < 58.0) {
          const hSp = spring(lt - 0.04, 14, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `700 80px ${FONT_EN}`;
          ctx.fillText('Frontier proven.', W / 2, 138 + (1 - hSp) * 38);
          ctx.fillStyle = '#5F6368';
          ctx.font = `500 26px ${FONT_CN}`;
          ctx.fillText('Google DeepMind 权威评测 · 突破前沿推理极限', W / 2, 206 + (1 - hSp) * 26);
          ctx.restore();

          const p1 = outExpo(inv(0.12, 1.27, lt));
          const p2 = outExpo(inv(0.85, 2.00, lt));
          const drawRow = (yLbl, title, sub, val, col, p) => {
            if (p <= 0.01) return;
            ctx.save();
            ctx.globalAlpha = clamp(p * 2.2, 0, 1);
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#1D1D1F';
            ctx.font = `700 30px ${FONT_EN}`;
            ctx.fillText(title, 96, yLbl);
            ctx.fillStyle = '#5F6368';
            ctx.font = `500 19px ${FONT_CN}`;
            ctx.fillText(sub, 96, yLbl + 34);

            ctx.textAlign = 'right';
            ctx.fillStyle = col;
            ctx.font = `800 66px ${FONT_EN}`;
            ctx.fillText((val * p).toFixed(1) + '%', W - 96, yLbl + 14);
            ctx.restore();
          };
          drawRow(338, 'HLE · Agents\' Last Exam', 'Gemini 4 Carbon · 深度科学与前沿推理', 77.4, '#1A73E8', p1);
          drawRow(832, 'Vals Index · Pro Work', 'Gemini 4 Neon · 专业工程 / 金融 / 法律评估', 70.9, '#B84A9A', p2);
        } else {
          const sub = Math.floor(b - 58.0);
          const ssp = spring((b - 58.0 - sub) * BEAT, 26, 0.62);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.38, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = sub === 0 ? '#FFFFFF' : '#1D1D1F';
          ctx.font = `800 ${sub === 0 ? 174 : 148}px ${FONT_EN}`;
          ctx.fillText(sub === 0 ? 'Deeper.' : 'Limitless.', 0, 0);
          ctx.restore();
        }
      }

      /* ---------- ACT 7 (Beats 60..72): 3D 蓝宝石星芒终章 -> 纯白官方 Google Gemini 谢幕页！ ---------- */
      else {
        const lt = t - 60 * BEAT;
        if (b < 67.5) {
          const tSp = spring(lt - 0.16, 12, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 58;
          ctx.shadowColor = 'rgba(0,0,0,0.78)'; ctx.shadowBlur = 24;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 116px ${FONT_EN}`;
          ctx.fillText('Gemini 4', W / 2, 704 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.44, 12, 0.75);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = geminiSpectrum(ctx, 240, 792, 840, 792, t);
            ctx.font = `600 38px ${FONT_CN}`;
            ctx.fillText('星河元素，重塑智能边界。', W / 2, 792 + (1 - sSp) * 32);
            ctx.fillStyle = 'rgba(245,245,247,0.62)';
            ctx.font = `500 22px ${FONT_EN}`;
            ctx.fillText('Available now.', W / 2, 862 + (1 - sSp) * 22);
          }
          ctx.restore();

          const flash = Math.exp(-lt * 10.0);
          if (flash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.78})`;
            ctx.fillRect(0, 0, W, H);
          }
        } else {
          /* 纯白经典谢幕页 + 100% 官方 Google Gemini 品牌星芒渐变 Logo！ */
          const et = lt - 7.5 * BEAT;
          const sp = spring(et, 15, 0.74);
          ctx.save();
          ctx.globalAlpha = clamp(sp * 1.6, 0, 1);
          const sc = lerp(0.88, 1.0, sp);
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -H / 2);

          const logoRot = lerp(-0.42, 0.0, clamp(sp, 0, 1.05));
          window.GEMINI_LOGO.draw(ctx, W / 2, 396, 166, 'brand', logoRot, 1.0);

          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `700 92px ${FONT_EN}`;
          ctx.fillText('Gemini 4', W / 2, 558);

          ctx.fillStyle = '#5F6368';
          ctx.font = `500 21px ${FONT_MONO}`;
          ctx.fillText('Gemini App   ·   AI Studio   ·   Vertex AI', W / 2, 632);

          /* 底部官方 Google DeepMind 锁版 */
          window.GEMINI_LOGO.draw(ctx, W / 2 - 122, 916, 26, 'brand', 0, 0.95);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `600 25px ${FONT_EN}`;
          ctx.fillText('Google DeepMind', W / 2 - 96, 918);
          ctx.restore();
        }
      }
    }
  };
};
