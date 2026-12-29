/**
 * 《断键重连：万物分子局》— 零外链纯 WebAudio 陶瓷敲击 / 活化火花 / 成键磁吸 / 通关和弦音效
 */
(function (root) {
  'use strict';

  let actx = null;
  let muted = false;

  function ctx() {
    if (muted) return null;
    if (!actx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }

  function playTone(freq, dur, type, gainVal, slideTo) {
    const c = ctx(); if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal || 0.14, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination);
    o.start(now); o.stop(now + dur + 0.02);
  }

  function playSlice() {
    playTone(920, 0.11, 'triangle', 0.16, 360);
    playTone(1480, 0.07, 'sine', 0.09, 620);
  }

  function playBounce() {
    // 铁锁链三键弹飞清脆金属声
    playTone(1120, 0.08, 'square', 0.08, 960);
    setTimeout(function () { playTone(820, 0.12, 'triangle', 0.10, 520); }, 45);
  }

  function playSnap(order) {
    const base = order === 3 ? 660 : (order === 2 ? 540 : 440);
    playTone(base, 0.10, 'triangle', 0.16, base * 1.38);
    setTimeout(function () { playTone(base * 1.5, 0.14, 'sine', 0.12, base * 1.52); }, 35);
  }

  function playPick() {
    playTone(520, 0.055, 'sine', 0.08, 610);
  }

  function playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      setTimeout(function () { playTone(f, 0.34, 'triangle', 0.15, f * 1.005); }, i * 85);
    });
  }

  root.BondAudio = {
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; },
    playSlice: playSlice,
    playBounce: playBounce,
    playSnap: playSnap,
    playPick: playPick,
    playWin: playWin
  };
})(typeof window !== 'undefined' ? window : global);
