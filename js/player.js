// Keeps the time: the sound, the silence, and whether you came back together with it. Draws nothing.
//   Player.start(tala, on) / stop()    on.frame(place in beats, silent now?) on every frame, on.silence(), on.back(how you came back)
//   Player.tap(event)    you clapped along
//   Player.hear(role), Player.hearPart(i)    one sound by itself, to hear what you pick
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

  let ctx, tala, on, playing = false, speed = 1, quiet = false, splitting = false;
  let t0 = 0, next = 0, timer, from = 0, taps = [], judged = -1, hushed = false, awake = null, asked = 0;
  const sec = () => tala.sec / speed;
  const heard = () => ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);   // what reaches the ear now, not what is being sent
  const parts = () => tala.split === 1 ? 1 : Sounds.count;   // how many parts a beat has. A chapu counts beats that are quick already.
  let was = 1;
  const hushedAt = round => quiet && silent(tala, round, from);

  // The mridangam stroke for a move, or for what comes between the moves
  const buffers = {};
  function sound(role, t, name = Sounds.of(role), level = Sounds.LEVEL[role]) {
    const stroke = STROKES[name];
    if (!buffers[name]) {
      const raw = atob(stroke.pcm), b = buffers[name] = ctx.createBuffer(1, raw.length / 2, 44100), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = ((raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32768;
    }
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffers[name]; g.gain.value = stroke.gain * level;
    s.connect(g).connect(ctx.destination); s.start(t);
  }
  // Sends the sounds of the next moment, a little ahead, so that a busy phone doesn't make them late.
  function schedule() {
    const now = ctx.currentTime, split = parts(), step = sec() / split;
    // Another split since the last sound: go on from the same place in the beat.
    if (split !== was) { next = Math.floor((next - 1) / was * split + 1e-6) + 1; was = split; }
    next = Math.max(next, Math.ceil((now - t0) / step - .3));   // after a change of speed or a pause, never twice and never behind
    for (; t0 + next * step <= now + .12; next++) {
      const t = Math.max(now, t0 + next * step), sub = next % split, at = (next - sub) / split;
      if (hushedAt(Math.floor(at / tala.n))) continue;
      const m = sub ? null : tala.moves.find(m => m.at === mod(at, tala.n));
      if (m || tala.split === 1) sound(Sounds.role(m), t); else if (splitting && Sounds.part(sub)) sound("tick", t, Sounds.part(sub), Sounds.partLevel);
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
  function ready() {
    if (navigator.audioSession) navigator.audioSession.type = "playback";   // sounds on an iPhone in silent mode too
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx.resume();
  }
  async function start(which, handlers) {
    stop();
    const mine = asked;
    tala = which; on = handlers;
    await ready();
    if (mine !== asked) return;   // stopped, or started again, before the sound was ready
    t0 = ctx.currentTime + .25; next = 0; was = parts(); from = 0; judged = -1; hushed = false; taps = []; playing = true;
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
    async hearPart(i) { await ready(); if (Sounds.part(i)) sound("tick", ctx.currentTime + .03, Sounds.part(i), Sounds.partLevel); },
    async hear(role) { await ready(); sound(role, ctx.currentTime + .03); },
    get playing() { return playing; },
    get at() { return (heard() - t0) / sec(); },
    get speed() { return speed; },
    // The place in the round stays the same.
    set speed(to) { if (playing) { const now = ctx.currentTime, at = (now - t0) / sec(); speed = to; t0 = now - at * sec(); was = parts(); next = Math.ceil(at * was - .3); } else speed = to; },
    get quiet() { return quiet; },
    // Turned on while it plays: one more whole round, then the silence.
    set quiet(to) { quiet = to; if (playing) from = Math.floor((ctx.currentTime + .15 - t0) / sec() / tala.n) + 2 - tala.loud; },
    get splitting() { return splitting; },
    set splitting(to) { splitting = to; },
    tap(e) { if (!playing) return; taps.push((heard() - Math.max(0, performance.now() - e.timeStamp) / 1000 - t0) / sec()); if (taps.length > 80) taps.shift(); },
  };
})(this);
