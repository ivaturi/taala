// The pages: the list of talas, one tala to keep, its notes, the theory, settings, sounds, versions and sources.
(() => {
  const app = document.getElementById("app"), $ = id => document.getElementById(id);
  const VERSION = "0.3.0";
  const { FROM, FAMILIES, JAATIS, TALAS, MEANS, SONGS, part, song } = Talas;
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const link = ([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
  const and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const capital = s => s[0].toUpperCase() + s.slice(1);
  // js/theme.js adds the app's name and the sun to every header.
  const head = (back = "") => `<header class="top">${back}</header>`;
  const BACK = head(`<a href="#settings">‹ settings</a>`);
  const pressed = on => `aria-pressed="${on}"`;

  let key = "triputa4";     // the tala picked in the list, until the page is closed
  let onto = "";            // the tala whose notes led to the theory page

  /* A tala as its beats: a large dot for a clap, a small one for a finger, a ring for a turn. Its parts stand apart. */
  const shape = parts => `<span class="shape" aria-hidden="true">${parts.map(p => `<span>${p.map(m => `<i class="${m.k}"></i>`).join("")}</span>`).join("")}</span>`;
  function partsOf(t) {
    let at = 0;
    return t.sizes.map(size => Array.from({ length: size }, () => { const m = t.moves.find(m => m.at === at); at++; return m || { k: "wait" }; }));
  }
  const sum = t => `${t.sizes.length > 1 ? t.sizes.join(" + ") + " = " : ""}${t.n} beats`;

  /* The list */
  function home() {
    const t = TALAS[key], laghu = t.laghu || 4;
    const button = (id, name, wide = "") => `<button type="button" data-tala="${id}" class="${TALAS[id].common ? "common" : ""}" ${pressed(id === key)}><b class="${wide}">${name}</b>${shape(partsOf(TALAS[id]))}${id === "triputa4" ? "<small>adi</small>" : ""}</button>`;
    const words = (t.full || t.name).split(" ").map(w => `<span>${w}<small>${MEANS[w] ? MEANS[w][0] : ""}</small></span>`).join("");
    app.innerHTML = `<div class="home fit">
      <header class="top"><p class="brand">taala<i>.</i></p><a class="theory" href="#theory">theory</a></header>
      <p class="jaati"><b>jaati</b> how many beats a laghu has</p>
      <div class="jaatis" role="group" aria-label="jaati">${Object.entries(JAATIS).map(([l, name]) => `<button type="button" data-laghu="${l}" ${pressed(+l === t.laghu)}><b>${l}</b>${name}</button>`).join("")}</div>
      <div class="list" style="--most: ${TALAS["dhruva" + laghu].n}">${Object.keys(FAMILIES).map(f => button(f + laghu, f)).join("")}<p>outside the 35, claps only</p>${button("misra", "misra chapu", "wide")}${button("khanda", "khanda chapu", "wide")}</div>
      <div class="card"><h2>${t.name}${t.name === "adi" ? ` <small>${MEANS.adi[0]}</small>` : ""}</h2><p class="words">${words}</p><p class="sum">${sum(t)}</p><a class="go" href="#tala-${key}">try it</a></div></div>`;
    app.querySelector(".fit").onclick = e => {
      const b = e.target.closest("button"), { tala, laghu } = b ? b.dataset : {};
      if (!tala && !laghu) return;
      key = tala || (t.family || "triputa") + laghu;
      home();
      app.querySelector(tala ? `[data-tala=${tala}]` : `[data-laghu="${laghu}"]`).focus({ preventScroll: true });
    };
  }

  /* One tala. The page stays still, and only a thin line moves. */
  const FINGERS = ["", "little finger", "ring finger", "middle finger", "index finger", "thumb"], SAYS = { clap: "clap", up: "clap, palm up", turn: "turn", wait: "wait" };
  const symbol = (k, n = "") => `<i class="sym ${k}">${n}</i>`;
  // The hand that shows which finger has which number: palm down, the thumb at the left.
  const TIPS = [[140, 76, 132, 113], [113, 48, 111, 111], [87, 40, 89.5, 111], [61, 58, 68, 112], [31, 124, 49, 156]];
  const hand = used => `<svg class="hand" viewBox="14 22 146 174" aria-hidden="true">${TIPS.map(([x, y, u, v]) => `<path d="M${u} ${v}L${x} ${y}"/>`).join("")}<rect x="63" y="127" width="74" height="66" rx="20"/>${TIPS.map(([x, y], i) => used.has(i + 1) ? `<text x="${x}" y="${y + 7}">${i + 1}</text>` : "").join("")}</svg>`;
  function legend(t) {
    const has = k => t.moves.some(m => m.k === k), item = (k, text, n) => `<span>${symbol(k, n)}${text}</span>`, used = new Set(t.moves.map(m => m.f));
    return `<div class="legend"><div>${has("clap") ? item("clap", "clap") : ""}${has("up") ? item("up", "clap, palm up") : ""}${has("turn") ? item("turn", "turn the hand over") : ""}${t.moves.length < t.n ? item("wait", "wait") : ""}${has("finger") ? item("finger", "finger, 1 is the little one", 1) : ""}</div>${has("finger") ? hand(used) : ""}</div>`;
  }
  const START = "Play, then tap here on every move, or keep it on your knee.", ON = "Tap on every move.", SOON = "It will drop out soon. Keep going, and land with it when it comes back.";
  const CAME = { together: "You came back together.", missed: "Not on the first beat this time. Listen for it, then try again.", "no taps": "Were you there with it? Tap along to see how close." };
  const came = how => CAME[how] || `You came back ${how}. You ${how.endsWith("early") ? "ran ahead" : "fell behind"} in the silence.`;

  // fastest: the top of the speed, in percent of the usual one. 200 beats a minute, but the chapus count quicker beats and go up to about 300.
  function keep(id) {
    const t = TALAS[id], fastest = t.split > 1 ? Math.floor(200 * t.sec / .6) : 180, more = t.split > 1 ? "split the beat" : "syllables";
    key = t.of || id;
    if (Player.speed > fastest / 100) Player.speed = fastest / 100;   // a speed set on another tala may be too quick for this one
    app.innerHTML = `<div class="keep fit">${head()}
      <h1>${t.name}</h1>
      <p class="sub"><span>${t.full ? `${t.full}, ${t.signs}` : t.sizes.join(" + ")}</span><a href="#notes-${id}">notes</a></p>
      ${id === "rupaka4" ? `<p class="sub"><a href="#tala-three">keep it in three, as is usual</a></p>` : ""}
      <button id="pad" type="button" aria-label="${esc(t.name)}: ${partsOf(t).flat().map(m => m.k === "finger" ? FINGERS[m.f] : SAYS[m.k]).join(", ")}. Tap along here."></button>
      <div id="parts" hidden></div>
      <p id="say" aria-live="polite"></p>
      <label class="speed"><span>speed</span><input id="speed" type="range" min="50" max="${fastest}"><output id="bpm" for="speed"></output></label>
      <div class="keys"><button id="quiet" type="button" ${pressed(Player.quiet)}>go quiet</button><button id="play" class="go" type="button">play</button><button id="split" type="button" ${pressed(Player.splitting)}>${more}</button></div></div>`;
    const pad = $("pad"), beats = [], lines = [], cuts = [];
    const say = (text, strong = false) => { $("say").textContent = text; $("say").classList.toggle("now", strong); };
    const hint = () => say(!Player.playing ? START : Player.quiet ? SOON : ON);

    // All on one line if it fits. Otherwise each part of the tala has a line of its own.
    function lay() {
      const cut = Player.splitting && t.split === 1 ? `<div class="split${t.split > 1 ? "" : " whole"}" aria-hidden="true">${t.syllables.map(w => `<span>${w.split(" ").map(s => `<span>${s}<u></u></span>`).join("")}</span>`).join("")}</div>` : "";
      pad.innerHTML = `<div class="beats"></div>${legend(t)}${cut}`;
      const name = t.angas ? 17 : 0, rows = t.sizes.length, most = Math.max(...t.sizes), W = pad.clientWidth, one = (W - (rows - 1) * 14) / t.n, line = one >= 34;
      const size = () => {
        const H = pad.clientHeight - [...pad.children].slice(1).filter(e => e.offsetHeight).reduce((h, e) => h + e.offsetHeight + parseFloat(getComputedStyle(e).marginTop), 0);
        return Math.floor(line ? Math.min(one, 60, H - 8 - name) : Math.min(60, W / most, (H - (rows - 1) * 8) / rows - 6 - name));
      };
      let w = size();
      if (w < 22) { pad.querySelector(".legend").remove(); w = size(); }   // a long tala on a small phone: the tala counts for more than what the symbols mean
      const box = pad.querySelector(".beats");
      box.className = `beats${line ? " line" : ""}${name ? " named" : ""}`; box.style.setProperty("--w", w + "px");
      box.innerHTML = partsOf(t).map((p, i) => `<div>${p.map(m => symbol(m.k, m.f)).join("")}<u></u>${t.angas ? `<em>${t.angas[i]}</em>` : ""}</div>`).join("");
      beats.splice(0, beats.length, ...box.querySelectorAll(".sym")); beats[0].classList.add("first");
      lines.splice(0, lines.length, ...box.querySelectorAll("u"));
      cuts.splice(0, cuts.length, ...(t.split > 1 ? $("parts") : pad).querySelectorAll("u"));
      draw(0, false, true);
    }
    // at: beats since the start. Brightness follows the line without a step, so that nothing flashes.
    function draw(at, hush, idle = false) {
      const q = at % t.n, off = hush || idle;
      pad.classList.toggle("away", hush);
      beats.forEach((e, i) => { const x = q - i - .25, d = Math.min(Math.abs(x), Math.abs(x - t.n), Math.abs(x + t.n)); e.style.opacity = off ? 1 : 1 - .5 * Math.min(1, Math.max(0, d - .35) / .8); });
      const fill = (u, d) => { d = off ? 0 : Math.min(1, Math.max(0, d)); u.style.transform = `scaleX(${d})`; u.style.opacity = d === 1 ? .35 : 1; };
      let from = 0; lines.forEach((u, i) => { fill(u, (q - from) / t.sizes[i]); from += t.sizes[i]; });
      const c = t.split > 1 ? q % 1 * Sounds.count : q; cuts.forEach((u, i) => fill(u, c - i));
    }
    // Is this page still the one that is open?
    const here = () => pad.isConnected;
    stopped = () => { if (!here()) return; $("play").textContent = "play"; draw(0, false, true); hint(); };
    resized = () => { if (here()) lay(); };
    const speed = () => { $("speed").value = Math.round(Player.speed * 100); $("bpm").textContent = `${Math.round(60 * Player.speed / t.sec)} bpm`; };

    pad.addEventListener("pointerdown", e => Player.tap(e));
    $("speed").oninput = e => { Player.speed = e.target.value / 100; speed(); };
    $("quiet").onclick = () => { Player.quiet = !Player.quiet; $("quiet").setAttribute("aria-pressed", Player.quiet); hint(); };
    $("split").onclick = () => { Player.splitting = !Player.splitting; $("split").setAttribute("aria-pressed", Player.splitting); partsRow(); lay(); };
    $("play").onclick = async () => {
      if (Player.playing) return halt();
      $("play").textContent = "stop";
      await Player.start(t, { frame: draw, silence: () => say("Now you. Keep it going.", true), back: how => say(came(how), true) });
      if (here() && Player.playing) hint();
    };
    // The parts of a beat, to change while it plays: how many there are, and a tap on one for its next sound
    function partsRow() {
      const box = $("parts"), n = Sounds.count, on = t.split > 1 && Player.splitting;
      box.hidden = !on; app.querySelector(".keep").classList.toggle("splitting", on);
      if (!on) return;
      const names = n === 4 ? t.syllables[0].split(" ") : Array.from({ length: n }, (_, i) => i + 1);
      box.innerHTML = `<div class="count"><button type="button" data-by="-1" aria-label="fewer parts" ${n === 1 ? "disabled" : ""}>−</button><span aria-live="polite"><b>${n}</b> ${n === 1 ? "part" : "parts"}</span><button type="button" data-by="1" aria-label="more parts" ${n === Sounds.MOST ? "disabled" : ""}>+</button><label class="speed"><span>volume</span><input id="volume" type="range" min="0" max="100" value="${Sounds.volume}"></label></div>
        <div class="cells" style="--n: ${n > 5 ? Math.ceil(n / 2) : n}">${names.map((s, i) => i ? `<button type="button" data-part="${i}" class="${Sounds.part(i) ? "" : "none"}"><b>${s}</b>${Sounds.partWord(i)}<u></u></button>` : `<span><b>${s}</b>hand<u></u></span>`).join("")}</div>`;
    }
    $("parts").onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const { by, part } = b.dataset;
      if (by) Sounds.count += +by; else { Sounds.stepPart(+part); if (!Player.playing) Player.hearPart(+part); }
      partsRow(); lay();
      const again = $("parts").querySelector(by ? `[data-by="${by}"]:enabled` : `[data-part="${part}"]`);
      if (again) again.focus({ preventScroll: true });
      say(by ? "The first part is your hand. Tap another to change its sound." : `Part ${+part + 1} is ${Sounds.partWord(+part)}.`);
    };
    // It is heard as you slide, or on letting go when nothing plays
    $("parts").addEventListener("input", e => { Sounds.volume = +e.target.value; });
    $("parts").addEventListener("change", () => { const i = Array.from({ length: Sounds.count }, (_, i) => i).find(i => i && Sounds.part(i)); if (i && !Player.playing) Player.hearPart(i); });
    partsRow(); speed(); lay(); hint();
  }
  let stopped = () => {}, resized = () => {};
  function halt() { Player.stop(); stopped(); }
  addEventListener("resize", () => resized());
  addEventListener("keydown", e => { if (e.code === "Space" && Player.playing) { e.preventDefault(); if (!e.repeat) Player.tap(e); } });
  addEventListener("keyup", e => { if (e.code === "Space" && Player.playing) e.preventDefault(); });   // a space on a button would press it
  document.addEventListener("visibilitychange", () => { if (document.hidden) halt(); });   // the phone may cut the sound off

  /* Notes on one tala */
  const says = s => `<b>${s.title}</b> by ${s.by}, in raga ${s.raga}`;
  const cite = (what, list) => `<p>${what}: ${list.map(link).join(", ")}</p>`;
  function byHand(t) {
    const on = k => t.moves.filter(m => m.k === k).map(m => m.at + 1), waits = t.moves.length < t.n ? partsOf(t).flat().map((m, i) => m.k === "wait" ? i + 1 : 0).filter(Boolean) : [];
    const FINGER = { 3: "little and ring fingers", 4: "little, ring and middle fingers", 5: "fingers, from the little one to the index", 7: "fingers from the little one to the thumb, then on the little one again", 9: "fingers from the little one to the thumb, then from the little one again" };
    return [on("up").length ? `Clap with the palm up on ${and(on("up"))}, and palm down on ${and(on("clap"))}.` : `Clap on ${and(on("clap"))}.`,
      on("turn").length ? `Turn the hand over on ${and(on("turn"))}.` : "", t.laghu ? `Count ${t.angas.filter(a => a === "laghu").length > 1 ? "each" : "the"} laghu on the ${FINGER[t.laghu]}.` : "",
      waits.length ? `Wait on ${and(waits)}.` : "", t.way || ""].filter(Boolean).join(" ");
  }
  function notes(id) {
    const t = TALAS[id], own = song(t), A = { laghu: `a laghu of ${t.laghu}`, drutam: "a drutam of 2", anudrutam: "an anudrutam of 1" };
    const made = t.angas ? `${capital(and(t.angas.map(a => A[a])))}. That is ${t.signs}, ${sum(t)}.` : t.of ? "Two claps and a turn, 3 beats. It is the usual, quicker way to keep rupaka." : `${t.n} quick beats, grouped ${t.sizes.join(" + ")}. It has no laghu or drutam, so jaati doesn't change it.`;
    const words = (t.of ? "rupaka" : (t.name === "adi" ? "adi " : "") + (t.full || t.name)).split(" ").filter(w => w !== "jaati"), known = words.filter(w => MEANS[w]), not = words.filter(w => !MEANS[w]);
    const means = known.map(w => `<b>${capital(w)}</b> means ${MEANS[w][0]}${w === "chapu" ? ", says one writer" : ""}.`).join(" ") + (not.length ? ` No sure source was found for what <b>${not.join("</b> or <b>")}</b> means.` : "");
    const [s, its] = own || [], same = own && its.id === (t.of || t.id);
    app.innerHTML = `<div class="read">${head(`<a href="#tala-${id}">‹ back to the tala</a>`)}<h1>${t.name}</h1>
      <div class="big">${shape(partsOf(t))}</div>
      <h2>Made of</h2><p>${made}</p>
      <h2>By hand</h2><p>${byHand(t)}</p>
      <h2>The name</h2><p>${means}</p>
      ${own ? same ? `<h2>Hear it in</h2><p>${says(s)}.</p>` : `<h2>Hear the family in</h2><p>${says(s)}. That one is in ${JAATIS[its.laghu]} jaati, so its laghu has ${its.laghu} beats.</p>` : ""}
      <h2>Where this comes from</h2><div class="cited">${cite("the tala", t.cited.map(f => FROM[f]))}${cite("the name", known.map(w => MEANS[w][1]))}${own ? cite("the song", s.cited) : ""}</div>
      <p class="links"><a href="#theory">all the theory</a></p></div>`;
    onto = id;
  }

  /* The theory */
  const row = (parts, name, text, c = "") => `<div class="row ${c}">${shape(parts)}<p><b>${name}</b> ${text}</p></div>`;
  function theory(back) {
    const pic = s => [...s].map(a => part(a, 4));
    app.innerHTML = `<div class="read">${head(back ? `<a href="#notes-${back}">‹ ${TALAS[back].name}</a>` : "")}<h1>theory</h1>
      <h2>The cycle</h2>
      <p>A <b>tala</b> is a cycle of beats that you keep with your hand. Going round it once is one <b>avartanam</b>. Adi has 8 beats, so its avartanam is 8 beats long, and then beat 1 comes again.</p>
      <p>Each hand move is a <b>kriya</b>. Some make a sound, like a clap. Others are silent, like a finger or a turn.</p>
      <h2>Three parts</h2>
      <p>A tala is made of parts, called <b>angas</b>. These three make all 35 talas.</p>
      ${row(pic("l"), "laghu", "A clap, then a count on the fingers. Its length can change. Written l.", "part")}
      ${row(pic("O"), "drutam", "A clap and a turn. Always 2 beats. Written O.", "part")}
      ${row(pic("U"), "anudrutam", "One clap. Always 1 beat. Written U.", "part")}
      <h2>Five lengths</h2>
      <p><b>Jaati</b> is the length of the laghu. Nothing else in the tala changes.</p>
      ${Object.entries(JAATIS).map(([l, name]) => row([part("l", +l)], name, `${l} beats, l<sub>${l}</sub>`)).join("")}
      <h2>Seven families, 35 talas</h2>
      <p>Seven ways to put the parts in order. They are the <b>suladi sapta talas</b>; sapta means seven. Each can take any of the five jaatis, and 7 × 5 = 35.</p>
      ${Object.entries(FAMILIES).map(([f, s]) => row(pic(s), f, [...s].join(" "), "family")).join("")}
      <p>Here they run from shortest to longest. The usual order is dhruva, matya, rupaka, jhampa, triputa, ata, eka.</p>
      <p>Only a few of the 35 are in common use. They are the brighter ones in the list.</p>
      <h2>Reading a name</h2>
      <p><b>Chatusra jaati triputa</b> says two things. Triputa is the family: a laghu and two drutams. Chatusra is the jaati: the laghu has 4 beats. So it is l<sub>4</sub> O O, or 4 + 2 + 2 = 8. Its everyday name is <b>adi</b>.</p>
      <h2>Inside a beat</h2>
      <p><b>Gati</b>, also called nadai, is how each beat is split. Four is the usual one: ta ka di mi. It can also be 3, 5, 7 or 9.</p>
      <p>So the same numbers turn up twice. Jaati counts the beats in a laghu, and gati counts the parts in a beat.</p>
      <h2>Outside the 35</h2>
      <p>The <b>chapu</b> talas are short and uneven, and kept with claps only. Misra chapu is 3 + 2 + 2, and khanda chapu is 2 + 3.</p>
      <h2>Where this comes from</h2>
      <p class="links">${[["Karnatak tala, David Nelson", FROM.nelson[1]], ["Tala, Wikipedia", FROM.wikipedia[1]], ["Table of the 35, Karnatik", FROM.karnatik[1]], ["The suladi sapta talas, Kavyavriksha", FROM.kavyavriksha[1]]].map(link).join("")}</p></div>`;
  }

  /* Settings, laid out as in every app */
  const setting = (to, text, note = "") => `<a class="s-row" href="${to}"><span>${text}</span><span class="s-note">${note} →</span></a>`;
  function settings() {
    app.innerHTML = `<div class="settings">${head()}<h1 class="heading">settings</h1>
      ${TaalaTheme.available ? `<div class="s-group">${setting("#customize", "customize", Looks.name(TaalaTheme))}</div>` : ""}
      <div class="s-group">${setting("/", "launchpad", "your other apps")}</div>
      <div class="s-group">${setting("#sounds", "sounds", Sounds.usual ? "" : "your own")}</div>
      <div class="s-group">${setting("#versions", `taala ${VERSION}`, "release notes")}${setting("#sources", "sources")}</div></div>`;
  }
  function customize() {
    if (!TaalaTheme.available) return location.replace("#settings");
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">customize</h1><div id="looks"></div></div>`;
    Looks.show($("looks"), TaalaTheme);
  }
  // One line for each hand move. An arrow changes its sound, and plays it.
  function sounds() {
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">sounds</h1><div id="moves"></div>
      <p class="s-hint">Each arrow plays the next sound for that hand move. In between is for the beats of a chapu without a clap. The parts of a split beat are on the page of each tala.</p>
      <p class="s-hint">The drum only marks your hand. It isn't how a mridangam player would play the tala.</p></div>`;
    const moves = $("moves"), draw = () => {
      moves.innerHTML = Object.entries(Sounds.ROLES).map(([r, [name, k, n]]) => {
        const arrow = (by, sign, which) => `<button type="button" data-role="${r}" data-by="${by}" aria-label="${name}: ${which}">${sign}</button>`;
        return `<div class="move">${symbol(k, n)}<span>${name}</span>${arrow(-1, "‹", "the sound before")}<b>${Sounds.word(r)}</b>${arrow(1, "›", "the next sound")}</div>`;
      }).join("") + (Sounds.usual ? "" : `<button class="s-row" type="button" data-reset="1"><span>back to the usual sounds</span></button>`);
    };
    draw();
    moves.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      const { role, by } = b.dataset;
      if (role) { Sounds.step(role, +by); Player.hear(role); } else Sounds.reset();
      draw();
      moves.querySelector(role ? `[data-role=${role}][data-by="${by}"]` : "button").focus({ preventScroll: true });
    };
  }
  function sources() {
    const p = text => `<p class="s-print">${text}</p>`;
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">sources</h1>
      ${p(`How the 35 are made is the same in ${link(["Wikipedia's table", FROM.wikipedia[1]])} and ${link(["Karnatik's", FROM.karnatik[1]])}. Spellings vary.`)}
      ${p(`The hand moves, and which talas are in common use, are those of ${link(["David Nelson's chapter", FROM.nelson[1]])} in the Garland Encyclopedia of World Music.`)}
      ${p(`Teachers differ on misra chapu. Taala shows Nelson's way, with claps on 1, 2, 4 and 6, and ${link(["two others", FROM.newsgroup[1]])} describe the same. ${link(FROM.compmusic)} and the ${link(FROM.rhythmblog)} have them on 1, 4 and 6.`)}
      ${p(`The meanings are those in the Sanskrit dictionaries on ${link(["Wisdom Library", "https://www.wisdomlib.org"])}. They say what a word means, not why a tala was given it. That chapu means slanting is from ${link(MEANS.chapu[1])} alone. For tisra, matya and ata, no sure source was found.`)}
      ${p(`Each song has two sources that agree on its tala, named in the notes of that tala. For Budham ashrayami, ${link(["Kavyavriksha", FROM.kavyavriksha[1]])} has khanda jhampa, where the two have misra.`)}
      ${p(`Taala isn't connected with any of its sources, and copies no notation or lyrics.`)}
      ${p(`The drum is from the ${link(["Mridangam Stroke Dataset", "https://zenodo.org/records/4068196"])} by Akshay Anantapadmanabhan, Ashwin Bellur and Hema A. Murthy, ${link(["CC BY-NC 4.0", "https://creativecommons.org/licenses/by-nc/4.0/"])}. The recordings are shortened, and made louder or softer. Which one goes with which hand move is Taala's own choice.`)}
      ${p(`The ${link(["code", "https://github.com/ivaturi/taala"])} is MIT licensed. The typefaces are ${link(["Lora", "/fonts/Lora-OFL.txt"])}, ${link(["Space Grotesk", "/fonts/SpaceGrotesk-OFL.txt"])} and ${link(["Inter", "fonts/Inter-OFL.txt"])} (SIL Open Font License).`)}
      ${p(`Nothing you do here is counted, or sent anywhere.`)}</div>`;
  }
  // The versions are read straight from CHANGELOG.md, so the history is written once.
  const when = date => new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  function parseLog(md) {
    return md.split(/^## /m).slice(1).map(part => {
      const [, number, title, date] = part.match(/^(\S+) · (.+?)(?: \((\d{4}-\d\d-\d\d)\))?\s*\n/) || [];
      const news = (part.split(/^\*\*.+\*\*\s*$/m)[1] || "").split("\n").filter(l => l.startsWith("- ")).map(l => l.slice(2));
      return { number, title, date, news };
    });
  }
  function versions() {
    const page = text => `<div class="settings">${BACK}<h1 class="heading">versions</h1>${text}</div>`;
    app.innerHTML = page("");
    fetch(`CHANGELOG.md?v=${VERSION}`).then(r => r.ok ? r.text() : Promise.reject()).then(
      md => page(parseLog(md).map(v => `<section class="version"><h2>${esc(v.number)} <span>${esc(v.title)}</span><small>${v.date ? when(v.date) : ""}</small></h2><ul>${v.news.map(n => `<li>${esc(n)}</li>`).join("")}</ul></section>`).join("")),
      () => page(`<p class="s-print">Couldn't load it. Check that you're online and try again.</p>`)
    ).then(html => { if (location.hash === "#versions") app.innerHTML = html; });
  }

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1)), [, kind, id] = hash.match(/^(tala|notes)-(\w+)$/) || [];
    halt();
    scrollTo(0, 0);
    const back = onto; onto = "";
    if (Object.hasOwn(TALAS, id || "")) return kind === "tala" ? keep(id) : notes(id);
    if (hash === "theory") return theory(back);
    ({ settings, customize, sounds, versions, sources }[hash] || home)();
  }
  addEventListener("hashchange", route);
  route();
})();
