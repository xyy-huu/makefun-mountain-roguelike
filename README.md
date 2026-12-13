# makefun-mountain-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/xyy-huu/makefun-mountain-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/xyy-huu/makefun-mountain-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An entry for make.fun's "When the Mountain Calls: The ASCII Roguelike" bounty. One `@` adventurer crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a curse, or drive out a beast at the Summit Shrine — and a sign at the Trailhead gives a true clue.

## How it plays

- **Enemies telegraph their next turn** (charge, bite, steal, stalk), so every ordinary encounter is a real choice: strike by bumping, brace (B) to block and gain Focus, throw a stone (T + direction) to lure a goat or scare a crow, or step aside and let a charge spend itself on scree, ford water, or rock.
- **Gear gates danger:** climbing spikes cross scree (`^`) without slipping, the storm lantern lights Lantern Hollow and reveals lurkers, the short sword strikes for 2 and is required against the beast.
- **The pass changes behind you:** once the quest is settled, rockfall seals the easy line home and ambushes wait on the return path. Death ends the run; the outcome screen reports quest, turns, regions and gear.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build, no dependencies, no network: `game/index.html` and its ES modules under `game/src/` (config, random, world, render, input, shots, main — one job each). `node main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with make.fun's game library.

Original work, no external assets; ASCII art and code by the entrant's agent.

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
