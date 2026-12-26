/* =========================================================================
   stage-core.js —— 《零基础装机必修课》多集共用渲染引擎与同步字幕舞台
   - 原生 1920×1080 (16:9) 确定性时间轴渲染，支持 60fps CDP 逐帧精确导出
   - 顶部统一工程章节进度条（集数徽标 + 当前章节高亮 + 全局时间码）
   - 底部广播级同步字幕（自动按 timeline.json 对齐百炼真实配音时长 + 关键词高亮）
   ========================================================================= */
(function () {
  'use strict';

  const W = 1920;
  const H = 1080;

  function bootTutorialPlayer() {
    const glCanvas = document.getElementById('gl3d');
    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const K = window.HW_KIT;
    const gl3d = (glCanvas && window.createPC3DEngine) ? window.createPC3DEngine(glCanvas) : null;
    const timeline = window.EPISODE_TIMELINE;
    const epDef = window.EPISODE_SCENES;

    if (!timeline || !epDef) {
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#EF4444';
      ctx.font = `700 32px ${K.FONT_CN}`;
      ctx.textAlign = 'center';
      ctx.fillText('缺少剧集数据 (timeline.js 或 scenes.js)', W / 2, H / 2);
      return;
    }

    const totalDuration = timeline.totalDuration;
    const scenes = timeline.scenes || [];
    const cues = timeline.cues || [];
    const params = new URLSearchParams(window.location.search);
    const isRenderMode = params.get('render') === '1';
    let showSubtitles = params.get('sub') !== '0';
    let currentTime = parseFloat(params.get('t') || '0') || 0;
    let playing = !isRenderMode && params.get('autoplay') === '1';
    let lastTs = performance.now();

    /* ---------- 顶部工程章节进度 HUD ---------- */
    function drawTopHUD(t, activeSceneIdx) {
      ctx.save();
      // 半透明深蓝顶栏玻璃条
      ctx.fillStyle = 'rgba(7, 11, 19, 0.82)';
      ctx.fillRect(0, 0, W, 76);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(0, 75, W, 1.5);

      // 左侧系列 + 集数胶囊
      K.rrect(ctx, 36, 18, 126, 40, 8);
      ctx.fillStyle = K.PAL.cyan;
      ctx.fill();
      ctx.fillStyle = '#06111F';
      ctx.font = `800 20px ${K.FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${timeline.episodeCode} / ${timeline.totalEpisodes || 11}`, 99, 45);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 22px ${K.FONT_CN}`;
      ctx.textAlign = 'left';
      ctx.fillText(timeline.seriesName || '零基础装机必修课', 180, 46);

      // 中部章节指示胶囊
      const chapterStartX = 430;
      const chapterEndX = W - 210;
      const availW = chapterEndX - chapterStartX;
      const count = scenes.length;
      const gap = 10;
      const segW = (availW - gap * (count - 1)) / Math.max(1, count);

      for (let i = 0; i < count; i++) {
        const sc = scenes[i];
        const sx = chapterStartX + i * (segW + gap);
        const isDone = i < activeSceneIdx;
        const isActive = i === activeSceneIdx;

        // 章节标签文字
        ctx.fillStyle = isActive ? '#F8FAFC' : (isDone ? '#94A3B8' : '#475569');
        ctx.font = `${isActive ? 700 : 600} 15px ${K.FONT_CN}`;
        ctx.textAlign = 'center';
        ctx.fillText(sc.shortTitle || sc.title, sx + segW / 2, 34);

        // 章节小进度槽
        K.rrect(ctx, sx, 46, segW, 8, 4);
        ctx.fillStyle = 'rgba(148,163,184,0.16)';
        ctx.fill();

        let fillRatio = 0;
        if (isDone) fillRatio = 1;
        else if (isActive) {
          fillRatio = K.clamp((t - sc.start) / Math.max(0.01, sc.end - sc.start), 0, 1);
        }
        if (fillRatio > 0) {
          K.rrect(ctx, sx, 46, Math.max(8, segW * fillRatio), 8, 4);
          ctx.fillStyle = isActive ? K.PAL.cyanBright : 'rgba(56,189,248,0.5)';
          ctx.fill();
        }
      }

      // 右侧时间码
      const fmt = sec => {
        const s = Math.max(0, Math.floor(sec));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
      };
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 18px ${K.FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${fmt(t)} / ${fmt(totalDuration)}`, W - 36, 45);
      ctx.restore();
    }

    /* ---------- 底部同步高亮字幕渲染 ---------- */
    function drawSubtitles(t) {
      if (!showSubtitles) return;
      const cue = cues.find(c => t >= c.start - 0.05 && t <= c.end + 0.12);
      if (!cue) return;

      const text = cue.subtitle || cue.text;
      const keywords = cue.keywords || [];
      const fadeIn = K.clamp((t - (cue.start - 0.05)) / 0.14, 0, 1);
      const fadeOut = K.clamp(((cue.end + 0.12) - t) / 0.16, 0, 1);
      const alpha = Math.min(fadeIn, fadeOut);
      if (alpha <= 0.01) return;

      // 将文本按关键词切片，便于逐词高亮（琥珀金 / 警示红）
      let tokens = [{ str: text, hi: false, danger: false }];
      for (const kw of keywords) {
        if (!kw) continue;
        const isDanger = typeof kw === 'object' ? Boolean(kw.danger) : false;
        const word = typeof kw === 'object' ? kw.word : kw;
        const next = [];
        for (const tk of tokens) {
          if (tk.hi || !tk.str.includes(word)) {
            next.push(tk);
          } else {
            const parts = tk.str.split(word);
            parts.forEach((p, idx) => {
              if (p) next.push({ str: p, hi: false, danger: false });
              if (idx < parts.length - 1) next.push({ str: word, hi: true, danger: isDanger });
            });
          }
        }
        tokens = next;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 32px ${K.FONT_CN}`;

      // 测宽并在超宽时自动折成两行（保持广播安全宽度 <= 1560px）
      const maxW = 1520;
      const fullW = ctx.measureText(text).width;
      const lines = [];
      if (fullW <= maxW) {
        lines.push(tokens);
      } else {
        // 尽量在标点附近平分成两行
        const mid = Math.floor(text.length * 0.5);
        let splitAt = -1;
        for (let off = 0; off < 12; off++) {
          for (const d of [off, -off]) {
            const idx = mid + d;
            if (idx > 6 && idx < text.length - 6 && '，。、；：！？ '.includes(text[idx])) {
              splitAt = idx + 1;
              break;
            }
          }
          if (splitAt > 0) break;
        }
        if (splitAt < 0) splitAt = mid;

        // 按字符位置切分 token 数组
        const line1 = [], line2 = [];
        let cursor = 0;
        for (const tk of tokens) {
          const end = cursor + tk.str.length;
          if (end <= splitAt) {
            line1.push(tk);
          } else if (cursor >= splitAt) {
            line2.push(tk);
          } else {
            const cut = splitAt - cursor;
            line1.push({ ...tk, str: tk.str.slice(0, cut) });
            line2.push({ ...tk, str: tk.str.slice(cut) });
          }
          cursor = end;
        }
        lines.push(line1, line2);
      }

      const lineH = 44;
      const lineWidths = lines.map(ln => ln.reduce((acc, tk) => acc + ctx.measureText(tk.str).width, 0));
      const boxW = Math.min(1640, Math.max(...lineWidths) + 64);
      const boxH = lines.length * lineH + 24;
      const boxX = (W - boxW) / 2;
      const boxY = H - boxH - 26;

      // 磨砂黑底字幕条
      K.rrect(ctx, boxX, boxY, boxW, boxH, 14);
      ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 逐行居中绘制（含柔暗文字描边确保极高可读性）
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      lines.forEach((ln, li) => {
        let curX = (W - lineWidths[li]) / 2;
        const curY = boxY + 14 + li * lineH + lineH / 2;
        for (const tk of ln) {
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(5, 8, 15, 0.9)';
          ctx.strokeText(tk.str, curX, curY);
          ctx.fillStyle = tk.hi ? (tk.danger ? '#FB7185' : '#FACC15') : '#F8FAFC';
          ctx.fillText(tk.str, curX, curY);
          curX += ctx.measureText(tk.str).width;
        }
      });

      ctx.restore();
    }

    /* ---------- 场景无缝蓝图转场 ---------- */
    function drawSceneTransition(t) {
      for (let i = 1; i < scenes.length; i++) {
        const edge = scenes[i].start;
        const dt = t - edge;
        if (Math.abs(dt) < 0.24) {
          const u = 1 - Math.abs(dt) / 0.24;
          const scanX = ((dt + 0.24) / 0.48) * (W + 240) - 120;
          ctx.save();
          const grad = ctx.createLinearGradient(scanX - 110, 0, scanX + 110, 0);
          grad.addColorStop(0, 'rgba(56,189,248,0)');
          grad.addColorStop(0.5, `rgba(56,189,248,${0.26 * u})`);
          grad.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(scanX - 110, 76, 220, H - 76);

          ctx.fillStyle = `rgba(34,211,238,${0.65 * u})`;
          ctx.fillRect(scanX - 1.5, 76, 3, H - 76);
          ctx.restore();
        }
      }
    }

    /* ---------- 核心渲染函数（确定性输入 t） ---------- */
    function renderFrame(t) {
      t = K.clamp(t, 0, totalDuration);

      // 定位当前激活章节
      let scIdx = scenes.length - 1;
      for (let i = 0; i < scenes.length; i++) {
        if (t < scenes[i].end) {
          scIdx = i;
          break;
        }
      }
      const sc = scenes[scIdx];
      const localT = Math.max(0, t - sc.start);
      const dur = Math.max(0.01, sc.end - sc.start);
      const progress = K.clamp(localT / dur, 0, 1);

      // 查找本幕激活台词序号（方便画面严格跟台词推进动画！）
      const sceneCues = cues.filter(c => c.scene === sc.id);
      let activeCueIdx = 0;
      let activeCue = sceneCues[0] || null;
      for (let i = 0; i < sceneCues.length; i++) {
        if (t >= sceneCues[i].start - 0.15) {
          activeCueIdx = i;
          activeCue = sceneCues[i];
        }
      }

      ctx.clearRect(0, 0, W, H);
      epDef.renderScene(ctx, {
        W, H, t,
        gl3d,
        scene: sc,
        sceneIndex: scIdx,
        localT,
        duration: dur,
        progress,
        sceneCues,
        activeCueIdx,
        activeCue,
        timeline
      });

      drawSceneTransition(t);
      drawTopHUD(t, scIdx);
      drawSubtitles(t);

      // 仅在开头 0.45s 淡入与末尾 0.55s 淡出
      if (t < 0.4) {
        ctx.fillStyle = `rgba(5, 8, 15, ${1 - t / 0.4})`;
        ctx.fillRect(0, 0, W, H);
      } else if (t > totalDuration - 0.45) {
        const a = K.clamp((t - (totalDuration - 0.45)) / 0.45, 0, 1);
        ctx.fillStyle = `rgba(5, 8, 15, ${a * 0.85})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    /* ---------- 交互预览控制栏（渲染模式自动隐藏） ---------- */
    const controls = document.getElementById('controls');
    const playBtn = document.getElementById('btn-play');
    const subBtn = document.getElementById('btn-sub');
    const scrubber = document.getElementById('scrubber');
    const timeReadout = document.getElementById('time-readout');

    if (isRenderMode && controls) {
      controls.style.display = 'none';
    } else if (controls) {
      scrubber.max = String(totalDuration);
      const syncUI = () => {
        scrubber.value = String(currentTime);
        playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
        timeReadout.textContent = `${currentTime.toFixed(1)}s / ${totalDuration.toFixed(1)}s`;
      };
      playBtn.addEventListener('click', () => {
        playing = !playing;
        lastTs = performance.now();
        syncUI();
      });
      subBtn.addEventListener('click', () => {
        showSubtitles = !showSubtitles;
        renderFrame(currentTime);
      });
      scrubber.addEventListener('input', () => {
        currentTime = parseFloat(scrubber.value) || 0;
        renderFrame(currentTime);
        syncUI();
      });
      window.addEventListener('keydown', e => {
        if (e.code === 'Space') { e.preventDefault(); playBtn.click(); }
        else if (e.code === 'ArrowRight') { currentTime = Math.min(totalDuration, currentTime + 2); renderFrame(currentTime); syncUI(); }
        else if (e.code === 'ArrowLeft') { currentTime = Math.max(0, currentTime - 2); renderFrame(currentTime); syncUI(); }
        else if (e.key === 's' || e.key === 'S') { subBtn.click(); }
      });

      function tick(now) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        if (playing) {
          currentTime += dt;
          if (currentTime >= totalDuration) {
            currentTime = totalDuration;
            playing = false;
          }
          renderFrame(currentTime);
          syncUI();
        }
        requestAnimationFrame(tick);
      }
      syncUI();
      requestAnimationFrame(tick);
    }

    renderFrame(currentTime);

    window.TUTORIAL_PLAYER = {
      ready: true,
      duration: totalDuration,
      seek(t) {
        currentTime = t;
        renderFrame(t);
      },
      setSubtitles(v) {
        showSubtitles = Boolean(v);
        renderFrame(currentTime);
      }
    };
  }

  window.bootTutorialPlayer = bootTutorialPlayer;
})();
