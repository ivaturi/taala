// Keeps the time: the sound, the silence, and whether you came back together with it. Draws nothing.
//   Player.start(tala, on) / stop()    on.frame(place in beats, silent now?) on every frame, on.silence(), on.back(how you came back)
//   Player.tap(event)    you clapped along
(function (root) {
  const mod = (a, b) => ((a % b) + b) % b;
  // Is this round silent? from: the round that the counting of rounds starts at.
  const silent = (tala, round, from) => round >= from && (round - from) % (tala.loud + tala.silent) >= tala.loud;
  // How you came back on the first beat after a silence. taps and home in beats, sec: how long a beat lasts.
  function judge(tala, taps, home, sec) {
    const gap = Math.min(tala.moves[1].at, tala.n - tala.moves.at(-1).at) / 2;   // closer than this to the first beat, a tap was meant for it
    const near = taps.filter(t => Math.abs(t - home) < gap).sort((a, b) => Math.abs(a - home) - Math.abs(b - home))[0];
    if (near === undefined) return taps.some(t => t >= home - tala.silent * tala.n - gap && t < home) ? "missed" : "no taps";
    const off = (near - home) * sec;
    return Math.abs(off) < .08 ? "together" : `${Math.abs(off) < .18 ? "a little " : ""}${off < 0 ? "early" : "late"}`;
  }
  if (typeof module === "object") return module.exports = { silent, judge };

  let ctx, noise, tala, on, playing = false, speed = 1, quiet = false, splitting = false;
  let t0 = 0, next = 0, timer, from = 0, taps = [], judged = -1, hushed = false, awake = null, asked = 0;
  const sec = () => tala.sec / speed;
  const heard = () => ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);   // what reaches the ear now, not what is being sent
  const hushedAt = round => quiet && silent(tala, round, from);

  const SOUNDS = { clap: [1300, 1.5, .09], up: [1900, 1.1, .08], finger: [3200, .45, .03], turn: [650, .5, .13], tick: [5200, .16, .02] };   // pitch, loudness, length
  function sound(kind, t, first) {
    const [hz, loud, len] = SOUNDS[kind], s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 1.1;
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + len + .02);
    if (!first) return;
    // The first beat of the round has a low thump under its clap.
    const o = ctx.createOscillator(), h = ctx.createGain();
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(95, t + .16);
    h.gain.setValueAtTime(.55, t); h.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(h).connect(ctx.destination); o.start(t); o.stop(t + .27);
  }
  // Sends the sounds of the next moment, a little ahead, so that a busy phone doesn't make them late.
  function schedule() {
    const now = ctx.currentTime, step = sec() / tala.split;
    next = Math.max(next, Math.ceil((now - t0) / step - .3));   // after a change of speed or a pause, never twice and never behind
    for (; t0 + next * step <= now + .12; next++) {
      const t = Math.max(now, t0 + next * step), at = next / tala.split;
      if (hushedAt(Math.floor(at / tala.n))) continue;
      const m = tala.moves.find(m => m.at === mod(at, tala.n));
      if (m) sound(m.k, t, m.at === 0); else if (splitting || tala.split === 1) sound("tick", t);
    }
  }
  function frame() {
    if (!playing) return;
    const at = Math.max(0, (heard() - t0) / sec()), round = Math.floor(at / tala.n), hush = hushedAt(round);
    on.frame(at, hush);
    if (hush && !hushed) on.silence();
    // Wait a moment into the round, for a tap that comes late
    else if (!hush && round > 0 && hushedAt(round - 1) && judged !== round && mod(at, tala.n) * sec() > Math.min(.35, tala.moves[1].at * sec() * .55)) { judged = round; on.back(judge(tala, taps, round * tala.n, sec())); }
    hushed = hush;
    requestAnimationFrame(frame);
  }
  async function start(which, handlers) {
    stop();
    const mine = asked;
    if (navigator.audioSession) navigator.audioSession.type = "playback";   // sounds on an iPhone in silent mode too
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    tala = which; on = handlers;
    await ctx.resume();
    if (mine !== asked) return;   // stopped, or started again, before the sound was ready
    t0 = ctx.currentTime + .25; next = 0; from = 0; judged = -1; hushed = false; taps = []; playing = true;
    timer = setInterval(schedule, 25); schedule(); requestAnimationFrame(frame);
    // Keep the screen on: you may be clapping on your knee, and not touching it.
    if (navigator.wakeLock) navigator.wakeLock.request("screen").then(lock => { if (mine === asked) awake = lock; else lock.release(); }, () => {});
  }
  function stop() {
    asked++; playing = false; clearInterval(timer);
    if (awake) awake.release(); awake = null;
  }
  root.Player = {
    start, stop,
    get playing() { return playing; },
    get at() { return (heard() - t0) / sec(); },
    get speed() { return speed; },
    // The place in the round stays the same.
    set speed(to) { if (playing) { const now = ctx.currentTime, at = (now - t0) / sec(); speed = to; t0 = now - at * sec(); next = Math.ceil(at * tala.split - .3); } else speed = to; },
    get quiet() { return quiet; },
    // Turned on while it plays: one more whole round, then the silence.
    set quiet(to) { quiet = to; if (playing) from = Math.floor((ctx.currentTime + .15 - t0) / sec() / tala.n) + 2 - tala.loud; },
    get splitting() { return splitting; },
    set splitting(to) { splitting = to; },
    tap(e) { if (!playing) return; taps.push((heard() - Math.max(0, performance.now() - e.timeStamp) / 1000 - t0) / sec()); if (taps.length > 80) taps.shift(); },
  };
})(this);
