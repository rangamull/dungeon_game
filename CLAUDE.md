# Dungeon Depth Delver

Turn-based dungeon-crawler roguelike game: React 19 + Vite, plain JavaScript (ESM), no backend. Three tiers, seven levels each, two playable classes. Setup and npm scripts are in `README.md`.

## Task guides

Load the matching skill before starting. Each holds the detail this file leaves out.

| Task | Skill |
| --- | --- |
| Stats, scaling, difficulty, win rates, the simulator | `balance-tuning` |
| New playable class, or changes to the bot that plays it | `add-character` |
| Turn order, statuses, damage rules, enemy moves and AI | `combat-changes` |
| New tier, enemies, bosses or biome art | `add-tier` |

## Layout

| Path | Holds |
| --- | --- |
| `src/data/config.js` | Every tunable number and all content: classes, statuses, enemy moves, enemies, tiers, events, potions, relics |
| `src/game/` | Rules, with no React. `run.js` progression, `combat.js` round resolution, `combatRules.js` shared maths, `enemyAI.js`, `stats.js` |
| `src/game/characterClass/` | One file per class, registered in `index.js` |
| `src/screens/`, `src/components/` | UI. `Sprite.jsx` holds the pixel art as character grids |
| `src/styles.css` | All styling, including each tier's biome |
| `tests/` | `game.test.js` rules tests, `bot.js` simulated player, `sim.js` balance report |

## How the code works

- Functions in `run.js` take a run and return a new one (helpers such as `grantRelic` and `winFight` mutate the run they are given). `resolveRound` returns frames `[{ run, fx }]`, which `CombatScreen` plays back; the last frame is saved at once.
- Randomness is passed in as `rng`. Keep it that way: tests and the simulator depend on it.
- The run is saved to `localStorage` (`verdant-depths-save-v1`). A new run field needs a default in `loadSave` in `App.jsx`, and renaming or removing a content id breaks existing saves.
- Level-up, stat and damage rules live in `src/game/`; numbers live in `config.js`. Do not hardcode a tunable number elsewhere.

## Working rules

- The owner tunes `config.js` by hand. Read the current values before changing anything and never restore earlier ones unasked.
- After a change run `npm test`, then `npm run lint` and `npm run build`. Lint rewrites files; two `noDescendingSpecificity` CSS warnings are known.
- Tests assert some numbers from `config.js`, so a tuning change can fail them. Update the expectation only if the new number is intended.
- A dev server may already be running on port 5173. Do not stop it.
- Do not worry about breaking existing saved games when making changes. Advise the owner when a change will break one, but make the change anyway.
- Docs: `README.md` is setup only. Rules and design decisions go in the matching skill under `.claude/skills/`. Do not copy numbers from `config.js` into docs, where they go stale.

## Run rules

- Level 7 of each tier is a boss, shown on an intro screen first. A boss gives a choice of Major Relics.
- Levelling up heals a share of Max Vitality on top of the Vitality gained.
- Entering a new tier heals fully and drops temporary buffs; relics, level and EXP stay.
- Potion buffs last the next 2 levels after the one where they are drunk. The same potion refreshes and never stacks. The Sewing Kit doubles buff durations.
- A Small Chest offers Minor Relics and one is taken. A relic is never offered twice in a run; `minTier` holds it back to later tiers.
- Phoenix Tear heals fully and removes active buffs, keeping relics. Alchemist's Tonic blocks enemy debuffs; the hit still lands.
