/* 05 · 前沿基准领跑 — GEOMETRIC BAUHAUS (1080×1080) */
(function () {
  const { canvas, clamp, ease, inv } = MG.util;
  const W = 1080, H = 1080;

  const RED = '#d93a26';
  const BLUE = '#1f46c9';
  const YELLOW = '#f0be2c';
  const BLACK = '#141316';
  const PAPER = '#efece4';

  MG.register({
    no: '05',
    cn: '前沿基准领跑',
    en: 'GEOMETRIC BAUHAUS · 16 BEATS',
    scene: 'ACT 05 · BENCHMARKS',
    desc: ['圆、方、三角与 16 拍硬核卡点，每一拍都是硬核实测成绩。', 'Terminal-Bench 4.1 达 67.3%，Vals Index v2.3 飙升至 71.7%。'],
    tags: ['包豪斯 16 拍', 'Terminal-Bench 67.3%', 'Vals Index 71.7%'],
    work: 'Frontier Benchmarks · 16 Beats',
    ink: 'dark',
    bg: PAPER,
    accent: RED,
    duration: 8,
    audio: { bpm: 120, root: 60, kind: 'bauhaus' },

    mount(root) {
      const cv = canvas(root, W, H);
      const ctx = cv.getContext('2d');

      const BEAT = 0.5; // 120 BPM → 8 秒共 16 拍

      /* 16 拍背景与装饰几何元素（按拍号严格卡点弹入） */
      const SHAPES = [
        { k: 0,  type: 'circle', x: 862, y: 344, r: 124, c: YELLOW },
        { k: 1,  type: 'rect',   x: 158, y: 332, w: 120, h: 120, c: BLUE, rot: 0 },
        { k: 2,  type: 'tri',    x: 916, y: 696, s: 170, c: RED, rot: 0 },
        { k: 3,  type: 'line',   x: 540, y: 274, w: 920, c: BLACK, lw: 6 },
        { k: 4,  type: 'circle', x: 146, y: 690, r: 66, c: RED },
        { k: 5,  type: 'rect',   x: 540, y: 742, w: 920, h: 8, c: BLACK, rot: 0 },
        { k: 6,  type: 'circle', x: 562, y: 204, r: 20, c: BLACK },
        { k: 7,  type: 'tri',    x: 162, y: 520, s: 96, c: YELLOW, rot: Math.PI / 2 },
        { k: 8,  type: 'rect',   x: 928, y: 518, w: 74, h: 140, c: BLUE, rot: 0 },
        { k: 9,  type: 'circle', x: 750, y: 236, r: 16, c: RED },
        { k: 10, type: 'line',   x: 540, y: 786, w: 920, c: RED, lw: 3 },
        { k: 11, type: 'circle', x: 964, y: 260, r: 18, c: BLUE },
        { k: 12, type: 'rect',   x: 618, y: 204, w: 26, h: 26, c: YELLOW, rot: .25 },
        { k: 13, type: 'tri',    x: 840, y: 760, s: 44, c: BLACK, rot: 0 },
        { k: 14, type: 'circle', x: 100, y: 764, r: 16, c: BLUE },
        { k: 15, type: 'rect',   x: 540, y: 294, w: 920, h: 3, c: BLUE, rot: 0 }
      ];

      function drawBenchCard(y, title, sub, score, pct, barColor, badge, badgeBg, badgeInk, startBeat, t) {
        const pCard = clamp((t - startBeat * BEAT) / 0.24, 0, 1);
        if (pCard <= 0) return;
        const sc = ease.outBack(pCard, 1.5);
        const cx = W / 2, cy = y + 76;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);

        const x = 84, w = W - 168, h = 152;
        /* 包豪斯硬投影 */
        ctx.fillStyle = BLACK;
        ctx.fillRect(x + 9, y + 9, w, h);

        /* 白卡片主体 + 3px 黑框 */
        ctx.fillStyle = '#faf8f3';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = BLACK;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);

        /* 左侧标题与说明 */
        ctx.textAlign = 'left';
        ctx.fillStyle = BLACK;
        ctx.font = '800 26px "Segoe UI","Helvetica Neue",Arial,sans-serif';
        ctx.fillText(title, x + 28, y + 46);

        ctx.fillStyle = 'rgba(20,19,22,.56)';
        ctx.font = '500 13px "Microsoft YaHei UI","PingFang SC",sans-serif';
        ctx.fillText(sub, x + 28, y + 72);

        /* 右上胶囊标签 */
        ctx.font = '600 10.5px "Cascadia Mono",Consolas,monospace';
        const bw = ctx.measureText(badge).width + 24;
        ctx.fillStyle = badgeBg;
        ctx.fillRect(x + w - bw - 28, y + 22, bw, 26);
        ctx.fillStyle = badgeInk;
        ctx.textAlign = 'center';
        ctx.fillText(badge, x + w - bw / 2 - 28, y + 39);

        /* 进度条（从 startBeat + 1 拍平滑推进） */
        const barP = ease.outExpo(clamp((t - (startBeat + 0.8) * BEAT) / 1.35, 0, 1));
        const bx = x + 28, by = y + 96, maxBw = w - 260, bh = 32;

        ctx.fillStyle = 'rgba(20,19,22,.09)';
        ctx.fillRect(bx, by, maxBw, bh);

        /* 标尺刻度线 */
        ctx.strokeStyle = 'rgba(20,19,22,.18)';
        ctx.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          const tx = bx + maxBw * (k * 0.25);
          ctx.beginPath(); ctx.moveTo(tx, by); ctx.lineTo(tx, by + bh); ctx.stroke();
        }

        const fillW = maxBw * (pct / 100) * barP;
        ctx.fillStyle = barColor;
        ctx.fillRect(bx, by, fillW, bh);
        ctx.strokeStyle = BLACK;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, maxBw, bh);

        /* 右侧特大实测百分比 */
        const curScore = (score * barP).toFixed(1);
        ctx.textAlign = 'right';
        ctx.fillStyle = barColor;
        ctx.font = '800 58px "Cascadia Mono","Segoe UI",monospace';
        ctx.fillText(curScore + '%', x + w - 26, y + 126);

        ctx.restore();
      }

      return {
        draw(t) {
          ctx.fillStyle = PAPER;
          ctx.fillRect(0, 0, W, H);

          /* 60px 包豪斯参考网格 */
          ctx.strokeStyle = 'rgba(20,19,22,.055)';
          ctx.lineWidth = 1;
          for (let x = 60; x < W; x += 60) {
            ctx.beginPath(); ctx.moveTo(x, 145); ctx.lineTo(x, 815); ctx.stroke();
          }
          for (let y = 160; y <= 815; y += 60) {
            ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke();
          }

          /* 16 拍几何图形按拍入场 */
          SHAPES.forEach(e => {
            const p = clamp((t - e.k * BEAT) / .16, 0, 1);
            if (p <= 0) return;
            const s = ease.outBack(p, 2.4);
            ctx.save();
            ctx.globalAlpha = clamp(p * 2, 0, 1);
            if (e.type === 'circle') {
              ctx.translate(e.x, e.y);
              ctx.scale(s, s);
              ctx.fillStyle = e.c;
              ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
            } else if (e.type === 'rect') {
              ctx.translate(e.x, e.y);
              ctx.rotate(e.rot || 0);
              ctx.scale(s, s);
              ctx.fillStyle = e.c;
              ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
            } else if (e.type === 'tri') {
              ctx.translate(e.x, e.y);
              ctx.rotate(e.rot || 0);
              ctx.scale(s, s);
              ctx.fillStyle = e.c;
              ctx.beginPath();
              ctx.moveTo(0, -e.s / 2);
              ctx.lineTo(e.s / 2, e.s / 2);
              ctx.lineTo(-e.s / 2, e.s / 2);
              ctx.closePath(); ctx.fill();
            } else if (e.type === 'line') {
              ctx.translate(e.x, e.y);
              ctx.strokeStyle = e.c;
              ctx.lineWidth = e.lw || 8;
              ctx.beginPath();
              ctx.moveTo(-e.w / 2 * s, 0);
              ctx.lineTo(e.w / 2 * s, 0);
              ctx.stroke();
            }
            ctx.restore();
          });

          /* 正片叠底色斑（招牌质感） */
          if (t > 2.5) {
            ctx.save();
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = 'rgba(240,190,44,.52)';
            ctx.beginPath();
            ctx.arc(540, 520, 96 + Math.sin(t * 2.6) * 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          /* 顶部主标题 + 拍数指示器 (y: 162..254) */
          const headP = ease.outCubic(inv(0.05, 0.5, t));
          ctx.save();
          ctx.globalAlpha = headP;
          ctx.textAlign = 'left';
          ctx.fillStyle = BLACK;
          ctx.font = '900 54px "Segoe UI","Helvetica Neue",Arial,sans-serif';
          ctx.fillText('BENCHMARKS', 84, 212);

          ctx.fillStyle = 'rgba(20,19,22,.50)';
          ctx.font = '500 10.5px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('VERIFIED FRONTIER SCORES · GPT-6.3 ASTRA', 86, 240);

          /* 右侧 16 拍计数器 */
          const beat = Math.min(16, Math.floor(t / BEAT) + 1);
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(20,19,22,.46)';
          ctx.font = '500 9.5px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('RHYTHM CLOCK', W - 84, 174);
          ctx.fillStyle = BLACK;
          ctx.font = '700 32px "Cascadia Mono",Consolas,monospace';
          ctx.fillText(`${String(beat).padStart(2, '0')} / 16`, W - 84, 210);

          for (let i = 0; i < 16; i++) {
            const bx = W - 84 - (16 - i) * 12 + 4;
            ctx.fillStyle = i < beat ? (i % 4 === 0 ? RED : BLACK) : 'rgba(20,19,22,.16)';
            ctx.fillRect(bx, 224, 8, 8);
          }
          ctx.restore();

          /* 两张巨幅硬核基准数据柱卡 */
          drawBenchCard(
            336,
            'TERMINAL-BENCH 4.1',
            '高难度代理编程、命令行调试与系统级任务',
            67.3, 67.3,
            BLUE,
            '$4.40 / TASK · LOW COST',
            YELLOW, BLACK,
            2, t
          );

          drawBenchCard(
            524,
            'VALS INDEX v2.3',
            '法律 · 金融 · 工程 · 科学研究专业级综合评估',
            71.7, 71.7,
            RED,
            'FRONTIER LEADER',
            BLACK, '#faf8f3',
            6, t
          );

          /* 底部宣言条 (y: 768) */
          const ftP = ease.outCubic(inv(4.2, 5.2, t));
          if (ftP > 0) {
            ctx.save();
            ctx.globalAlpha = ftP;
            ctx.textAlign = 'center';
            ctx.fillStyle = BLACK;
            ctx.font = '700 13.5px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('HIGHER INTELLIGENCE  ·  LOWER TASK COST  ·  BUILT FOR REAL WORK', W / 2, 772);
            ctx.restore();
          }

          /* 每拍外框脉冲（包豪斯卡点灵魂） */
          const pulse = Math.max(0, 1 - (t % BEAT) / .14);
          ctx.strokeStyle = `rgba(217,58,38,${pulse * .45})`;
          ctx.lineWidth = 4;
          ctx.strokeRect(20, 20, W - 40, H - 40);
        }
      };
    }
  });
})();
