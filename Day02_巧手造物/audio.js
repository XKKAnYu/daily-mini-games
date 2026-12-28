/**
 * 《巷口焕新铺》— 解压 ASMR 擦拭 / 滋啦冒泡 / 磁铁啪嗒 / 收银爆金币 / 八音盒音效合成器（零外部音频文件）
 */
(function (root) {
  'use strict';

  let actx = null;
  let muted = false;
  let lastScrubTs = 0;

  function ensure() {
    if (muted) return null;
    if (!actx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(function () {});
    return actx;
  }

  function playNoise(dur, freq, q, gainVal, type) {
    const c = ensure(); if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
    const src = c.createBufferSource(); src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = type || 'bandpass'; filt.frequency.value = freq || 2400; filt.Q.value = q || 1.4;
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filt); filt.connect(g); g.connect(c.destination);
    src.start();
  }

  function playTone(freq, dur, type, gainVal, slideTo) {
    const c = ensure(); if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gainVal || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(); osc.stop(c.currentTime + dur);
  }

  function playEvent(ev) {
    const now = performance.now();
    if (ev === 'fizz_scrub' || ev === 'soap_scrub' || ev === 'oil_gloss') {
      if (now - lastScrubTs < 75) return;
      lastScrubTs = now;
      if (ev === 'fizz_scrub') {
        playNoise(0.11, 4200, 1.8, 0.075, 'highpass');
        playTone(1150 + Math.random() * 650, 0.05, 'sine', 0.025);
      } else if (ev === 'soap_scrub') {
        playNoise(0.10, 1600, 1.1, 0.065, 'bandpass');
      } else {
        playNoise(0.12, 900, 0.9, 0.05, 'lowpass');
      }
      return;
    }
    if (ev === 'pick') { playTone(520, 0.07, 'triangle', 0.09, 680); }
    else if (ev === 'squeak') { playTone(780, 0.11, 'sine', 0.07, 1120); }
    else if (ev === 'scratch') { playNoise(0.18, 3600, 3.5, 0.14, 'bandpass'); playTone(1600, 0.12, 'sawtooth', 0.05, 920); }
    else if (ev === 'corrode') { playNoise(0.45, 2900, 1.2, 0.15, 'highpass'); playTone(180, 0.35, 'sawtooth', 0.10, 95); }
    else if (ev === 'myth_foam') { playNoise(0.65, 2200, 0.8, 0.14, 'bandpass'); playTone(320, 0.25, 'triangle', 0.08, 190); }
    else if (ev === 'splash') { playNoise(0.28, 950, 0.9, 0.11, 'bandpass'); }
    else if (ev === 'galvanic_bath') {
      playNoise(0.8, 4800, 1.4, 0.09, 'highpass');
      [660, 880, 1100, 1320].forEach(function (f, i) { setTimeout(function () { playTone(f, 0.24, 'sine', 0.09); }, i * 110); });
    }
    else if (ev === 'magnet_clank') { playTone(210, 0.10, 'square', 0.18, 95); playTone(880, 0.08, 'triangle', 0.12, 420); }
    else if (ev === 'slam') { playTone(120, 0.18, 'sawtooth', 0.22, 48); playNoise(0.15, 420, 0.7, 0.20, 'lowpass'); }
    else if (ev === 'bump') { playTone(190, 0.12, 'triangle', 0.12, 120); }
    else if (ev === 'alarm') { playTone(320, 0.18, 'sawtooth', 0.12, 220); setTimeout(function () { playTone(220, 0.24, 'sawtooth', 0.12, 160); }, 180); }
    else if (ev === 'cash') {
      playTone(1046, 0.12, 'sine', 0.14);
      setTimeout(function () { playTone(1568, 0.26, 'sine', 0.16); }, 95);
    }
    else if (ev === 'music_chime' || ev === 'win') {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach(function (f, i) { setTimeout(function () { playTone(f, 0.28, 'sine', 0.11); }, i * 90); });
    }
  }

  root.RestoreAudio = {
    playEvent: playEvent,
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; }
  };
})(window);
