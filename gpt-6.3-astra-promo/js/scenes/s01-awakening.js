/* 01 · 星辰觉醒 — AURORA & GLASSMORPHISM (1080×1080) */
(function () {
  const { canvas, div, clamp, lerp, ease, inv, rnd, drawAstraMark } = MG.util;
  const W = 1080, H = 1080;

  MG.register({
    no: '01',
    cn: '星辰觉醒',
    en: 'AURORA & GLASSMORPHISM',
    scene: 'ACT 01 · AWAKENING',
    desc: ['星光极光穿透深空，全新旗舰推理架构破晓而生。', 'GPT-6.3 Astra 正式登场，定义下一代原生智能。'],
    tags: ['极光色带', '玻璃拟态', 'GPT-6.3 Astra'],
    work: 'GPT-6.3 Astra · Flagship Launch',
    ink: 'light',
    bg: '#05070e',
    accent: '#7ce8ff',
    duration: 8,
    audio: { bpm: 84, root: 57, kind: 'aurora' },

    mount(root) {
      const cv = canvas(root, W, H);
      const ctx = cv.getContext('2d');

      /* 确定性星空 */
      const R = rnd(6301);
      const stars = Array.from({ length: 130 }, () => ({
        x: R() * W,
        y: R() * H,
        r: 0.7 + R() * 1.8,
        ph: R() * Math.PI * 2,
        sp: 0.8 + R() * 1.9,
        hue: R() > 0.75 ? '#8beeff' : '#ffffff'
      }));

      /* 3 张底部磨砂玻璃数据卡（严格位于 y: 616..762，避开 HUD 安全区） */
      const cardCss = `
        position:absolute;border-radius:16px;
        background:linear-gradient(155deg, rgba(255,255,255,.09) 0%, rgba(255,255,255,.03) 100%);
        border:1px solid rgba(255,255,255,.18);
        backdrop-filter:blur(18px) saturate(165%);
        -webkit-backdrop-filter:blur(18px) saturate(165%);
        box-shadow:0 24px 64px rgba(0,0,0,.48), inset 0 1px 0 rgba(255,255,255,.32);
        color:#f1f6ff;overflow:hidden;`;

      const c1 = div(root, cardCss + 'left:66px;top:616px;width:300px;height:146px;padding:20px 22px;');
      c1.innerHTML = `
        <div style="font:500 9.5px var(--mono);letter-spacing:.26em;color:rgba(124,232,255,.78)">FLAGSHIP RELEASE</div>
        <div style="font:300 38px/1.15 var(--mono);margin-top:12px;letter-spacing:-.02em">2026.12.11</div>
        <div style="font:400 11.5px var(--sans);opacity:.58;margin-top:10px">OpenAI 全新旗舰推理模型</div>`;

      const c2 = div(root, cardCss + 'left:390px;top:616px;width:300px;height:146px;padding:20px 22px;');
      c2.innerHTML = `
        <div style="font:500 9.5px var(--mono);letter-spacing:.26em;color:rgba(158,134,255,.85)">CONTEXT WINDOW</div>
        <div style="font:300 44px/1.05 var(--mono);margin-top:10px;letter-spacing:-.02em">1.05<span style="font-size:20px;color:#7ce8ff;margin-left:3px">M</span></div>
        <div style="font:400 11.5px var(--sans);opacity:.58;margin-top:9px">百万 Token 统一长程窗口</div>`;

      const c3 = div(root, cardCss + 'left:714px;top:616px;width:300px;height:146px;padding:20px 22px;');
      c3.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font:500 9.5px var(--mono);letter-spacing:.24em;color:rgba(255,184,92,.88)">PERSISTENT MODE</span>
          <span style="font:600 13px var(--mono);color:#ffb85c">∞ 24H</span>
        </div>
        <div class="s1-bars" style="display:flex;gap:5px;margin-top:18px;align-items:flex-end;height:44px">
          ${Array.from({ length: 11 }, () => `<i style="flex:1;height:50%;background:linear-gradient(180deg,#7ce8ff,#7884ff);display:block;border-radius:2px"></i>`).join('')}
        </div>
        <div style="font:400 11px var(--sans);opacity:.55;margin-top:10px">原生视听 · 自主多轮精修</div>`;

      const bars = Array.from(c3.querySelectorAll('.s1-bars i'));
      const cards = [c1, c2, c3];

      function drawRibbon(amp, y0, thick, hue, t, speed, alpha) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, `hsla(${hue}, 95%, 62%, 0)`);
        grad.addColorStop(.16, `hsla(${hue}, 96%, 68%, ${alpha})`);
        grad.addColorStop(.50, `hsla(${hue + 34}, 94%, 64%, ${alpha * .96})`);
        grad.addColorStop(.84, `hsla(${hue + 68}, 92%, 62%, ${alpha * .72})`);
        grad.addColorStop(1, `hsla(${hue + 86}, 90%, 58%, 0)`);
        ctx.fillStyle = grad;

        ctx.filter = 'blur(42px)';
        ctx.beginPath();
        for (let x = -100; x <= W + 100; x += 16) {
          const p = x / W;
          const y = y0
            + Math.sin(p * 4.8 + t * speed) * amp
            + Math.sin(p * 10.4 - t * speed * .72) * amp * .34;
          x === -100 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        for (let x = W + 100; x >= -100; x -= 16) {
          const p = x / W;
          const y = y0 + thick
            + Math.sin(p * 3.9 + t * speed * 1.15) * amp * 1.08
            + Math.sin(p * 9.1 - t * speed * .55) * amp * .30;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();

        ctx.filter = 'blur(11px)';
        ctx.globalAlpha = .58;
        ctx.fill();
        ctx.restore();
      }

      return {
        draw(t) {
          /* 深空渐变底 */
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#04060d');
          bg.addColorStop(.48, '#081022');
          bg.addColorStop(1, '#04050b');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          /* 极光流动色带 */
          drawRibbon(76, 265, 118, 184, t, .62, .50);
          drawRibbon(108, 390, 140, 232, t, .44, .46);
          drawRibbon(68, 520, 108, 274, t, .76, .38);
          drawRibbon(84, 210, 82, 158, t, .36, .30);

          /* 星野粒子 */
          for (const st of stars) {
            const tw = .25 + .75 * Math.abs(Math.sin(t * st.sp + st.ph));
            ctx.globalAlpha = tw * .68;
            ctx.fillStyle = st.hue;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          /* 中央轨道细圆环背景 */
          const ringP = ease.outCubic(inv(0.1, 1.4, t));
          ctx.save();
          ctx.translate(W / 2, 286);
          ctx.strokeStyle = `rgba(124,232,255,${.16 * ringP})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(0, 0, 128 * ringP, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([4, 10]);
          ctx.rotate(t * .18);
          ctx.strokeStyle = `rgba(158,134,255,${.24 * ringP})`;
          ctx.beginPath(); ctx.arc(0, 0, 152 * ringP, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          /* Astra 六芒星轨核心徽标 */
          const markP = ease.outBack(inv(0.15, 1.35, t), 1.6);
          if (markP > 0) {
            const glow = ctx.createRadialGradient(W / 2, 286, 8, W / 2, 286, 150);
            glow.addColorStop(0, `rgba(124,232,255,${.36 * clamp(markP, 0, 1)})`);
            glow.addColorStop(.5, `rgba(126,138,255,${.16 * clamp(markP, 0, 1)})`);
            glow.addColorStop(1, 'rgba(124,232,255,0)');
            ctx.fillStyle = glow;
            ctx.beginPath(); ctx.arc(W / 2, 286, 150, 0, Math.PI * 2); ctx.fill();

            drawAstraMark(ctx, W / 2, 286, 74 * markP, t * .32, '#eaf9ff', clamp(markP, 0, 1));
          }

          /* 旗舰主标题锁版：GPT-6.3 + Astra */
          const t1 = ease.outCubic(inv(0.75, 1.85, t));
          if (t1 > 0) {
            ctx.save();
            ctx.globalAlpha = t1;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';

            ctx.fillStyle = 'rgba(244,248,255,.95)';
            ctx.font = '700 78px "Segoe UI","Helvetica Neue",Arial,sans-serif';
            ctx.fillText('GPT-6.3', W / 2, 444 + (1 - t1) * 20);
            ctx.restore();
          }

          const t2 = ease.outCubic(inv(1.15, 2.25, t));
          if (t2 > 0) {
            ctx.save();
            ctx.globalAlpha = t2;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';

            const tg = ctx.createLinearGradient(340, 460, 740, 540);
            tg.addColorStop(0, '#ffffff');
            tg.addColorStop(.48, '#8beeff');
            tg.addColorStop(1, '#9f96ff');
            ctx.fillStyle = tg;
            ctx.shadowColor = 'rgba(124,232,255,.32)';
            ctx.shadowBlur = 28;
            ctx.font = '200 98px "Segoe UI","Helvetica Neue",Arial,sans-serif';
            ctx.fillText('Astra', W / 2, 534 + (1 - t2) * 22);

            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(216,232,255,.62)';
            ctx.font = '500 11.5px "Cascadia Mono","JetBrains Mono",Consolas,monospace';
            ctx.fillText('I N T R O D U C I N G   N A T I V E   M U L T I M O D A L   R E A S O N I N G', W / 2, 574 + (1 - t2) * 16);
            ctx.restore();
          }

          /* 玻璃卡片入场与微浮 */
          cards.forEach((c, i) => {
            const p = inv(1.65 + i * .24, 2.55 + i * .24, t);
            const k = p > 0 ? ease.outBack(p, 1.35) : 0;
            const fy = Math.sin(t * 1.4 + i * 1.6) * 5;
            c.style.opacity = clamp(p * 1.5, 0, 1);
            c.style.transform = `translate3d(0, ${fy + (1 - k) * 28}px, 0) scale(${.94 + .06 * clamp(k, 0, 1)})`;
          });

          /* 卡片 3 动态频谱柱 */
          bars.forEach((b, i) => {
            const h = 24 + 74 * (0.5 + 0.5 * Math.sin(t * 4.2 + i * 0.72));
            b.style.height = h.toFixed(1) + '%';
          });

          /* 底部柔和星光反射雾 */
          const fog = ctx.createLinearGradient(0, H - 220, 0, H);
          fog.addColorStop(0, 'rgba(124,232,255,0)');
          fog.addColorStop(1, 'rgba(124,232,255,.10)');
          ctx.fillStyle = fog;
          ctx.fillRect(0, H - 220, W, 220);
        }
      };
    }
  });
})();
