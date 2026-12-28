# Taala

A learning app for understanding tala, the beat cycles of Carnatic music. You hear a cycle, keep it by hand, then carry it alone.

Live at https://ivaturi.github.io/taala/. Static site: plain JS, no build step, nothing to sign in to. Only the look and your choice of sounds are kept, in localStorage.

- [Vision and principles](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [Changelog](CHANGELOG.md)

Run locally: `python3 -m http.server` and open it in a browser. The themes and the page where you choose one come from `/themes.css`, `/settings.css` and `/looks.js` on the launchpad's site (repo `ivaturi.github.io`); without them, Taala shows its built-in simple look. Test after any change: `node tools/test.mjs`.

## How it's put together

- `js/talas.js`: the facts, each with its sources.
- `js/player.js`: the sound, the silence, and whether you came back together.
- `js/sounds.js`: which mridangam stroke each hand move has, and the parts of a split beat. `js/strokes.js`: the recordings.
- `js/app.js`: the pages.
- `js/theme.js`: the theme, the texture, the typeface and light or dark, the launchpad's or Taala's own.

`node tools/layout.mjs <folder>` opens every page at the size of real iPhones, safe areas included, says what overlaps or spills, and saves pictures. It needs Playwright, and a clone of `ivaturi.github.io` beside this one or at `LAUNCHPAD`.

A push to `main` runs the test and deploys.

## Adding a fact

Nothing goes in from memory: not a tala's claps, a song or what a name means. Each has its source in `js/talas.js`, and a song needs two that agree on its tala. Where teachers differ, the page says whose way it shows. The test stops a fact without its source.

MIT, see [LICENSE](LICENSE), except the recordings in `js/strokes.js`: they are from the [Mridangam Stroke Dataset](https://zenodo.org/records/4068196) by Akshay Anantapadmanabhan, Ashwin Bellur and Hema A. Murthy, under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), which asks for credit and rules out commercial use. The Inter font has [its own licence](fonts/Inter-OFL.txt).
