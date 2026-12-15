// Original score + per-poem local voices. Nothing loads before a user gesture.
(() => {
  'use strict';
  // Reuse the reader's MP3 timings, including the opening title and credit.
  const timings = Object.fromEntries(Object.entries(window.RECITALS||{})
    .filter(([name]) => /^[0-9]{3}$/.test(name)).map(([name,m]) => [+name,m.starts]));
  const phrases = {
    select: [74, 81],
    start: [50, 57, 62, 66, 69],
    success: [69, 74, 78, 81],
    wrong: [64, 59],
    stamp: [38, 50, 62, 69, 74]
  };
  let enabled = false, hidden = document.hidden, music, context, active, scoreGain;
  // The map owns the only backing track. Foreground voices can overlap briefly
  // during navigation, so ending the old one must not drown out the new one.
  const foreground = new Set();
  function mixScore() {
    if (!music) return;
    const level = active || foreground.size ? .17 : .64;
    if (!scoreGain) {
      music.volume = level;
      // Some mobile WebViews lock media.volume. Use a gain node for same-origin
      // HTTP audio there. Never route opaque file:// media through Web Audio.
      if (music.volume !== 1 || !context || location.protocol === 'file:') return;
      try {
        const gain = context.createGain();
        gain.connect(context.destination);
        context.createMediaElementSource(music).connect(gain);
        scoreGain = gain;
      } catch (_) { return; }
    }
    scoreGain.gain.setTargetAtTime(level, context.currentTime, .035);
  }
  function duck(owner, audible) {
    if (audible) foreground.add(owner);
    else if (!foreground.delete(owner)) return;
    mixScore();
    // A voice can temporarily interrupt other media on a phone.
    if (!audible && !foreground.size && !active) playMusic();
  }
  function follow(player) {
    const update = () => duck(player, !player.paused && !player.ended && !player.error);
    for (const event of ['playing', 'pause', 'ended', 'error', 'emptied']) {
      player.addEventListener(event, update);
    }
  }
  function track(name) {
    try {
      const sound = new Audio('assets/sounds/' + name + '.mp3?v=41');
      sound.setAttribute('playsinline', '');
      return sound;
    } catch (_) { return null; }
  }

  function playMusic() {
    if (!enabled || hidden || !music) return;
    mixScore();
    if (music.paused) {
      const ready = music.play();
      if (ready) ready.catch(() => {}); // retry on a subsequent gesture
    }
  }

  function enable(value) {
    enabled = !!value;
    if (!enabled) {
      if (music) music.pause();
      if (scoreGain) context.suspend().catch(() => {});
      else if (context) {
        context.close().catch(() => {});
        context = null;
      }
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
    if (enabled) mixScore();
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
    foreground.clear();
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
  window.JourneyAudio = {get enabled() { return enabled; }, enable, cue, read, stopRead, duck, follow};
})();
