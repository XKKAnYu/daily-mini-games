/**
 * 《虹桥无钉》纯 Web Audio 宋代木作与物理音效合成器（零外部音频文件）
 * - 木榫扣合脆响 / 麻绳拉紧拨弦 / 拆木轻响 / 西瓜车轮吱呀滚动 / 木梁受压吱嘎 / 断裂落水溅花 / 宋韵五声编钟贺捷
 */
(function (root) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function playWoodClack(pitch) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    const f = pitch || 320;
    osc.frequency.setValueAtTime(f * 1.45, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.065);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.09);
  }

  function playRopeTwang() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(265, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(175, t + 0.22);
    g.gain.setValueAtTime(0.20, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.25);
  }

  function playRemove() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.07);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.09);
  }

  function playError() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.linearRampToValueAtTime(115, t + 0.14);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.17);
  }

  function playSnapAndSplash() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    // 1. Crisp timber fracture crack (filtered short noise burst)
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.22), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.032));
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 920; bp.Q.value = 1.4;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.42, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    noise.connect(bp); bp.connect(ng); ng.connect(c.destination);
    noise.start(t);

    // 2. Water splash 0.22s later
    const buf2 = c.createBuffer(1, Math.floor(c.sampleRate * 0.45), c.sampleRate);
    const d2 = buf2.getChannelData(0);
    for (let i = 0; i < d2.length; i++) {
      d2[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.12));
    }
    const n2 = c.createBufferSource();
    n2.buffer = buf2;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(1400, t + 0.2);
    lp.frequency.exponentialRampToValueAtTime(320, t + 0.6);
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.28, t + 0.2);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    n2.connect(lp); lp.connect(g2); g2.connect(c.destination);
    n2.start(t + 0.2);
  }

  function playWinChime() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    // 宋韵宫商角徵羽五声贺捷
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach(function (freq, idx) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.085;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.55);
      osc.connect(g); g.connect(c.destination);
      osc.start(st); osc.stop(st + 0.58);
    });
  }

  function playCartTick() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 45, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.035);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.045);
  }

  root.HongqiaoAudio = {
    playPlace: function (matId) {
      if (matId === 'rope') playRopeTwang();
      else if (matId === 'deck') playWoodClack(380);
      else playWoodClack(260);
    },
    playRemove: playRemove,
    playError: playError,
    playSnapAndSplash: playSnapAndSplash,
    playWinChime: playWinChime,
    playCartTick: playCartTick,
    playClick: function () { playWoodClack(460); },
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; }
  };
})(window);
