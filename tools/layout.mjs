// Opens every page at the size of real iPhones, safe areas included. Says what overlaps, spills or is cut, and saves pictures.
// Run: node tools/layout.mjs <folder for pictures>. Needs Playwright, and the launchpad's files (LAUNCHPAD, or ../ivaturi.github.io).
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import { extname, join, normalize } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = process.argv[2] || "pictures", here = new URL("..", import.meta.url).pathname, launchpad = process.env.LAUNCHPAD || join(here, "../ivaturi.github.io");
mkdirSync(out, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".md": "text/plain", ".png": "image/png", ".webmanifest": "application/json" };
const server = createServer(async (q, r) => {
  const path = normalize(new URL(q.url, "http://x").pathname), own = path.startsWith("/taala/"), file = own ? join(here, path.slice(7) || "index.html") : join(launchpad, path);
  try { const body = await readFile(file); r.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body); } catch { r.writeHead(404).end(); }
}).listen(0);
const site = `http://localhost:${server.address().port}/taala/`;

// Width, height, and the safe areas at the top and bottom: from the Home Screen, and in Safari with its bars showing
const PHONES = { "15 pro": [393, 852, 59, 34], "15 pro safari": [393, 659, 0, 0], "15 pro max": [430, 932, 59, 34], "13 mini": [375, 812, 50, 34], "13 mini safari": [375, 629, 0, 0], "se": [375, 667, 20, 0], "se safari": [375, 553, 0, 0], "first se": [320, 568, 20, 0] };
let bad = 0;
const wrong = (...say) => { bad++; console.log(...say); };
const check = ([top, bottom]) => {
  const o = [], app = document.getElementById("app"), fit = app.querySelector(".fit"), H = Math.max(innerHeight, app.offsetHeight), box = e => e.getBoundingClientRect(), name = e => e.id || e.className || e.tagName;
  if (document.documentElement.scrollWidth > innerWidth) o.push("wider than the phone");
  if (box(app.querySelector(".top")).top < top) o.push("under the status bar");
  for (const e of app.querySelectorAll("*")) if (!e.closest("svg") && !e.closest(".speed") && e.offsetParent && (box(e).right > innerWidth + 1 || box(e).left < -1)) { o.push(name(e) + " spills sideways"); break; }
  for (const b of app.querySelectorAll(".top :is(a, button), .fit > * :is(button, a):not(.list *)")) if (b.offsetParent && box(b).height < 43.5) o.push(name(b) + " is hard to tap");
  if (!fit) return o;
  if (H > innerHeight) o.push("scrolls");
  const beat = fit.querySelector(".beats .sym"); if (beat && box(beat).width < 18) o.push(`symbols of ${box(beat).width} px`);
  const shown = e => e.offsetHeight > 0, kids = [...fit.children].filter(shown);
  kids.forEach((e, i) => { if (i && box(e).top < box(kids[i - 1]).bottom - 1 && !e.matches(".sub")) o.push(`${name(kids[i - 1])} over ${name(e)}`); });
  if (box(kids.at(-1)).bottom > H - bottom + 1) o.push("past the bottom");
  for (const outer of fit.querySelectorAll("#pad, .list")) {
    const r = box(outer);
    for (const e of outer.querySelectorAll("*")) if (!e.closest("svg") && box(e).height && (box(e).top < r.top - 2 || box(e).bottom > r.bottom + 2)) { o.push(`${name(e)} leaves ${name(outer)}`); break; }
    const inner = [...outer.children].filter(shown); inner.forEach((e, i) => { if (i && box(e).top < box(inner[i - 1]).bottom - 1) o.push(`${name(inner[i - 1])} over ${name(e)}`); });
  }
  return o;
};
const browser = await chromium.launch();
async function phone(name, look) {
  const [width, height, top, bottom] = PHONES[name], p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p.on("pageerror", e => wrong(name, "error:", e.message));
  await (await p.context().newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets: { top, bottom, left: 0, right: 0 } });
  await p.addInitScript(look => localStorage.setItem("taala.look.v1", JSON.stringify(look)), look);
  await p.goto(site); await p.evaluate(() => document.fonts.ready);
  const go = async hash => { await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(25); };
  const look_ = async page => { const o = await p.evaluate(check, [top, bottom]); if (o.length) wrong(name, `${look.theme} ${look.font}`, page, "-", o.join(", ")); };
  const shot = page => p.screenshot({ path: join(out, `${name} ${look.theme} ${look.mode} ${look.font} ${page}.png`.replaceAll(" ", "-")) });
  return { p, go, look: look_, shot };
}
await Promise.all(Object.keys(PHONES).map(async (name, i) => {
  for (const font of ["space", "lora"]) {
    const { p, go, look, shot } = await phone(name, { theme: "slate", font, mode: i % 2 ? "light" : "dark" });
    for (const l of [3, 4, 5, 7, 9]) { await p.click(`[data-laghu="${l}"]`); for (const f of ["eka", "jhampa", "dhruva"]) { await p.click(`[data-tala=${f}${l}]`); await look(`list ${f}${l}`); } }
    await shot("list-9"); await p.click("[data-tala=misra]"); await look("list misra"); await p.click('[data-laghu="4"]'); await p.click("[data-tala=triputa4]"); await shot("list");
    const ids = await p.evaluate(() => Object.keys(Talas.TALAS));
    for (const id of ids) {
      await go("tala-" + id); await look(id); if (/^(triputa4|dhruva9|ata7|rupaka4|misra)$/.test(id)) await shot(id);
      await p.click("#split"); await look(id + " split"); if (/^(triputa4|dhruva9|misra)$/.test(id)) await shot(id + "-split"); await p.click("#split");
      if (id === "misra" || id === "khanda") { await go("notes-" + id); await look("notes " + id); if (id === "misra") await shot("notes-misra"); continue; }
      await p.evaluate(() => { Sounds.count = 9; }); await p.click("#split"); await look(id + " in nine"); if (/^(triputa4|dhruva9)$/.test(id)) await shot(id + "-nine"); await p.click("#split"); await p.evaluate(() => { Sounds.count = 4; });
      await go("notes-" + id); await look("notes " + id); if (await p.evaluate(() => /undefined|null|NaN/.test(document.body.innerText))) wrong(name, "notes", id, "undefined"); if (/^(triputa4|matya3|misra)$/.test(id)) await shot("notes-" + id);
    }
    for (const page of ["theory", "settings", "sounds", "customize", "versions", "sources"]) { await go(page); await p.waitForTimeout(120); await look(page); await shot(page); }
    await p.close();
  }
}));
// Every theme, light and dark
for (const theme of ["slate", "ocean", "simple", "aurora", "dusk", "blossom", "leaf", "lupin", "sea", "moss", "mushroom"]) for (const mode of ["light", "dark"]) {
  const { p, go, shot } = await phone("15 pro", { theme, font: "space", mode });
  await shot("list"); await go("tala-triputa4"); await shot("triputa4"); await p.close();
}
await browser.close(); server.close();
console.log(bad ? `${bad} to fix` : "Everything fits.");
process.exitCode = bad ? 1 : 0;
