/* =========================================================================
   claude-3d-stage.js —— Anthropic · Claude Fable 5.2 真 3D 精装空间层 + 文学衬线动态排版
   ========================================================================= */
window.createClaude3DStage = function (stageEl, overlayCanvas) {
  'use strict';

  const ctx = overlayCanvas.getContext('2d');
  const W = 1080, H = 1080;
  const BEAT = 60 / 118; // 0.508474576s (118 BPM)
  const TOTAL = 72 * BEAT; // 36.610169s

  const FONT_SERIF_EN = '"Georgia","Palatino Linotype","Noto Serif SC",serif';
  const FONT_SERIF_CN = '"Noto Serif SC","STSong","Georgia",serif';
  const FONT_SANS = '"Segoe UI Variable Display","Microsoft YaHei UI","Segoe UI",sans-serif';
  const FONT_MONO = '"Cascadia Mono","Consolas",monospace';

  const C_CLAY = '#D97757';
  const C_CLAY_LIGHT = '#EA9173';
  const C_CHARCOAL = '#141413';
  const C_IVORY = '#FAF9F5';
  const C_MUTED = '#6B675E';
  const C_SAGE = '#788C5D';
  const C_SLATE = '#6A9BCC';

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const outExpo = x => x >= 1 ? 1 : (x <= 0 ? 0 : 1 - Math.pow(2, -10 * x));
  const inOutCubic = x => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

  function spring(t, w = 13.0, z = 0.68) {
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

  /* ================== 真 CSS 3D 硬件结构（Act 3 Claude Code 双栏工作台 + Act 5 暖羊皮纸 Bento 墙） ================== */
  stageEl.innerHTML = `
    <!-- ACT 3: 真 3D 倾斜悬浮 Claude.ai × Claude Code 双栏精装工作站 -->
    <div id="c3-scene" class="s3d-scene">
      <div id="c3-slab" class="c3-slab">
        <div class="c3-back" style="transform:translateZ(-18px)"></div>
        <div class="c3-back" style="transform:translateZ(-14px)"></div>
        <div class="c3-back" style="transform:translateZ(-10px)"></div>
        <div class="c3-back" style="transform:translateZ(-6px)"></div>
        <div class="c3-back" style="transform:translateZ(-2px)"></div>
        <div class="c3-front">
          <canvas id="c3-screen" width="824" height="544"></canvas>
          <div id="c3-glare" class="c3-glare"></div>
        </div>
        <div class="c3-badge"><i></i>CLAUDE FABLE 5.2 · LONG-HORIZON AGENT</div>
        <div class="c3-pills">
          <div id="c3-p0" class="c3-pill"><span style="background:#D97757"></span><div><b>自适应扩展思考</b><em>ADAPTIVE THINKING · PRESERVED</em></div></div>
          <div id="c3-p1" class="c3-pill"><span style="background:#788C5D"></span><div><b>多代理长程协同</b><em>AUTONOMOUS SUBAGENT TEAMS</em></div></div>
          <div id="c3-p2" class="c3-pill"><span style="background:#6A9BCC"></span><div><b>代码与桌面闭环</b><em>CLAUDE CODE · 89.3% OSWORLD</em></div></div>
        </div>
      </div>
    </div>

    <!-- ACT 5: 真 3D 倾斜飞越 Anthropic 暖调精装 Bento Wall -->
    <div id="c5-scene" class="s3d-scene">
      <div id="c5-wall" class="cb-wall">
        <div id="cb1" class="cb-card cb-charcoal">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker">NATIVE CONTEXT WINDOW</div>
            <div id="cb1-num" class="cb-big-clay">1,000,000</div>
            <div class="cb-sub">原生 1M 超长上下文 · 单次最高 128K 输出</div>
          </div>
        </div>
        <div id="cb2" class="cb-card cb-clay">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker">SWE-BENCH PRO</div>
            <div class="cb-big-w">93.0%</div>
            <div class="cb-sub-sm">大型工程编程新标杆</div>
          </div>
        </div>
        <div id="cb3" class="cb-card cb-ivory">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker-d">THINKING EFFORT</div>
            <div class="cb-xhigh">xhigh</div>
            <div class="cb-big-d">Always-On Adaptive</div>
          </div>
        </div>
        <div id="cb4" class="cb-card cb-sienna">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker">OSWORLD 2.1 · COMPUTER USE</div>
            <div class="cb-big-w">89.3%</div>
            <div class="cb-sub">自主计算机操控 · 跨仓库跨应用端到端交付</div>
          </div>
        </div>
        <div id="cb5" class="cb-card cb-ivory">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker-d">VELOCITY &amp; FAST MODE</div>
            <div id="cb5-bars" class="cb-bars">${Array.from({ length: 11 }, () => '<i></i>').join('')}</div>
            <div class="cb-cn-d">提速 30% · 支持高吞吐 Fast Mode</div>
          </div>
        </div>
        <div id="cb6" class="cb-card cb-charcoal">
          <div class="cb-depth"></div>
          <div class="cb-face">
            <div class="cb-glare"></div>
            <div class="cb-kicker">CLAUDE API PRICING</div>
            <div class="cb-big-w">$8 / $40</div>
            <div class="cb-sage">每百万 Token · 缓存读取低至 $0.20</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const c3Scene = stageEl.querySelector('#c3-scene');
  const c3Slab = stageEl.querySelector('#c3-slab');
  const c3Glare = stageEl.querySelector('#c3-glare');
  const c3Screen = stageEl.querySelector('#c3-screen');
  const s3Ctx = c3Screen.getContext('2d');
  const c3Pills = [stageEl.querySelector('#c3-p0'), stageEl.querySelector('#c3-p1'), stageEl.querySelector('#c3-p2')];

  const c5Scene = stageEl.querySelector('#c5-scene');
  const c5Wall = stageEl.querySelector('#c5-wall');
  const cb1Num = stageEl.querySelector('#cb1-num');
  const cb5Bars = Array.from(stageEl.querySelectorAll('#cb5-bars i'));
  const cbCards = [1, 2, 3, 4, 5, 6].map(i => stageEl.querySelector('#cb' + i));
  const cbGlares = Array.from(stageEl.querySelectorAll('.cb-glare'));

  /* Act 3 屏幕内：100% 经典 Claude.ai（左暖纸思考面板）× Claude Code（右暖炭墨多代理编排终端） */
  function drawAct3Screen(t, lt, kickPulse) {
    const sw = 824, sh = 544;
    s3Ctx.fillStyle = '#191816';
    s3Ctx.fillRect(0, 0, sw, sh);

    /* ---------- 左栏：Claude.ai 暖羊皮纸对话 + 经典折叠 Thinking 面板 ---------- */
    const lx = 14, ly = 64, lw = 366, lh = sh - 78;
    s3Ctx.fillStyle = '#FAF9F5';
    rrect(s3Ctx, lx, ly, lw, lh, 18); s3Ctx.fill();

    // Claude.ai 顶部标头 + 旋转陶土星芒
    window.CLAUDE_BRAND.drawStarburst(s3Ctx, lx + 30, ly + 30, 24, C_CLAY, t * 1.15, 1);
    s3Ctx.textAlign = 'left'; s3Ctx.textBaseline = 'middle';
    s3Ctx.fillStyle = C_CHARCOAL;
    s3Ctx.font = `700 17px ${FONT_SERIF_EN}`;
    s3Ctx.fillText('Claude Fable 5.2', lx + 50, ly + 30);

    s3Ctx.fillStyle = 'rgba(217,119,87,0.14)';
    rrect(s3Ctx, lx + lw - 76, ly + 17, 60, 24, 12); s3Ctx.fill();
    s3Ctx.fillStyle = '#B85432';
    s3Ctx.font = `700 11.5px ${FONT_MONO}`;
    s3Ctx.textAlign = 'center';
    s3Ctx.fillText('xhigh', lx + lw - 46, ly + 29);

    // 用户任务气泡（暖燕麦纸色）
    s3Ctx.fillStyle = '#EFECE4';
    rrect(s3Ctx, lx + 16, ly + 58, lw - 32, 62, 12); s3Ctx.fill();
    s3Ctx.textAlign = 'left';
    s3Ctx.fillStyle = '#2B2A27';
    s3Ctx.font = `500 13.5px ${FONT_SANS}`;
    s3Ctx.fillText('Architect & verify microkernel scheduler', lx + 28, ly + 80);
    s3Ctx.fillText('across 14 Rust crates with zero regressions.', lx + 28, ly + 100);

    // Claude 标志性 Adaptive Thinking 思考块（陶土橙左竖线！）
    const ty = ly + 134;
    s3Ctx.fillStyle = '#F3EFE6';
    s3Ctx.strokeStyle = '#E2DCD0';
    s3Ctx.lineWidth = 1;
    rrect(s3Ctx, lx + 16, ty, lw - 32, 206, 12); s3Ctx.fill(); s3Ctx.stroke();
    s3Ctx.fillStyle = C_CLAY;
    rrect(s3Ctx, lx + 16, ty + 14, 3.5, 178, 2); s3Ctx.fill();

    const thinkSec = Math.min(42, Math.floor(8 + lt * 7.2));
    s3Ctx.fillStyle = '#9C4D30';
    s3Ctx.font = `600 12px ${FONT_MONO}`;
    s3Ctx.fillText(`▾ Thought for ${thinkSec}s · Adaptive Thinking`, lx + 30, ty + 24);

    const thoughtLines = [
      '1. Mapping 14-crate dependency DAG across',
      '   kernel/mm, ipc, and lock-free scheduler...',
      '2. Checking priority-inversion invariants',
      '   under 64-core preemptive contention.',
      '3. Dispatching 4 parallel subagents to',
      '   patch, prove, and stress-test build.',
      '4. Preserving thinking trace for next turn.'
    ];
    const visChars = Math.floor(lt * 76);
    let acc = 0;
    s3Ctx.fillStyle = '#57534A';
    s3Ctx.font = `italic 13px ${FONT_SERIF_EN}`;
    thoughtLines.forEach((line, idx) => {
      const take = clamp(visChars - acc, 0, line.length);
      acc += line.length;
      if (take > 0) {
        const sub = line.slice(0, take);
        s3Ctx.fillText(sub, lx + 30, ty + 52 + idx * 21);
        if (take < line.length && Math.floor(t * 4) % 2 === 0) {
          const w = s3Ctx.measureText(sub).width;
          s3Ctx.fillStyle = C_CLAY;
          s3Ctx.fillRect(lx + 32 + w, ty + 44 + idx * 21, 2.5, 15);
          s3Ctx.fillStyle = '#57534A';
        }
      }
    });

    // 底部 Artifact 交付卡片
    const ay = ly + 356;
    s3Ctx.fillStyle = '#FFFFFF';
    s3Ctx.strokeStyle = '#DDD7C9';
    rrect(s3Ctx, lx + 16, ay, lw - 32, 94, 14); s3Ctx.fill(); s3Ctx.stroke();
    s3Ctx.fillStyle = 'rgba(120,140,93,0.16)';
    rrect(s3Ctx, lx + 28, ay + 16, 40, 40, 10); s3Ctx.fill();
    s3Ctx.fillStyle = C_SAGE;
    s3Ctx.font = `700 18px ${FONT_MONO}`;
    s3Ctx.textAlign = 'center';
    s3Ctx.fillText('✓', lx + 48, ay + 37);
    s3Ctx.textAlign = 'left';
    s3Ctx.fillStyle = C_CHARCOAL;
    s3Ctx.font = `700 15px ${FONT_SERIF_EN}`;
    s3Ctx.fillText('scheduler_invariants.rs', lx + 80, ay + 28);
    s3Ctx.fillStyle = C_MUTED;
    s3Ctx.font = `500 12px ${FONT_MONO}`;
    s3Ctx.fillText('Artifact · 1,420 lines · Verified', lx + 80, ay + 50);
    s3Ctx.fillStyle = C_CLAY;
    s3Ctx.font = `600 12px ${FONT_SANS}`;
    s3Ctx.fillText('1M context active · 128K output ready', lx + 28, ay + 76);

    /* ---------- 右栏：Claude Code 官方暖炭墨终端 + 多代理协同树 ---------- */
    const rx = lx + lw + 14, ry = 64, rw = sw - rx - 14, rh = sh - 78;
    s3Ctx.fillStyle = '#141413';
    s3Ctx.strokeStyle = 'rgba(217,119,87,0.34)';
    s3Ctx.lineWidth = 1.2;
    rrect(s3Ctx, rx, ry, rw, rh, 18); s3Ctx.fill(); s3Ctx.stroke();

    // Claude Code 经典陶土橙线框 Banner！
    s3Ctx.strokeStyle = C_CLAY;
    s3Ctx.lineWidth = 1.4;
    rrect(s3Ctx, rx + 18, ry + 18, rw - 36, 62, 10); s3Ctx.stroke();
    window.CLAUDE_BRAND.drawStarburst(s3Ctx, rx + 42, ry + 49, 20, C_CLAY, -t * 1.4, 1);
    s3Ctx.fillStyle = C_IVORY;
    s3Ctx.font = `700 15px ${FONT_MONO}`;
    s3Ctx.fillText('Claude Code', rx + 60, ry + 40);
    s3Ctx.fillStyle = '#C4A28E';
    s3Ctx.font = `500 12px ${FONT_MONO}`;
    s3Ctx.fillText('model: claude-fable-5-2  ·  effort: xhigh', rx + 60, ry + 61);

    // CLI 命令与多代理协同进度树
    s3Ctx.fillStyle = C_CLAY_LIGHT;
    s3Ctx.font = `600 13px ${FONT_MONO}`;
    s3Ctx.fillText('❯ claude --orchestrate 4-agents --verify-os', rx + 20, ry + 106);

    const agents = [
      { branch: '├─', name: 'kernel-arch',       col: C_CLAY,      p: clamp(outExpo(inv(0.15, 2.5, lt)), 0, 1),   note: 'lock-free queue' },
      { branch: '├─', name: 'monorepo-refactor', col: C_SAGE,      p: clamp(outExpo(inv(0.45, 3.2, lt)), 0, 1),   note: '14 crates synced' },
      { branch: '├─', name: 'formal-verifier',   col: C_SLATE,     p: clamp(outExpo(inv(0.80, 3.8, lt)), 0, 0.94), note: '482 proofs pass' },
      { branch: '└─', name: 'os-test-harness',   col: '#E5A86E',   p: clamp(outExpo(inv(1.10, 4.2, lt)), 0, 1),   note: '0 regressions' }
    ];

    agents.forEach((ag, i) => {
      const y0 = ry + 144 + i * 62;
      s3Ctx.fillStyle = 'rgba(250,249,245,0.40)';
      s3Ctx.font = `500 13.5px ${FONT_MONO}`;
      s3Ctx.fillText(ag.branch, rx + 20, y0);
      s3Ctx.fillStyle = C_IVORY;
      s3Ctx.font = `600 13.5px ${FONT_MONO}`;
      s3Ctx.fillText(ag.name, rx + 46, y0);
      s3Ctx.fillStyle = ag.col;
      s3Ctx.textAlign = 'right';
      s3Ctx.fillText(Math.round(ag.p * 100) + '%', rx + rw - 22, y0);
      s3Ctx.textAlign = 'left';

      // 进度条轨道
      const bx = rx + 46, bw = rw - 70;
      s3Ctx.fillStyle = 'rgba(255,255,255,0.08)';
      rrect(s3Ctx, bx, y0 + 16, bw, 8, 4); s3Ctx.fill();
      s3Ctx.fillStyle = ag.col;
      rrect(s3Ctx, bx, y0 + 16, Math.max(12, bw * ag.p * (0.96 + 0.04 * kickPulse)), 8, 4); s3Ctx.fill();

      s3Ctx.fillStyle = 'rgba(250,249,245,0.50)';
      s3Ctx.font = `500 11px ${FONT_MONO}`;
      s3Ctx.fillText(ag.note, bx, y0 + 36);
    });

    // 底部实时 Diff 与吞吐汇总栏
    const fy = ry + rh - 62;
    s3Ctx.fillStyle = 'rgba(250,249,245,0.06)';
    rrect(s3Ctx, rx + 18, fy, rw - 36, 44, 10); s3Ctx.fill();
    s3Ctx.fillStyle = '#9BB67D';
    s3Ctx.font = `700 13px ${FONT_MONO}`;
    s3Ctx.fillText('+4,812', rx + 32, fy + 22);
    s3Ctx.fillStyle = C_CLAY_LIGHT;
    s3Ctx.fillText('-1,209', rx + 98, fy + 22);
    s3Ctx.fillStyle = 'rgba(250,249,245,0.68)';
    s3Ctx.font = `500 12px ${FONT_MONO}`;
    s3Ctx.textAlign = 'right';
    s3Ctx.fillText('ALL 14 CRATES GREEN  ✓', rx + rw - 32, fy + 22);
    s3Ctx.textAlign = 'left';
  }

  return {
    duration: TOTAL,
    render(t) {
      t = clamp(t, 0, TOTAL - 0.0001);
      const b = t / BEAT;
      const kickPulse = Math.exp(-(b % 1) * 7.5);

      ctx.clearRect(0, 0, W, H);
      c3Scene.style.display = 'none';
      c5Scene.style.display = 'none';

      /* ---------- ACT 1 (Beats 0..8): Anthropic 文学衬线 × 陶土橙卡点快剪开场 ---------- */
      if (b < 8.0) {
        const bi = Math.floor(b);
        const bt = t - bi * BEAT;
        const sp = spring(bt, 22, 0.64);

        if (b < 5.0) {
          const words = [
            { txt: 'Built to', fg: C_CHARCOAL, starburst: true, sz: 158 },
            { txt: 'think long.', fg: C_IVORY, bars: true, sz: 136 },
            { txt: 'Work deep.', fg: C_CHARCOAL, ring: true, sz: 136 },
            { txt: 'Go further.', fg: C_IVORY, grid: true, sz: 142 },
            { txt: 'Ship whole systems.', fg: C_CHARCOAL, rules: true, sz: 102 }
          ];
          const w = words[bi];

          if (w.bars) {
            const cols = [C_CLAY, '#E69A7C', C_SAGE, C_SLATE, '#D8C7B2', C_CLAY, C_SAGE, '#E69A7C', C_SLATE];
            for (let i = 0; i < 9; i++) {
              const bx = W / 2 + (i - 4) * 58;
              const bh = 58 + 220 * Math.abs(Math.sin(t * 11.5 + i * 0.72)) * clamp(sp, 0, 1.15);
              ctx.fillStyle = cols[i]; ctx.globalAlpha = 0.28;
              rrect(ctx, bx - 15, H / 2 - bh / 2, 30, bh, 15); ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          if (w.ring) {
            ctx.save();
            ctx.strokeStyle = C_CLAY;
            ctx.lineWidth = lerp(52, 6, outExpo(bt / BEAT));
            ctx.globalAlpha = 0.22;
            ctx.beginPath(); ctx.arc(W / 2, H / 2, lerp(44, 460, outExpo(bt / BEAT)), 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (w.grid) {
            ctx.save();
            ctx.strokeStyle = 'rgba(250,249,245,0.18)';
            ctx.lineWidth = 1.5;
            const p = outExpo(bt / BEAT);
            const r1 = lerp(90, 440, p);
            ctx.beginPath(); ctx.arc(W / 2, H / 2, r1, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(110, H / 2); ctx.lineTo(W - 110, H / 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(W / 2, 110); ctx.lineTo(W / 2, H - 110); ctx.stroke();
            ctx.restore();
          }
          if (w.rules) {
            ctx.save();
            const p = outExpo(bt / BEAT);
            for (let k = 0; k < 4; k++) {
              const y = 340 + k * 130;
              const x0 = lerp(-360, 1120, clamp(p * 1.38 - k * 0.09, 0, 1));
              ctx.fillStyle = k % 2 === 0 ? C_CLAY : C_SAGE;
              ctx.globalAlpha = 0.20;
              rrect(ctx, x0 - 340, y - 4, 340, 8, 4); ctx.fill();
            }
            ctx.restore();
          }

          const sc = lerp(bi % 2 === 0 ? 1.38 : 0.72, 1.0, sp);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = w.fg;
          ctx.font = `700 ${w.sz}px ${FONT_SERIF_EN}`;
          ctx.fillText(w.txt, w.starburst ? -62 : 0, 0);
          if (w.starburst) {
            const dy = -112 * Math.pow(Math.max(0, 1 - bt * 4.2), 2);
            const rotIn = lerp(-1.1, 0, clamp(sp, 0, 1.05));
            window.CLAUDE_BRAND.drawStarburst(ctx, 326, 16 + dy, 92 * clamp(sp, 0, 1.15), C_CLAY, rotIn, 1);
          }
          ctx.restore();
        } else if (b < 7.0) {
          const subIdx = clamp(Math.floor((b - 5) * 2), 0, 3);
          const subT = ((b - 5) * 2 - subIdx) * (BEAT * 0.5);
          const ssp = spring(subT, 30, 0.66);
          const flashes = [
            { fg: C_IVORY,    subC: C_CLAY_LIGHT, big: '1M',    sub: 'NATIVE CONTEXT WINDOW' },
            { fg: C_IVORY,    subC: C_IVORY,      big: '128K',  sub: 'MAX OUTPUT TOKENS' },
            { fg: C_CHARCOAL, subC: C_CLAY,       big: '93.0%', sub: 'SWE-BENCH PRO' },
            { fg: C_CHARCOAL, subC: '#5E6E46',    big: '+30%',  sub: 'FASTER · ADAPTIVE THINKING' }
          ];
          const f = flashes[subIdx];
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.32, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = f.fg;
          ctx.font = `700 184px ${FONT_SERIF_EN}`;
          ctx.fillText(f.big, 0, -20);
          ctx.fillStyle = f.subC;
          ctx.font = `600 23px ${FONT_MONO}`;
          ctx.fillText(f.sub, 0, 108);
          ctx.restore();
        } else {
          const p = b - 7.0;
          if (p > 0.74) {
            ctx.fillStyle = `rgba(250,249,245,${((p - 0.74) / 0.26) * 0.80})`;
            ctx.fillRect(0, 0, W, H);
          }
        }
      }

      /* ---------- ACT 2 (Beats 8..16): 3D 陶釉官方 Claude 星芒主标 ---------- */
      else if (b < 16.0) {
        const lt = t - 8 * BEAT;
        const tSp = spring(lt - 0.28, 11.5, 0.74);
        if (tSp > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 72;
          ctx.shadowColor = 'rgba(10,9,8,0.78)'; ctx.shadowBlur = 24;
          ctx.fillStyle = C_IVORY;
          ctx.font = `700 98px ${FONT_SERIF_EN}`;
          ctx.fillText('Claude Fable 5.2', W / 2, 718 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.62, 11.5, 0.76);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = '#EB9375';
            ctx.font = `600 33px ${FONT_SERIF_CN}`;
            ctx.fillText('为长程深度推理与宏大工程而生', W / 2, 804 + (1 - sSp) * 34);
            ctx.fillStyle = 'rgba(250,249,245,0.56)';
            ctx.font = `500 16px ${FONT_MONO}`;
            ctx.fillText('ANTHROPIC  ·  1M CONTEXT  ·  128K OUTPUT  ·  ADAPTIVE THINKING', W / 2, 864 + (1 - sSp) * 24);
          }
          ctx.restore();
        }
        const flash = Math.exp(-lt * 8.5);
        if (flash > 0.01) {
          ctx.fillStyle = `rgba(250,249,245,${flash * 0.72})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      /* ---------- ACT 3 (Beats 16..28): 真 3D 倾斜悬浮 Claude.ai × Claude Code 工作站 ---------- */
      else if (b < 28.0) {
        const lt = t - 16 * BEAT;
        const hSp = spring(lt - 0.04, 12.5, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C_CHARCOAL;
        ctx.font = `700 66px ${FONT_SERIF_EN}`;
        ctx.fillText('Long-horizon craft.', W / 2, 112 + (1 - hSp) * 38);
        ctx.fillStyle = C_MUTED;
        ctx.font = `500 25px ${FONT_SERIF_CN}`;
        ctx.fillText('自主编排多代理集群 · 端到端攻克大型代码库与系统工程', W / 2, 174 + (1 - hSp) * 26);
        ctx.restore();

        c3Scene.style.display = 'flex';
        drawAct3Screen(t, lt, kickPulse);

        const inSp = spring(lt - 0.08, 10.2, 0.68);
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotY = lerp(-22, 14, prog);
        const rotX = lerp(15, 5, prog);
        const rotZ = lerp(-2.2, 1.5, prog);
        const zFly = lerp(-400, 0, clamp(inSp, 0, 1.05));
        const sc = lerp(0.76, 0.94, clamp(inSp, 0, 1.05));

        c3Slab.style.opacity = clamp(inSp * 1.8, 0, 1);
        c3Slab.style.transform = `translate3d(0px, 52px, ${zFly.toFixed(1)}px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
        c3Glare.style.transform = `translateX(${lerp(-45, 55, prog).toFixed(1)}%) skewX(-24deg)`;

        [1.00, 1.42, 1.84].forEach((at, i) => {
          const ps = spring(lt - at, 14.5, 0.66);
          c3Pills[i].style.opacity = clamp(ps * 1.6, 0, 1);
          c3Pills[i].style.transform = `translate3d(0px, ${((1 - ps) * 62).toFixed(1)}px, 68px)`;
        });
      }

      /* ---------- ACT 4 (Beats 28..40): 3D 陶瓷思考强度推杆 & 3D 黄铜三色釉环 ---------- */
      else if (b < 40.0) {
        const lt = t - 28 * BEAT;
        const hSp = spring(lt - 0.06, 12.5, 0.72);
        ctx.save();
        ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C_IVORY;
        ctx.font = `700 58px ${FONT_SERIF_EN}`;
        ctx.fillText('Adaptive thinking, always on.', W / 2, 118 + (1 - hSp) * 36);
        ctx.fillStyle = 'rgba(250,249,245,0.60)';
        ctx.font = `500 24px ${FONT_SERIF_CN}`;
        ctx.fillText('按任务复杂度动态调配思考算力 · 跨轮次完整保留推理链', W / 2, 178 + (1 - hSp) * 24);
        ctx.restore();

        if (lt < 1.84) {
          const lvls = ['LOW', 'MEDIUM', 'HIGH', 'XHIGH'];
          const curIdx = lt < 0.24 ? 0 : (lt < 0.60 ? 1 : (lt < 0.96 ? 2 : 3));
          ctx.save();
          ctx.globalAlpha = 1 - inv(1.56, 1.84, lt);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          lvls.forEach((lv, i) => {
            const x = W / 2 + (i - 1.5) * 184;
            const act = i === curIdx;
            ctx.fillStyle = act ? C_CLAY_LIGHT : 'rgba(250,249,245,0.34)';
            ctx.font = `${act ? 700 : 500} ${act ? 24 : 18}px ${FONT_MONO}`;
            ctx.fillText(lv, x, 756);
          });
          ctx.restore();
        } else {
          const ltB = lt - 1.84;
          const dSp = spring(ltB, 11.5, 0.70);
          ctx.save();
          ctx.globalAlpha = clamp(dSp * 1.5, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(10,9,8,0.82)'; ctx.shadowBlur = 22;
          ctx.fillStyle = C_IVORY;
          ctx.font = `700 72px ${FONT_SERIF_EN}`;
          ctx.fillText('xhigh', W / 2, 522);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
          ctx.fillStyle = C_CLAY_LIGHT;
          ctx.font = `600 14.5px ${FONT_MONO}`;
          ctx.fillText('ADAPTIVE THINKING · PRESERVED', W / 2, 582);
          ctx.restore();

          const steps = [
            { cn: '1M 上下文', en: 'CONTEXT',   at: 0.35 },
            { cn: '128K 输出', en: 'OUTPUT',    at: 0.90 },
            { cn: '保留思考块', en: 'BLOCKS',    at: 1.45 },
            { cn: '+30% 提速', en: 'FAST MODE', at: 2.00 }
          ];
          steps.forEach((st, i) => {
            const sSp = spring(ltB - st.at, 15.5, 0.64);
            if (sSp <= 0) return;
            const bw = 216, bh = 84, gap = 22;
            const bx = W / 2 - (bw * 4 + gap * 3) / 2 + i * (bw + gap);
            const by = 876 + (1 - sSp) * 65;
            ctx.save();
            ctx.globalAlpha = clamp(sSp * 1.5, 0, 1);
            ctx.fillStyle = 'rgba(250,249,245,0.08)';
            ctx.strokeStyle = 'rgba(250,249,245,0.18)';
            ctx.lineWidth = 1.2;
            rrect(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.stroke();
            ctx.fillStyle = C_CLAY;
            ctx.beginPath(); ctx.arc(bx + 32, by + bh / 2, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = C_IVORY; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(bx + 26, by + bh / 2); ctx.lineTo(bx + 30.5, by + bh / 2 + 4.5); ctx.lineTo(bx + 38.5, by + bh / 2 - 4.5);
            ctx.stroke();
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = C_IVORY; ctx.font = `600 19px ${FONT_SERIF_CN}`;
            ctx.fillText(st.cn, bx + 56, by + 32);
            ctx.fillStyle = 'rgba(250,249,245,0.52)'; ctx.font = `600 10.5px ${FONT_MONO}`;
            ctx.fillText(st.en + ' · ON', bx + 56, by + 56);
            ctx.restore();
          });
        }
      }

      /* ---------- ACT 5 (Beats 40..52): 真 3D 倾斜飞越 Anthropic 暖羊皮纸 Bento Wall ---------- */
      else if (b < 52.0) {
        const lt = t - 40 * BEAT;
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C_CHARCOAL;
        ctx.font = `700 48px ${FONT_SERIF_EN}`;
        ctx.fillText('Depth meets velocity.', W / 2, 74);
        ctx.restore();

        c5Scene.style.display = 'flex';
        const prog = inOutCubic(lt / (12 * BEAT));
        const rotX = lerp(25, 8, prog);
        const rotY = lerp(-23, 15, prog);
        const rotZ = lerp(-4.0, 2.2, prog);
        const sc = lerp(0.96, 0.90, prog);

        c5Wall.style.transform = `translate3d(0px, 34px, -40px) scale(${sc.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

        const ats = [0.02, 0.22, 0.42, 0.62, 0.82, 1.02];
        cbCards.forEach((card, i) => {
          const sp = spring(lt - ats[i], 12.5, 0.68);
          const z = lerp(-340, 0, clamp(sp, 0, 1.06));
          const y = lerp(66, 0, clamp(sp, 0, 1.05));
          card.style.opacity = clamp(sp * 1.8, 0, 1);
          card.style.transform = `translate3d(0px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
        });

        const glPos = lerp(-120, 140, prog);
        cbGlares.forEach((g, i) => {
          g.style.transform = `translateX(${(glPos + i * 18).toFixed(1)}%) skewX(-24deg)`;
        });

        cb1Num.textContent = Math.round(1000000 * outExpo(inv(0.10, 2.10, lt))).toLocaleString('en-US');
        cb5Bars.forEach((bar, i) => {
          const h = 22 + 66 * Math.abs(Math.sin(t * 9.5 + i * 0.65)) + kickPulse * 14;
          bar.style.height = h.toFixed(1) + 'px';
        });
      }

      /* ---------- ACT 6 (Beats 52..60): 暖羊皮纸 3D 陶釉基准柱 + 两拍品牌疾切 ---------- */
      else if (b < 60.0) {
        const lt = t - 52 * BEAT;
        if (b < 58.0) {
          const hSp = spring(lt - 0.04, 13.5, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(hSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = C_CHARCOAL;
          ctx.font = `700 68px ${FONT_SERIF_EN}`;
          ctx.fillText('Proven on the hardest work.', W / 2, 136 + (1 - hSp) * 36);
          ctx.fillStyle = C_MUTED;
          ctx.font = `500 25px ${FONT_SERIF_CN}`;
          ctx.fillText('Anthropic 官方核心基准评测 · 全面领跑长程编码与科研代理', W / 2, 206 + (1 - hSp) * 24);
          ctx.restore();

          const p1 = outExpo(inv(0.14, 1.25, lt));
          const p2 = outExpo(inv(0.76, 1.90, lt));
          const drawRow = (yLbl, title, sub, val, col, p) => {
            if (p <= 0.01) return;
            ctx.save();
            ctx.globalAlpha = clamp(p * 2.2, 0, 1);
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = C_CHARCOAL;
            ctx.font = `700 30px ${FONT_SERIF_EN}`;
            ctx.fillText(title, 96, yLbl);
            ctx.fillStyle = C_MUTED;
            ctx.font = `500 18.5px ${FONT_SERIF_CN}`;
            ctx.fillText(sub, 96, yLbl + 34);

            ctx.textAlign = 'right';
            ctx.fillStyle = col;
            ctx.font = `700 66px ${FONT_SERIF_EN}`;
            ctx.fillText((val * p).toFixed(1) + '%', W - 96, yLbl + 14);
            ctx.restore();
          };
          drawRow(338, 'SWE-bench Pro', 'Claude Fable 5.2 · 较 Fable 5.1 提升 +11.8%', 93.0, '#C85B37', p1);
          drawRow(832, 'Terminal-Bench Science', '复杂科研终端代理 · 较 Fable 5.1 跃升 +22.0%', 74.6, '#5A7F63', p2);
        } else {
          const sub = Math.floor(b - 58.0);
          const ssp = spring((b - 58.0 - sub) * BEAT, 24, 0.64);
          ctx.save();
          ctx.translate(W / 2, H / 2);
          const sc = lerp(1.34, 1.0, ssp);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = C_IVORY;
          ctx.font = `700 ${sub === 0 ? 156 : 164}px ${FONT_SERIF_EN}`;
          ctx.fillText(sub === 0 ? 'Thoughtful.' : 'Capable.', 0, 0);
          ctx.restore();
        }
      }

      /* ---------- ACT 7 (Beats 60..72): 3D 陶釉星芒终章 -> 100% 官方暖羊皮纸 Claude / Anthropic 谢幕页！ ---------- */
      else {
        const lt = t - 60 * BEAT;
        if (b < 67.5) {
          const tSp = spring(lt - 0.16, 11.5, 0.72);
          ctx.save();
          ctx.globalAlpha = clamp(tSp * 1.4, 0, 1);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const dy = (1 - tSp) * 56;
          ctx.shadowColor = 'rgba(10,9,8,0.80)'; ctx.shadowBlur = 24;
          ctx.fillStyle = C_IVORY;
          ctx.font = `700 96px ${FONT_SERIF_EN}`;
          ctx.fillText('Claude Fable 5.2', W / 2, 704 + dy);
          ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;

          const sSp = spring(lt - 0.46, 11.5, 0.75);
          if (sSp > 0) {
            ctx.globalAlpha = clamp(sSp, 0, 1);
            ctx.fillStyle = '#EB9375';
            ctx.font = `600 36px ${FONT_SERIF_CN}`;
            ctx.fillText('以深思远见，成就非凡工程。', W / 2, 792 + (1 - sSp) * 30);
            ctx.fillStyle = 'rgba(250,249,245,0.62)';
            ctx.font = `italic 24px ${FONT_SERIF_EN}`;
            ctx.fillText('Available today.', W / 2, 862 + (1 - sSp) * 20);
          }
          ctx.restore();

          const flash = Math.exp(-lt * 9.5);
          if (flash > 0.01) {
            ctx.fillStyle = `rgba(250,249,245,${flash * 0.74})`;
            ctx.fillRect(0, 0, W, H);
          }
        } else {
          /* Anthropic 官方暖羊皮纸 (#FAF9F5) 谢幕页 + 精确官方陶土星芒 + 官方 Anthropic A\ 徽标！ */
          const et = lt - 7.5 * BEAT;
          const sp = spring(et, 14.5, 0.76);
          ctx.save();
          ctx.globalAlpha = clamp(sp * 1.6, 0, 1);
          const sc = lerp(0.90, 1.0, sp);
          ctx.translate(W / 2, H / 2);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -H / 2);

          // 极细 Anthropic 书卷边线框
          ctx.strokeStyle = 'rgba(20,20,19,0.10)';
          ctx.lineWidth = 1.2;
          rrect(ctx, 56, 56, W - 112, H - 112, 24); ctx.stroke();

          // 官方 Claude 陶土橙星芒（旋正微缓动定格）
          const logoRot = lerp(-0.55, 0.0, clamp(sp, 0, 1.05));
          window.CLAUDE_BRAND.drawStarburst(ctx, W / 2, 392, 152, C_CLAY, logoRot, 1.0);

          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = C_CHARCOAL;
          ctx.font = `700 84px ${FONT_SERIF_EN}`;
          ctx.fillText('Claude Fable 5.2', W / 2, 552);

          ctx.fillStyle = C_MUTED;
          ctx.font = `500 18.5px ${FONT_MONO}`;
          ctx.fillText('Claude.ai  ·  Claude Code  ·  API  ·  Bedrock  ·  Vertex AI', W / 2, 628);

          // 底部官方 Anthropic A\ 徽标 + ANTHROPIC 宽字距标版
          window.CLAUDE_BRAND.drawAnthropic(ctx, W / 2 - 110, 916, 26, C_CHARCOAL, 0.94);
          ctx.textAlign = 'left';
          ctx.fillStyle = C_CHARCOAL;
          ctx.font = `700 22px ${FONT_SANS}`;
          ctx.fillText('A N T H R O P I C', W / 2 - 84, 918);
          ctx.restore();
        }
      }
    }
  };
};
