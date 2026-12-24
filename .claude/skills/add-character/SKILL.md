---
name: add-character
description: Add a playable class or change a class's actions, and teach the simulator bot to play it. Use for new characters, new player abilities, or edits to tests/bot.js.
---

# New character and bot

## Steps

1. `CLASSES[id]` in `src/data/config.js`: `{ id, name, blurb, sprite, base, points, actions }`. `base` and `points` both list `maxVitality, shield, attack, crit, regen`. `actions` is the button order.
2. New statuses go in `STATUSES`. A mod key that is not a stat also needs wording in `EFFECTS` in `src/game/stats.js`, and code that reads it.
3. `src/game/characterClass/<id>.js`, default export (contract below).
4. Register it in `src/game/characterClass/index.js`.
5. Add the sprite to `SPRITES` in `src/components/Sprite.jsx`: 16-character rows plus a palette (`png` overrides them).
6. Teach the bot (below), add tests, then balance it with the `balance-tuning` skill.

The title screen lists `CLASSES` by itself and fills in the class name as the default character name.

## Class module contract

```js
export default {
  actions: { id: { name, target: "enemy" | "all" | "none", desc, hint?(stats, run), use(turn, targets) } },
  defend?(turn, { threatens }), // per incoming attack: null, { block: true }, or { reduction, returnDamage, note, message(enemyName) }
  absorb?(turn, source),        // before damage that is not an attack; true prevents it
  endRound?(turn),              // after every enemy has acted
};
```

`turn` is `{ run, stats, state, log, strike, afflict, addStatus }`:

- `strike(enemy, attack, actionName, { hasEffect })` deals a hit that can crit and that Shield reduces. It returns `false` if the enemy's Barrier blocked it, so only apply follow-up effects when it returns `true`. Pass `hasEffect: true` when the move leaves a status even with 0 damage.
- `afflict(enemy, statusId, strength)` puts Plague or Itch on an enemy.
- `addStatus(statusId, extraMods)` puts a status on the player.
- `state` is emptied at the start of each round.

The enemy AI treats a player status with the id `barrier` specially (`src/game/enemyAI.js`).

## Existing classes: decisions the code alone does not explain

- Spearman: Sweep is Attack minus the Spearman's own Shield, then enemy Shield applies. Parry replaces Shield against the first attack only, and its returned damage ignores enemy Shield. Prepare's Attack bonus grows with level, rounded down.
- Ol' Coot: Barrier stops the next damage of any kind (attack, Plague, Itch, reflection) along with any debuff, and lasts the casting round plus 2. A move that could neither hurt nor debuff leaves it up. Toxic Cloud scales with Regen and is an ordinary hit. Rejuvenate only raises Regen, with no immediate heal.

## The bot (`tests/bot.js`)

- `rolloutAction` picks between two hardcoded policies by `classId`. Add a branch for the new class: anything unlisted gets the Spearman's moves, which do not exist for it, and the simulation crashes.
- Keep the policy cheap: finish off an enemy when possible, otherwise the class's usual best line.
- `options` offers every action against every target. Add a filter there if a move is pointless in some states, as with `sweep` against one enemy.
- Add new relics and potions to the preference lists, or the bot takes them only when nothing ranked is offered.
- Check with `npm run sim -- --class=<id> --runs=50` before a full run.
