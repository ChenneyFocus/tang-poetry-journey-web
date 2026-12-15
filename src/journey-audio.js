// Original score + per-poem local voices. Nothing loads before a user gesture.
(() => {
  'use strict';
  // Voice starts in seconds, measured from the MP3s by scripts/voices.py.
  const timings = {
    2: [4.43, 6.34, 9.1, 11.11],
    39: [6.0, 8.71, 11.82, 14.29],
    40: [4.46, 7.13, 10.29, 12.77],
    49: [4.81, 7.6, 10.73, 13.3],
    59: [4.01, 6.6, 9.74, 12.32],
    69: [5.75, 8.26, 11.43, 13.96],
    101: [4.54, 6.29, 9.06, 11.21, 13.85, 15.88, 18.5, 20.49],
    109: [4.19, 6.18, 8.78, 10.7, 13.37, 15.35, 17.88, 19.97],
    114: [4.31, 6.33, 8.86, 10.77, 13.49, 15.35, 18.02, 20.0],
    117: [3.64, 5.63, 8.24, 10.24, 12.89, 14.93, 17.48, 19.59],
    189: [5.5, 8.05, 11.09, 13.76, 16.99, 19.47, 22.86, 25.66],
    190: [3.6, 6.29, 9.56, 12.13, 15.26, 17.77, 20.89, 23.61],
    192: [3.64, 6.39, 9.61, 12.16, 15.27, 18.0, 21.16, 23.84],
    203: [4.23, 7.03, 10.29, 12.74, 15.92, 18.61, 21.76, 24.13],
    227: [3.56, 5.45, 8.07, 10.15, 12.7, 14.72, 17.26, 19.18],
    255: [6.27, 9.69, 13.74, 16.38, 19.56, 22.06, 25.13, 27.68, 30.87, 33.45, 36.74, 39.25],
    256: [5.51, 7.3, 10.11, 12.12, 14.74, 17.3, 20.47, 23.03, 25.74, 28.94, 31.73, 34.91, 37.43, 40.57, 43.09, 46.19, 48.83, 51.82, 54.41, 57.53, 59.58, 62.2, 64.87, 68.25, 70.9, 74.39, 76.83, 80.01, 82.75],
    258: [4.81, 7.45, 10.67, 13.16, 16.33, 19.06],
    263: [4.32, 6.94, 10.1, 12.78, 15.94, 18.61, 21.85, 24.45, 27.57, 30.05, 33.29, 35.6, 38.63, 41.36, 44.54, 47.0, 50.33, 52.89],
    277: [5.86, 8.62, 11.59, 14.23],
    287: [3.98, 6.67, 9.75, 12.35],
    293: [4.01, 7.41, 10.46, 13.9, 17.04, 19.73, 22.67, 25.21, 28.59, 31.14, 34.42, 35.87, 37.28, 38.78, 40.79, 42.58, 45.87, 48.32, 51.52, 54.04, 57.29, 59.86, 62.99, 65.56, 68.7, 69.99, 71.45, 74.18],
  };
  const phrases = {
    select: [74, 81],
    start: [50, 57, 62, 66, 69],
    success: [69, 74, 78, 81],
    wrong: [64, 59],
    stamp: [38, 50, 62, 69, 74]
  };
  let enabled = false, hidden = document.hidden, music, context, active;
  function track(name) {
    try {
      const sound = new Audio('assets/sounds/' + name + '.mp3');
      sound.setAttribute('playsinline', '');
      return sound;
    } catch (_) { return null; }
  }

  function playMusic() {
    if (!enabled || hidden || !music) return;
    // The score itself is mixed 8 LU below the voice for fixed-volume WebViews.
    music.volume = active ? .17 : .64;
    if (music.paused) {
      const ready = music.play();
      if (ready) ready.catch(() => {}); // retry on a subsequent gesture
    }
  }

  function enable(value) {
    enabled = !!value;
    if (!enabled) {
      if (music) music.pause();
      if (context) {
        context.close().catch(() => {});
        context = null;
      }
      stopRead();
      return false;
    }
    if (!music) {
      music = track('river-song');
      if (music) music.loop = true;
    }
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (Engine && !context) {
      try { context = new Engine(); } catch (_) { /* media-only WebView */ }
    }
    enabled = !!(context || music);
    playMusic();
    if (context && context.state !== 'running') context.resume().catch(() => {});
    return enabled;
  }

  function cue(name) {
    if (!enabled || hidden || !Object.hasOwnProperty.call(phrases, name)) return;
    playMusic();
    if (!context) return;
    if (context.state !== 'running') context.resume().catch(() => {});
    const now = context.currentTime;
    const step = {select: .045, success: .108, wrong: .145, stamp: .058, start: .088}[name];
    phrases[name].forEach((note, i) => {
      const at = now + i * step, hz = 440 * 2 ** ((note - 69) / 12);
      const tail = name === 'select' ? .34 : name === 'wrong' ? .52 : 1.26;
      const amp = name === 'stamp' && i === 0 ? .18 : .058;
      // A rounded pluck with an octave that dies away faster than the root.
      for (const harmonic of [1, 2]) {
        const tone = context.createOscillator(), env = context.createGain();
        const decay = tail / harmonic;
        tone.frequency.setValueAtTime(hz * harmonic * 1.016, at);
        tone.frequency.exponentialRampToValueAtTime(hz * harmonic, at + .037);
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(amp / harmonic ** 2, at + .007);
        env.gain.exponentialRampToValueAtTime(.0001, at + decay);
        tone.connect(env);
        env.connect(context.destination);
        tone.start(at);
        tone.stop(at + decay + .005);
      }
    });
  }

  // Keep a single owner for all callbacks. A late play() rejection, a failed
  // load or cancel() from a previous poem must never interrupt the next one.
  function release(job) {
    if (job.player) {
      const node = job.player;
      node.onerror = node.onended = node.ontimeupdate = null;
      node.pause();
      node.removeAttribute('src');
      node.load();
      job.player = null;
    }
    if (job.utterance) {
      job.utterance.onerror = job.utterance.onend = null;
      window.speechSynthesis.cancel();
      job.utterance = null;
    }
  }
  function finish(job, ok) {
    if (!job || job !== active) return;
    active = null;
    release(job);
    playMusic();
    if (ok !== undefined && typeof job.onEnd === 'function') job.onEnd(ok);
  }
  function stopRead() { finish(active); }

  function speak(job, text) {
    if (!text || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const mandarin = voices.find(v => /^zh([-_]CN|[-_]Hans|$)/i.test(v.lang) && v.localService);
      if (voices.length && !mandarin) return false;
      const segments = String(text).match(/[^。！？\n]+[。！？]?/g);
      if (!segments || !segments.length) return false;
      let part = 0;
      function next() {
        if (active !== job) return;
        if (part === segments.length) {
          job.utterance = null;
          finish(job, true);
          return;
        }
        const phrase = job.utterance = new SpeechSynthesisUtterance(segments[part++]);
        phrase.lang = 'zh-CN';
        phrase.rate = .84;
        if (mandarin) phrase.voice = mandarin;
        phrase.onend = next;
        phrase.onerror = () => finish(job, false);
        synth.speak(phrase);
      }
      next();
      return true;
    } catch (_) { return false; }
  }

  // The explicit read action is available even with background music off.
  function read(text, onEnd, poemId, onLine) {
    stopRead();
    if (hidden) return false;
    const id = Number(poemId), job = active = {onEnd};
    if (timings[id]) job.player = track(String(id).padStart(3, '0'));
    if (music && enabled) music.volume = .17;
    if (!job.player) {
      if (speak(job, text)) return true;
      stopRead();
      return false;
    }
    function fallback() {
      if (active !== job || !job.player) return;
      release(job);
      if (!speak(job, text)) finish(job, false);
    }
    if (typeof onLine === 'function') {
      let index = -1;
      job.player.ontimeupdate = () => {
        if (job !== active || !job.player) return;
        // Allow for the browser's roughly 250 ms timeupdate interval.
        const seconds = job.player.currentTime + .14;
        const times = timings[id];
        let next = -1;
        while (next + 1 < times.length && times[next + 1] <= seconds) ++next;
        if (next >= 0 && next !== index) onLine(index = next);
      };
    }
    job.player.onended = () => finish(job, true);
    job.player.onerror = fallback;
    try {
      const ready = job.player.play();
      if (ready) ready.catch(fallback);
      return true;
    } catch (_) {
      release(job);
      if (speak(job, text)) return true;
      stopRead();
      return false;
    }
  }

  function hide() {
    hidden = true;
    if (music) music.pause();
    if (context) context.suspend().catch(() => {});
    finish(active, false);
  }
  function show() {
    hidden = document.hidden;
    if (enabled && !hidden) {
      playMusic();
      if (context) context.resume().catch(() => {});
    }
  }
  document.addEventListener('visibilitychange', () => document.hidden ? hide() : show());
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  window.JourneyAudio = {get enabled() { return enabled; }, enable, cue, read, stopRead};
})();
