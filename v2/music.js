/* First Snow — an original little waltz for felt piano and celesta. */
(() => {
  'use strict';

  // Each row is one bar. The left hand plays broken chords, the right
  // hand leaves room for notes to ring through the zeroes.
  const score = [
    [[50,57,64,66,64,57], [81, 0,83,81,78, 0]],
    [[49,57,61,64,61, 0], [76, 0, 0,73, 0,76]],
    [[47,54,59,62,66, 0], [78, 0,81,78,76,74]],
    [[43,50,59,62,57, 0], [71, 0, 0, 0, 0,69]],
    [[52,59,62,66,62,59], [76, 0,78,79, 0,83]],
    [[42,50,57,62,57, 0], [81, 0,78,74, 0, 0]],
    [[43,50,59,62,66, 0], [71, 0,74,78, 0,76]],
    [[45,52,57,61,64, 0], [76, 0, 0, 0, 0, 0]],

    [[50,57,64,66,69, 0], [81, 0,83,81,78, 0]],
    [[42,49,57,61,64, 0], [76, 0, 0,73, 0,76]],
    [[47,54,59,62,66,69], [78, 0,81,83, 0,85]],
    [[43,50,59,62,66, 0], [86, 0, 0, 0, 0,81]],
    [[52,59,62,66,62,59], [83, 0,81,79, 0,78]],
    [[45,52,59,61,64, 0], [76, 0,74,73, 0,69]],
    [[50,57,62,66,64, 0], [74, 0, 0, 0, 0, 0]],
    [[49,52,57,61,64, 0], [ 0, 0,69,76, 0,81]],

    [[47,54,59,62,66, 0], [83, 0, 0,81,78, 0]],
    [[42,49,57,61,64, 0], [76, 0, 0, 0,73, 0]],
    [[43,50,57,59,62,66], [74, 0,76,78, 0,81]],
    [[42,50,57,62,57, 0], [69, 0, 0, 0, 0, 0]],
    [[52,59,62,67,62,59], [71, 0,74,79, 0,78]],
    [[45,52,57,61,64, 0], [76, 0,74,73, 0,69]],
    [[50,57,64,66,69, 0], [74, 0, 0, 0, 0, 0]],
    [[50, 0,57,62, 0, 0], [ 0, 0, 0, 0, 0, 0]]
  ];

  let ctx, output, timer, fadeTimer;
  let enabled = false, step = 0, next = 0, request = 0;

  function setup() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    ctx = new Audio();
    output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);

    // Soft reflections, with the high frequencies damped on every return.
    const delay = ctx.createDelay();
    const lowPass = ctx.createBiquadFilter();
    const echo = ctx.createGain();
    delay.delayTime.value = 0.23;
    lowPass.frequency.value = 1700;
    echo.gain.value = 0.17;
    output.connect(delay).connect(lowPass).connect(echo);
    echo.connect(delay);
    echo.connect(ctx.destination);
  }

  const beats=[];
  function pulse(){
    if(!isPlaying())return 0;
    while(beats.length && beats[0]<ctx.currentTime-.46)beats.shift();
    let value=0;
    for(const t of beats)if(t<=ctx.currentTime)value=Math.max(value,Math.exp((t-ctx.currentTime)*8));
    return value;
  }
  function note(midi, time, level, bell) {
    if (bell) beats.push(time);
    const pitch = 440 * 2 ** ((midi - 69) / 12);
    const attack = bell ? 0.009 : 0.025;
    function partial(ratio, gain, decay) {
      const wave = ctx.createOscillator();
      const env = ctx.createGain();
      wave.frequency.value = pitch * ratio;
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(level * gain, time + attack);
      env.gain.exponentialRampToValueAtTime(0.00001, time + decay);
      wave.connect(env).connect(output);
      wave.start(time);
      wave.stop(time + decay);
    }
    partial(1, 1, bell ? 2.9 : 3.6);
    partial(2.002, bell ? 0.19 : 0.35, 1.95);
    partial(3.006, bell ? 0.055 : 0.14, 1.2);
    if (bell) {
      partial(1.003, 0.27, 2.1);
      partial(5.32, 0.075, 0.67);
    }
  }

  function schedule() {
    // Schedule against the audio clock so drawing the tree won't change tempo.
    const now = ctx.currentTime;
    if (next < now) next = now + 0.025;
    while (next < now + 0.65) {
      const bar = Math.floor(step / 6);
      const beat = step % 6;
      const [left, right] = score[bar];
      if (left[beat]) note(left[beat], next, beat === 0 ? 0.105 : 0.054, false);
      if (right[beat]) note(right[beat], next + 0.013, beat % 3 ? 0.074 : 0.096, true);
      const breath = (bar % 8 === 7 && beat >= 3) ? 1.08 : 1;
      next += (beat % 2 ? 0.325 : 0.344) * breath;
      step = (step + 1) % (score.length * 6);
    }
  }

  function isPlaying() {
    return enabled && !document.hidden && ctx?.state === 'running';
  }

  async function setPlaying(on) {
    const token = ++request;
    enabled = !!on;
    clearTimeout(fadeTimer);
    clearInterval(timer);
    if (!enabled || document.hidden) {
      if (ctx) {
        output.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
        const pause = () => ctx.suspend().catch(() => {});
        if (document.hidden) pause();
        else fadeTimer = setTimeout(pause, 130);
      }
      return false;
    }

    try {
      if (!ctx) setup();
      await ctx.resume();
      if (token !== request) return isPlaying();
      if (!isPlaying()) return false;
      output.gain.setTargetAtTime(1, ctx.currentTime, 0.032);
      schedule();
      timer = setInterval(schedule, 140);
      return true;
    } catch {
      if (token === request) enabled = false;
      return false;
    }
  }

  function chime() {
    if (!isPlaying()) return;
    const time = ctx.currentTime + 0.01;
    [81, 86, 90].forEach((key, i) => note(key, time + i * 0.11, 0.05 - i * 0.01, true));
  }

  document.addEventListener('visibilitychange', () => {
    if (enabled) setPlaying(true);
  });
  window.winterMusic = { setPlaying, chime, isPlaying, pulse };
})();
