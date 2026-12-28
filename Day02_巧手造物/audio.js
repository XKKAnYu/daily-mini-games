/**
 * 《巧手造物》V2 写实化学工坊程序化 WebAudio 音效引擎（零外部音频文件）
 * 涵盖：倒液水声、粉末舀取、酸碱嘶嘶气泡、木塞“砰”弹飞、酒精灯火声、烟花绽放、警告提示、五声成器琶音
 */
(function (root) {
  'use strict';
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function makeNoise(c, dur) {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    return src;
  }

  function playPour() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(420 + i * 110, st);
      osc.frequency.exponentialRampToValueAtTime(760 + i * 130, st + 0.07);
      g.gain.setValueAtTime(0.08, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
      osc.connect(g); g.connect(c.destination);
      osc.start(st); osc.stop(st + 0.085);
    }
  }

  function playScoop() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const n = makeNoise(c, 0.09);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 2.0;
    const g = c.createGain();
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    n.connect(f); f.connect(g); g.connect(c.destination);
    n.start(t);
  }

  function playFizz() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const n = makeNoise(c, 0.55);
    const f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 2800;
    const g = c.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    n.connect(f); f.connect(g); g.connect(c.destination);
    n.start(t);
  }

  function playPop() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.055);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.1);
    playFizz();
  }

  function playFlame() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const n = makeNoise(c, 0.25);
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 600;
    const g = c.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    n.connect(f); f.connect(g); g.connect(c.destination);
    n.start(t);
  }

  function playFirework() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    // Whistle rise
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(1450, t + 0.42);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.45);
    // Burst boom + crackle
    const n = makeNoise(c, 0.65);
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t + 0.42);
    f.frequency.exponentialRampToValueAtTime(160, t + 1.0);
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.001, t);
    g2.gain.setValueAtTime(0.22, t + 0.42);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    n.connect(f); f.connect(g2); g2.connect(c.destination);
    n.start(t + 0.42);
  }

  function playAlarm() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    [0, 0.16].forEach(function (off) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t + off);
      g.gain.setValueAtTime(0.08, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.12);
      osc.connect(g); g.connect(c.destination);
      osc.start(t + off); osc.stop(t + off + 0.13);
    });
  }

  function playBump() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.11);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.13);
  }

  function playWin() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach(function (f, i) {
      const st = t + i * 0.085;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.72);
      osc.connect(g); g.connect(c.destination);
      osc.start(st); osc.stop(st + 0.74);
    });
  }

  function playEvent(ev) {
    if (ev === 'pour' || ev === 'stir') playPour();
    else if (ev === 'scoop' || ev === 'slide') playScoop();
    else if (ev === 'fizz' || ev === 'sizzle' || ev === 'overflow') playFizz();
    else if (ev === 'pop') playPop();
    else if (ev === 'flame' || ev === 'flame_color') playFlame();
    else if (ev === 'firework') playFirework();
    else if (ev === 'alarm') playAlarm();
    else if (ev === 'bump' || ev === 'stir_fail') playBump();
    else if (ev === 'win') playWin();
  }

  root.WorkshopAudio = {
    playEvent: playEvent,
    playWin: playWin,
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})(window);
