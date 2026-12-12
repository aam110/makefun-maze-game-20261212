# 🏮 Lantern Districts — 5 Districts, 12 Named Gates, 9 Brass Keys, 3 Wardens

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/aam110/makefun-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/aam110/makefun-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

The maze is a living city at night. Courier **Mira** crosses five named
districts — Ember Market, Canal Quarter, Clocktower Ward, Lantern Heights
and The Sunken Crown — collecting counted brass keys (9 across the campaign),
dodging three named wardens with lantern vision cones, wading flooded
streets that cost extra steps, and racing a dawn flood clock to each marked
**Dawn Gate** exit.

Every run is **timed and counted**: an elapsed clock with par time, a step
counter, a star rating, hearts, score, and a best-run ghost. A fog-of-war
**city map fills in as you walk**, your amber route trail is drawn on both
the streets and the minimap, and a compass always points to the gate with the
exact street distance. Gadgets are counted too: chalk ×3, decoy bell ×2,
lantern oil ×2 — oil drains as you play and your lantern (and map reveal)
shrinks with it.

## Play

Static and fully offline — no build step, no network requests, all art
procedural Canvas 2D, all sound WebAudio oscillators.

```sh
node serve.ts          # then open http://localhost:8080
```

Move with **WASD / arrow keys** or **click a street** to plot a route.
**C** chalk, **B** decoy bell, **O** lantern oil, **P** pause, **R** restart,
**1–5** jump between districts, **N** next district after a win.
Collect every brass key in the district to unlock its Dawn Gate; wardens
send you back to the start shrine, and three catches — or the flood clock
running out — ends the run. Winning earns a bronze, silver or gold courier
medal on the results banner.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with `buildDossier` from
the vendored `vendor/makefun-game.ts`. Screenshots are real renders of the
game's own `?shot=1..4` staged states in headless Chromium.

MIT licensed — see `LICENSE`.
