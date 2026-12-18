/* 04 · 百万上下文空间 — ISOMETRIC 2.5D (1080×1080) */
(function () {
  const { canvas, rnd, clamp, ease, inv, roundRectPath } = MG.util;
  const W = 1080, H = 1080;

  MG.register({
    no: '04',
    cn: '百万上下文空间',
    en: 'ISOMETRIC 2.5D · 1.05M',
    scene: 'ACT 04 · CONTEXT LATTICE',
    desc: ['1.05M Token 统一上下文矩阵，一次装下整座代码库与长视频。', '922K 输入与 128K 输出协同生长，踩着精确节拍立体展开。'],
    tags: ['等轴 2.5D', '1.05M 上下文', '128K 输出'],
    work: '1.05M Unified Context Lattice',
    ink: 'light',
    bg: '#08101a',
    accent: '#5ee6c8',
    duration: 8,
    audio: { bpm: 112, root: 60, kind: 'marimba' },

    mount(root) {
      const cv = canvas(root, W, H);
      const ctx = cv.getContext('2d');

      const COLS = 9, ROWS = 9;
      const TW = 88, TH = 44;
      const OX = W / 2, OY = 384;

      const iso = (c, r) => ({
        x: OX + (c - r) * TW / 2,
        y: OY + (c + r) * TH / 2
      });

      /* 确定性 9×9 等轴内存城市 */
      const R = rnd(6304);
      const cells = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const d = Math.hypot(c - 4, r - 4);
          const q = R();
          let h = 0;
          if (c === 4 && r === 4) h = 216;
          else if (d < 1.5) h = 115 + q * 75;
          else if (d < 2.6) h = 58 + q * 92;
          else if (d < 3.7) h = 22 + q * 54;
          else if (q > .56) h = 12 + q * 32;

          /* 中心 128K 输出金塔 / 青色多模态块 / 暖星象牙主楼 */
          const pal = (c === 4 && r === 4) ? 2 : (q > .68 || d < 1.5 ? 1 : 0);
          cells.push({
            c, r, h, pal,
            delay: .22 + (c + r) * .11 + q * .28,
            ph: q * Math.PI * 2
          });
        }
      }
      cells.sort((a, b) => (a.c + a.r) - (b.c + b.r) || a.c - b.c);

      const PAL = [
        { top: '#eef2f8', l: '#a8b7ce', r: '#7d8fa8' },   // 星光象牙
        { top: '#79f2d8', l: '#38b59f', r: '#228075' },   // Astra 青碧
        { top: '#ffd485', l: '#df9c3b', r: '#aa6d1d' }    // 128K 耀金核心
      ];

      function drawBox(c, r, h, palIdx) {
        const p = iso(c, r);
        const hw = TW / 2 - 2, hh = TH / 2 - 1;
        const col = PAL[palIdx];

        /* 顶面 */
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - h - hh);
        ctx.lineTo(p.x + hw, p.y - h);
        ctx.lineTo(p.x, p.y - h + hh);
        ctx.lineTo(p.x - hw, p.y - h);
        ctx.closePath();
        ctx.fillStyle = col.top;
        ctx.fill();

        /* 左面 */
        ctx.beginPath();
        ctx.moveTo(p.x - hw, p.y - h);
        ctx.lineTo(p.x, p.y - h + hh);
        ctx.lineTo(p.x, p.y + hh);
        ctx.lineTo(p.x - hw, p.y);
        ctx.closePath();
        ctx.fillStyle = col.l;
        ctx.fill();

        /* 右面 */
        ctx.beginPath();
        ctx.moveTo(p.x + hw, p.y - h);
        ctx.lineTo(p.x, p.y - h + hh);
        ctx.lineTo(p.x, p.y + hh);
        ctx.lineTo(p.x + hw, p.y);
        ctx.closePath();
        ctx.fillStyle = col.r;
        ctx.fill();

        /* 建筑微光层纹 */
        if (h > 48) {
          ctx.fillStyle = palIdx === 2 ? 'rgba(255,248,220,.42)' : 'rgba(10,20,30,.28)';
          const floors = Math.floor(h / 20);
          for (let i = 0; i < floors; i++) {
            const yy = p.y - h + 13 + i * 20;
            ctx.fillRect(p.x - hw * .62, yy + hh * .30, 5.5, 3);
            ctx.fillRect(p.x - hw * .28, yy + hh * .60, 5.5, 3);
            ctx.fillRect(p.x + hw * .16, yy + hh * .12, 5.5, 3);
            ctx.fillRect(p.x + hw * .46, yy + hh * .42, 5.5, 3);
          }
        }
      }

      function drawGround(alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        const p0 = iso(-.5, -.5), p1 = iso(COLS - .5, -.5), p2 = iso(COLS - .5, ROWS - .5), p3 = iso(-.5, ROWS - .5);

        /* 底座厚度 */
        ctx.beginPath();
        ctx.moveTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x, p2.y + 18); ctx.lineTo(p3.x, p3.y + 18);
        ctx.closePath();
        ctx.fillStyle = '#0e1a27';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y); ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p1.x, p1.y + 18); ctx.lineTo(p2.x, p2.y + 18);
        ctx.closePath();
        ctx.fillStyle = '#0a1420';
        ctx.fill();

        /* 顶面平台 */
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fillStyle = '#111e2d';
        ctx.fill();
        ctx.strokeStyle = 'rgba(94,230,200,.28)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        /* 等轴网格线 */
        ctx.strokeStyle = 'rgba(94,230,200,.11)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= COLS; i++) {
          const a1 = iso(i - .5, -.5), a2 = iso(i - .5, ROWS - .5);
          ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
        }
        for (let j = 0; j <= ROWS; j++) {
          const a1 = iso(-.5, j - .5), a2 = iso(COLS - .5, j - .5);
          ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
        }
        ctx.restore();
      }

      return {
        draw(t) {
          /* 深海蓝黑底 */
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#070e18');
          bg.addColorStop(.52, '#0d1928');
          bg.addColorStop(1, '#060c14');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          /* 柔和顶部光晕 */
          const rg = ctx.createRadialGradient(W / 2, 460, 40, W / 2, 460, 520);
          rg.addColorStop(0, 'rgba(94,230,200,.14)');
          rg.addColorStop(.6, 'rgba(110,123,255,.05)');
          rg.addColorStop(1, 'rgba(94,230,200,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, W, H);

          /* 顶部主数字（y: 165..256） */
          const numP = ease.outCubic(inv(0.15, 2.4, t));
          const tokenCount = Math.round(1050000 * numP).toLocaleString('en-US');
          ctx.save();
          ctx.globalAlpha = ease.outCubic(inv(0.05, 0.7, t));
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f4f8ff';
          ctx.font = '200 72px "Cascadia Mono","JetBrains Mono",Consolas,monospace';
          ctx.fillText(tokenCount, W / 2, 226);

          ctx.fillStyle = 'rgba(94,230,200,.82)';
          ctx.font = '500 11.5px "Cascadia Mono","JetBrains Mono",Consolas,monospace';
          ctx.fillText('1.05M TOTAL CONTEXT TOKENS  ·  ZERO FRAGMENTATION', W / 2, 256);
          ctx.restore();

          /* 等轴平台 */
          drawGround(ease.outCubic(inv(0, .7, t)));

          /* 按 c+r 画家算法依次生长（严格无透视 + outBack 回弹） */
          for (const cell of cells) {
            if (cell.h <= 0) continue;
            const p = ease.outBack(clamp((t - cell.delay) / .55, 0, 1), 1.3);
            if (p <= 0) continue;
            const breath = 1 + Math.sin(t * 2.2 + cell.ph) * .018;
            drawBox(cell.c, cell.r, cell.h * Math.max(0, p) * breath, cell.pal);
          }

          /* 沿等轴通道流动的数据光点 */
          ctx.save();
          const ph = (t * .36) % 1;
          for (let i = 0; i < 6; i++) {
            const k = (ph + i / 6) % 1;
            const a = Math.sin(k * Math.PI);
            const pA = iso(-0.4 + k * (COLS - 0.2), 4.5);
            ctx.fillStyle = `rgba(124,245,220,${a * .85})`;
            ctx.beginPath(); ctx.arc(pA.x, pA.y, 3.6, 0, Math.PI * 2); ctx.fill();

            const pB = iso(4.5, -0.4 + k * (ROWS - 0.2));
            ctx.fillStyle = `rgba(255,212,133,${a * .85})`;
            ctx.beginPath(); ctx.arc(pB.x, pB.y, 3.6, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();

          /* 左右上翼架构规格角标（严格避开建筑与 HUD） */
          const wingP = ease.outCubic(inv(2.2, 3.2, t));
          if (wingP > 0) {
            ctx.save();
            ctx.globalAlpha = wingP;

            /* 左翼：922K INPUT */
            const lx = 64, ly = 324;
            ctx.fillStyle = 'rgba(13,25,40,.78)';
            ctx.strokeStyle = 'rgba(94,230,200,.35)';
            ctx.lineWidth = 1;
            roundRectPath(ctx, lx, ly, 198, 92, 8);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(94,230,200,.72)';
            ctx.font = '500 9.5px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('MAX INPUT', lx + 16, ly + 26);
            ctx.fillStyle = '#f4f8ff';
            ctx.font = '300 32px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('922K', lx + 16, ly + 60);
            ctx.fillStyle = 'rgba(244,248,255,.52)';
            ctx.font = '400 10.5px "Microsoft YaHei UI",sans-serif';
            ctx.fillText('代码库 · 视频 · 论文一次载入', lx + 16, ly + 80);

            /* 右翼：128K OUTPUT */
            const rx = W - 64 - 198, ry = 324;
            ctx.fillStyle = 'rgba(13,25,40,.78)';
            ctx.strokeStyle = 'rgba(255,212,133,.40)';
            roundRectPath(ctx, rx, ry, 198, 92, 8);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,212,133,.82)';
            ctx.font = '500 9.5px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('MAX OUTPUT', rx + 16, ry + 26);
            ctx.fillStyle = '#ffd485';
            ctx.font = '300 32px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('128K', rx + 16, ry + 60);
            ctx.fillStyle = 'rgba(244,248,255,.52)';
            ctx.font = '400 10.5px "Microsoft YaHei UI",sans-serif';
            ctx.fillText('长程代码与报告单次生成', rx + 16, ry + 80);

            ctx.restore();
          }
        }
      };
    }
  });
})();
