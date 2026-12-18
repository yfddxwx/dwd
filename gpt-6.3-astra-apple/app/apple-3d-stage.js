/* =========================================================================
   apple-3d-stage.js —— 真 3D 空间透视硬件层 + 3D Bento Wall + 官方 OpenAI 谢幕页
   配合底层 RTX WebGL2 3D PBR 渲染器，实现真正的苹果发布会级 3D 纵深与立体交互感！
   ========================================================================= */
window.createApple3DStage = function (stageEl, overlayCanvas) {
  'use strict';

  const ctx = overlayCanvas.getContext('2d');
  const W = 1080, H = 1080;
  const BEAT = 60 / 128; // 0.46875s
  const TOTAL = 72 * BEAT;

  const FONT_EN = '"SF Pro Display","Segoe UI","Helvetica Neue",Arial,sans-serif';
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

  function appleRainbow(c, x0, y0, x1, y1, shift = 0) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    const cols = ['#0090FF', '#7B61FF', '#D055FF', '#FF3B7F', '#FF942E', '#29D6FF'];
    for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, cols[(i + Math.floor(shift)) % cols.length]);
    return g;
  }

  /* ================== 构建真 CSS 3D 硬件结构（Act 3 悬浮钛金屏 + Act 5 3D Bento 墙） ================== */
  stageEl.innerHTML = `
    <!-- ACT 3: 真 3D 倾斜悬浮钛金媒体设备 + Z 轴悬浮胶囊 -->
    <div id="a3-scene" class="s3d-scene">
      <div id="a3-slab" class="s3d-slab">
        <!-- 6 层物理 Z 轴钛金边框厚度（旋转时清晰看见金属侧边！） -->
        <div class="slab-back" style="transform:translateZ(-18px)"></div>
        <div class="slab-back" style="transform:translateZ(-14px)"></div>
        <div class="slab-back" style="transform:translateZ(-10px)"></div>
        <div class="slab-back" style="transform:translateZ(-6px)"></div>
        <div class="slab-back" style="transform:translateZ(-2px)"></div>
        <div class="slab-front">
          <canvas id="a3-screen" width="820" height="540"></canvas>
          <div id="a3-glare" class="slab-glare"></div>
        </div>
        <!-- 浮出屏幕 Z=+54px 的 3D 悬浮 Live 标签与三枚能力药丸！ -->
        <div id="a3-float-badge" class="a3-float-badge"><i></i>ADAPTIVE 120 FPS</div>
        <div class="a3-pills">
          <div id="a3-p0" class="a3-pill"><span style="background:#0071E3"></span><div><b>原生视频帧理解</b><em>RAW VIDEO</em></div></div>
          <div id="a3-p1" class="a3-pill"><span style="background:#AF52DE"></span><div><b>原生声学直读</b><em>RAW AUDIO</em></div></div>
          <div id="a3-p2" class="a3-pill"><span style="background:#FF375F"></span><div><b>零外挂低延迟</b><em>ZERO STT</em></div></div>
        </div>
      </div>
    </div>

    <!-- ACT 5: 真 3D 苹果发布会 BENTO WALL（真实 3D 倾斜飞越 + 每张卡片实体厚度 + Z 悬浮立体文字！） -->
    <div id="a5-scene" class="s3d-scene">
      <div id="a5-wall" class="bento-wall">
        <div id="b1" class="bento-card b-hero">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">UNIFIED CONTEXT WINDOW</div>
            <div id="b1-num" class="b-big-grad">1.05M</div>
            <div class="b-sub">百万级 Token · 整座代码库与长视频一次吞吐</div>
          </div>
        </div>
        <div id="b2" class="bento-card b-blue">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">MAX INPUT</div>
            <div class="b-big-w">922K</div>
            <div id="b2-lines" class="b-lines"><i></i><i></i><i></i><i></i></div>
          </div>
        </div>
        <div id="b3" class="bento-card b-white">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">PERSISTENT</div>
            <div class="b-inf">∞</div>
            <div class="b-big-d">24 Hours</div>
          </div>
        </div>
        <div id="b4" class="bento-card b-purple">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">MAX OUTPUT GENERATION</div>
            <div class="b-big-w">128K</div>
            <div class="b-sub">单次输出整套工程架构与深度研究报告</div>
          </div>
        </div>
        <div id="b5" class="bento-card b-white">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">NATIVE MULTIMODAL</div>
            <div id="b5-bars" class="b-bars">${Array.from({ length: 11 }, () => '<i></i>').join('')}</div>
            <div class="b-cn-d">原生视频 + 原始音频</div>
          </div>
        </div>
        <div id="b6" class="bento-card b-dark">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">ADAPTIVE HIGH-FPS REPLAY</div>
            <div class="b-big-w">120fps</div>
            <div class="b-cyan">瞬时动作精准回放解析</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const a3Scene = stageEl.querySelector('#a3-scene');
  const a3Slab = stageEl.querySelector('#a3-slab');
  const a3Glare = stageEl.querySelector('#a3-glare');
  const a3Screen = stageEl.querySelector('#a3-screen');
  const s3Ctx = a3Screen.getContext('2d');
  const a3Pills = [stageEl.querySelector('#a3-p0'), stageEl.querySelector('#a3-p1'), stageEl.querySelector('#a3-p2')];

  const a5Scene = stageEl.querySelector('#a5-scene');
  const a5Wall = stageEl.querySelector('#a5-wall');
  const b1Num = stageEl.querySelector('#b1-num');
  const b5Bars = Array.from(stageEl.querySelectorAll('#b5-bars i'));
  const bCards = [1, 2, 3, 4, 5, 6].map(i => stageEl.querySelector('#b' + i));
  const bGlares = Array.from(stageEl.querySelectorAll('.b-glare'));

  /* Act 3 屏幕内 60fps 实时追踪与声波画布 */
  function drawAct3Screen(t, lt, kickPulse) {
    const sw = 820, sh = 540;
    s3Ctx.fillStyle = '#080A12';
    s3Ctx.fillRect(0, 0, sw, sh);

    /* 视频区 */
    const vpX = 20, vpY = 20, vpW = sw - 40, vpH = 352;
    const vg = s3Ctx.createLinearGradient(vpX, vpY, vpX + vpW, vpY + vpH);
    vg.addColorStop(0, '#07142E'); vg.addColorStop(0.5, '#131538'); vg.addColorStop(1, '#1E0D2E');
    s3Ctx.fillStyle = vg;
    rrect(s3Ctx, vpX, vpY, vpW, vpH, 24); s3Ctx.fill();

    s3Ctx.save();
    rrect(s3Ctx, vpX, vpY, vpW, vpH, 24); s3Ctx.clip();

    /* 3D 透视地板网格（增强屏内 3D 空间感！） */
    s3Ctx.strokeStyle = 'rgba(110,190,255,0.12)';
    s3Ctx.lineWidth = 1;
    const horY = vpY + 185;
    for (let i = -8; i <= 8; i++) {
      s3Ctx.beginPath();
      s3Ctx.moveTo(vpX + vpW / 2 + i * 28, horY);
      s3Ctx.lineTo(vpX + vpW / 2 + i * 160, vpY + vpH + 10);
      s3Ctx.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const f = ((k / 7) + (lt * 0.45)) % 1;
      const y = horY + Math.pow(f, 1.8) * (vpY + vpH - horY);
      s3Ctx.beginPath(); s3Ctx.moveTo(vpX, y); s3Ctx.lineTo(vpX + vpW, y); s3Ctx.stroke();
    }

    /* 3D 运动轨迹与 3D 景深大小变化的高光金属球 */
    const posAt = tt => {
      const z = Math.cos(tt * 2.2); // -1..1 景深远近
      const sc = 1 + z * 0.34;
      return {
        x: vpX + vpW / 2 + Math.sin(tt * 2.2) * 245,
        y: vpY + 168 + Math.sin(tt * 4.4) * 76,
        r: 36 * sc,
        z
      };
    };

    s3Ctx.strokeStyle = appleRainbow(s3Ctx, vpX, vpY, vpX + vpW, vpY + vpH, t);
    s3Ctx.lineWidth = 5; s3Ctx.lineCap = 'round';
    s3Ctx.beginPath();
    for (let k = 0; k <= 34; k++) {
      const pt = posAt(lt - (34 - k) * 0.024);
      k === 0 ? s3Ctx.moveTo(pt.x, pt.y) : s3Ctx.lineTo(pt.x, pt.y);
    }
    s3Ctx.stroke();

    const cur = posAt(lt);
    /* 3D 球体着色（真实球面高光 + 彩色反光 + 地面投影！） */
    s3Ctx.fillStyle = 'rgba(0,0,0,0.45)';
    s3Ctx.beginPath(); s3Ctx.ellipse(cur.x, vpY + vpH - 36, cur.r * 1.1, cur.r * 0.25, 0, 0, Math.PI * 2); s3Ctx.fill();

    const sg = s3Ctx.createRadialGradient(cur.x - cur.r * 0.35, cur.y - cur.r * 0.38, cur.r * 0.05, cur.x, cur.y, cur.r);
    sg.addColorStop(0, '#FFFFFF');
    sg.addColorStop(0.28, '#7BE8FF');
    sg.addColorStop(0.62, '#6A4BFF');
    sg.addColorStop(0.88, '#FF377F');
    sg.addColorStop(1, '#120A2A');
    s3Ctx.fillStyle = sg;
    s3Ctx.beginPath(); s3Ctx.arc(cur.x, cur.y, cur.r, 0, Math.PI * 2); s3Ctx.fill();

    /* 光学锁定框 */
    const box = cur.r * 2.55, bx = cur.x - box / 2, by = cur.y - box / 2, bl = 20;
    s3Ctx.strokeStyle = '#38E0FF'; s3Ctx.lineWidth = 2.6;
    [[bx, by, 1, 1], [bx + box, by, -1, 1], [bx, by + box, 1, -1], [bx + box, by + box, -1, -1]]
      .forEach(([x, y, sx, sy]) => {
        s3Ctx.beginPath(); s3Ctx.moveTo(x, y + sy * bl); s3Ctx.lineTo(x, y); s3Ctx.lineTo(x + sx * bl, y); s3Ctx.stroke();
      });

    s3Ctx.fillStyle = 'rgba(255,255,255,0.72)';
    s3Ctx.font = `600 13px ${FONT_MONO}`;
    s3Ctx.textAlign = 'right';
    s3Ctx.fillText(`3D DEPTH Z:${cur.z.toFixed(2)}  X:${Math.round(cur.x)}`, vpX + vpW - 22, vpY + 34);
    s3Ctx.restore();

    /* 声波区 */
    const dockY = vpY + vpH + 18;
    s3Ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rrect(s3Ctx, vpX, dockY, vpW, 130, 22); s3Ctx.fill();

    s3Ctx.fillStyle = 'rgba(255,255,255,0.52)';
    s3Ctx.font = `600 12px ${FONT_MONO}`;
    s3Ctx.textAlign = 'left';
    s3Ctx.fillText('RAW AUDIO STREAM · 48 KHZ · SPEECH + MUSIC + TONE', vpX + 22, dockY + 26);

    const bCols = ['#0090FF', '#5E6BFF', '#AE52FF', '#FF3B7F', '#FF942E', '#29D6FF'];
    for (let i = 0; i < 30; i++) {
      const env = Math.sin((i / 29) * Math.PI);
      const wv = 0.25 + 0.75 * Math.abs(Math.sin(t * 9.5 + i * 0.55) * Math.cos(t * 4.2 - i * 0.3));
      const bh = 14 + (62 * wv + kickPulse * 22) * (0.35 + 0.65 * env);
      const cx = vpX + 26 + i * ((vpW - 52) / 29);
      s3Ctx.fillStyle = bCols[i % bCols.length];
      rrect(s3Ctx, cx - 5, dockY + 80 - bh / 2, 10, bh, 5); s3Ctx.fill();
    }
  }

  /* ================== 主渲染调度 ================== */
  return {
    duration: TOTAL,
    render(t) {
      t = clamp(t, 0, TOTAL - 0.0001);
      const b = t / BEAT;
      const kickPulse = Math.exp(-(b % 1) * 8.0);

      ctx.clearRect(0, 0, W, H);
      a3Scene.style.display = 'none';
      a5Scene.style.display = 'none';

      /* ---------- ACT 1 (Beats 0..8): 3D 纵深快剪开场 ---------- */
      if (b < 8.0) {
        const bi = Math.floor(b);
        const bt = t - bi * BEAT;
        const sp = spring(bt, 24, 0.62);

        if (b < 5.0) {
          const words = [
            { txt: 'Meet', fg: '#1D1D1F', dot: true },
            { txt: 'intelligence', fg: 'grad' },
            { txt: 'that sees.', fg: '#1D1D1F', ring: true },
            { txt: 'that hears.', fg: '#FFFFFF', bars: true },
            { txt: 'never stops.', fg: '#1D1D1F', inf: true }
          ];
          const w = words[bi];
          if (w.ring) {
            ctx.save();
            ctx.strokeStyle = appleRainbow(ctx, 120, 120, 960, 960, 1);
            ctx.lineWidth = lerp(64, 10, outExpo(bt / BEAT));
            ctx.globalAlpha = 0.25;
            ctx.beginPath(); ctx.arc(W / 2, H / 2, lerp(40, 470, outExpo(bt / BEAT)), 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (w.bars) {
            const cols = ['#0090FF', '#457BFF', '#8F5BFF', '#D44BFF', '#FF3B7F', '#FF7847', '#FFB02E', '#29D6FF', '#0090FF'];
            for (let i = 0; i < 9; i++) {
              const bx = W / 2 + (i - 4) * 58;
              const bh = 60 + 240 * Math.abs(Math.sin(t * 14 + i * 0.72)) * clamp(sp, 0, 1.2);
              ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.30;
              rrect(ctx, bx - 16, H / 2 - bh / 2, 32, bh, 16); ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          if (w.inf) {
            ctx.save();
            ctx.strokeStyle = appleRainbow(ctx, 140, 540, 940, 540, 2);
            ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.globalAlpha = 0.26;
            ctx.beginPath();
            const steps = Math.floor(80 * outExpo(bt / BEAT));
            for (let i = 0; i <= steps; i++) {
              const a = (i / 80) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), d = 1 + s * s;
              const x = W / 2 + 370 * c / d, y = H / 2 + 190 * s * c / d;
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke(); ctx.restore();
          }
          // 模拟 3D 纵深高速迫近透视缩放
          const sc = lerp(bi % 2 === 0 ? 1.48 : 0.66, 1.0, sp);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = w.fg === 'grad' ? appleRainbow(ctx, -440, 0, 440, 0, t * 3) : w.fg;
          ctx.font = `700 ${bi === 0 ? 180 : 140}px ${FONT_EN}`;
          ctx.fillText(w.txt, w.dot ? -26 : 0, 0);
          if (w.dot) {
            const dotY = -120 * Math.pow(Math.max(0, 1 - bt * 4.5), 2);
            ctx.fillStyle = appleRainbow(ctx, 190, -40, 270, 40, t * 4);
            ctx.beginPath(); ctx.arc(236, 46 + dotY, 24 * clamp(sp, 0, 1.2), 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        } else if (b < 7.0) {
          const subIdx = clamp(Math.floor((b - 5) * 2), 0, 3);
          const subT = ((b - 5) * 2 - subIdx) * (BEAT * 0.5);
          const ssp = spring(subT, 32, 0.65);
          const flashes = [
            { fg: '#FFFFFF', big: '1.05M', sub: 'TOKENS' },
            { fg: '#FFFFFF', big: '24H ∞', sub: 'PERSISTENT' },
            { fg: '#1D1D1F', big: '67.3%', sub: 'TERMINAL-BENCH' },
            { fg: '#FF5E8A', big: '71.7%', sub: 'VALS INDEX' }
          ];
          const f = flashes[subIdx];
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.36, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = f.fg;
          ctx.font = `800 196px ${FONT_EN}`;
          ctx.fillText(f.big, 0, -16);
          ctx.globalAlpha = 0.72;
          ctx.font = `600 26px ${FONT_MONO}`;
          ctx.fillText(f.sub, 0, 108);
          ctx.restore();
        } else {
          // Beat 7 闪白爆发进入 Act 2
          const p = b - 7.0;
          if (p > 0.74) {
            ctx.fillStyle = `rgba(255,255,255,${((p - 0.74) / 0.26) * 0.82})`;
            ctx.fillRect(0, 0, W, H);
          }
        }
      }

      /* ---------- ACT 2 (Beats 8..16): 3D 官方 OpenAI 雕塑主标 ---------- */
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
          ctx.font = `700 112px ${FONT_EN}`;
          ctx.fillText('GPT-6.3 Astra', W / 2, 718 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.60, 12, 0.76);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = appleRainbow(ctx, 260, 790, 820, 790, t * 0.8);
            ctx.font = `600 34px ${FONT_CN}`;
            ctx.fillText('新一代旗舰多模态推理模型', W / 2, 804 + (1 - sSp) * 36);
            ctx.fillStyle = 'rgba(245,245,247,0.56)';
            ctx.font = `500 16.5px ${FONT_MONO}`;
            ctx.fillText('OPENAI  ·  DECEMBER 2026', W / 2, 864 + (1 - sSp) * 26);
          }
          ctx.restore();
        }
        const flash = Math.exp(-lt * 9.0);
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(255,255,255,${flash * 0.78})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      /* ---------- ACT 3 (Beats 16..28): 真 3D 倾斜悬浮钛金媒体设备 ---------- */
      else if (b < 28.0) {
        const lt = t - 16 * BEAT;
        const hSp = spring(lt - 0.04, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `700 64px ${FONT_EN}`;
        ctx.fillText('Sees motion. Hears nuance.', W / 2, 114 + (1 - hSp) * 40);
        ctx.fillStyle = '#6E6E73';
        ctx.font = `500 25px ${FONT_CN}`;
        ctx.fillText('原生 Token 直接理解视频动态与原始声波，无需中转管道', W / 2, 174 + (1 - hSp) * 28);
        ctx.restore();

        a3Scene.style.display = 'flex';
        drawAct3Screen(t, lt, kickPulse);

        /* 真实 3D 轨道运镜：从左侧 -22° 俯仰 16° 丝滑摆动到右侧 +15° 俯仰 5°！ */
        const inSp = spring(lt - 0.08, 10.5, 0.68);
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotY = lerp(-24, 16, prog);
        const rotX = lerp(16, 5, prog);
        const rotZ = lerp(-2.5, 1.8, prog);
        const zFly = lerp(-420, 0, clamp(inSp, 0, 1.05));
        const sc = lerp(0.75, 0.94, clamp(inSp, 0, 1.05));

        a3Slab.style.opacity = clamp(inSp * 1.8, 0, 1);
        a3Slab.style.transform = `translate3d(0px, 54px, ${zFly.toFixed(1)}px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        /* 随 3D 旋转角度动态滑过玻璃屏的苹果斜向高光反光带！ */
        const glareX = lerp(-45, 55, prog);
        a3Glare.style.transform = `translateX(${glareX.toFixed(1)}%) skewX(-24deg)`;

        /* 3 枚 Z 轴悬浮胶囊错拍弹出 */
        [0.95, 1.35, 1.75].forEach((at, i) => {
          const ps = spring(lt - at, 15, 0.64);
          a3Pills[i].style.opacity = clamp(ps * 1.6, 0, 1);
          a3Pills[i].style.transform = `translate3d(0px, ${((1 - ps) * 65).toFixed(1)}px, 68px)`;
        });
      }

      /* ---------- ACT 4 (Beats 28..40): 真 3D 钛金开关 & 3D 玻璃三环前景读数 ---------- */
      else if (b < 40.0) {
        const lt = t - 28 * BEAT;
        const hSp = spring(lt - 0.06, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#F5F5F7';
        ctx.font = `700 64px ${FONT_EN}`;
        ctx.fillText('Give it a goal. Walk away.', W / 2, 118 + (1 - hSp) * 38);
        ctx.fillStyle = 'rgba(245,245,247,0.58)';
        ctx.font = `500 24px ${FONT_CN}`;
        ctx.fillText('持久模式 ∞ · 自主推演、编码、调试最长 24 小时不中断', W / 2, 178 + (1 - hSp) * 26);
        ctx.restore();

        if (lt < 1.65) {
          const togOn = spring(lt - 0.46, 18, 0.58);
          ctx.save();
          ctx.globalAlpha = 1 - inv(1.38, 1.65, lt);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = togOn > 0.4 ? '#38E0FF' : 'rgba(245,245,247,0.58)';
          ctx.font = `600 22px ${FONT_MONO}`;
          ctx.fillText(togOn > 0.4 ? 'PERSISTENT MODE · ON  ∞' : 'PERSISTENT MODE · OFF', W / 2, 766);
          ctx.restore();
        } else {
          const ltB = lt - 1.65;
          const hrs = (outExpo(inv(0, 3.4, ltB)) * 24).toFixed(1).padStart(4, '0');
          const dSp = spring(ltB, 12, 0.70);
          ctx.save();
          ctx.globalAlpha = clamp(dSp * 1.5, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 22;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 78px ${FONT_EN}`;
          ctx.fillText(hrs + 'h', W / 2, 526);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
          ctx.fillStyle = '#38E0FF';
          ctx.font = `600 15px ${FONT_MONO}`;
          ctx.fillText('AUTONOMOUS LOOP ∞', W / 2, 582);
          ctx.restore();

          /* 底部 4 个毛玻璃任务绿勾胶囊 */
          const steps = [
            { cn: '方案推演', en: 'PLAN', at: 0.45 },
            { cn: '自主编码', en: 'CODE', at: 1.15 },
            { cn: '循环调试', en: 'DEBUG', at: 1.85 },
            { cn: '完整交付', en: 'SHIP', at: 2.55 }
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
            ctx.fillStyle = '#30D158';
            ctx.beginPath(); ctx.arc(bx + 32, by + bh / 2, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#050507'; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(bx + 26, by + bh / 2); ctx.lineTo(bx + 30.5, by + bh / 2 + 4.5); ctx.lineTo(bx + 38.5, by + bh / 2 - 4.5);
            ctx.stroke();
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF'; ctx.font = `600 20px ${FONT_CN}`;
            ctx.fillText(st.cn, bx + 58, by + 32);
            ctx.fillStyle = 'rgba(255,255,255,0.48)'; ctx.font = `600 11px ${FONT_MONO}`;
            ctx.fillText(st.en + ' · OK', bx + 58, by + 56);
            ctx.restore();
          });
        }
      }

      /* ---------- ACT 5 (Beats 40..52): 真 3D 苹果发布会 BENTO WALL 飞越 ---------- */
      else if (b < 52.0) {
        const lt = t - 40 * BEAT;
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `700 44px ${FONT_EN}`;
        ctx.fillText('Everything. In one window.', W / 2, 74);
        ctx.restore();

        a5Scene.style.display = 'flex';
        const prog = inOutCubic(lt / (12 * BEAT));
        /* 震撼的苹果发布会 3D 倾斜推摇运镜：从左俯仰 26°/-22° 丝滑飞越至右侧 +10°/+16°！ */
        const rotX = lerp(26, 8, prog);
        const rotY = lerp(-24, 16, prog);
        const rotZ = lerp(-4.5, 2.5, prog);
        const sc = lerp(0.96, 0.90, prog);

        a5Wall.style.transform = `translate3d(0px, 34px, -40px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        /* 6 张 3D 卡片沿 Z 轴错拍飞入（带物理厚度与动态扫光） */
        const ats = [0.02, 0.20, 0.38, 0.56, 0.74, 0.92];
        bCards.forEach((card, i) => {
          const sp = spring(lt - ats[i], 13, 0.66);
          const z = lerp(-360, 0, clamp(sp, 0, 1.08));
          const y = lerp(70, 0, clamp(sp, 0, 1.06));
          card.style.opacity = clamp(sp * 1.8, 0, 1);
          card.style.transform = `translate3d(0px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
        });

        /* 动态扫过每张玻璃卡面的苹果反光高光 */
        const glPos = lerp(-120, 140, prog);
        bGlares.forEach((g, i) => {
          g.style.transform = `translateX(${(glPos + i * 18).toFixed(1)}%) skewX(-24deg)`;
        });

        /* 卡片内 60fps 活体数据动画 */
        b1Num.textContent = (1.05 * outExpo(inv(0.1, 2.0, lt))).toFixed(2) + 'M';
        b5Bars.forEach((bar, i) => {
          const h = 22 + 72 * Math.abs(Math.sin(t * 10.5 + i * 0.65)) + kickPulse * 14;
          bar.style.height = h.toFixed(1) + 'px';
        });
      }

      /* ---------- ACT 6 (Beats 52..60): 3D 苹果白棚玻璃基准柱前景标注 + 两拍快切 ---------- */
      else if (b < 60.0) {
        const lt = t - 52 * BEAT;
        if (b < 58.0) {
          const hSp = spring(lt - 0.04, 14, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `700 80px ${FONT_EN}`;
          ctx.fillText('Built to lead.', W / 2, 138 + (1 - hSp) * 38);
          ctx.fillStyle = '#6E6E73';
          ctx.font = `500 26px ${FONT_CN}`;
          ctx.fillText('官方权威基准实测 · 全面刷新前沿上限', W / 2, 206 + (1 - hSp) * 26);
          ctx.restore();

          /* 两行清晰悬浮标注（精准避让中景 3D 玻璃柱！） */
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
            ctx.fillStyle = '#6E6E73';
            ctx.font = `500 19px ${FONT_CN}`;
            ctx.fillText(sub, 96, yLbl + 34);

            ctx.textAlign = 'right';
            ctx.fillStyle = col;
            ctx.font = `800 66px ${FONT_EN}`;
            ctx.fillText((val * p).toFixed(1) + '%', W - 96, yLbl + 14);
            ctx.restore();
          };
          drawRow(338, 'Terminal-Bench 4.1', '高难度代理编程 · $4.40 / task', 67.3, '#0071E3', p1);
          drawRow(832, 'Vals Index v2.3', '专业工程 · 金融 · 科研综合评估', 71.7, '#D4387F', p2);
        } else {
          const sub = Math.floor(b - 58.0);
          const ssp = spring((b - 58.0 - sub) * BEAT, 26, 0.62);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.38, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = sub === 0 ? '#FFFFFF' : '#1D1D1F';
          ctx.font = `800 ${sub === 0 ? 174 : 136}px ${FONT_EN}`;
          ctx.fillText(sub === 0 ? 'Faster.' : 'Unstoppable.', 0, 0);
          ctx.restore();
        }
      }

      /* ---------- ACT 7 (Beats 60..72): 3D 官方 OpenAI 雕塑终章 -> 官方花结纯白谢幕页！ ---------- */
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
          ctx.font = `700 108px ${FONT_EN}`;
          ctx.fillText('GPT-6.3 Astra', W / 2, 704 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.44, 12, 0.75);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = appleRainbow(ctx, 260, 792, 820, 792, t);
            ctx.font = `600 38px ${FONT_CN}`;
            ctx.fillText('以星辰之思，行持久之力。', W / 2, 792 + (1 - sSp) * 32);
            ctx.fillStyle = 'rgba(245,245,247,0.62)';
            ctx.font = `500 22px ${FONT_EN}`;
            ctx.fillText('Available today.', W / 2, 862 + (1 - sSp) * 22);
          }
          ctx.restore();

          const flash = Math.exp(-lt * 10.0);
          if (flash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.78})`;
            ctx.fillRect(0, 0, W, H);
          }
        } else {
          /* 苹果经典纯白谢幕页 + 100% 精确官方 OpenAI 六瓣互锁花结 Logo！ */
          const et = lt - 7.5 * BEAT;
          const sp = spring(et, 15, 0.74);
          ctx.save();
          ctx.globalAlpha = clamp(sp * 1.6, 0, 1);
          const sc = lerp(0.88, 1.0, sp);
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -H / 2);

          window.OPENAI_LOGO.draw(ctx, W / 2, 396, 156, '#1D1D1F', et * 0.22, 1.0);

          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `700 84px ${FONT_EN}`;
          ctx.fillText('GPT-6.3 Astra', W / 2, 558);

          ctx.fillStyle = '#6E6E73';
          ctx.font = `500 22px ${FONT_MONO}`;
          ctx.fillText('ChatGPT   ·   Codex   ·   API', W / 2, 632);

          /* 底部小 OpenAI 徽标 + 字标锁版 */
          window.OPENAI_LOGO.draw(ctx, W / 2 - 58, 916, 28, '#1D1D1F', 0, 0.9);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#1D1D1F';
          ctx.font = `600 26px ${FONT_EN}`;
          ctx.fillText('OpenAI', W / 2 - 34, 918);
          ctx.restore();
        }
      }
    }
  };
};
