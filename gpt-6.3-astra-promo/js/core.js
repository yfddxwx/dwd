/* =========================================================
   core.js —— 1080×1080 时间轴引擎 / 场景注册 / HUD 驱动 / 精确帧寻址
   ========================================================= */
(function (global) {
  'use strict';

  const MG = global.MG = global.MG || {};
  MG.scenes = [];
  MG.register = function (s) { MG.scenes.push(s); };

  const W = 1080, H = 1080;
  const FPS = 30;
  MG.W = W; MG.H = H; MG.FPS = FPS;

  /* ---------------- 工具函数 ---------------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp  = (a, b, t) => a + (b - a) * t;
  const inv   = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smoothstep = (a, b, v) => { const t = inv(a, b, v); return t * t * (3 - 2 * t); };

  const ease = {
    linear: t => t,
    inQuad: t => t * t,
    outQuad: t => t * (2 - t),
    inOutQuad: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    inCubic: t => t * t * t,
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    outQuart: t => 1 - Math.pow(1 - t, 4),
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inOutExpo: t => t === 0 ? 0 : t === 1 ? 1 : t < .5
      ? Math.pow(2, 20 * t - 10) / 2
      : (2 - Math.pow(2, -20 * t + 10)) / 2,
    outBack: (t, s) => { s = s === undefined ? 1.7 : s; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1,
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outSine: t => Math.sin(t * Math.PI / 2)
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const rnd = seed => mulberry32(seed);

  /* 绘制 Astra 品牌六芒星轨徽标 */
  function drawAstraMark(ctx, cx, cy, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.strokeStyle = color || '#7ce8ff';
    ctx.fillStyle = color || '#7ce8ff';

    /* 外圆星轨 */
    ctx.lineWidth = Math.max(1.2, r * 0.022);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    /* 6 瓣交错轨道椭圆 */
    ctx.lineWidth = Math.max(1.4, r * 0.028);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.86, r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* 中心六角星芒 */
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.42 : r * 0.14;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* 圆角矩形路径辅助 */
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  MG.util = {
    clamp, lerp, inv, smoothstep, ease, rnd, mulberry32,
    drawAstraMark, roundRectPath,
    seg: (t, a, b) => clamp((t - a) / (b - a), 0, 1),
    canvas(root, w, h, cls) {
      const cv = document.createElement('canvas');
      cv.width = w || W; cv.height = h || H;
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
      if (cls) cv.className = cls;
      root.appendChild(cv);
      return cv;
    },
    svg(root, w, h) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', `0 0 ${w || W} ${h || H}`);
      el.setAttribute('preserveAspectRatio', 'none');
      el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
      root.appendChild(el);
      return el;
    },
    div(root, css, html) {
      const d = document.createElement('div');
      if (css) d.style.cssText = css;
      if (html) d.innerHTML = html;
      root.appendChild(d);
      return d;
    },
    wobble(ctx, x1, y1, x2, y2, amp, seg, seed) {
      const r = mulberry32(seed);
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const n = Math.max(2, Math.round(len / (seg || 20)));
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = i / n;
        const jx = (r() - .5) * amp, jy = (r() - .5) * amp;
        const x = x1 + dx * p + jx, y = y1 + dy * p + jy;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  };

  /* ---------------- 引擎状态 ---------------- */
  const state = { i: 0, t: 0, playing: false, started: false, dur: 8, deterministic: false };
  MG.state = state;

  let scene = null, host = null, stage = null, hudEl = null, flashEl = null;
  let els = {}, lastTs = 0, ticks = [], ticksBuilt = false;

  const q = s => document.querySelector(s);

  function applyScale() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform =
      `translate(${(window.innerWidth - W * s) / 2}px, ${(window.innerHeight - H * s) / 2}px) scale(${s})`;
  }

  function buildHUD() {
    els = {
      no: q('#hud-no'), total: q('#hud-total'), sc: q('#hud-sc'),
      cn: q('#hud-cn'), en: q('#hud-en'),
      desc: q('#hud-desc'), tags: q('#hud-tags'), work: q('#hud-work'),
      frame: q('#hud-frame'), cur: q('#hud-cur'), dur: q('#hud-dur'),
      fill: q('#hud-fill'), prog: q('#hud-progress')
    };

    if (els.total) els.total.textContent = '/ ' + String(MG.scenes.length).padStart(2, '0');

    if (!ticksBuilt) {
      for (let i = 1; i < MG.scenes.length; i++) {
        const tk = document.createElement('div');
        tk.className = 'tick';
        tk.style.left = (i / MG.scenes.length * 100) + '%';
        ticks.push(tk);
      }
      ticksBuilt = true;
    }
  }

  function fmt(t) {
    const s = Math.max(0, Math.floor(t));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  let metaToken = 0;
  function applyMetaNow(s) {
    els.no.textContent = s.no || String(state.i + 1).padStart(2, '0');
    els.sc.textContent = s.scene || 'ACT 0' + (state.i + 1);
    els.cn.textContent = s.cn || '';
    els.en.textContent = s.en || '';
    els.desc.innerHTML = (s.desc || []).join('<br>');
    els.tags.innerHTML = (s.tags || []).map(t => `<span>${t}</span>`).join('');
    els.work.textContent = s.work || '';
    els.dur.textContent = fmt(s.duration || 8);
    if (s.accent) stage.style.setProperty('--accent', s.accent);
    hudEl.classList.remove('swap');
  }

  function setMeta(s, immediate) {
    const token = ++metaToken;
    if (immediate) {
      applyMetaNow(s);
      return;
    }
    hudEl.classList.add('swap');
    setTimeout(() => {
      if (token !== metaToken) return;
      applyMetaNow(s);
    }, 80);
  }

  function paintHUD(t) {
    els.cur.textContent = fmt(t);
    els.frame.textContent = 'F. ' + String(Math.floor(t * FPS)).padStart(3, '0');
    /* 全片连续进度 */
    const totalDur = getTotalDuration();
    let elapsed = t;
    for (let k = 0; k < state.i; k++) elapsed += (MG.scenes[k].duration || 8);
    els.fill.style.transform = `scaleX(${clamp(elapsed / totalDur, 0, 1)})`;

    /* 切幕闪白（确定性时间函数：每幕开场 0..0.18s 柔和光闪） */
    if (flashEl) {
      const fAlpha = (state.i > 0 && t < 0.18) ? Math.pow(1 - t / 0.18, 2) * 0.42 : 0;
      flashEl.style.opacity = fAlpha.toFixed(3);
    }
  }

  function getTotalDuration() {
    return MG.scenes.reduce((acc, s) => acc + (s.duration || 8), 0) || 48;
  }
  MG.getTotalDuration = getTotalDuration;

  /* ---------------- 场景切换 ---------------- */
  function goto(i, immediate) {
    if (!MG.scenes.length) return;
    i = ((i % MG.scenes.length) + MG.scenes.length) % MG.scenes.length;

    if (scene && scene.destroy) { try { scene.destroy(); } catch (e) { } }
    host.innerHTML = '';

    state.i = i; state.t = 0;
    const s = MG.scenes[i];
    state.dur = s.duration || 8;

    stage.classList.toggle('ink-light', s.ink === 'light');
    stage.classList.toggle('ink-dark', s.ink !== 'light');
    stage.style.background = s.bg || '#05070e';

    try { scene = s.mount(host) || {}; } catch (e) { console.error('mount fail', s.cn, e); scene = {}; }
    try { if (scene.draw) scene.draw(0, 0); } catch (e) { console.error('draw fail', s.cn, e); }

    setMeta(s, !!immediate);
    if (MG.audio) MG.audio.setScene(s);

    document.querySelectorAll('.ov-card').forEach((c, k) => c.classList.toggle('on', k === i));
  }
  MG.goto = goto;

  /* 供视频离线导出和自动化自检调用：同步精确渲染任意一帧 */
  MG.seek = function (sceneIdx, localT) {
    state.playing = false;
    state.deterministic = true;
    const idx = clamp(sceneIdx, 0, MG.scenes.length - 1);
    if (state.i !== idx || !scene) {
      goto(idx, true);
    }
    const t = clamp(localT, 0, state.dur);
    state.t = t;
    if (scene && scene.draw) scene.draw(t, 1 / FPS);
    paintHUD(t);
  };

  MG.seekGlobal = function (globalT) {
    const total = getTotalDuration();
    const gt = clamp(globalT, 0, total - 0.0001);
    let acc = 0;
    for (let i = 0; i < MG.scenes.length; i++) {
      const d = MG.scenes[i].duration || 8;
      if (gt < acc + d || i === MG.scenes.length - 1) {
        MG.seek(i, gt - acc);
        return { i, t: gt - acc };
      }
      acc += d;
    }
  };

  /* ---------------- 主循环 ---------------- */
  function loop(ts) {
    const dt = lastTs ? Math.min(.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;

    if (!state.deterministic) {
      if (state.playing) {
        state.t += dt;
        if (state.t >= state.dur) {
          goto(state.i + 1, false);
        }
      }
      const t = Math.min(state.t, state.dur);
      if (scene && scene.draw) { try { scene.draw(t, dt); } catch (e) { } }
      paintHUD(t);
      if (MG.audio && state.playing) MG.audio.tick(t, dt);
    }

    requestAnimationFrame(loop);
  }

  /* ---------------- 交互 ---------------- */
  function togglePlay() {
    state.deterministic = false;
    state.playing = !state.playing;
    document.body.classList.toggle('paused', !state.playing);
  }
  MG.togglePlay = togglePlay;

  function buildOverview() {
    const ov = q('#overview');
    const n = String(MG.scenes.length).padStart(2, '0');
    ov.innerHTML = `
      <div class="ov-head">
        <h2>GPT-6.3 Astra · 六幕宣传短片总览</h2>
        <span>按 O 关闭 · 点击任意章节跳转</span>
      </div>
      <div class="ov-grid"></div>`;
    const grid = ov.querySelector('.ov-grid');
    MG.scenes.forEach((s, i) => {
      const c = document.createElement('div');
      c.className = 'ov-card' + (i === state.i ? ' on' : '');
      c.innerHTML = `
        <div class="no">${s.no} / ${n} · ${s.scene || ''}</div>
        <div class="mid">
          <div class="cn">${s.cn}</div>
          <div class="en">${s.en}</div>
          <div class="ds">${(s.desc || []).join(' ')}</div>
        </div>
        <div class="wk">${s.work || ''}</div>`;
      c.style.background = `linear-gradient(155deg, ${s.accent || '#7ce8ff'}2e 0%, rgba(15,19,31,0) 64%), #0f131f`;
      c.onclick = () => { state.deterministic = false; goto(i, false); ov.classList.remove('on'); };
      grid.appendChild(c);
    });
  }

  function bindKeys() {
    window.addEventListener('keydown', e => {
      if (e.code === 'ArrowRight') { state.deterministic = false; goto(state.i + 1, false); e.preventDefault(); }
      else if (e.code === 'ArrowLeft') { state.deterministic = false; goto(state.i - 1, false); e.preventDefault(); }
      else if (e.code === 'Space') { togglePlay(); e.preventDefault(); }
      else if (e.code === 'KeyO') { q('#overview').classList.toggle('on'); }
      else if (e.code === 'KeyM') { if (MG.audio) MG.audio.toggleMute(); }
      else if (e.code === 'KeyF') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else document.exitFullscreen();
      }
    });

    q('#stage').addEventListener('click', e => {
      if (e.target.closest('#boot') || e.target.closest('#overview')) return;
      state.deterministic = false;
      goto(e.clientX > window.innerWidth / 2 ? state.i + 1 : state.i - 1, false);
    });

    let idle;
    window.addEventListener('mousemove', () => {
      document.body.classList.remove('idle');
      clearTimeout(idle);
      idle = setTimeout(() => document.body.classList.add('idle'), 2600);
    });
  }

  function start() {
    const boot = q('#boot');
    boot.classList.add('gone');
    document.body.classList.remove('booting');
    state.started = true;
    state.playing = true;
    state.deterministic = false;
    if (MG.audio) { try { MG.audio.init(); } catch (e) { console.warn('audio off', e); } }
  }

  function boot() {
    stage = q('#stage');
    host = q('#scene-host');
    hudEl = q('#hud');
    flashEl = q('#flash');
    document.body.classList.add('booting', 'idle');

    applyScale();
    window.addEventListener('resize', applyScale);

    buildHUD();
    const prog = q('#hud-progress');
    ticks.forEach(tk => prog.appendChild(tk));

    buildOverview();
    bindKeys();

    if (!MG.scenes.length) { console.warn('no scenes'); return; }

    const P = new URLSearchParams(location.search);
    const startIdx = Math.max(0, (parseInt(P.get('s'), 10) || 1) - 1);
    const freeze = P.has('t') ? parseFloat(P.get('t')) : null;

    goto(startIdx, true);
    if (P.get('raw')) {
      const b = q('#boot'); b.classList.add('gone'); b.style.display = 'none';
      document.body.classList.remove('booting');
      state.playing = true;
    }
    if (freeze !== null && !isNaN(freeze)) {
      MG.seek(startIdx, freeze);
    }
    if (P.get('hud') === '0') { q('#hud').style.display = 'none'; q('#tips').style.display = 'none'; }

    requestAnimationFrame(loop);

    q('#boot-play').onclick = start;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }

})(window);
