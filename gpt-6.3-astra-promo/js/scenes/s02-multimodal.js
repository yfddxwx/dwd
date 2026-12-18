/* 02 · 原生视听感知 — CYBERPUNK HUD / FUI (1080×1080) */
(function () {
  const { canvas, clamp, lerp, ease, inv, rnd, roundRectPath } = MG.util;
  const W = 1080, H = 1080;

  const G = '#68f7c8';
  const CY = '#7ce8ff';
  const AM = '#ffb85c';

  MG.register({
    no: '02',
    cn: '原生视听感知',
    en: 'CYBERPUNK HUD / FUI',
    scene: 'ACT 02 · NATIVE PERCEPTION',
    desc: ['无需外挂抽帧或语音转写，直接以原生 Token 理解音视频流。', '实时追踪画面动态与人声语调，支持自适应高帧率回放。'],
    tags: ['原生视频理解', '原生音频流', '自适应高帧率'],
    work: 'Native Video + Audio Engine',
    ink: 'light',
    bg: '#040e12',
    accent: G,
    duration: 8,
    audio: { bpm: 120, root: 50, kind: 'hud' },

    mount(root) {
      const cv = canvas(root, W, H);
      const ctx = cv.getContext('2d');

      const R = rnd(6302);
      /* 地形/视觉特征多边形块（静态预计算） */
      const polyRegions = Array.from({ length: 5 }, (_, i) => ({
        x: 240 + R() * 600,
        y: 320 + R() * 260,
        pts: Array.from({ length: 7 }, () => (R() - .5) * 90),
        delay: 0.2 + i * 0.14
      }));

      const specWeights = Array.from({ length: 20 }, () => 0.48 + R() * 0.52);

      return {
        draw(t) {
          /* 深青战术底 */
          const bg = ctx.createRadialGradient(W / 2, 468, 40, W / 2, 468, 660);
          bg.addColorStop(0, '#071b20');
          bg.addColorStop(.65, '#041015');
          bg.addColorStop(1, '#02090c');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          /* 45px 精密网格 */
          ctx.strokeStyle = 'rgba(104,247,200,.055)';
          ctx.lineWidth = 1;
          for (let x = 0; x <= W; x += 45) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
          }
          for (let y = 0; y <= H; y += 45) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
          }

          /* 四角外部 FUI 括号 */
          ctx.strokeStyle = 'rgba(104,247,200,.38)';
          ctx.lineWidth = 1.6;
          const pad = 24, blen = 34;
          [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]]
            .forEach(([x, y, sx, sy]) => {
              ctx.beginPath();
              ctx.moveTo(x, y + sy * blen); ctx.lineTo(x, y); ctx.lineTo(x + sx * blen, y);
              ctx.stroke();
            });

          /* 背景空间视觉特征块 */
          polyRegions.forEach(reg => {
            const p = inv(reg.delay, reg.delay + 0.4, t);
            if (p <= 0) return;
            ctx.save();
            ctx.globalAlpha = p;
            ctx.beginPath();
            reg.pts.forEach((d, k) => {
              const a = k / reg.pts.length * Math.PI * 2;
              const x = reg.x + Math.cos(a) * (88 + d);
              const y = reg.y + Math.sin(a) * (62 + d * .6);
              k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            });
            ctx.closePath();
            ctx.fillStyle = 'rgba(104,247,200,.035)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(104,247,200,.16)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          });

          /* 顶部状态打字横幅 (y: 170) */
          const fullTitle = 'NATIVE VIDEO + AUDIO STREAM // SYNC LOCKED';
          const shownLen = Math.floor(inv(0.25, 2.2, t) * fullTitle.length);
          ctx.save();
          ctx.textAlign = 'center';
          ctx.fillStyle = G;
          ctx.font = '600 18px "Cascadia Mono","JetBrains Mono",Consolas,monospace';
          ctx.fillText(fullTitle.slice(0, shownLen) + (t < 2.6 && Math.floor(t * 8) % 2 === 0 ? '_' : ''), W / 2, 174);
          ctx.restore();

          /* ---------- 1. 顶部自适应高帧率视频胶片轨 (y: 204..266) ---------- */
          const railX = 64, railY = 204, railW = W - 128, railH = 58;
          const frames = 10;
          const cellW = railW / frames;
          const activeIdx = Math.floor((t * 2.1) % frames);

          ctx.save();
          ctx.fillStyle = 'rgba(6,24,28,.75)';
          ctx.strokeStyle = 'rgba(104,247,200,.24)';
          ctx.lineWidth = 1;
          roundRectPath(ctx, railX, railY, railW, railH, 4);
          ctx.fill(); ctx.stroke();

          for (let i = 0; i < frames; i++) {
            const cx = railX + i * cellW;
            const isAct = i === activeIdx;
            /* 胶片内抽象动态帧缩略图 */
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx + 4, railY + 4, cellW - 8, railH - 8);
            ctx.clip();

            ctx.fillStyle = isAct ? 'rgba(104,247,200,.14)' : 'rgba(104,247,200,.04)';
            ctx.fillRect(cx + 4, railY + 4, cellW - 8, railH - 8);

            /* 每帧里的运动轨迹小球 */
            const ph = (i / frames) * Math.PI * 2 + t * 0.8;
            const bx = cx + cellW * 0.5 + Math.cos(ph) * 24;
            const by = railY + railH * 0.5 + Math.sin(ph * 2) * 12;
            ctx.strokeStyle = isAct ? AM : 'rgba(124,232,255,.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(bx, by, isAct ? 7 : 5, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = isAct ? G : 'rgba(104,247,200,.42)';
            ctx.font = '400 8px "Cascadia Mono",Consolas,monospace';
            ctx.fillText(`F${String(i * 12 + Math.floor(t * 24) % 12).padStart(3, '0')}`, cx + 8, railY + 15);
            ctx.restore();

            if (isAct) {
              ctx.strokeStyle = AM;
              ctx.lineWidth = 2;
              ctx.strokeRect(cx + 2, railY + 2, cellW - 4, railH - 4);
            } else if (i > 0) {
              ctx.strokeStyle = 'rgba(104,247,200,.16)';
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(cx, railY); ctx.lineTo(cx, railY + railH); ctx.stroke();
            }
          }
          ctx.restore();

          /* ---------- 2. 中央光学追踪锁环 (tx: 540, ty: 468) ---------- */
          const TX = 540, TY = 468;
          /* 运动目标沿利萨如轨迹移动，锁定环实时跟踪 */
          const trackX = TX + Math.cos(t * 1.15) * 44;
          const trackY = TY + Math.sin(t * 2.3) * 26;

          /* 画出过去与预测轨迹曲线 */
          ctx.save();
          ctx.strokeStyle = 'rgba(124,232,255,.32)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          for (let s = -28; s <= 18; s++) {
            const tt = t + s * 0.05;
            const px = TX + Math.cos(tt * 1.15) * 44;
            const py = TY + Math.sin(tt * 2.3) * 26;
            s === -28 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          const lock = ease.outCubic(inv(0.35, 1.8, t));
          const rBase = lerp(215, 114, lock);
          const spin = t * .62;

          /* 目标内晕 */
          const inner = ctx.createRadialGradient(TX, TY, 12, TX, TY, rBase * 1.15);
          inner.addColorStop(0, 'rgba(104,247,200,.14)');
          inner.addColorStop(1, 'rgba(104,247,200,0)');
          ctx.fillStyle = inner;
          ctx.beginPath(); ctx.arc(TX, TY, rBase * 1.15, 0, Math.PI * 2); ctx.fill();

          ctx.save();
          ctx.translate(TX, TY);
          ctx.rotate(spin);

          /* 外虚线轨道 */
          ctx.setLineDash([6, 10]);
          ctx.strokeStyle = 'rgba(104,247,200,.34)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(0, 0, rBase * 1.48, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);

          /* 72 格高精度刻度环 */
          for (let i = 0; i < 72; i++) {
            const a = i / 72 * Math.PI * 2;
            const r1 = rBase * 1.20;
            const r2 = r1 + (i % 6 === 0 ? 13 : 5);
            ctx.strokeStyle = i % 6 === 0 ? 'rgba(104,247,200,.62)' : 'rgba(104,247,200,.22)';
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
            ctx.stroke();
          }

          /* 四段高光锁定弧 */
          for (let i = 0; i < 4; i++) {
            const off = i * Math.PI / 2 + .22;
            ctx.strokeStyle = 'rgba(104,247,200,.95)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, rBase * .96, off, off + .74);
            ctx.stroke();
          }
          ctx.restore();

          /* 四角动态锁定框 */
          const bk = rBase * 1.05, bCorner = 24;
          ctx.strokeStyle = 'rgba(124,232,255,.88)';
          ctx.lineWidth = 2;
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.moveTo(TX + sx * bk, TY + sy * (bk - bCorner));
            ctx.lineTo(TX + sx * bk, TY + sy * bk);
            ctx.lineTo(TX + sx * (bk - bCorner), TY + sy * bk);
            ctx.stroke();
          });

          /* 十字准星 */
          ctx.strokeStyle = 'rgba(104,247,200,.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(TX - rBase * 1.62, TY); ctx.lineTo(TX - rBase * .36, TY);
          ctx.moveTo(TX + rBase * .36, TY); ctx.lineTo(TX + rBase * 1.62, TY);
          ctx.moveTo(TX, TY - rBase * 1.56); ctx.lineTo(TX, TY - rBase * .36);
          ctx.moveTo(TX, TY + rBase * .36); ctx.lineTo(TX, TY + rBase * 1.56);
          ctx.stroke();

          /* 实时目标追踪小框 */
          const blink = .6 + Math.sin(t * 9) * .4;
          ctx.strokeStyle = `rgba(255,184,92,${blink})`;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(trackX - 18, trackY - 18, 36, 36);
          ctx.fillStyle = AM;
          ctx.beginPath(); ctx.arc(trackX, trackY, 4.5, 0, Math.PI * 2); ctx.fill();

          /* 引线标注 */
          const lk = inv(1.4, 2.0, t);
          if (lk > 0) {
            ctx.save();
            ctx.globalAlpha = lk;
            ctx.strokeStyle = 'rgba(255,184,92,.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(trackX + 18, trackY - 18);
            ctx.lineTo(TX + 102, TY - 156);
            ctx.lineTo(TX + 238, TY - 156);
            ctx.stroke();
            ctx.fillStyle = AM;
            ctx.font = '500 10.5px "Cascadia Mono",Consolas,monospace';
            ctx.fillText('OBJECT TRACK // 120FPS', TX + 106, TY - 164);
            ctx.restore();
          }

          /* ---------- 3. 左侧原生多模态遥测列 (x: 64..264, y: 318..618) ---------- */
          const rows = [
            ['MODALITY', 'NATIVE'],
            ['VIDEO', 'STREAM'],
            ['AUDIO', 'RAW PCM'],
            ['STT PIPE', 'NONE'],
            ['REPLAY', 'ADAPTIVE'],
            ['LATENCY', 'LOW'],
            ['SYNC', 'LOCKED']
          ];
          ctx.save();
          ctx.font = '500 10.5px "Cascadia Mono",Consolas,monospace';
          rows.forEach((r, i) => {
            const k = inv(0.2 + i * .12, 0.5 + i * .12, t);
            ctx.globalAlpha = k * .92;
            ctx.fillStyle = 'rgba(104,247,200,.42)';
            ctx.fillText(r[0], 64, 336 + i * 28);
            ctx.fillStyle = i === 0 || i === 4 ? AM : G;
            ctx.fillText(r[1], 158, 336 + i * 28);
          });

          /* 跳动置信度主数值 */
          ctx.globalAlpha = inv(0.8, 1.5, t);
          const conf = (99.18 + Math.sin(t * 2.7) * .38 + Math.cos(t * 7.1) * .12).toFixed(2);
          ctx.fillStyle = CY;
          ctx.font = '300 38px "Cascadia Mono",Consolas,monospace';
          ctx.fillText(conf + '%', 64, 578);
          ctx.fillStyle = 'rgba(124,232,255,.48)';
          ctx.font = '400 9.5px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('A/V TOKEN ALIGNMENT', 64, 598);
          ctx.restore();

          /* ---------- 4. 右侧音频谐波频谱仪 (x: 816..1016, y: 356..618) ---------- */
          ctx.save();
          ctx.fillStyle = 'rgba(104,247,200,.52)';
          ctx.font = '500 10px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('AUDIO SPECTRUM // 48KHZ', 816, 356);

          const baseY = 540;
          ctx.strokeStyle = 'rgba(104,247,200,.24)';
          ctx.beginPath(); ctx.moveTo(816, baseY); ctx.lineTo(1012, baseY); ctx.stroke();

          for (let i = 0; i < 20; i++) {
            const wave = 0.5 + 0.5 * Math.sin(t * 4.8 + i * 0.65) * Math.cos(t * 1.9 - i * 0.28);
            const h = 14 + wave * 144 * specWeights[i];
            const gr = ctx.createLinearGradient(0, baseY - h, 0, baseY);
            gr.addColorStop(0, i % 5 === 0 ? AM : CY);
            gr.addColorStop(1, 'rgba(104,247,200,.18)');
            ctx.fillStyle = gr;
            ctx.fillRect(816 + i * 10, baseY - h, 6, h);
          }

          ctx.fillStyle = G;
          ctx.font = '500 10px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('SPEECH · TONE · MUSIC', 816, 566);
          ctx.fillStyle = 'rgba(104,247,200,.48)';
          ctx.font = '400 9.5px "Cascadia Mono",Consolas,monospace';
          ctx.fillText('DIRECT TOKEN INGESTION', 816, 586);
          ctx.restore();

          /* ---------- 5. 底部双声道同步波形条 (x: 64..1016, y: 668..784) ---------- */
          const wx = 64, wy = 668, ww = W - 128, wh = 112;
          ctx.save();
          ctx.fillStyle = 'rgba(5,22,26,.72)';
          ctx.strokeStyle = 'rgba(104,247,200,.25)';
          ctx.lineWidth = 1;
          roundRectPath(ctx, wx, wy, ww, wh, 6);
          ctx.fill(); ctx.stroke();

          /* 中线 */
          ctx.strokeStyle = 'rgba(104,247,200,.14)';
          ctx.beginPath(); ctx.moveTo(wx + 14, wy + wh / 2); ctx.lineTo(wx + ww - 14, wy + wh / 2); ctx.stroke();

          /* 双层平滑声波 */
          for (let layer = 0; layer < 2; layer++) {
            ctx.strokeStyle = layer === 0 ? CY : 'rgba(104,247,200,.55)';
            ctx.lineWidth = layer === 0 ? 2.2 : 1.3;
            ctx.beginPath();
            for (let x = 0; x <= ww - 28; x += 4) {
              const u = x / (ww - 28);
              const env = Math.sin(u * Math.PI);
              const yOff = (
                Math.sin(u * 26 - t * 6.5 + layer * 1.4) * 18 +
                Math.sin(u * 58 + t * 9.2) * 9 +
                Math.cos(u * 13 - t * 3.1) * 10
              ) * env;
              const px = wx + 14 + x;
              const py = wy + wh / 2 + yOff;
              x === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.stroke();
          }

          /* 波形事件标记（随时间扫描高亮） */
          const markers = [
            { u: 0.18, lbl: 'VOICE TONE' },
            { u: 0.49, lbl: 'MOTION CUE' },
            { u: 0.78, lbl: 'AV CORRELATED' }
          ];
          const playhead = (t / 8) % 1;
          const phX = wx + 14 + playhead * (ww - 28);
          ctx.strokeStyle = AM;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(phX, wy + 4); ctx.lineTo(phX, wy + wh - 4); ctx.stroke();

          markers.forEach(m => {
            const mx = wx + 14 + m.u * (ww - 28);
            const hit = playhead >= m.u;
            ctx.fillStyle = hit ? AM : 'rgba(104,247,200,.42)';
            ctx.fillRect(mx - 1, wy + 8, 2, 14);
            ctx.font = '500 9px "Cascadia Mono",Consolas,monospace';
            ctx.fillText(m.lbl, mx + 6, wy + 18);
          });
          ctx.restore();

          /* 扫描光带 */
          const sy = (t * 165) % (H + 140) - 70;
          const sg = ctx.createLinearGradient(0, sy - 42, 0, sy + 42);
          sg.addColorStop(0, 'rgba(104,247,200,0)');
          sg.addColorStop(.5, 'rgba(104,247,200,.085)');
          sg.addColorStop(1, 'rgba(104,247,200,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(0, sy - 42, W, 84);

          /* 确定性微噪点 */
          const Rf = rnd(9000 + Math.floor(t * 20) * 73);
          ctx.fillStyle = 'rgba(104,247,200,.065)';
          for (let i = 0; i < 70; i++) {
            ctx.fillRect(Rf() * W, Rf() * H, 1.5, 1.5);
          }
        }
      };
    }
  });
})();
