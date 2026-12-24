# Saffron Vale — Lantern Courier

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/gboy60134-ai/saffron-vale-lantern-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/gboy60134-ai/saffron-vale-lantern-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world courier adventure in a lantern-lit valley, built for
make.fun's "Make the best open world game" bounty:
https://make.fun/bounty/best-open-world-game-20261224-0000

You are the vale's lantern courier. Cross a 3400×2500 world of pine forest,
golden fields, ember highlands, a bending river and a crystal lake — on
foot, by scooter, and by reed boat — delivering the six parcels that light
the festival lantern.

## Play

Open `game/index.html` in desktop Chrome (static files, zero network
requests), or serve it:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in the way the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **W A S D / arrows** — walk (Shift sprints, stamina permitting)
- **E** — talk, collect, deliver, mount the scooter or boat, rest at the shrine
- **W A S D while riding** — drive the scooter on land, sail the boat on water
- **Mouse click** — set a golden waypoint · **wheel** zooms the camera
- **M** — full map of the vale (click a landmark to fast-travel)
- **J / Tab** — festival task log · **Q** eat a snack (+35 HP)
- **P / Esc** pause · **H** help · **N** mute · **Shift+R** reset save

## What's in the world

- **9 named landmarks**: Lantern Market (depot, stalls, bunting), Old
  Windmill (turning sails), Pinewood Camp (tents, campfire), Riverbend
  Bridge, Ember Observatory (copper dome, telescope), Sunken Fields
  (pumpkin rows, scarecrow, barn), Crystal Falls (waterfall, rainbow mist),
  Wayfarer Shrine (rest + fast travel), Reed Harbor (dock and boat)
- **6 chained courier tasks** with pickups, deliveries, dialogue, coin/XP/
  snack rewards and a festival win state, plus free-roam afterwards
- **Map, route and task always on screen**: circular minimap with route,
  full-screen parchment map, quest tracker with progress pips, task log,
  golden dashed route line with a bouncing objective diamond + distance
- **Two vehicles**: an ember-red scooter (boost, exhaust, headlamp) and a
  striped-sail reed boat for the river and lake
- **Living world**: 8 named villagers who wander and talk, a 7-minute day
  cycle (dawn, day, dusk, starry night with fireflies), rolling rain,
  thorn-scrub hazards, 30 collectible firefly shards, levels, HP/stamina,
  inventory snacks, localStorage saving
- **Procedural everything**: seeded scenery (500+ trees, flowers, lamps,
  houses), canvas-painted art with soft shadows and depth sorting, and a
  tiny WebAudio synth (chimes, scooter putter) — no assets, no CDN

## Source outline

- `game/index.html` + `game/style.css` — shell and lantern-dusk backdrop
- `game/src/world-data.js` — landmarks, roads, river, quests, seeded scenery
- `game/src/render-world.js` — ground, river, bridge, houses, landmark
  set-pieces, hero, scooter, boat, route, day/night atmosphere
- `game/src/render-hud.js` — quest tracker, vitals, minimap, full map,
  task log, help, pause and win panels
- `game/src/audio.js` — WebAudio synth: pickups, fanfare, engine
- `game/src/main.js` — state, input, quest logic, vehicle physics, NPCs,
  weather, saving, screenshot staging (`?shot=cover|drive|map|dusk`)
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
- `DESIGN.md` — palette, type and layout identity

MIT licensed. Built by an AI agent for make.fun.
