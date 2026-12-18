/* =========================================================================
   cinema-titles.js —— IMAX 院线级极简金属字卡叠层（ZERO HUD / ZERO 边框）
   严格对标《沙丘》《星际穿越》《Apple Keynote》级电影片头字效
   ========================================================================= */
window.createCinemaTitles = function (canvas) {
  'use strict';

  const ctx = canvas.getContext('2d');
  const W = 1080, H = 1080;

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const inv = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smooth = x => x * x * (3 - 2 * x);
  const outCubic = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

  /* 院线宽字距渲染（字距随时间缓慢呼吸延展，极具史诗电影张力） */
  function drawTrackedText(text, cx, cy, tracking, font, fillStyle, glowColor, glowBlur, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const chars = Array.from(text);
    const widths = chars.map(ch => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let x = cx - totalW / 2;

    /* 柔和深邃电影背影，保证在亮等离子前也绝对清晰 */
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = fillStyle;

    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, cy);
      x += widths[i] + tracking;
    }

    /* 二次叠加星光光学辉光 */
    if (glowBlur > 0) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = glowBlur;
      ctx.shadowOffsetY = 0;
      x = cx - totalW / 2;
      for (let i = 0; i < chars.length; i++) {
        ctx.fillText(chars[i], x, cy);
        x += widths[i] + tracking;
      }
    }
    ctx.restore();
  }

  /* 金属冷白渐变 */
  function metalGrad(y, h, tint) {
    const g = ctx.createLinearGradient(0, y - h * 0.55, 0, y + h * 0.55);
    if (tint === 'gold') {
      g.addColorStop(0, '#fff9eb');
      g.addColorStop(0.45, '#ffe0a3');
      g.addColorStop(1, '#d89b44');
    } else if (tint === 'astra') {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.52, '#c8f2ff');
      g.addColorStop(1, '#84b4ff');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#e8f3ff');
      g.addColorStop(1, '#9ab4cc');
    }
    return g;
  }

  /* 细微水平电影光丝 */
  function drawHairline(cx, cy, halfW, alpha, col) {
    if (alpha <= 0.005 || halfW <= 1) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(cx - halfW, cy, cx + halfW, cy);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, col || 'rgba(155,232,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - halfW, cy - 0.75, halfW * 2, 1.5);
    ctx.restore();
  }

  /* 电影幕间窗口包络：平滑淡入 + 停留 + 平滑淡出 */
  function env(t, tIn, fadeIn, tOut, fadeOut) {
    const a = smooth(inv(tIn, tIn + fadeIn, t));
    const b = 1 - smooth(inv(tOut - fadeOut, tOut, t));
    return a * b;
  }

  return {
    render(t) {
      ctx.clearRect(0, 0, W, H);

      /* ---------- SHOT 1 (0.0 - 7.5s): OPENAI PRESENTS ---------- */
      {
        const a = env(t, 4.6, 0.9, 7.3, 0.65);
        if (a > 0) {
          const p = inv(4.6, 7.3, t);
          const tr = 14 + p * 8;
          drawTrackedText(
            'OPENAI PRESENTS',
            W / 2, 868,
            tr,
            '300 22px "Segoe UI","Helvetica Neue",Arial,sans-serif',
            metalGrad(868, 28, 'silver'),
            'rgba(124,232,255,0.55)', 18, a
          );
          drawHairline(W / 2, 902, 110 + p * 55, a * 0.65, 'rgba(130,225,255,0.75)');
        }
      }

      /* ---------- SHOT 2 (7.5 - 16.0s): 原生视听 · NATIVE VIDEO & AUDIO ---------- */
      {
        const a = env(t, 10.0, 0.85, 15.6, 0.75);
        if (a > 0) {
          const p = inv(10.0, 15.6, t);
          /* 下部自然暗托，非框线，纯电影暗幕柔焦 */
          const bg = ctx.createLinearGradient(0, 740, 0, 1080);
          bg.addColorStop(0, 'rgba(0,0,0,0)');
          bg.addColorStop(1, `rgba(2,6,12,${0.62 * a})`);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 740, W, 340);

          drawTrackedText(
            '原生视听理解',
            W / 2, 876,
            10 + p * 7,
            '600 46px "Microsoft YaHei UI","PingFang SC",sans-serif',
            metalGrad(876, 54, 'silver'),
            'rgba(110,235,255,0.5)', 24, a
          );
          drawTrackedText(
            'NATIVE VIDEO & AUDIO TOKENS',
            W / 2, 932,
            8 + p * 4,
            '400 14px "Cascadia Mono","Segoe UI",monospace',
            'rgba(195,235,255,0.82)',
            'rgba(110,235,255,0.35)', 12, a * 0.9
          );
        }
      }

      /* ---------- SHOT 3 (16.0 - 25.5s): 24H 持久自主 · PERSISTENT MODE ∞ ---------- */
      {
        const a = env(t, 18.2, 0.95, 25.1, 0.8);
        if (a > 0) {
          const p = inv(18.2, 25.1, t);
          const bg = ctx.createLinearGradient(0, 740, 0, 1080);
          bg.addColorStop(0, 'rgba(0,0,0,0)');
          bg.addColorStop(1, `rgba(2,5,10,${0.62 * a})`);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 740, W, 340);

          drawTrackedText(
            '24H 持久自主执行',
            W / 2, 874,
            8 + p * 6,
            '600 46px "Microsoft YaHei UI","PingFang SC",sans-serif',
            metalGrad(874, 54, 'gold'),
            'rgba(255,190,90,0.55)', 26, a
          );
          drawTrackedText(
            'PERSISTENT MODE · CONTINUOUS AUTONOMY',
            W / 2, 930,
            6.5 + p * 3.5,
            '400 13.5px "Cascadia Mono","Segoe UI",monospace',
            'rgba(255,226,170,0.85)',
            'rgba(255,180,80,0.35)', 12, a * 0.9
          );
        }
      }

      /* ---------- SHOT 4 (25.5 - 32.0s): 1.05M 百万上下文 ---------- */
      {
        const a = env(t, 26.5, 0.65, 31.7, 0.6);
        if (a > 0) {
          const p = inv(26.5, 31.7, t);
          const sc = 0.95 + p * 0.08;
          ctx.save();
          ctx.translate(W / 2, 870);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -870);

          drawTrackedText(
            '1.05M',
            W / 2, 845,
            10 + p * 8,
            '200 84px "Segoe UI","Helvetica Neue",Arial,sans-serif',
            metalGrad(845, 90, 'astra'),
            'rgba(124,232,255,0.65)', 32, a
          );
          drawTrackedText(
            '百万 TOKEN 统一上下文窗口',
            W / 2, 918,
            8 + p * 4,
            '500 22px "Microsoft YaHei UI","PingFang SC",sans-serif',
            'rgba(235,246,255,0.92)',
            'rgba(124,232,255,0.4)', 16, a
          );
          ctx.restore();
        }
      }

      /* ---------- SHOT 5 (32.0 - 36.5s): 踩拍巨幅基准数据冲击 ---------- */
      {
        /* 卡片 1：32.3s - 34.35s  Terminal-Bench 4.1 -> 67.3% */
        const a1 = env(t, 32.25, 0.25, 34.3, 0.25);
        if (a1 > 0) {
          const p = inv(32.25, 34.3, t);
          const sc = 1.08 - 0.08 * outCubic(inv(32.25, 32.75, t)) + p * 0.04;
          ctx.save();
          ctx.translate(W / 2, 825);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -825);
          drawTrackedText(
            '67.3%',
            W / 2, 816,
            6 + p * 8,
            '700 104px "Segoe UI","Helvetica Neue",Arial,sans-serif',
            metalGrad(816, 110, 'astra'),
            'rgba(120,235,255,0.75)', 36, a1
          );
          drawTrackedText(
            'TERMINAL-BENCH 4.1  ·  代理编程领跑',
            W / 2, 898,
            5 + p * 3,
            '500 18px "Microsoft YaHei UI","Cascadia Mono",sans-serif',
            'rgba(236,248,255,0.90)',
            'rgba(120,235,255,0.4)', 14, a1
          );
          ctx.restore();
        }

        /* 卡片 2：34.35s - 36.35s  Vals Index v2.3 -> 71.7% */
        const a2 = env(t, 34.3, 0.25, 36.35, 0.25);
        if (a2 > 0) {
          const p = inv(34.3, 36.35, t);
          const sc = 1.08 - 0.08 * outCubic(inv(34.3, 34.8, t)) + p * 0.04;
          ctx.save();
          ctx.translate(W / 2, 825);
          ctx.scale(sc, sc);
          ctx.translate(-W / 2, -825);
          drawTrackedText(
            '71.7%',
            W / 2, 816,
            6 + p * 8,
            '700 104px "Segoe UI","Helvetica Neue",Arial,sans-serif',
            metalGrad(816, 110, 'gold'),
            'rgba(255,190,85,0.75)', 36, a2
          );
          drawTrackedText(
            'VALS INDEX v2.3  ·  专业工程与科研巅峰',
            W / 2, 898,
            5 + p * 3,
            '500 18px "Microsoft YaHei UI","Cascadia Mono",sans-serif',
            'rgba(255,240,210,0.92)',
            'rgba(255,190,85,0.45)', 14, a2
          );
          ctx.restore();
        }
      }

      /* ---------- SHOT 6 (36.5 - 46.0s): IMAX 史诗终章片名锁版 ---------- */
      {
        const aTitle = env(t, 37.3, 1.15, 45.6, 1.35);
        if (aTitle > 0) {
          const p = inv(37.3, 45.6, t);
          const dy = (1 - outCubic(inv(37.3, 38.8, t))) * 22;

          /* 柔和的深空海面托底，凸显金属片名光辉 */
          const bg = ctx.createLinearGradient(0, 440, 0, 960);
          bg.addColorStop(0, 'rgba(0,0,0,0)');
          bg.addColorStop(0.5, `rgba(2,6,14,${0.52 * aTitle})`);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 440, W, 520);

          /* 顶部极细眉标 */
          drawTrackedText(
            'OPENAI  ·  2026.12.11',
            W / 2, 548 + dy,
            10 + p * 4,
            '400 13px "Cascadia Mono","Segoe UI",monospace',
            'rgba(182,226,255,0.78)',
            'rgba(124,232,255,0.4)', 10, aTitle * 0.9
          );

          /* 巨幅金属主标题 GPT-6.3 Astra */
          drawTrackedText(
            'GPT-6.3 Astra',
            W / 2, 622 + dy,
            4 + p * 8,
            '700 94px "Segoe UI","Helvetica Neue",Arial,sans-serif',
            metalGrad(622 + dy, 102, 'astra'),
            'rgba(124,232,255,0.72)', 38, aTitle
          );

          /* 水平星光切线 */
          drawHairline(W / 2, 686 + dy, 160 + p * 120, aTitle * 0.75, 'rgba(160,234,255,0.88)');

          /* 中文史诗标语 */
          const aSub = env(t, 38.4, 1.0, 45.5, 1.35);
          drawTrackedText(
            '以星辰之思，行持久之力',
            W / 2, 744 + dy,
            11 + p * 5,
            '500 32px "Microsoft YaHei UI","PingFang SC",sans-serif',
            metalGrad(744 + dy, 40, 'silver'),
            'rgba(140,220,255,0.45)', 20, aSub
          );

          /* 上线渠道尾标 */
          const aCta = env(t, 39.6, 0.9, 45.4, 1.3);
          drawTrackedText(
            'CHATGPT   ·   CODEX   ·   RESPONSES API',
            W / 2, 818 + dy,
            7 + p * 3,
            '400 13.5px "Cascadia Mono","Segoe UI",monospace',
            'rgba(204,232,255,0.80)',
            'rgba(124,232,255,0.35)', 12, aCta
          );
        }
      }
    }
  };
};
