/* 03 · 持久自主执行 — ONE-LINE ART (1080×1080) */
(function () {
  const { svg, clamp, ease, inv } = MG.util;
  const W = 1080, H = 1080;

  MG.register({
    no: '03',
    cn: '持久自主执行',
    en: 'ONE-LINE ART · PERSISTENT ∞',
    scene: 'ACT 03 · PERSISTENT MODE',
    desc: ['一笔不离纸，一次指令持续自主推演最长 24 小时。', '假设、编码、调试、多轮精修，直至完整交付。'],
    tags: ['SVG 一笔画', '持久模式 ∞', '24H 连续执行'],
    work: 'Persistent Mode · 24H Autonomous Loop',
    ink: 'dark',
    bg: '#f4efe4',
    accent: '#c48a2c',
    duration: 8,
    audio: { bpm: 78, root: 62, kind: 'line' },

    mount(root) {
      const el = svg(root, W, H);
      el.innerHTML = `
        <defs>
          <radialGradient id="s3-paper" cx="50%" cy="44%" r="65%">
            <stop offset="0%" stop-color="#faf6ed"/>
            <stop offset="70%" stop-color="#f3ede1"/>
            <stop offset="100%" stop-color="#e7decb"/>
          </radialGradient>
          <linearGradient id="s3-ink" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#17161a"/>
            <stop offset="48%" stop-color="#222029"/>
            <stop offset="76%" stop-color="#9c6a1f"/>
            <stop offset="100%" stop-color="#17161a"/>
          </linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#s3-paper)"/>
      `;

      /* 极简建筑标尺底线（y: 168 与 y: 784） */
      const guideG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      guideG.innerHTML = `
        <line x1="76" y1="168" x2="1004" y2="168" stroke="rgba(23,22,26,.12)" stroke-width="1"/>
        <line x1="76" y1="784" x2="1004" y2="784" stroke="rgba(23,22,26,.16)" stroke-width="1"/>
        <line x1="540" y1="274" x2="540" y2="700" stroke="rgba(23,22,26,.06)" stroke-width="1" stroke-dasharray="4 8"/>
        <line x1="76" y1="490" x2="1004" y2="490" stroke="rgba(23,22,26,.06)" stroke-width="1" stroke-dasharray="4 8"/>
      `;
      el.appendChild(guideG);

      /* 顶部编排标题（y: 204..250） */
      const headG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      headG.innerHTML = `
        <text x="540" y="218" text-anchor="middle" fill="#17161a"
              font-family="Segoe UI, Helvetica Neue, Arial, sans-serif"
              font-size="44" font-weight="700" letter-spacing="8">PERSISTENT MODE</text>
        <text x="540" y="246" text-anchor="middle" fill="rgba(23,22,26,.48)"
              font-family="Cascadia Mono, JetBrains Mono, Consolas, monospace"
              font-size="11" letter-spacing="5">ONE PROMPT · CONTINUOUS EXECUTION · UP TO 24 HOURS</text>
      `;
      el.appendChild(headG);

      /* Catmull-Rom 转平滑三次贝塞尔 */
      function cr(pts, tension) {
        tension = tension === undefined ? 1 : tension;
        let d = '';
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i - 1] || pts[i];
          const p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
          const c1x = p1[0] + (p2[0] - p0[0]) / 6 * tension;
          const c1y = p1[1] + (p2[1] - p0[1]) / 6 * tension;
          const c2x = p2[0] - (p3[0] - p1[0]) / 6 * tension;
          const c2y = p2[1] - (p3[1] - p1[1]) / 6 * tension;
          d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
        }
        return d;
      }

      /* 一笔画全路径：起点圆 → ∞ 持久无限回环 → 多轮工程构建天际线 → 完结圆弧 */
      const promptSeed = 'M116 490 a26 26 0 1 1 52 0 a26 26 0 1 1 -52 0';
      const loopAndFlow = [
        [168, 490], [216, 490],
        /* 进入 ∞ 左侧上环 */
        [248, 422], [308, 376], [374, 396], [420, 466],
        /* 穿越中心进入右侧下环 */
        [466, 536], [532, 594], [596, 566], [612, 490],
        /* 绕右侧上环回到中心 */
        [584, 412], [516, 386], [454, 434], [412, 502],
        /* 绕左侧下环再汇出主干 */
        [356, 578], [286, 590], [238, 540], [250, 476],
        [324, 490], [438, 490], [568, 490], [646, 490]
      ];

      /* 紧接一笔绘制精密工程模块与验证天际线 */
      const skyline =
        ' L672 490 L672 396 L726 396 L726 490' +
        ' L754 490 L754 328 L814 328 L814 490' +
        ' L842 490 L842 374 L896 374 L896 490' +
        ' L928 490 C962 490 976 520 960 554 C946 584 912 586 894 560';

      const fullD = promptSeed + cr(loopAndFlow, 0.95) + skyline;

      /* 淡淡的草稿轨道底层（提升可读与精致度） */
      const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      ghost.setAttribute('d', fullD);
      ghost.setAttribute('fill', 'none');
      ghost.setAttribute('stroke', 'rgba(23,22,26,.08)');
      ghost.setAttribute('stroke-width', '1.4');
      el.appendChild(ghost);

      /* 主墨金一笔画路径 */
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', fullD);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'url(#s3-ink)');
      path.setAttribute('stroke-width', '3.4');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      el.appendChild(path);

      /* 底部横向进度基线（在印章左侧优雅止步） */
      const baseLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      baseLine.setAttribute('d', 'M116 688 L824 688');
      baseLine.setAttribute('fill', 'none');
      baseLine.setAttribute('stroke', 'rgba(196,138,44,.55)');
      baseLine.setAttribute('stroke-width', '1.8');
      el.appendChild(baseLine);

      /* 沿途里程碑节点 */
      const milestones = [
        { x: 142, y: 552, at: 0.4, code: '01', cn: '单一指令', en: 'SINGLE PROMPT' },
        { x: 312, y: 344, at: 1.6, code: '02', cn: '自主推演', en: 'HYPOTHESIZE' },
        { x: 526, y: 636, at: 3.1, code: '03', cn: '循环调试', en: 'TEST & DEBUG' },
        { x: 784, y: 282, at: 4.9, code: '04', cn: '完整交付', en: 'MULTI-PASS SHIP' }
      ];
      const msEls = milestones.map(m => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = `
          <text x="${m.x}" y="${m.y}" text-anchor="middle" fill="#b4791f"
                font-family="Cascadia Mono, Consolas, monospace" font-size="10" letter-spacing="3">${m.code} · ${m.en}</text>
          <text x="${m.x}" y="${m.y + 20}" text-anchor="middle" fill="#17161a"
                font-family="Microsoft YaHei UI, PingFang SC, sans-serif" font-size="15" font-weight="600">${m.cn}</text>
        `;
        g.style.opacity = '0';
        el.appendChild(g);
        return { el: g, at: m.at };
      });

      /* 底部长程时间刻度标签 */
      const clockG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      clockG.innerHTML = `
        <text x="116" y="726" fill="#17161a" font-family="Microsoft YaHei UI, PingFang SC, sans-serif" font-size="20" font-weight="600">无需反复催促 · 全程自主闭环</text>
        <text x="116" y="750" fill="rgba(23,22,26,.48)" font-family="Cascadia Mono, Consolas, monospace" font-size="10.5" letter-spacing="3">CODEX &amp; AGENTS API · TOGGLE ∞ REASONING</text>
      `;
      el.appendChild(clockG);

      /* 24H 落款印章（右下 hero 区域 x: 848, y: 612，避开 HUD） */
      const sealG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      sealG.innerHTML = `
        <rect x="854" y="618" width="108" height="108" rx="4" fill="rgba(182,66,42,.06)" stroke="#b6422a" stroke-width="2.6"/>
        <rect x="862" y="626" width="92" height="92" rx="2" fill="none" stroke="rgba(182,66,42,.38)" stroke-width="1"/>
        <text x="908" y="668" text-anchor="middle" fill="#b6422a"
              font-family="Cascadia Mono, Consolas, monospace" font-size="30" font-weight="700">24H</text>
        <text x="908" y="698" text-anchor="middle" fill="#b6422a"
              font-family="Microsoft YaHei UI, PingFang SC, sans-serif" font-size="16" font-weight="600" letter-spacing="4">持久</text>
      `;
      sealG.style.opacity = '0';
      el.appendChild(sealG);

      /* 动态金笔尖 */
      const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      halo.setAttribute('r', '18');
      halo.setAttribute('fill', 'rgba(196,138,44,.14)');
      halo.setAttribute('stroke', 'rgba(196,138,44,.55)');
      halo.setAttribute('stroke-width', '1.4');
      el.appendChild(halo);

      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '6.5');
      dot.setAttribute('fill', '#c48a2c');
      el.appendChild(dot);

      /* 动态小时计数器 (00.0H -> 24.0H) */
      const hrText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      hrText.setAttribute('x', '964');
      hrText.setAttribute('y', '750');
      hrText.setAttribute('text-anchor', 'end');
      hrText.setAttribute('fill', '#9c6a1f');
      hrText.setAttribute('font-family', 'Cascadia Mono, Consolas, monospace');
      hrText.setAttribute('font-size', '12');
      hrText.setAttribute('letter-spacing', '2');
      el.appendChild(hrText);

      const len = path.getTotalLength();
      const lenBase = baseLine.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      baseLine.style.strokeDasharray = lenBase;
      baseLine.style.strokeDashoffset = lenBase;

      return {
        draw(t) {
          const p = ease.inOutSine(clamp(t / 6.3, 0, 1));
          path.style.strokeDashoffset = (len * (1 - p)).toFixed(2);

          const pb = ease.outCubic(inv(0.2, 6.3, t));
          baseLine.style.strokeDashoffset = (lenBase * (1 - pb)).toFixed(2);

          headG.style.opacity = ease.outCubic(inv(0, 0.7, t)).toFixed(3);
          clockG.style.opacity = ease.outCubic(inv(0.6, 1.5, t)).toFixed(3);

          /* 笔尖实时沿 path 移动 */
          const pt = path.getPointAtLength(len * p);
          const vis = t > 0.02 && t < 6.7;
          dot.style.opacity = vis ? '1' : '0';
          halo.style.opacity = vis ? '1' : '0';
          dot.setAttribute('cx', pt.x.toFixed(1));
          dot.setAttribute('cy', pt.y.toFixed(1));
          halo.setAttribute('cx', pt.x.toFixed(1));
          halo.setAttribute('cy', pt.y.toFixed(1));
          halo.setAttribute('r', (16 + Math.sin(t * 10) * 3.5).toFixed(1));

          /* 里程碑节点逐一显现 */
          msEls.forEach(m => {
            const mp = ease.outCubic(inv(m.at, m.at + 0.55, t));
            m.el.style.opacity = mp.toFixed(3);
          });

          /* 印章盖印回弹 */
          const sp = inv(5.85, 6.55, t);
          if (sp > 0) {
            const sc = ease.outBack(sp, 2.2);
            sealG.style.opacity = clamp(sp * 2, 0, 1).toFixed(3);
            sealG.setAttribute('transform', `translate(908 672) scale(${sc.toFixed(3)}) translate(-908 -672)`);
          } else {
            sealG.style.opacity = '0';
          }

          /* 实时小时计数 */
          const hrs = (ease.outCubic(inv(0, 6.3, t)) * 24).toFixed(1).padStart(4, '0');
          hrText.textContent = `ELAPSED ${hrs}H / 24.0H`;
        }
      };
    }
  });
})();
