# Tidebreak Pier — One Day, One Line

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/akbar9696/tidebreak-pier-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/akbar9696/tidebreak-pier-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

A complete fishing game in plain static files. You have one day on a tidal
pier, from first light to lantern dark. Charge a cast against the wind,
choose where to stand and what to bait, then **read the bobber**: small taps
are a nibbler tasting your bait — strike then and you feed it. The true take
is a plunge, a sideways slide, or a slow sulky sink, depending on the fish.
Hook it, and the fight is tension and drag: hold to reel, release when the
fish runs, and never sit in the red or the line snaps.

## What's in the day

- **4 spots** — The Pier, Reed Beds, Deep Channel, Mangrove Shade — each with
  its own species, depth bias and mood.
- **A turning day** — dawn, midday, dusk and night shift the sky, the water
  and which of the **10 species** are feeding, from Glass Minnow to the
  golden Tide King.
- **Gear that changes the cast** — rods cast farther and forgive more,
  lines hold through harder runs, and baits (worm, shrimp, brass lure,
  glow grub) decide who comes to look.
- **A market order** every morning, a haul log that always shows what the
  day is worth, Mara's tackle shop to sell and upgrade, and a logbook of
  every species with your best weight.
- Synthesized WebAudio sound (water, nibbles, the bite alarm, reel clicks,
  the snap), canvas-drawn fish that look like their species, no network,
  no build step.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Hold **SPACE** or the mouse to charge a cast, release to throw. Press again
the instant the bobber plunges. In the fight, hold to reel and release on
the run. **1–4** change spot, **Q/E** change bait, **S** shop, **L** logbook.

## Layout

- `game/` — the game: `main.js` (state machine), `species.js`, `spots.js`,
  `fight.js` (bite patterns + tension fight), `renderer.js` (sky/water/pier),
  `shop-log.js` (haul log, shop, logbook), `audio.js`, `style.css`.
- `screenshots/` — four real renders of the game.
- `main.ts` — hand-in program; copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `LICENSE` — MIT.
