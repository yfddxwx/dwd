/* =========================================================
   audio.js —— GPT-6.3 Astra 宣传短片实时程序化配乐
   全 WebAudio 实时合成，6 幕统一星辰调式，零外部素材
   ========================================================= */
(function (global) {
  'use strict';

  const A = {
    ctx: null, master: null, muted: false, cfg: null, lastStep: -1, ready: false
  };

  function init() {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    A.ctx = new C();
    A.master = A.ctx.createGain();
    A.master.gain.value = 0.0001;
    A.master.connect(A.ctx.destination);
    A.master.gain.exponentialRampToValueAtTime(0.32, A.ctx.currentTime + 0.8);

    const rev = A.ctx.createConvolver();
    rev.buffer = impulse(1.8, 2.4);
    const wet = A.ctx.createGain(); wet.gain.value = 0.24;
    A.ctx._rev = rev; A.ctx._wet = wet;
    rev.connect(wet); wet.connect(A.master);
    A.ready = true;
  }

  function impulse(dur, decay) {
    const ctx = A.ctx, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function tone(freq, t0, dur, type, gain, attachRev) {
    const ctx = A.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || .16, t0 + .012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(A.master);
    if (attachRev && ctx._rev) {
      const s = ctx.createGain(); s.gain.value = attachRev;
      g.connect(s); s.connect(ctx._rev);
    }
    o.start(t0); o.stop(t0 + dur + .03);
  }

  function glide(f1, f2, t0, dur, type, gain) {
    const ctx = A.ctx;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f1, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t0 + dur);
    g.gain.setValueAtTime(gain || .28, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(A.master);
    o.start(t0); o.stop(t0 + dur + .03);
  }

  function noise(t0, dur, gain, hp) {
    const ctx = A.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain || .10;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 5000;
    src.connect(f); f.connect(g); g.connect(A.master);
    src.start(t0);
  }

  function marimba(freq, t0, gain) {
    tone(freq, t0, .32, 'sine', gain || .17, .25);
    tone(freq * 2, t0, .14, 'sine', (gain || .17) * .38);
    tone(freq * 4.01, t0, .05, 'sine', (gain || .17) * .12);
  }

  function kick(t0, gain) {
    glide(128, 42, t0, .22, 'sine', gain || .45);
  }

  const SCALE = [0, 2, 3, 5, 7, 10, 12, 14, 15, 19, 22, 24];
  const rootHz = n => 440 * Math.pow(2, (n - 69) / 12);

  function setScene(s) {
    A.cfg = s.audio || { bpm: 96, root: 57, kind: 'aurora' };
    A.lastStep = -1;
    if (A.ready && !A.muted) {
      /* 切幕轻脉冲 */
      const t0 = A.ctx.currentTime + .01;
      glide(160, 48, t0, .28, 'sine', .24);
      noise(t0, .14, .035, 3200);
    }
  }

  function tick(t) {
    if (!A.ready || !A.cfg) return;
    const bpm = A.cfg.bpm || 96;
    const step = Math.floor(t * bpm * 2 / 60); // 8 分音符网格
    if (step === A.lastStep) return;
    A.lastStep = step;
    if (A.muted) return;

    const t0 = A.ctx.currentTime + .01;
    const kind = A.cfg.kind;
    const r = A.cfg.root || 57;
    const deg = SCALE[step % SCALE.length];
    const f = rootHz(r + deg);
    const beat = step % 2 === 0;
    const bar = step % 8 === 0;

    switch (kind) {
      case 'aurora':
        if (bar) {
          tone(rootHz(r - 12), t0, 2.8, 'sine', .16, .8);
          tone(rootHz(r), t0 + .04, 2.6, 'triangle', .07, .9);
          tone(rootHz(r + 7), t0 + .08, 2.6, 'sine', .07, .9);
          tone(rootHz(r + 15), t0 + .12, 2.4, 'sine', .05, .95);
        }
        if (step % 2 === 1) tone(f * 2, t0, .45, 'sine', .045, .85);
        break;

      case 'hud':
        if (step % 4 === 0) kick(t0, .36);
        if (step % 4 === 2) noise(t0, .05, .04, 6200);
        if (step % 2 === 0) tone(rootHz(r + (step % 8 === 0 ? 12 : deg)), t0, .10, 'triangle', .075, .25);
        if (step % 8 === 6) tone(rootHz(r + 24), t0, .07, 'square', .035, .3);
        break;

      case 'line':
        if (beat) {
          tone(f, t0, 1.35, 'sine', .10, .75);
          tone(f * 2, t0 + .02, .45, 'triangle', .03, .6);
        }
        if (bar) tone(rootHz(r - 12), t0, 2.4, 'sine', .11, .7);
        break;

      case 'marimba':
        marimba(rootHz(r + SCALE[(step * 3) % SCALE.length]), t0, step % 2 === 0 ? .15 : .08);
        if (step % 4 === 0) kick(t0, .28);
        if (bar) tone(rootHz(r - 12), t0, 1.4, 'sine', .11, .4);
        break;

      case 'bauhaus':
        if (beat) {
          kick(t0, .42);
          tone(rootHz(r - 12 + (step % 8 === 0 ? 0 : 7)), t0, .22, 'sawtooth', .065, .2);
        } else {
          noise(t0, .045, .055, 5800);
          tone(f * 2, t0, .09, 'square', .045, .18);
        }
        break;

      case 'liquid':
        if (step % 4 === 0) {
          glide(680, 190, t0, .14, 'sine', .14);
          tone(rootHz(r - 12), t0, 2.2, 'sine', .14, .8);
        }
        if (bar) {
          tone(rootHz(r + 7), t0 + .05, 3.0, 'sine', .07, .95);
          tone(rootHz(r + 12), t0 + .10, 3.0, 'sine', .065, .95);
          tone(rootHz(r + 19), t0 + .15, 2.8, 'triangle', .045, .95);
        }
        if (step % 2 === 1) tone(f * 2, t0, .55, 'sine', .04, .85);
        break;
    }
  }

  function toggleMute() {
    A.muted = !A.muted;
    if (A.master) A.master.gain.value = A.muted ? 0.0001 : 0.32;
    return A.muted;
  }

  global.MG = global.MG || {};
  global.MG.audio = {
    init, setScene, tick, toggleMute,
    get ready() { return A.ready; },
    get ctx() { return A.ctx; },
    get muted() { return A.muted; }
  };

})(window);
