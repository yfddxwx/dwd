/* 06 · 启程星辰 — LIQUID MORPH FINALE (1080×1080) */
(function () {
  const { canvas, clamp, lerp, ease, inv, rnd, drawAstraMark } = MG.util;
  const W = 1080, H = 1080;

  MG.register({
    no: '06',
    cn: '启程星辰',
    en: 'LIQUID MORPH · FINALE',
    scene: 'ACT 06 · GRAND FINALE',
    desc: ['视觉、声音、推理与代码融为一体，一滴星光落入无垠之镜。', 'GPT-6.3 Astra 现已上线 ChatGPT、Codex 与 API。'],
    tags: ['流体形变', '表面张力', 'Available Now'],
    work: 'GPT-6.3 Astra · Available Now',
    ink: 'light',
    bg: '#040710',
    accent: '#7ce8ff',
    duration: 8,
    audio: { bpm: 88, root: 57, kind: 'liquid' },

    mount(root) {
      const cv = canvas(root, W, H);
      const ctx = cv.getContext('2d');

      const SURF = 648;
      const CX = W / 2;
      const N = 144;

      /* 5 个连续极坐标形变形态：水滴 → 视界 → 声波 → 推理晶体 → 六芒星辰 */
      const SHAPES = [
        { cn: '感知', en: 'DROP',   f: th => 1 - .38 * Math.pow(Math.max(0, -Math.sin(th)), 2.2) },
        { cn: '视界', en: 'VISION', f: th => 1 + .14 * Math.cos(12 * th) },
        { cn: '声律', en: 'AUDIO',  f: th => 1 + .20 * Math.sin(4 * th) * Math.cos(2 * th) },
        { cn: '推演', en: 'LOGIC',  f: th => 1 / Math.pow(Math.pow(Math.abs(Math.cos(th)), 6) + Math.pow(Math.abs(Math.sin(th)), 6), 1 / 6) * .88 },
        { cn: '星辰', en: 'ASTRA',  f: th => 1 - .42 * Math.pow(Math.abs(Math.sin(3 * th)), .75) }
      ];

      const samples = SHAPES.map(s => {
        const arr = [];
        for (let i = 0; i < N; i++) {
          const th = i / N * Math.PI * 2 - Math.PI / 2;
          arr.push(s.f(th));
        }
        return arr;
      });

      /* 确定性溅点与星空数据 */
      const R = rnd(6306);
      const splashes = Array.from({ length: 18 }, () => ({
        ang: -Math.PI * (0.14 + R() * 0.72),
        vel: 130 + R() * 210,
        rad: 2.2 + R() * 2.8
      }));
      const stars = Array.from({ length: 85 }, () => ({
        x: R() * W,
        y: R() * (SURF - 30),
        r: 0.7 + R() * 1.4,
        ph: R() * Math.PI * 2
      }));

      function drawBlob(cx, cy, r, wob, col1, col2) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const th = i / 64 * Math.PI * 2;
          const rr = r * (1 + Math.sin(th * 3 + wob) * .055 + Math.sin(th * 5 - wob * .7) * .028);
          const x = cx + Math.cos(th) * rr;
          const y = cy + Math.sin(th) * rr * .94;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        const g = ctx.createRadialGradient(cx - r * .34, cy - r * .4, r * .06, cx, cy, r * 1.15);
        g.addColorStop(0, col1);
        g.addColorStop(1, col2);
        ctx.fillStyle = g;
        ctx.fill();
      }

      return {
        draw(t) {
          /* 深空海镜背景 */
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#03060f');
          bg.addColorStop(.58, '#071526');
          bg.addColorStop(1, '#030710');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          /* 柔和星点 */
          for (const st of stars) {
            ctx.globalAlpha = (.25 + .65 * Math.abs(Math.sin(t * 1.6 + st.ph))) * .65;
            ctx.fillStyle = '#d9f4ff';
            ctx.fillRect(st.x, st.y, st.r, st.r);
          }
          ctx.globalAlpha = 1;

          /* 顶空体积光柱 */
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 4; i++) {
            const x = 220 + i * 210 + Math.sin(t * .45 + i) * 26;
            const g = ctx.createLinearGradient(x, 0, x + 70, SURF + 160);
            g.addColorStop(0, 'rgba(124,232,255,.06)');
            g.addColorStop(1, 'rgba(124,232,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x - 24, 0); ctx.lineTo(x + 24, 0);
            ctx.lineTo(x + 86, SURF + 180); ctx.lineTo(x + 12, SURF + 180);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();

          /* 水面与水下深境 (y: 648..1080) */
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, SURF);
          for (let x = 0; x <= W; x += 14) {
            const y = SURF + Math.sin(x * .014 + t * 1.9) * 4.2 + Math.sin(x * .026 - t * 1.2) * 2.0;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
          const wg = ctx.createLinearGradient(0, SURF, 0, H);
          wg.addColorStop(0, 'rgba(22,56,92,.88)');
          wg.addColorStop(.55, 'rgba(7,18,34,.96)');
          wg.addColorStop(1, 'rgba(3,7,14,1)');
          ctx.fillStyle = wg;
          ctx.fill();
          ctx.restore();

          /* 水下折射波纹 */
          for (let i = 0; i < 6; i++) {
            const y = SURF + 32 + i * 38 + Math.sin(t * .9 + i) * 4;
            ctx.strokeStyle = `rgba(124,232,255,${.12 - i * .016})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            for (let x = 0; x <= W; x += 18) {
              const yy = y + Math.sin(x * .016 + t * 1.5 + i) * 6;
              x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
            }
            ctx.stroke();
          }

          /* 接触面中心光晕（完整圆形绘制，避免矩形裁切边界） */
          const cg = ctx.createRadialGradient(CX, SURF, 10, CX, SURF, 340);
          cg.addColorStop(0, 'rgba(124,232,255,.30)');
          cg.addColorStop(.55, 'rgba(124,232,255,.08)');
          cg.addColorStop(1, 'rgba(124,232,255,0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(CX, SURF, 340, 0, Math.PI * 2);
          ctx.fill();

          /* 液滴撞击涟漪 + 溅射粒子 */
          const impacts = [0.78, 2.55, 4.45, 6.2];
          impacts.forEach((ti, k) => {
            const p = (t - ti) / 2.2;
            if (p <= 0 || p > 1) return;
            for (let i = 0; i < 4; i++) {
              const q = p - i * .085;
              if (q <= 0) continue;
              ctx.strokeStyle = `rgba(160,234,255,${(1 - q) * .36})`;
              ctx.lineWidth = 2.1 - i * .35;
              ctx.beginPath();
              ctx.ellipse(CX, SURF + 4, 34 + q * 410, (34 + q * 410) * .15, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            if (k === 0) {
              splashes.forEach(sp => {
                const px = CX + Math.cos(sp.ang) * sp.vel * p;
                const py = SURF + Math.sin(sp.ang) * sp.vel * p + 680 * p * p;
                if (py > SURF + 2) return;
                ctx.fillStyle = `rgba(210,246,255,${(1 - p) * .85})`;
                ctx.beginPath(); ctx.arc(px, py, sp.rad, 0, Math.PI * 2); ctx.fill();
              });
            }
          });

          /* 阶段一（0..0.85s）：星光液滴从天而降撞击水面 */
          if (t < 0.85) {
            const p = inv(0, 0.78, t);
            const dropY = lerp(110, SURF - 16, ease.inQuad(p));
            drawBlob(CX, dropY, lerp(28, 46, p), t * 5, '#ffffff', '#4aa8df');
          }

          /* 阶段二（0.78..8.0s）：水面之上流体极坐标形变 → 结晶为 Astra 徽标 */
          if (t >= 0.78) {
            const rise = ease.outBack(inv(0.78, 1.55, t), 1.4);
            const morphT = t - 0.78;
            const HOLD = 0.86, TRANS = 0.44;
            const idx = clamp(Math.floor(morphT / HOLD), 0, SHAPES.length - 1);
            const local = morphT - idx * HOLD;
            const mp = ease.inOutCubic(clamp((local - (HOLD - TRANS)) / TRANS, 0, 1));
            const a = samples[idx];
            const b = samples[Math.min(idx + 1, SHAPES.length - 1)];

            /* 随着进入终章锁版，形变体从中央上浮到 y=296 成为星芒底座 */
            const lockP = ease.inOutCubic(inv(4.2, 5.4, t));
            const orbY = lerp(395, 296, lockP) + Math.sin(t * 2.1) * 6;
            const orbR = lerp(128, 72, lockP) * clamp(rise, 0, 1.12);

            /* 外层旋转星轨刻度 */
            ctx.save();
            ctx.translate(CX, orbY);
            ctx.rotate(t * .24);
            ctx.strokeStyle = `rgba(124,232,255,${lerp(.18, .30, lockP)})`;
            ctx.lineWidth = 1;
            for (let i = 0; i < 60; i++) {
              const th = i / 60 * Math.PI * 2;
              const r1 = orbR * 1.42, r2 = r1 + (i % 5 === 0 ? 12 : 5);
              ctx.beginPath();
              ctx.moveTo(Math.cos(th) * r1, Math.sin(th) * r1);
              ctx.lineTo(Math.cos(th) * r2, Math.sin(th) * r2);
              ctx.stroke();
            }
            ctx.restore();

            /* 液态极坐标形变主体（随终章渐融为半透明光晕核心） */
            const bodyAlpha = lerp(0.95, 0.24, lockP);
            ctx.save();
            ctx.globalAlpha = bodyAlpha;
            ctx.beginPath();
            for (let i = 0; i < N; i++) {
              const th = i / N * Math.PI * 2 - Math.PI / 2;
              let r = lerp(a[i], b[i], mp) * orbR * (1 + Math.sin(t * 2.2) * .02);
              r *= 1 + Math.sin(th * 6 + t * 3.1) * .014;
              const x = CX + Math.cos(th) * r;
              const y = orbY + Math.sin(th) * r;
              i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.closePath();
            const grad = ctx.createRadialGradient(CX - orbR * .3, orbY - orbR * .35, 10, CX, orbY, orbR * 1.2);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(.42, '#9cefff');
            grad.addColorStop(.82, '#5a78ff');
            grad.addColorStop(1, '#263982');
            ctx.fillStyle = grad;
            ctx.shadowColor = 'rgba(124,232,255,.45)';
            ctx.shadowBlur = 44;
            ctx.fill();
            ctx.strokeStyle = 'rgba(240,250,255,.65)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();

            /* 终章 Astra 星轨徽标结晶显现 */
            if (lockP > 0.05) {
              drawAstraMark(ctx, CX, orbY, 74 * ease.outCubic(lockP), t * .38, '#f0fbff', lockP);
            }

            /* 形变阶段指示器（仅在形变演示段展示，锁版时优雅淡出） */
            const pillAlpha = inv(0.85, 1.3, t) * (1 - inv(4.0, 4.7, t));
            if (pillAlpha > 0.01) {
              const nm = SHAPES[idx];
              ctx.save();
              ctx.globalAlpha = pillAlpha;
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(124,232,255,.85)';
              ctx.font = '500 11.5px "Cascadia Mono",Consolas,monospace';
              ctx.fillText(`0${idx + 1} / 05  ·  ${nm.en}`, CX, 184);
              ctx.fillStyle = '#f4f8ff';
              ctx.font = '600 22px "Microsoft YaHei UI","PingFang SC",sans-serif';
              ctx.fillText(nm.cn, CX, 216);
              ctx.restore();
            }
          }

          /* 升起融合的小星光液滴 */
          for (let i = 0; i < 6; i++) {
            const ph = (t * .26 + i * .17) % 1;
            const y = SURF - 26 - ph * 165;
            const x = CX + Math.sin(ph * 6.2 + i * 1.4) * 150;
            const r = 4.5 + Math.sin(ph * Math.PI) * 7.5;
            ctx.globalAlpha = (1 - ph) * .62;
            drawBlob(x, y, r, t * 2.4 + i, 'rgba(220,248,255,.9)', 'rgba(90,150,240,.35)');
          }
          ctx.globalAlpha = 1;

          /* ---------- 阶段三（4.5..8.0s）：史诗品牌终章锁版 + 水面倒影 ---------- */
          const endP = ease.outCubic(inv(4.5, 5.65, t));
          if (endP > 0) {
            ctx.save();
            ctx.globalAlpha = endP;
            ctx.textAlign = 'center';
            const dy = (1 - endP) * 24;

            /* 主品牌名 */
            const tg = ctx.createLinearGradient(260, 430, 820, 505);
            tg.addColorStop(0, '#ffffff');
            tg.addColorStop(.52, '#92f0ff');
            tg.addColorStop(1, '#9f96ff');
            ctx.fillStyle = tg;
            ctx.shadowColor = 'rgba(124,232,255,.34)';
            ctx.shadowBlur = 32;
            ctx.font = '700 84px "Segoe UI","Helvetica Neue",Arial,sans-serif';
            ctx.fillText('GPT-6.3 Astra', CX, 482 + dy);
            ctx.shadowBlur = 0;

            /* 中文核心标语 */
            ctx.fillStyle = '#f2f7ff';
            ctx.font = '500 28px "Microsoft YaHei UI","PingFang SC",sans-serif';
            ctx.fillText('以星辰之思，行持久之力', CX, 540 + dy);

            /* 分隔光丝与上线渠道 */
            const lineW = 280 * ease.outCubic(inv(4.9, 5.9, t));
            ctx.strokeStyle = 'rgba(124,232,255,.42)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(CX - lineW, 566 + dy);
            ctx.lineTo(CX + lineW, 566 + dy);
            ctx.stroke();

            ctx.fillStyle = 'rgba(184,228,255,.84)';
            ctx.font = '500 12.5px "Cascadia Mono","JetBrains Mono",Consolas,monospace';
            ctx.fillText('CHATGPT  ·  CODEX  ·  RESPONSES API  ·  AVAILABLE NOW', CX, 598 + dy);

            /* 镜面水波倒影（位于 SURF 下方 668..748，极具电影感） */
            ctx.save();
            ctx.globalAlpha = endP * .22;
            ctx.translate(CX, SURF + 52);
            ctx.scale(1, -0.45);
            ctx.fillStyle = '#7ce8ff';
            ctx.font = '700 84px "Segoe UI","Helvetica Neue",Arial,sans-serif';
            ctx.fillText('GPT-6.3 Astra', Math.sin(t * 2.5) * 4, 0);
            ctx.restore();

            ctx.restore();
          }
        }
      };
    }
  });
})();
