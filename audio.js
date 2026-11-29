'use strict';

function createGameAudio() {
  const defaults = { master: 55, ambient: 35, effects: 65, muted: false };
  const storageKey = 'upt-audio-v1';
  const Audio = window.AudioContext || window.webkitAudioContext;
  const settings = { ...defaults };
  const voices = new Set();
  let context, master, ambience, effects, humPan, noise, bed, pulseTimer;
  let playing = false;
  let pan = 0;

  function assign(values) {
    for (const key of ['master', 'ambient', 'effects']) {
      if (Number.isFinite(values[key])) settings[key] = Math.max(0, Math.min(100, values[key]));
    }
    if (typeof values.muted === 'boolean') settings.muted = values.muted;
  }

  try { assign(JSON.parse(localStorage.getItem(storageKey)) || {}); } catch { /* Storage is optional. */ }

  function gain(value, output) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function ramp(parameter, value, seconds = .035) {
    parameter.setTargetAtTime(value, context.currentTime, seconds);
  }

  function apply() {
    if (!context || !master) return;
    ramp(master.gain, settings.muted ? 0 : settings.master / 100);
    ramp(effects.gain, settings.effects / 100);
    ramp(ambience.gain, playing && !document.hidden ? settings.ambient / 100 : 0, .17);
  }

  function save(values = defaults) {
    assign(values);
    apply();
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { /* Keep in-memory settings. */ }
  }

  function initialize() {
    if (!Audio) return;
    let candidate;
    try {
      candidate = new Audio();
      context = candidate;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.ratio.value = 8;
      limiter.connect(context.destination);
      master = gain(0, limiter);
      effects = gain(0, master);
      ambience = gain(0, master);
      humPan = context.createStereoPanner?.();
      if (humPan) humPan.connect(ambience);
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      apply();
    } catch {
      candidate?.close().catch(() => {});
      context = null;
      master = ambience = effects = humPan = noise = null;
    }
  }

  function unlock() {
    if (!context) initialize();
    if (context && context.state !== 'running') context.resume().then(syncBed).catch(() => {});
  }

  function spatial(value) {
    pan = Math.max(-.85, Math.min(.85, value));
    if (humPan) ramp(humPan.pan, pan, .07);
  }

  function oscillator(hz, type) {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.value = hz;
    return source;
  }

  function noiseSource() {
    const source = context.createBufferSource();
    source.buffer = noise;
    return source;
  }

  function lowPass(input, cutoff) {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    input.connect(filter);
    return filter;
  }

  function voice({ hz = 0, time = 0, length = .12, level = .09, type = 'sine', cutoff = 950 },
    group, output = effects) {
    if (voices.size >= 24) {
      // Keep concurrent transients bounded, including rapid keypad input.
      const oldest = voices.values().next().value;
      silencing(oldest);
      if (voices.size >= 28) return;
    }
    const start = context.currentTime + time;
    const source = hz ? oscillator(hz, type) : noiseSource();
    const input = hz ? source : lowPass(source, cutoff);
    const envelope = gain(.0001, output);
    input.connect(envelope);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + .016);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
    const entry = { source, input, envelope, group, start };
    voices.add(entry);
    source.onended = () => release(entry);
    source.start(start);
    source.stop(start + length + .025);
  }

  function release(entry) {
    const { source, input, envelope } = entry;
    source.onended = null;
    source.disconnect();
    if (input !== source) input.disconnect();
    envelope.disconnect();
    voices.delete(entry);
  }

  function silencing(entry) {
    const now = context.currentTime;
    if (entry.cancelled) return;
    entry.cancelled = true;
    if (entry.start > now) {
      entry.source.stop(now);
      return;
    }
    const value = entry.envelope.gain;
    value.cancelScheduledValues(now);
    value.setTargetAtTime(.0001, now, .012);
    entry.source.stop(now + .06);
  }

  function cancel(group) {
    if (!context) return;
    for (const entry of voices) {
      if (!group || entry.group === group) silencing(entry);
    }
  }

  function schedulePulse() {
    if (pulseTimer != null || !playing || document.hidden || context?.state !== 'running') return;
    pulseTimer = setTimeout(() => {
      pulseTimer = null;
      if (!playing || document.hidden || context.state !== 'running') return;
      if (!settings.muted && settings.ambient && settings.master) {
        voice({ hz: 520, level: .014, length: .28 }, 'ambient', humPan || ambience);
        voice({ hz: 670, level: .009, time: .16, length: .22 }, 'ambient', humPan || ambience);
      }
      schedulePulse();
    }, 11500);
  }

  function syncBed() {
    if (!context || context.state !== 'running') return;
    apply();
    if (!playing || document.hidden) return;
    if (!bed) {
      const fan = noiseSource();
      fan.loop = true;
      const filter = lowPass(fan, 330);
      const fanGain = gain(.08, ambience);
      filter.connect(fanGain);
      const hum = oscillator(58, 'sine');
      const harmonic = oscillator(117, 'sine');
      const humGain = gain(.021, humPan || ambience);
      const harmonicGain = gain(.008, humPan || ambience);
      hum.connect(humGain);
      harmonic.connect(harmonicGain);
      fan.start();
      hum.start();
      harmonic.start();
      bed = [fan, hum, harmonic, filter, fanGain, humGain, harmonicGain];
      spatial(pan);
    }
    schedulePulse();
  }

  function silenceAmbience() {
    clearTimeout(pulseTimer);
    pulseTimer = null;
    cancel('ambient');
    apply();
  }

  function setPlaying(value) {
    playing = value;
    if (value) syncBed();
    else silenceAmbience();
  }

  function visibilityChanged() {
    if (document.hidden) {
      silenceAmbience();
      cancel();
    } else syncBed();
  }

  function dispose() {
    setPlaying(false);
    cancel();
    for (const entry of voices) release(entry);
    if (bed) {
      for (const source of bed.slice(0, 3)) source.stop();
      for (const node of bed) node.disconnect();
      bed = null;
    }
    context?.close().catch(() => {});
    context = null;
    master = ambience = effects = humPan = noise = null;
  }

  // Time in seconds, frequency in Hz, envelope length in seconds.
  const cues = {
    collect: [[0, 410], [.085, 640]],
    select: [[0, 545, .09], [.05, 455, .09]],
    inspectOpen: [[0, 290, .13], [.055, 420, .13]],
    inspectClose: [[0, 380, .11], [.052, 255, .12]],
    key: [[0, 730, .07, .055]],
    erase: [[0, 340, .08], [.035, 255, .085]],
    scan: [[0, 590, .12], [.135, 770, .12], [.27, 940, .15]],
    authOK: [[0, 540], [.105, 810, .21]],
    authFail: [[0, 207, .16, .08, 'triangle'], [.145, 171, .19]],
    answerOK: [[0, 440, .16], [.115, 590, .18]],
    answerFail: [[0, 256, .13], [.11, 212, .19, .08, 'triangle']],
    fragment: [[0, 665, .17], [.10, 830, .19], [.20, 990, .2]],
    hint: [[0, 495, .15], [.12, 625, .19]],
    denied: [[0, 186, .23, .105, 'triangle'], [.26, 164, .27, .085, 'triangle']],
    granted: [[0, 410, .16], [.11, 548, .18], [.22, 690, .21]],
    door: [[0, 0, .24, .15, 'sine', 420], [.19, 0, .084, .16, 'sine', 1600], [.19, 112, .13]],
    victory: [[0, 392, .33], [.12, 494, .35], [.24, 587, .37], [.36, 784, .5]]
  };

  function play(name, delay = 0) {
    if (context?.state !== 'running' || document.hidden || settings.muted || !settings.master || !settings.effects) return;
    for (const [time, hz, length, level, type, cutoff] of cues[name]) {
      voice({ time: delay + time, hz, length, level, type, cutoff }, name);
    }
  }

  function memory(index, playback) {
    if (context?.state !== 'running' || document.hidden || settings.muted || !settings.master || !settings.effects) return;
    voice({ hz: [330, 415, 520, 660][index], length: playback ? .38 : .16, level: .11 },
      playback ? 'memory' : 'memory-input');
  }

  document.addEventListener('visibilitychange', visibilityChanged);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) silenceAmbience();
    else dispose();
  });
  window.addEventListener('pageshow', () => syncBed());

  return { settings, available: Boolean(Audio), unlock, save, setPlaying, spatial, play, memory, cancel };
}
