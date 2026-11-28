# make-minecraft-01

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/qsc985/make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/qsc985/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

**Upheaval** — a small voxel sandbox in the browser with one twist: you can flip gravity. Dig down through layered terrain, build with what you mine, and when the floor drops away, turn the world over and walk on the ceiling. Gather the seven dawn shards before the 180-second clock runs out. Canvas 2D, plain ES modules, no dependencies.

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
