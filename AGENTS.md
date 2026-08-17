# CLAUDE.md

This file provides guidance to LLMs when working with code in this repository.

## What this is

A Pokémon‑Yellow‑style 2D pixel‑art game (pt‑BR) that adapts Guilherme Cintra's China trip report
(`missao-china-2026.html`) into 14 playable chapters. Zero dependencies, no build step, no bundler:
open `index.html` directly (`file://` works). Everything — sprites, maps, music — is generated at
runtime. Comments, tests and docs are in Portuguese; keep new ones in Portuguese too.

Two Netlify sites are produced from this repo and link to each other:
`deploy/` → the game, `deploy-doc/` → the report (with a footer note injected at build time).

## Commands

```bash
node test/smoke.js          # data integrity: dialogues, tasks, maps, reachability, TESES anchors, photos
node test/e2e.js            # full headless playthrough (all 14 chapters, warps, save/load, responsiveness)
node test/touch.js          # touch controls + overlay test — needs Playwright (not in repo)
node test/shots.js /tmp/x   # screenshots at mobile/desktop viewports — needs Playwright
./build-deploy.sh           # runs smoke as a gate, then assembles deploy/ and deploy-doc/
./tools/make-icons.sh       # regenerate favicon/apple-touch icons — only when an SVG in icons/ changed
```

There is no test runner; each test file is a script that `process.exit(1)`s on failure. There is no
"single test" granularity — run the whole file. `smoke` and `e2e` need only Node (they load the JS
modules into a `vm` sandbox with browser stubs — see the top of each file and `test/harness.js`).

## Architecture

### Module loading = script order + `window` globals
`index.html` loads, in order: `js/audio.js` → `js/sprites.js` → `js/data.js` → `js/maps.js` →
`js/game.js`. Each is an IIFE that publishes one global: `window.SFX`, `window.SPR`, `window.DATA`,
`window.WORLD`, and `window.__GAME` (a debug/test hook, the surface used by `test/e2e.js`). Later
modules read earlier globals; there is no import system. If you add a module, add it to
`index.html` **and** to the load lists in `test/smoke.js` / `test/e2e.js`.

### Where things live
- `js/data.js` — all content: `CHAPTERS`, `DLG` (dialogues), `TASKS`, `FICHAS` (data cards),
  `PHOTOS`, and `TESES` (the `#t1…#t28` anchor table into the report). Also the runtime text
  slicer (`beatsFor`/`conversation`) that splits long report text into ≈76‑char "falas" at sentence
  boundaries; a conversation is `{core, extra, ficha, link}` with `core` capped at `MAX_FALAS` (5)
  and the overflow moved to `extra` ("📖 Saber mais").
- `js/maps.js` — 6 tile maps, `SOLID` collision, and `KIND`/`WALKABLE_KIND` tile categories that
  drive minimap colors (a smoke test enforces contrast between walkable and solid kinds in both
  palettes).
- `js/game.js` — the engine: responsive canvas (internal resolution derived from real screen size,
  map pre‑rendered to an offscreen canvas), movement/camera, dialogue box, objective chip, minimap,
  Diário de Bordo panel, `localStorage` save. `isTouchDevice` is the single source of truth for
  both showing touch buttons and labelling the action key ("A" vs "ESPAÇO") in all UI text.
- `js/sprites.js` — procedural pixel art with two palettes (color ↔ 4‑tone Game Boy).
- `js/audio.js` — Web Audio chiptune, no asset files.

### Invariants the tests protect (don't work around them)
- **Text fidelity**: the slicer must preserve report text character‑for‑character; smoke fails on
  any loss. Every number in a `FICHA` must appear in its source dialogue text.
- **TESES anchors**: `smoke` reads `missao-china-2026.html` and fails if a `#tN` anchor is missing
  or its title no longer matches. This exists because new report versions insert theses mid‑document
  and shift every anchor after them (happened v6.5.8→7.5.5 and 7.5.5→8.6.1). When the report is
  updated, start by fixing the `TESES` table.
- **Reachability**: smoke flood‑fills each map from its entrances; every interactive target must be
  walkable‑reachable, otherwise a chapter task could be impossible.
- **Ficha vs "Saber mais" are mutually exclusive**: the dialogue box has one secondary button. Attaching a
  `ficha` to a conversation that has `extra` beats hides those beats — only attach fichas to
  conversations with empty `extra`, or give the content its own poster/NPC.

### The report file and the build
`missao-china-2026.html` is **gitignored but required locally** — it is the author's file, replaced
wholesale each version, and must never be hand‑edited. The game→report bridge (`doc-nota.html` footer
note, `doc-head.html` icons + `scroll-margin-top`) is injected by `build-deploy.sh` via `awk` before
the first `</footer>` / `</head>`; the build fails loudly if the injection doesn't land. Site URLs
live in `js/data.js` (`SITE_DOC`) and `index.html` (`#linkDoc`). Deploy is a manual drag‑and‑drop of
`deploy/` and `deploy-doc/` to Netlify.
