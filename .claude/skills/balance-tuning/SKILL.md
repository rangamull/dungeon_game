---
name: balance-tuning
description: Tune character scaling, enemy stats and difficulty, and measure win rates with the simulator. Use when changing stats, level-up growth, relic or potion strength, or when asked whether something is too strong, weak, easy or hard.
---

# Balance tuning

## Where the numbers are (`src/data/config.js`)

- Character scaling: a stat is `CLASSES[id].base + CLASSES[id].points × POINT_VALUES × charLevel`, then relics, buffs and statuses (`playerStats` in `src/game/stats.js`). Changing `POINT_VALUES` moves every class at once.
- Level pace and healing: `RULES.expPerLevel`, `RULES.levelUpHeal`, and each event's `exp` in `EVENTS`.
- Enemies: `ENEMIES`. Mutants are derived by `mutate()` at +30% (rounded down), so edit the base enemy. Bosses have no mutant.
- Class-specific constants sit at the top of `src/game/characterClass/<id>.js`.

## Rules the numbers follow

- Enemy base crit stays at or below `RULES.enemyCritCap` unless the enemy has `critSpecialist` (only Rabbits).
- Crit above 100% is the chance for a critical hit to deal double damage instead.
- When scaling a tier up, raise Vitality by a larger percentage than Attack or Shield.
- Regen is very strong on a player class: small changes to it swing win rates.
- Comparing classes: if a class's win rate differs from the Spearman's by more than 15 points, say so and suggest a change.

## Measuring

```bash
npm run sim -- --runs=1000 --rollouts=16 --seed=1 --class=spearman
```

1. Run it before the change and after, with the same flags. The same seed and code give the same result.
2. 1000 runs take roughly 1 to 3 minutes per class. Lower `--runs` for a rough look only; the report prints the margin of error.
3. Read the per-tier clear rates, the stats on arrival, the final boss rate and the deaths table, not just full-run wins. An easier early tier changes who reaches the later ones.
4. Only re-run the classes a change can affect.

To compare options without touching the owner's values, copy `src` and `tests` to a scratch directory and edit the copy.

## What the bot can and cannot tell you

The bot (`tests/bot.js`) searches ahead before each move, so a person may do worse than it does. It follows fixed preference lists for doors, relics and potions, and a weak rollout policy can undervalue a new move. `COOT=cloud|blast|guard|heal|wall` changes the Ol' Coot's rollout style.

## Afterwards

`npm test` asserts some stats, including the Spearman's level-up values. Update those expectations only when the change is intended.
