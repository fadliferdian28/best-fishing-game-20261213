# Mosslight Pier — One Golden Day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/fadliferdian28/best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/fadliferdian28/best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game for the [make.fun](https://make.fun/c/best-fishing-game-20261213-1200)
"best fishing game" bounty — $100 in USDC shared by the top 50.

The pier rent is due at dusk: earn **780 coins** in one golden day (07:00–19:00)
or the lanterns go out. Cast into three spots — Sunny Shallows, Reedbed Shade and
Lantern Deep — where deeper water and better bait mean rarer, richer fish, up to
the crowned Gilded King. Time the bite, then hold and release to reel while
keeping line tension in the green: ease off when the fish runs or the line snaps.
Every catch is counted in the catch log, and coins buy bait and gear in the
tackle shop (braided line, willow rod, landing net).

## Play

Open `game/index.html` in desktop Chrome — static files, no network, no build step.

- **SPACE / mouse** hold to charge a cast, release to throw; press on the bite; hold & release to reel
- **1 / 2 / 3** move between fishing spots (or click a spot)
- **B** tackle shop (click rows, or keys 4–7 bait, 8/9/0 gear)
- **P** pause · **M** mute · **R** new day · **ENTER** end the day once the quota is met

## Layout

- `game/index.html` + `game/src/` — the game (`logic.js` pure rules, `render.js`
  dawn-to-dusk lake and ledger panel, `fishart.js` species portraits, `audio.js`
  synthesised WebAudio, `main.js` loop/input, `shots.js` screenshot scenes)
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (cover first)

Run the hand-in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

MIT licensed. All art, names and sounds are original.
