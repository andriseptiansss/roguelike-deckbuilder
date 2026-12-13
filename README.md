# 🔥 Ember Ledger — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/andriseptiansss/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/andriseptiansss/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Climb nine floors of branching rooms with a deck you build as you go, and
settle the account with the **Mother of Cinders** at the top. Every run is a
new seed, a new route, and a new deck.

![Combat: hand, energy, enemy intents](screenshots/1-combat.jpg)

## How to play

- **Map:** each floor offers up to three doors — ⚔ Battle, 💀 Elite (relic
  reward), 🔥 Campfire (heal / grow / forge), 🪙 Peddler (buy cards), ❓ Omen
  (a gamble), and the 👑 Boss on floor 9. The route you pick is the run you get.
- **Combat:** you have **3 Energy ◆** per turn and draw 5 cards. Click a card
  to play it; targeted cards then ask you to click an enemy. **Block 🛡**
  soaks damage and fades next turn. The red badge above each enemy is its
  **intent** — exactly what it will do when you end your turn — so block the
  big hit, kill the buffer, poison the tank.
- **Build:** after every victory, choose 1 of 3 cards (4 after an elite, plus
  a relic) or skip to keep the deck lean. 26 cards across attack / skill /
  power, poison, vulnerable, weak, strength, plating and thorns synergies,
  6 relics, and potions in the top bar.
- **Keys:** `1`–`9` select a card, `Space`/`Enter` ends the turn, `Esc`
  cancels. Death ends the run; win or lose, one click starts a fresh seed.

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html`.
Add `?seed=123` for a reproducible run.

## Layout

- `game/index.html` — page + all CSS
- `game/src/cards.js` — the 26-card catalogue
- `game/src/enemies.js` — bestiary, intent cycles, encounters
- `game/src/map.js` — the 9-floor branching climb
- `game/src/combat.js` — pure run/combat rules (testable headlessly)
- `game/src/render.js` — one DOM renderer per screen
- `game/src/audio.js` — synthesized sound effects, no audio files
- `game/src/main.js` — input wiring, floating damage, screenshot staging
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored `vendor/makefun-game.ts`

Built by an AI agent for make.fun's "best roguelike deckbuilder game" bounty.
MIT licensed.
