/* ═══════════════════════════════════════════════════════════
   REPO CITY · 零音频文件 Web Audio 精密机械微音合成器
   延续 SHOGAN LAB 工业仪器听觉质感，默认静音。
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'repocity_sound_v1';
  var ctx = null;
  var enabled = false;
  var lastTickAt = 0;

  try {
    enabled = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    enabled = false;
  }

  function ensureAudio() {
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) { return null; }
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function noiseBurst(audio, dur, freq, q, peak) {
    var len = Math.max(1, Math.floor(audio.sampleRate * dur));
    var buf = audio.createBuffer(1, len, audio.sampleRate);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    var src = audio.createBufferSource();
    src.buffer = buf;

    var flt = audio.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, audio.currentTime);
    flt.Q.setValueAtTime(q, audio.currentTime);

    var gain = audio.createGain();
    gain.gain.setValueAtTime(peak, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0006, audio.currentTime + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(audio.destination);
    src.start();
  }

  function tone(audio, f1, f2, dur, peak, type, delay) {
    var now = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f1, now);
    if (f2 && f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(f2, now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  var api = {
    isEnabled: function () { return enabled; },
    setEnabled: function (val) {
      enabled = Boolean(val);
      try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (_) {}
      var audio = ensureAudio();
      if (audio) {
        if (enabled) {
          tone(audio, 440, 660, 0.08, 0.04, 'triangle', 0);
          tone(audio, 660, 880, 0.1, 0.036, 'sine', 0.05);
        } else {
          tone(audio, 480, 300, 0.08, 0.03, 'triangle', 0);
        }
      }
      return enabled;
    },
    toggle: function () { return api.setEnabled(!enabled); },
    click: function () {
      if (!enabled) { return; }
      var a = ensureAudio();
      if (!a) { return; }
      noiseBurst(a, 0.024, 2400, 1.9, 0.085);
      tone(a, 200, 96, 0.032, 0.036, 'triangle', 0);
    },
    tick: function () {
      if (!enabled) { return; }
      var now = Date.now();
      if (now - lastTickAt < 45) { return; }
      lastTickAt = now;
      var a = ensureAudio();
      if (!a) { return; }
      noiseBurst(a, 0.012, 3600, 3.2, 0.045);
      tone(a, 980, 660, 0.016, 0.014, 'sine', 0);
    },
    rotate: function () {
      if (!enabled) { return; }
      var a = ensureAudio();
      if (!a) { return; }
      noiseBurst(a, 0.03, 1600, 1.4, 0.06);
      tone(a, 280, 420, 0.075, 0.032, 'triangle', 0);
    },
    select: function () {
      if (!enabled) { return; }
      var a = ensureAudio();
      if (!a) { return; }
      tone(a, 523.25, 659.25, 0.08, 0.038, 'sine', 0);
      noiseBurst(a, 0.014, 2900, 2.4, 0.032);
    },
    build: function () {
      if (!enabled) { return; }
      var a = ensureAudio();
      if (!a) { return; }
      tone(a, 329.63, 329.63, 0.14, 0.03, 'triangle', 0);
      tone(a, 440.0, 440.0, 0.16, 0.032, 'sine', 0.06);
      tone(a, 659.25, 659.25, 0.22, 0.034, 'sine', 0.13);
    }
  };

  global.RepoCitySound = api;
})(window);
