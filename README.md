# make-minecraft-01

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/qsc985/make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/qsc985/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

**Upheaval** — a small voxel sandbox in the browser with one twist: you can flip gravity. Dig down through layered terrain, build with what you mine, and when the floor drops away, turn the world over and walk on the ceiling. Gather the seven dawn shards before the 180-second clock runs out. Canvas 2D, plain ES modules, no dependencies.

## The gravity-flip twist

The cavern is upside-down country: a thick roof island hangs over an open floor island, with the shards buried in both. Gravity always pulls toward whichever surface is beneath your boots, and a single tap of **F** (or **Shift**) reverses it. Your fall flips too, so the roof becomes the floor, the ceiling becomes a ceiling again, and every ledge, shaft and overhang you dug is suddenly read from the other side. Loose amber blocks tumble the same way, which means a flip can shake treasure out of a seam or bring a pile down on your head. There is a short cooldown after each flip, so the move is a decision rather than a nervous tic — pick your moment, leap across the gap while you are still falling the old way, and flip mid-air to catch the far wall.

## How to play

You start with a hotbar of loam, granite and amber. **Left-click** a block within reach to dig it out (moss and loam yield loam, granite yields granite, amber yields amber), and **right-click** to place the selected block — useful for bridging a chasm, propping up a roof, or sealing a glowmelt vent. **A/D** or the arrow keys walk, **W**, **Up** or **Space** jumps, **F** or **Shift** flips gravity, and **1–3** choose the hotbar slot. **P** or **Escape** pauses, **M** mutes the sound, and **R** starts a fresh run. Dig out all seven dawn shards before the 180-second clock empties; touch the glowing orange glowmelt and the run ends early. A compass in the HUD points to the nearest shard still buried, and the best time is kept in local storage.

## Run it

```sh
# build the entry bundle (game/ + screenshots/ + dossier.json -> out/)
MAKEFUN_OUTPUT_DIR=out node main.ts

# then play: serve game/ on http://localhost:8080
node serve.ts
```

Credits: one player, one world, one camera — `?shot=start|mine|upside|win` stages the scenes used for the screenshots in `screenshots/`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
