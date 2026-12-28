/**
 * 《巧手造物》中国五声音阶青瓷与古琴程序化 WebAudio 音效引擎（零外部音频文件）
 */
(function (root) {
  'use strict';
  let ctx = null;
  let muted = false;
  // 宫商角徵羽 五声音阶频率 (C5, D5, E5, G5, A5, C6, D6)
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];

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

  function playSlide() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(118, t + 0.065);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.075);
  }

  function playBump() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.exponentialRampToValueAtTime(64, t + 0.09);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.1);
  }

  // 青瓷碰合：按全盘总键数顺中国五声音阶逐级爬升！
  function playBond(totalBonds) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const freq = PENTA[Math.min(PENTA.length - 1, Math.max(0, (totalBonds || 1) - 1))];
    [1, 2.02].forEach(function (mul, idx) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * mul, t);
      g.gain.setValueAtTime(idx === 0 ? 0.15 : 0.045, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === 0 ? 0.36 : 0.18));
      osc.connect(g); g.connect(c.destination);
      osc.start(t); osc.stop(t + 0.38);
    });
  }

  // 红玉切刃“铮！”清脆金石断音
  function playSlice() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1580, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.16);
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1400;
    flt.Q.value = 4;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(flt); flt.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.18);
  }

  // 窑火升级双/三键：编钟浑厚双音和弦
  function playKiln(order) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const base = order >= 3 ? 659.25 : 440;
    [base, base * 1.5, base * 2].forEach(function (f, i) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.025);
      g.gain.setValueAtTime(0.11 / (i + 1), t + i * 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(g); g.connect(c.destination);
      osc.start(t + i * 0.025); osc.stop(t + 0.54);
    });
  }

  // 铜制转盘旋转咔哒声
  function playRotate() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(510, t + 0.11);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + 0.13);
  }

  // 成器窑变古琴五声琶音
  function playWin() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach(function (f, i) {
      const start = t + i * 0.085;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.13, start);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.72);
      osc.connect(g); g.connect(c.destination);
      osc.start(start); osc.stop(start + 0.74);
    });
  }

  root.CraftAudio = {
    playSlide: playSlide,
    playBump: playBump,
    playBond: playBond,
    playSlice: playSlice,
    playKiln: playKiln,
    playRotate: playRotate,
    playWin: playWin,
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})(window);
