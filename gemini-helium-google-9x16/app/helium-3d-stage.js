/* =========================================================================
   helium-3d-stage.js —— Google DeepMind Gemini Helium · 原生 1080×1920 抖音竖屏谷歌风舞台
   80 Beats @ 132 BPM = 36.3636s · 严守抖音上下/右侧 UI 安全区（主视觉居中上移至 Y:180..1620）
   ========================================================================= */
window.createHelium3DStage = function (stageEl, overlayCanvas) {
  'use strict';

  const ctx = overlayCanvas.getContext('2d');
  const W = 1080, H = 1920;
  const BEAT = 60 / 132; // 0.454545s
  const TOTAL = 80 * BEAT; // 36.3636s
  const G = window.HELIUM_BRAND.GOOGLE;

  const FONT_EN = '"Google Sans","Product Sans","Segoe UI","Helvetica Neue",Arial,sans-serif';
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

  function googleSpectrum(c, x0, y0, x1, y1) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0.00, '#4285F4');
    g.addColorStop(0.32, '#24C1E0');
    g.addColorStop(0.62, '#34A853');
    g.addColorStop(0.84, '#FBBC04');
    g.addColorStop(1.00, '#EA4335');
    return g;
  }

  function heliumSpectrum(c, x0, y0, x1, y1) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0.00, '#8AB4F8');
    g.addColorStop(0.38, '#24C1E0');
    g.addColorStop(0.72, '#4285F4');
    g.addColorStop(1.00, '#B388FF');
    return g;
  }

  /* ================== 真 CSS 3D 竖屏舞台结构（Act 3 效率工作台 + Act 5 Bento Wall） ================== */
  stageEl.innerHTML = `
    <!-- ACT 3: Google Material 3 Expressive 3D 竖屏高能效工作台 -->
    <div id="h3-scene" class="s3d-scene">
      <div id="h3-slab" class="g-slab">
        <div class="g-slab-back" style="transform:translateZ(-18px)"></div>
        <div class="g-slab-back" style="transform:translateZ(-13px)"></div>
        <div class="g-slab-back" style="transform:translateZ(-8px)"></div>
        <div class="g-slab-back" style="transform:translateZ(-3px)"></div>
        <div class="g-slab-front">
          <canvas id="h3-screen" width="850" height="920"></canvas>
          <div id="h3-glare" class="g-glare"></div>
        </div>
        <div class="h3-float-chip"><i></i>GOOGLE AI STUDIO · GEMINI HELIUM</div>
        <div class="h3-pills">
          <div id="h3-p0" class="h3-pill"><span style="background:#4285F4"></span><div><b>编码提速 2×</b><em>UP TO 2× FASTER</em></div></div>
          <div id="h3-p1" class="h3-pill"><span style="background:#34A853"></span><div><b>成本降 30%</b><em>LIVE CODING COST</em></div></div>
          <div id="h3-p2" class="h3-pill"><span style="background:#FBBC04"></span><div><b>撤销率 -40%</b><em>FEWER REVERTS</em></div></div>
        </div>
      </div>
    </div>

    <!-- ACT 5: Google Material 3 Expressive 3D 竖屏 Bento Wall -->
    <div id="h5-scene" class="s3d-scene">
      <div id="h5-wall" class="bento-wall">
        <div id="hb1" class="bento-card b-gblue">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">UNIFIED MULTIMODAL CONTEXT · ELEMENT 02 He</div>
            <div id="hb1-num" class="b-big-hero">1,000,000</div>
            <div class="b-sub">1M 统一多模态上下文 · 文本 / 代码 / PDF / 音视频原生贯通</div>
          </div>
        </div>
        <div id="hb2" class="bento-card b-white">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">AA INTELLIGENCE v5.1</div>
            <div class="b-big-b">55</div>
            <div class="b-tag-pill b-tag-blue">↑ +5 vs Hydrogen (50)</div>
          </div>
        </div>
        <div id="hb3" class="bento-card b-ggreen">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">ZAPIER AUTOMATION</div>
            <div class="b-big-w">52%</div>
            <div class="b-tag-pill">多步业务流 · ↑ from 44%</div>
          </div>
        </div>
        <div id="hb4" class="bento-card b-gyellow">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">AGENT ARENA INDEX</div>
            <div class="b-big-y">-43%</div>
            <div class="b-tag-pill b-tag-amber">中位耗时大降 · 成本 -17%</div>
          </div>
        </div>
        <div id="hb5" class="bento-card b-gred">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker-d">GRAY SWAN SECURITY</div>
            <div class="b-big-r">1.3%</div>
            <div class="b-tag-pill b-tag-red">提示注入防御 · ↓ from 3.7%</div>
          </div>
        </div>
        <div id="hb6" class="bento-card b-gdark">
          <div class="b-depth"></div>
          <div class="b-face">
            <div class="b-glare"></div>
            <div class="b-kicker">API PRICING · IMPLICIT CONTEXT CACHING</div>
            <div class="b-row-bot">
              <div>
                <div class="b-price">$1.50 / $7.50</div>
                <div class="b-sub" style="margin-top:10px;font-size:21px;white-space:nowrap;opacity:0.88">每百万 Token · Batch 半价 · 缓存至高省 95%</div>
              </div>
              <div id="hb6-bars" class="b-bars">${Array.from({ length: 12 }, () => '<i></i>').join('')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const h3Scene = stageEl.querySelector('#h3-scene');
  const h3Slab = stageEl.querySelector('#h3-slab');
  const h3Glare = stageEl.querySelector('#h3-glare');
  const h3Screen = stageEl.querySelector('#h3-screen');
  const s3Ctx = h3Screen.getContext('2d');
  const h3Pills = [0, 1, 2].map(i => stageEl.querySelector('#h3-p' + i));

  const h5Scene = stageEl.querySelector('#h5-scene');
  const h5Wall = stageEl.querySelector('#h5-wall');
  const hb1Num = stageEl.querySelector('#hb1-num');
  const hb6Bars = Array.from(stageEl.querySelectorAll('#hb6-bars i'));
  const hbCards = [1, 2, 3, 4, 5, 6].map(i => stageEl.querySelector('#hb' + i));
  const hbGlares = Array.from(stageEl.querySelectorAll('.b-glare'));

  /* Act 3 屏幕内：实时 Token 效率竞速（Hydrogen vs Helium）+ Antigravity 并行子代理编排！ */
  function drawAct3Screen(t, lt, kickPulse) {
    const sw = 850, sh = 920;
    s3Ctx.fillStyle = '#F8FAFD';
    s3Ctx.fillRect(0, 0, sw, sh);

    // 顶部 Google 搜索胶囊式顶栏
    s3Ctx.fillStyle = '#FFFFFF';
    s3Ctx.strokeStyle = '#E2E9F5';
    s3Ctx.lineWidth = 2;
    rrect(s3Ctx, 28, 28, sw - 56, 74, 37);
    s3Ctx.fill(); s3Ctx.stroke();

    window.HELIUM_BRAND.drawSparkle(s3Ctx, 68, 65, 34, 'google4', t * 0.6, 1);
    s3Ctx.textAlign = 'left'; s3Ctx.textBaseline = 'middle';
    s3Ctx.fillStyle = '#202124';
    s3Ctx.font = `700 22px ${FONT_MONO}`;
    s3Ctx.fillText('model: "gemini-helium"', 104, 66);

    // 右侧 Google Green 运行胶囊
    s3Ctx.fillStyle = '#E6F4EA';
    rrect(s3Ctx, sw - 238, 43, 190, 44, 22); s3Ctx.fill();
    s3Ctx.fillStyle = '#137333';
    s3Ctx.textAlign = 'center';
    s3Ctx.font = `700 16px ${FONT_MONO}`;
    s3Ctx.fillText('● -40% TOKENS', sw - 143, 66);

    /* ---------- 上半区：Token 消耗与响应速度实时对比 ---------- */
    s3Ctx.fillStyle = '#FFFFFF';
    s3Ctx.strokeStyle = '#E2E9F5';
    s3Ctx.lineWidth = 2;
    rrect(s3Ctx, 28, 124, sw - 56, 360, 32);
    s3Ctx.fill(); s3Ctx.stroke();

    s3Ctx.textAlign = 'left';
    s3Ctx.fillStyle = '#5F6368';
    s3Ctx.font = `700 16px ${FONT_MONO}`;
    s3Ctx.fillText('OUTPUT TOKEN EFFICIENCY · LIVE CODING TURN', 58, 162);

    const raceP = clamp((lt - 0.35) / 3.4, 0, 1);
    const heProg = outExpo(clamp(raceP * 1.95, 0, 1)); // Helium 快 2 倍先冲线！
    const hyProg = outExpo(clamp(raceP * 0.96, 0, 1));

    // Lane 1: Gemini 4 Hydrogen (旧款)
    s3Ctx.fillStyle = '#5F6368';
    s3Ctx.font = `700 22px ${FONT_EN}`;
    s3Ctx.fillText('Gemini 4 Hydrogen', 58, 220);
    s3Ctx.textAlign = 'right';
    s3Ctx.font = `600 19px ${FONT_MONO}`;
    s3Ctx.fillText(`${Math.round(hyProg * 4280).toLocaleString()} tokens`, sw - 58, 220);

    s3Ctx.fillStyle = '#EDF1F7';
    rrect(s3Ctx, 58, 242, sw - 116, 46, 23); s3Ctx.fill();
    s3Ctx.fillStyle = '#9AA0A6';
    rrect(s3Ctx, 58, 242, Math.max(46, (sw - 116) * hyProg), 46, 23); s3Ctx.fill();

    // Lane 2: Gemini Helium (最新 -40%+ Token & 2x Faster!)
    s3Ctx.textAlign = 'left';
    s3Ctx.fillStyle = '#1A73E8';
    s3Ctx.font = `800 26px ${FONT_EN}`;
    s3Ctx.fillText('Gemini Helium  (He · 02)', 58, 340);
    s3Ctx.textAlign = 'right';
    s3Ctx.fillStyle = '#137333';
    s3Ctx.font = `700 20px ${FONT_MONO}`;
    s3Ctx.fillText(`${Math.round(heProg * 2460).toLocaleString()} tokens  ·  2× FASTER`, sw - 58, 340);

    s3Ctx.fillStyle = '#E8F0FE';
    rrect(s3Ctx, 58, 364, sw - 116, 56, 28); s3Ctx.fill();
    const heBarW = Math.max(56, (sw - 116) * 0.58 * heProg); // 直观展示更短的输出 Token 体积！
    const barG = s3Ctx.createLinearGradient(58, 364, 58 + heBarW, 364);
    barG.addColorStop(0, '#4285F4');
    barG.addColorStop(0.65, '#24C1E0');
    barG.addColorStop(1, '#34A853');
    s3Ctx.fillStyle = barG;
    rrect(s3Ctx, 58, 364, heBarW, 56, 28); s3Ctx.fill();

    // 右侧省下的 40%+ Token 虚线标注区
    if (heProg > 0.72) {
      const aSave = inv(0.72, 0.98, heProg);
      const xSave = 58 + (sw - 116) * 0.58 + 14;
      const wSave = (sw - 116) * 0.42 - 14;
      s3Ctx.save();
      s3Ctx.globalAlpha = aSave;
      s3Ctx.strokeStyle = '#34A853';
      s3Ctx.lineWidth = 2.5;
      s3Ctx.setLineDash([8, 6]);
      rrect(s3Ctx, xSave, 366, wSave, 52, 26); s3Ctx.stroke();
      s3Ctx.setLineDash([]);
      s3Ctx.fillStyle = '#137333';
      s3Ctx.textAlign = 'center';
      s3Ctx.font = `700 20px ${FONT_CN}`;
      s3Ctx.fillText('节省 40%+ 输出 Token ✓', xSave + wSave / 2, 393);
      s3Ctx.restore();
    }

    s3Ctx.textAlign = 'left';
    s3Ctx.fillStyle = '#5F6368';
    s3Ctx.font = `500 18px ${FONT_CN}`;
    s3Ctx.fillText('同等默认顶尖智商下，大幅压缩冗余思考与废话输出', 58, 454);

    /* ---------- 下半区：Antigravity Orchestrator 并行子代理编排架构 ---------- */
    s3Ctx.fillStyle = '#0B1020';
    rrect(s3Ctx, 28, 506, sw - 56, 386, 34);
    s3Ctx.fill();

    s3Ctx.fillStyle = '#8AB4F8';
    s3Ctx.font = `700 15px ${FONT_MONO}`;
    s3Ctx.textAlign = 'left';
    s3Ctx.fillText('ANTIGRAVITY ORCHESTRATOR · PARALLEL SUBAGENT SWARM', 58, 546);

    // 顶层 Planner 节点：Neon / Carbon
    const px = sw / 2, py = 626;
    s3Ctx.fillStyle = 'rgba(138,180,248,0.16)';
    s3Ctx.strokeStyle = '#8AB4F8';
    s3Ctx.lineWidth = 2;
    rrect(s3Ctx, px - 210, py - 36, 420, 72, 36);
    s3Ctx.fill(); s3Ctx.stroke();
    s3Ctx.textAlign = 'center';
    s3Ctx.fillStyle = '#FFFFFF';
    s3Ctx.font = `700 22px ${FONT_EN}`;
    s3Ctx.fillText('Planner · Neon / Carbon', px, py - 6);
    s3Ctx.fillStyle = '#8AB4F8';
    s3Ctx.font = `600 13px ${FONT_MONO}`;
    s3Ctx.fillText('ARCHITECT & DECOMPOSE', px, py + 18);

    // 4 个谷歌四色并行 Helium Worker 子代理！
    const workers = [
      { label: '代码修复', en: 'BUG FIX', col: '#4285F4', bg: 'rgba(66,133,244,0.16)' },
      { label: '文档检索', en: 'DOC RAG', col: '#EA4335', bg: 'rgba(234,67,53,0.16)' },
      { label: '视频理解', en: 'VIDEO AI', col: '#FBBC04', bg: 'rgba(251,188,4,0.16)' },
      { label: '单测验证', en: 'TEST RUN', col: '#34A853', bg: 'rgba(52,168,83,0.16)' }
    ];
    const wy = 796;
    workers.forEach((wk, i) => {
      const wx = 148 + i * 184;
      // 贝塞尔连接光束
      s3Ctx.strokeStyle = wk.col;
      s3Ctx.lineWidth = 3;
      s3Ctx.globalAlpha = 0.55;
      s3Ctx.beginPath();
      s3Ctx.moveTo(px + (i - 1.5) * 44, py + 36);
      s3Ctx.bezierCurveTo(px + (i - 1.5) * 44, py + 95, wx, wy - 95, wx, wy - 56);
      s3Ctx.stroke();

      // 沿光束高速脉冲流动的 Helium 数据光珠
      const u = (t * 1.45 + i * 0.24) % 1;
      const bx = lerp(px + (i - 1.5) * 44, wx, inOutCubic(u));
      const by = lerp(py + 36, wy - 56, u);
      s3Ctx.globalAlpha = 1;
      s3Ctx.fillStyle = '#FFFFFF';
      s3Ctx.beginPath(); s3Ctx.arc(bx, by, 6 + kickPulse * 2, 0, Math.PI * 2); s3Ctx.fill();

      // Worker 卡片
      s3Ctx.fillStyle = wk.bg;
      s3Ctx.strokeStyle = wk.col;
      s3Ctx.lineWidth = 2;
      rrect(s3Ctx, wx - 76, wy - 56, 152, 114, 24);
      s3Ctx.fill(); s3Ctx.stroke();

      s3Ctx.fillStyle = wk.col;
      s3Ctx.font = `800 14px ${FONT_MONO}`;
      s3Ctx.fillText('He WORKER ' + (i + 1), wx, wy - 28);
      s3Ctx.fillStyle = '#FFFFFF';
      s3Ctx.font = `700 22px ${FONT_CN}`;
      s3Ctx.fillText(wk.label, wx, wy + 6);
      s3Ctx.fillStyle = 'rgba(255,255,255,0.62)';
      s3Ctx.font = `600 12px ${FONT_MONO}`;
      s3Ctx.fillText(wk.en, wx, wy + 34);
    });
  }

  return {
    duration: TOTAL,
    render(t) {
      t = clamp(t, 0, TOTAL - 0.0001);
      const b = t / BEAT;
      const kickPulse = Math.exp(-(b % 1) * 8.0);

      ctx.clearRect(0, 0, W, H);
      h3Scene.style.display = 'none';
      h5Scene.style.display = 'none';

      /* =====================================================================
         ACT 1 (Beats 0..8 | 0.00s..3.64s): Google 四色圆点动效 + 抖音黄金 3 秒强钩子
         ===================================================================== */
      if (b < 8.0) {
        const bi = Math.floor(b);
        const bt = t - bi * BEAT;
        const sp = spring(bt, 24, 0.62);

        if (b < 4.0) {
          const cards = [
            { big: '更轻盈。', en: 'Lighter than ever.', fg: '#202124', subFg: '#5F6368', motif: 'dots' },
            { big: '快 2 倍。', en: 'Up to 2× faster turns.', fg: '#FFFFFF', subFg: 'rgba(255,255,255,0.86)', motif: 'pills' },
            { big: '少 40%', en: 'Fewer output tokens.', fg: '#202124', subFg: '#1A73E8', motif: 'rings' },
            { big: '同级最强', en: 'Peak intelligence. Zero bloat.', fg: '#FFFFFF', subFg: '#8AB4F8', motif: 'bars' }
          ];
          const c = cards[bi];

          // 谷歌标志性几何背景动效
          if (c.motif === 'dots') {
            window.HELIUM_BRAND.drawDots(ctx, W / 2, 620, 26 * clamp(sp, 0, 1.15), 92, t * 9.5, 28, 1);
          } else if (c.motif === 'pills') {
            const p = outExpo(bt / BEAT);
            const pCols = ['#FFFFFF', '#8AB4F8', '#FBBC04', '#34A853'];
            for (let k = 0; k < 4; k++) {
              const py = 540 + k * 210;
              const px = lerp(-420, 1180, clamp(p * 1.45 - k * 0.09, 0, 1));
              ctx.fillStyle = pCols[k]; ctx.globalAlpha = 0.24;
              rrect(ctx, px - 420, py, 420, 24, 12); ctx.fill();
            }
            ctx.globalAlpha = 1;
          } else if (c.motif === 'rings') {
            const rCols = [G.blue, G.red, G.yellow, G.green];
            rCols.forEach((rc, idx) => {
              ctx.save();
              ctx.strokeStyle = rc;
              ctx.lineWidth = lerp(38, 8, outExpo(bt / BEAT));
              ctx.globalAlpha = 0.22;
              ctx.beginPath();
              ctx.arc(W / 2, 920, lerp(60, 320 + idx * 86, outExpo(bt / BEAT)), 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            });
          } else if (c.motif === 'bars') {
            const cols = [G.blue, G.cyan, G.green, G.yellow, G.red, G.blue, G.cyan, G.green, G.yellow];
            for (let i = 0; i < 9; i++) {
              const bx = W / 2 + (i - 4) * 86;
              const bh = 90 + 380 * Math.abs(Math.sin(t * 14 + i * 0.7)) * clamp(sp, 0, 1.2);
              ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.26;
              rrect(ctx, bx - 22, 920 - bh / 2, 44, bh, 22); ctx.fill();
            }
            ctx.globalAlpha = 1;
          }

          // 居中大字弹性入场
          const sc = lerp(bi % 2 === 0 ? 1.38 : 0.72, 1.0, sp);
          ctx.save();
          ctx.translate(W / 2, 920);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = c.fg;
          ctx.font = `800 156px ${FONT_CN}`;
          const optX = c.big.endsWith('。') ? 38 : 0;
          ctx.fillText(c.big, optX, -24);

          ctx.fillStyle = c.subFg;
          ctx.font = `600 42px ${FONT_EN}`;
          ctx.fillText(c.en, 0, 114);
          ctx.restore();

          // 顶部谷歌小星标眉标
          ctx.save();
          window.HELIUM_BRAND.drawSparkle(ctx, W / 2 - 148, 260, 34, bi === 1 ? '#FFFFFF' : 'google4', t * 0.8, 0.95);
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillStyle = (bi === 1 || bi === 3) ? 'rgba(255,255,255,0.85)' : '#5F6368';
          ctx.font = `700 24px ${FONT_MONO}`;
          ctx.fillText('GOOGLE DEEPMIND', W / 2 - 116, 262);
          ctx.restore();

        } else if (b < 6.0) {
          // 4 次半拍快闪核心参数
          const subIdx = clamp(Math.floor((b - 4) * 2), 0, 3);
          const subT = ((b - 4) * 2 - subIdx) * (BEAT * 0.5);
          const ssp = spring(subT, 32, 0.65);
          const flashes = [
            { big: 'He · 02', sub: 'NEW ELEMENTAL NAMING · NO "4"', fg: '#FFFFFF', subFg: 'rgba(255,255,255,0.84)', pill: '#0D47A1' },
            { big: '1M', sub: 'UNIFIED MULTIMODAL CONTEXT', fg: '#1A73E8', subFg: '#5F6368', pill: '#E8F0FE' },
            { big: '5 档', sub: 'MINIMAL · LOW · MED · HIGH · XHIGH', fg: '#FFFFFF', subFg: '#FBBC04', pill: 'rgba(255,255,255,0.12)' },
            { big: '$1.50', sub: 'PER 1M INPUT  ·  SAME RATE CARD', fg: '#137333', subFg: '#3C4043', pill: '#CEEAD6' }
          ];
          const f = flashes[subIdx];
          ctx.save();
          ctx.translate(W / 2, 920);
          const sc = lerp(1.34, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = f.fg;
          ctx.font = `800 198px ${FONT_EN}`;
          ctx.fillText(f.big, 0, -24);

          // Material 3 Pill 副标
          ctx.fillStyle = f.pill;
          rrect(ctx, -370, 100, 740, 64, 32); ctx.fill();
          ctx.fillStyle = f.subFg;
          ctx.font = `700 24px ${FONT_MONO}`;
          ctx.fillText(f.sub, 0, 134);
          ctx.restore();

        } else {
          // Beats 6..8: 谷歌四色圆点高速旋涡汇聚成官方 Gemini 四角星芒 -> 爆发闪白！
          const p = clamp((b - 6.0) / 2.0, 0, 1);
          const rOrb = lerp(340, 0, inOutCubic(clamp(p * 1.22, 0, 1)));
          const rot = p * Math.PI * 3.4;
          const cols = [G.blue, G.red, G.yellow, G.green];
          const cy = 780;
          cols.forEach((col, i) => {
            const a = rot + i * Math.PI * 0.5;
            const x = W / 2 + Math.cos(a) * rOrb;
            const y = cy + Math.sin(a) * rOrb;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(x, y, lerp(34, 16, p), 0, Math.PI * 2);
            ctx.fill();
          });
          if (p > 0.45) {
            const sP = inv(0.45, 0.92, p);
            window.HELIUM_BRAND.drawSparkle(ctx, W / 2, cy, lerp(20, 340, outExpo(sP)), 'google4', lerp(-1.2, 0, outExpo(sP)), sP);
          }
          if (p > 0.78) {
            ctx.fillStyle = `rgba(255,255,255,${((p - 0.78) / 0.22) * 0.88})`;
            ctx.fillRect(0, 0, W, H);
          }
        }
      }

      /* =====================================================================
         ACT 2 (Beats 8..18 | 3.64s..8.18s): 3D 氦晶 Gemini 星芒主角登场
         ===================================================================== */
      else if (b < 18.0) {
        const lt = t - 8 * BEAT;

        // 顶部元素胶囊标签（位于抖音顶部安全区内 y=220）
        const topSp = spring(lt - 0.14, 14, 0.72);
        if (topSp > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(topSp * 1.5, 0, 1);
          const ty = 224 + (1 - topSp) * 24;
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.strokeStyle = 'rgba(138,180,248,0.42)';
          ctx.lineWidth = 2;
          rrect(ctx, W / 2 - 224, ty - 30, 448, 60, 30);
          ctx.fill(); ctx.stroke();

          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#8AB4F8';
          ctx.font = `700 22px ${FONT_MONO}`;
          ctx.fillText('ELEMENT 02  ·  He  ·  2026.12.18', W / 2, ty + 1);
          ctx.restore();
        }

        // 下部主角大标与副标（位于反射舞台正上方 y=1180..1530，远离抖音底部遮挡！）
        const tSp = spring(lt - 0.28, 12, 0.74);
        if (tSp > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 80;
          ctx.shadowColor = 'rgba(0,0,0,0.78)'; ctx.shadowBlur = 28;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 122px ${FONT_EN}`;
          ctx.fillText('Gemini Helium', W / 2, 1220 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.56, 12, 0.76);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = heliumSpectrum(ctx, 160, 1330, 920, 1330);
            ctx.font = `700 42px ${FONT_CN}`;
            ctx.fillText('告别数字后缀 · 谷歌新一代极速高能效模型', W / 2, 1340 + (1 - sSp) * 40);

            // 三个谷歌小胶囊亮点
            const chips = ['少 40%+ Token', '快 2× 编码', '1M 上下文'];
            const cCols = [G.blue, G.green, G.cyan];
            chips.forEach((ch, idx) => {
              const cx = W / 2 + (idx - 1) * 288;
              const cy = 1456 + (1 - sSp) * 32;
              ctx.fillStyle = 'rgba(255,255,255,0.09)';
              ctx.strokeStyle = cCols[idx];
              ctx.lineWidth = 2;
              rrect(ctx, cx - 128, cy - 30, 256, 60, 30);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.font = `600 24px ${FONT_CN}`;
              ctx.fillText(ch, cx, cy + 1);
            });
          }
          ctx.restore();
        }

        const flash = Math.exp(-lt * 9.0);
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(255,255,255,${flash * 0.82})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      /* =====================================================================
         ACT 3 (Beats 18..30 | 8.18s..13.64s): Google Material 3D 竖屏工作台
         ===================================================================== */
      else if (b < 30.0) {
        const lt = t - 18 * BEAT;
        const hSp = spring(lt - 0.04, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#202124';
        ctx.font = `800 68px ${FONT_CN}`;
        ctx.fillText('同等顶尖智商，少 40% 消耗', W / 2, 224 + (1 - hSp) * 42);
        ctx.fillStyle = '#1A73E8';
        ctx.font = `600 30px ${FONT_EN}`;
        ctx.fillText('Built for high-volume coding & parallel subagents', W / 2, 298 + (1 - hSp) * 30);
        ctx.restore();

        h3Scene.style.display = 'flex';
        drawAct3Screen(t, lt, kickPulse);

        const inSp = spring(lt - 0.08, 10.5, 0.68);
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotY = lerp(-18, 14, prog);
        const rotX = lerp(12, 4, prog);
        const rotZ = lerp(-2.2, 1.5, prog);
        const zFly = lerp(-440, 0, clamp(inSp, 0, 1.05));
        const sc = lerp(0.76, 0.94, clamp(inSp, 0, 1.05));

        h3Slab.style.opacity = clamp(inSp * 1.8, 0, 1);
        h3Slab.style.transform = `translate3d(0px, -16px, ${zFly.toFixed(1)}px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
        h3Glare.style.transform = `translateX(${lerp(-45, 55, prog).toFixed(1)}%) skewX(-24deg)`;

        [0.85, 1.25, 1.65].forEach((at, i) => {
          const ps = spring(lt - at, 15, 0.64);
          h3Pills[i].style.opacity = clamp(ps * 1.6, 0, 1);
          h3Pills[i].style.transform = `translate3d(0px, ${((1 - ps) * 65).toFixed(1)}px, 64px)`;
        });
      }

      /* =====================================================================
         ACT 4 (Beats 30..42 | 13.64s..19.09s): 3D 五档思维推杆 & 五环谷歌陀螺仪
         ===================================================================== */
      else if (b < 42.0) {
        const lt = t - 30 * BEAT;
        const hSp = spring(lt - 0.06, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 72px ${FONT_CN}`;
        ctx.fillText('五档思考深度，随需切换', W / 2, 232 + (1 - hSp) * 38);
        ctx.fillStyle = '#8AB4F8';
        ctx.font = `600 28px ${FONT_EN}`;
        ctx.fillText('5 Thinking Levels · New "minimal" ultra-low latency tier', W / 2, 308 + (1 - hSp) * 26);
        ctx.restore();

        if (lt < 2.28) {
          const lvls = [
            { name: 'MINIMAL', col: '#34A853', desc: '新增极速档 · 极低延迟路由与分类提取' },
            { name: 'LOW',     col: '#24C1E0', desc: '轻快高吞吐 · 日常高频任务即时响应' },
            { name: 'MEDIUM',  col: '#4285F4', desc: '交互编程甜点 · 实测编码成本直降 20–30%' },
            { name: 'HIGH',    col: '#9B72CB', desc: '默认标准档 · 同等顶尖智商省 40%+ Token' },
            { name: 'XHIGH',   col: '#EA4335', desc: '满血深度推理 · AA 智商指数跃升至 55' }
          ];
          const curIdx = lt < 0.44 ? 0 : (lt < 0.86 ? 1 : (lt < 1.28 ? 2 : (lt < 1.68 ? 3 : 4)));
          ctx.save();
          ctx.globalAlpha = 1 - inv(2.02, 2.28, lt);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

          lvls.forEach((lv, i) => {
            const x = W / 2 + (i - 2) * 184;
            const act = i === curIdx;
            ctx.fillStyle = act ? lv.col : 'rgba(255,255,255,0.34)';
            ctx.font = `${act ? 800 : 600} ${act ? 26 : 19}px ${FONT_MONO}`;
            ctx.fillText(lv.name, x, 1188);
          });

          // 当前激活档位中文说明胶囊
          const cur = lvls[curIdx];
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.strokeStyle = cur.col;
          ctx.lineWidth = 2.4;
          rrect(ctx, 110, 1268, W - 220, 108, 54);
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = cur.col;
          ctx.font = `800 22px ${FONT_MONO}`;
          ctx.fillText('ACTIVE TIER · ' + cur.name, W / 2, 1304);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 30px ${FONT_CN}`;
          ctx.fillText(cur.desc, W / 2, 1346);
          ctx.restore();

        } else {
          const ltB = lt - 2.30;
          const dSp = spring(ltB, 12, 0.70);
          ctx.save();
          ctx.globalAlpha = clamp(dSp * 1.5, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.84)'; ctx.shadowBlur = 24;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 64px ${FONT_EN}`;
          ctx.fillText('XHIGH', W / 2, 902);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
          ctx.fillStyle = '#24C1E0';
          ctx.font = `700 19px ${FONT_MONO}`;
          ctx.fillText('AA INDEX · 55', W / 2, 956);
          ctx.restore();

          // 2×2 竖屏 Material 3 毛玻璃特性卡片（稳妥置于 y=1320..1580）
          const specs = [
            { cn: '1M 统一上下文', en: 'UNIFIED WINDOW', col: G.blue,   at: 0.28 },
            { cn: '95% 缓存折扣',  en: '4K+ AUTO CACHE', col: G.green,  at: 0.62 },
            { cn: '思维签名续传',  en: 'THOUGHT SIGS',   col: G.yellow, at: 0.96 },
            { cn: '65K 长程输出',  en: '65,536 TOKENS',  col: G.red,    at: 1.30 }
          ];
          specs.forEach((st, i) => {
            const sSp = spring(ltB - st.at, 16, 0.62);
            if (sSp <= 0) return;
            const colIdx = i % 2, rowIdx = Math.floor(i / 2);
            const bw = 424, bh = 110, gx = 28, gy = 24;
            const bx = W / 2 - bw - gx / 2 + colIdx * (bw + gx);
            const by = 1326 + rowIdx * (bh + gy) + (1 - sSp) * 60;
            ctx.save();
            ctx.globalAlpha = clamp(sSp * 1.5, 0, 1);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.strokeStyle = 'rgba(255,255,255,0.20)';
            ctx.lineWidth = 1.6;
            rrect(ctx, bx, by, bw, bh, 28); ctx.fill(); ctx.stroke();

            ctx.fillStyle = st.col;
            ctx.beginPath(); ctx.arc(bx + 44, by + bh / 2, 16, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(bx + 37, by + bh / 2);
            ctx.lineTo(bx + 42.5, by + bh / 2 + 5.5);
            ctx.lineTo(bx + 52, by + bh / 2 - 5.5);
            ctx.stroke();

            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF'; ctx.font = `700 28px ${FONT_CN}`;
            ctx.fillText(st.cn, bx + 78, by + 42);
            ctx.fillStyle = 'rgba(255,255,255,0.58)'; ctx.font = `600 15px ${FONT_MONO}`;
            ctx.fillText(st.en + ' · READY', bx + 78, by + 76);
            ctx.restore();
          });
        }
      }

      /* =====================================================================
         ACT 5 (Beats 42..56 | 19.09s..25.45s): 3D 飞越 Google Material 竖屏 Bento Wall
         ===================================================================== */
      else if (b < 56.0) {
        const lt = t - 42 * BEAT;
        const hSp = spring(lt - 0.04, 13, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#202124';
        ctx.font = `800 66px ${FONT_CN}`;
        ctx.fillText('全栈硬核指标，拉满性价比', W / 2, 206 + (1 - hSp) * 32);
        ctx.fillStyle = '#5F6368';
        ctx.font = `600 26px ${FONT_MONO}`;
        ctx.fillText('GEMINI HELIUM  ·  VERIFIED BENCHMARKS & PRICING', W / 2, 272 + (1 - hSp) * 24);
        ctx.restore();

        h5Scene.style.display = 'flex';
        const prog = inOutCubic(lt / (14 * BEAT));
        const rotX = lerp(22, 6, prog);
        const rotY = lerp(-20, 14, prog);
        const rotZ = lerp(-3.5, 2.0, prog);
        const sc = lerp(0.95, 0.90, prog);

        h5Wall.style.transform = `translate3d(0px, 56px, -40px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        const ats = [0.02, 0.22, 0.42, 0.62, 0.82, 1.02];
        hbCards.forEach((card, i) => {
          const sp = spring(lt - ats[i], 13, 0.66);
          const z = lerp(-380, 0, clamp(sp, 0, 1.08));
          const y = lerp(80, 0, clamp(sp, 0, 1.06));
          card.style.opacity = clamp(sp * 1.8, 0, 1);
          card.style.transform = `translate3d(0px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
        });

        const glPos = lerp(-120, 140, prog);
        hbGlares.forEach((g, i) => {
          g.style.transform = `translateX(${(glPos + i * 18).toFixed(1)}%) skewX(-24deg)`;
        });

        hb1Num.textContent = Math.round(1000000 * outExpo(inv(0.08, 1.9, lt))).toLocaleString('en-US');
        hb6Bars.forEach((bar, i) => {
          const h = 18 + 52 * Math.abs(Math.sin(t * 11.0 + i * 0.62)) + kickPulse * 14;
          bar.style.height = h.toFixed(1) + 'px';
        });
      }

      /* =====================================================================
         ACT 6 (Beats 56..68 | 25.45s..30.91s): 纯白谷歌棚 3D 液态玻璃基准塔 + 两拍高潮快切
         ===================================================================== */
      else if (b < 68.0) {
        const lt = t - 56 * BEAT;
        if (b < 66.0) {
          const hSp = spring(lt - 0.04, 14, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#202124';
          ctx.font = `800 74px ${FONT_CN}`;
          ctx.fillText('全面超越前代 Hydrogen', W / 2, 218 + (1 - hSp) * 38);
          ctx.fillStyle = '#5F6368';
          ctx.font = `600 28px ${FONT_CN}`;
          ctx.fillText('仅隔五周重磅迭代 · 性能与安全性双双跃迁', W / 2, 294 + (1 - hSp) * 28);

          // 顶部图例胶囊（Hydrogen 灰柱 vs Helium 彩柱）
          ctx.fillStyle = '#F1F3F4';
          rrect(ctx, W / 2 - 280, 344, 560, 52, 26); ctx.fill();
          ctx.fillStyle = '#9AA0A6';
          ctx.beginPath(); ctx.arc(W / 2 - 216, 370, 9, 0, Math.PI * 2); ctx.fill();
          ctx.textAlign = 'left';
          ctx.fillStyle = '#5F6368'; ctx.font = `600 20px ${FONT_EN}`;
          ctx.fillText('Hydrogen', W / 2 - 196, 372);

          ctx.fillStyle = '#4285F4';
          ctx.beginPath(); ctx.arc(W / 2 + 24, 370, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1A73E8'; ctx.font = `700 20px ${FONT_EN}`;
          ctx.fillText('Gemini Helium (New)', W / 2 + 44, 372);
          ctx.restore();

          // 三座 3D 玻璃塔顶部实时数字 + 底部指标标签
          const p1 = outExpo(inv(0.14, 1.19, lt));
          const p2 = outExpo(inv(0.56, 1.61, lt));
          const p3 = outExpo(inv(0.98, 2.03, lt));

          const colsInfo = [
            { x: 266, val: Math.round(55 * p1).toString(), base: '50 → 55', cn: 'AA 智商指数', col: '#1A73E8', p: p1, topY: 642 },
            { x: 540, val: Math.round(52 * p2) + '%',      base: '44% → 52%', cn: 'Zapier 自动化', col: '#1E8E3E', p: p2, topY: 670 },
            { x: 814, val: (2.0 * p3).toFixed(1) + '×',    base: '1.0× → 2.0×', cn: '编码提速', col: '#0097A7', p: p3, topY: 576 }
          ];
          colsInfo.forEach(ci => {
            if (ci.p <= 0.02) return;
            ctx.save();
            ctx.globalAlpha = clamp(ci.p * 2.2, 0, 1);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            // 柱顶醒目大数
            ctx.fillStyle = ci.col;
            ctx.font = `800 66px ${FONT_EN}`;
            ctx.fillText(ci.val, ci.x, ci.topY + (1 - ci.p) * 140);

            // 柱底精致数据牌
            ctx.fillStyle = '#202124';
            ctx.font = `700 28px ${FONT_CN}`;
            ctx.fillText(ci.cn, ci.x, 1344);
            ctx.fillStyle = '#5F6368';
            ctx.font = `700 22px ${FONT_MONO}`;
            ctx.fillText(ci.base, ci.x, 1386);
            ctx.restore();
          });

          // 底部 Gray Swan 安全加固横幅胶囊
          const secSp = spring(lt - 1.55, 13, 0.70);
          if (secSp > 0) {
            ctx.save();
            ctx.globalAlpha = clamp(secSp * 1.5, 0, 1);
            const sy = 1480 + (1 - secSp) * 50;
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#DADCE0';
            ctx.lineWidth = 2;
            ctx.shadowColor = 'rgba(26,115,232,0.12)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
            rrect(ctx, 84, sy, W - 168, 120, 34); ctx.fill(); ctx.stroke();
            ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

            ctx.fillStyle = '#34A853';
            rrect(ctx, 114, sy + 28, 64, 64, 20); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(132, sy + 60); ctx.lineTo(143, sy + 72); ctx.lineTo(162, sy + 49);
            ctx.stroke();

            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#202124';
            ctx.font = `700 28px ${FONT_CN}`;
            ctx.fillText('Gray Swan 红队安全大幅跃升', 200, sy + 46);
            ctx.fillStyle = '#5F6368';
            ctx.font = `600 22px ${FONT_CN}`;
            ctx.fillText('生物攻击率直降 3× · 间接提示注入仅 1.3%', 200, sy + 82);
            ctx.restore();
          }

        } else {
          // Beats 66..68: 两拍收官冲击词
          const sub = Math.floor(b - 66.0);
          const ssp = spring((b - 66.0 - sub) * BEAT, 26, 0.62);
          ctx.save();
          ctx.translate(W / 2, 920);
          const sc = lerp(1.38, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          if (sub === 0) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `800 176px ${FONT_CN}`;
            ctx.fillText('更轻。', 42, -24);
            ctx.fillStyle = 'rgba(255,255,255,0.82)';
            ctx.font = `600 48px ${FONT_EN}`;
            ctx.fillText('Lighter.', 0, 118);
          } else {
            ctx.fillStyle = googleSpectrum(ctx, -360, 0, 360, 0);
            ctx.font = `800 176px ${FONT_CN}`;
            ctx.fillText('无界。', 42, -24);
            ctx.fillStyle = '#5F6368';
            ctx.font = `600 48px ${FONT_EN}`;
            ctx.fillText('Limitless.', 0, 118);
          }
          ctx.restore();
        }
      }

      /* =====================================================================
         ACT 7 (Beats 68..80 | 30.91s..36.36s): 3D 氦晶终章 -> 纯白官方 Google DeepMind 谢幕页
         ===================================================================== */
      else {
        const lt = t - 68 * BEAT;
        if (b < 75.0) {
          const tSp = spring(lt - 0.16, 12, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 60;
          ctx.shadowColor = 'rgba(0,0,0,0.80)'; ctx.shadowBlur = 28;
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 118px ${FONT_EN}`;
          ctx.fillText('Gemini Helium', W / 2, 1226 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.44, 12, 0.75);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = heliumSpectrum(ctx, 200, 1344, 880, 1344);
            ctx.font = `700 46px ${FONT_CN}`;
            ctx.fillText('轻如氦气，快如闪电。', W / 2, 1346 + (1 - sSp) * 34);

            ctx.fillStyle = 'rgba(255,255,255,0.72)';
            ctx.font = `600 26px ${FONT_MONO}`;
            ctx.fillText('gemini-helium  ·  AVAILABLE NOW', W / 2, 1432 + (1 - sSp) * 24);
          }
          ctx.restore();

          const flash = Math.exp(-lt * 10.0);
          if (flash > 0.01) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.80})`;
            ctx.fillRect(0, 0, W, H);
          }

        } else {
          /* 纯白经典谷歌发布会谢幕页（严格居中偏上，完美适配抖音 UI） */
          const et = lt - 7.0 * BEAT;
          const sp = spring(et, 14, 0.74);
          ctx.save();
          ctx.globalAlpha = clamp(sp * 1.6, 0, 1);
          const sc = lerp(0.88, 1.0, sp);
          ctx.translate(W / 2, 860);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -860);

          // 顶部谷歌四色旋转星芒
          const logoRot = lerp(-0.48, 0.0, clamp(sp, 0, 1.05));
          window.HELIUM_BRAND.drawSparkle(ctx, W / 2, 650, 210, 'google4', logoRot, 1.0);

          // 主品牌字标
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#202124';
          ctx.font = `700 108px ${FONT_EN}`;
          ctx.fillText('Gemini Helium', W / 2, 858);

          // 副标题
          ctx.fillStyle = '#5F6368';
          ctx.font = `600 32px ${FONT_CN}`;
          ctx.fillText('新一代极速高能效多模态模型', W / 2, 944);

          // Material 3 全生态上线矩阵胶囊（2 行居中排列）
          const row1 = ['Gemini App', 'Google AI Studio', 'Gemini API'];
          const row2 = ['Google Workspace', 'Antigravity', 'Search AI Mode'];
          const drawPillRow = (items, yRow) => {
            const padX = 24, h = 52, gap = 16;
            ctx.font = `600 22px ${FONT_EN}`;
            const ws = items.map(s => ctx.measureText(s).width + padX * 2);
            const totalW = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
            let x = W / 2 - totalW / 2;
            items.forEach((s, i) => {
              ctx.fillStyle = '#F1F5FB';
              ctx.strokeStyle = '#D2E3FC';
              ctx.lineWidth = 1.6;
              rrect(ctx, x, yRow - h / 2, ws[i], h, h / 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#1A73E8';
              ctx.fillText(s, x + ws[i] / 2, yRow + 1);
              x += ws[i] + gap;
            });
          };
          drawPillRow(row1, 1054);
          drawPillRow(row2, 1124);

          // 谷歌四色跃动圆点 + 正统四色 Google DeepMind 锁版（置于 y=1400..1490 安全区内）
          window.HELIUM_BRAND.drawDots(ctx, W / 2, 1372, 9, 34, et * 5.2, 6, 1);
          window.HELIUM_BRAND.drawLockup(ctx, W / 2, 1456, 46, false, 1);

          ctx.restore();
        }
      }
    }
  };
};
