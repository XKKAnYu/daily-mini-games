/**
 * 《妙手奇物局》治愈阳光 & 真实声学 Web Audio 合成音效（零外部音频文件）
 */
(function (root) {
  'use strict';

  let ctx = null;
  let muted = false;
  let resOsc = null;
  let resGain = null;

  function ensure() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol || 0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + (dur || 0.15));
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + (dur || 0.15) + 0.02);
  }

  function playPop(freq) {
    tone(freq || 460, 0.08, 'triangle', 0.14, 0);
  }

  function playSplash(hit) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.16);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(hit ? 900 : 520, now);
    const g = c.createGain();
    g.gain.setValueAtTime(0.22, now);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(now);
    if (hit) {
      tone(587.3, 0.18, 'triangle', 0.15, 0.06);
      tone(880, 0.25, 'triangle', 0.15, 0.14);
    } else {
      tone(330, 0.12, 'sine', 0.12, 0.05);
      tone(262, 0.16, 'sine', 0.12, 0.13);
    }
  }

  function playFocusDing() {
    tone(659.25, 0.12, 'sine', 0.12, 0);
    tone(880, 0.16, 'sine', 0.12, 0.07);
  }

  // 第 7 关：电磁感应微光提示音
  function playCoilSpark(volt) {
    const f = 320 + Math.min(9, Math.abs(volt)) * 55;
    tone(f, 0.09, 'sine', 0.10, 0);
  }

  // 第 8 关：轻敲高脚杯发出清脆真实的固有频率音高
  function playGlassPing(freq) {
    tone(freq || 587.33, 1.05, 'sine', 0.16, 0);
    tone((freq || 587.33) * 2.005, 0.42, 'sine', 0.045, 0);
  }

  // 第 8 关：调频时的柔和连续纯音（静音或切关时自动淡出关闭）
  function setResonanceTone(freq, vol) {
    if (muted || vol <= 0.001) {
      stopResonanceTone();
      return;
    }
    const c = ensure();
    if (!c) return;
    if (!resOsc) {
      resOsc = c.createOscillator();
      resGain = c.createGain();
      resOsc.type = 'sine';
      resGain.gain.setValueAtTime(0.0001, c.currentTime);
      resOsc.connect(resGain);
      resGain.connect(c.destination);
      resOsc.start();
    }
    resOsc.frequency.setTargetAtTime(freq, c.currentTime, 0.025);
    resGain.gain.setTargetAtTime(Math.min(0.11, vol), c.currentTime, 0.04);
  }

  function stopResonanceTone() {
    if (resGain && ctx) {
      try { resGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); } catch (e) {}
    }
    if (resOsc) {
      const o = resOsc;
      resOsc = null;
      resGain = null;
      setTimeout(function () { try { o.stop(); o.disconnect(); } catch (e) {} }, 120);
    }
  }

  // 第 8 关：晶莹清脆的水晶杯碎裂风铃声（明亮悦耳、绝无刺耳惊吓）
  function playGlassShatter() {
    stopResonanceTone();
    [1174.7, 1568.0, 2093.0, 1760.0, 2637.0, 3136.0].forEach(function (f, i) {
      tone(f, 0.28 + i * 0.04, 'sine', 0.11, i * 0.032);
    });
  }

  function playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      tone(f, 0.26, 'triangle', 0.15, i * 0.08);
    });
  }

  root.LightAudio = {
    setMuted: function (v) {
      muted = !!v;
      if (muted) stopResonanceTone();
    },
    isMuted: function () { return muted; },
    playPop: playPop,
    playSplash: playSplash,
    playFocusDing: playFocusDing,
    playCoilSpark: playCoilSpark,
    playGlassPing: playGlassPing,
    setResonanceTone: setResonanceTone,
    stopResonanceTone: stopResonanceTone,
    playGlassShatter: playGlassShatter,
    playWin: playWin
  };
})(typeof self !== 'undefined' ? self : this);
