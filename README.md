# Emberfall Duels — a card duel against the Warden

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/pumagin/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/pumagin/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original browser card game: twelve rounds against the Warden, an AI opponent
that answers your leads, protects its court cards and burns dead cards into Focus.

## Rules

- Both duellists start at 30 life with 5 cards (values 1–9 in four suits).
- Each round both play one card; the higher total wins the clash and the loser
  takes damage equal to the difference (max 8). Lead alternates every round.
- Suit cycle grants +3: ▲ Ember beats ◆ Grove beats ≋ Gale beats ● Tide beats ▲ Ember.
- Court cards (7–9) trigger a power on a win: Ember burns +2 damage, Tide heals 3,
  Grove gains 4 shield, Gale draws 2.
- Once per round you may burn a card for +2 Focus on your clash, then still play.
- Reduce the Warden to 0 life, or lead on life after 12 rounds.

## Play

Static files, no build step, no network: open `game/index.html`, or serve it:

```sh
node serve.ts   # http://localhost:8080
```

Mouse, or keys 1–7 to play, F for burn mode, M to mute. Source is split by job
under `game/src/` (`cards.js`, `engine.js`, `ai.js`, `render.js`, `audio.js`,
`main.js`); the engine is pure and unit-tested in Node.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
make.fun library.

<sub>Entered on [make.fun](https://make.fun/?ref=z9221bm1&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
