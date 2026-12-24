---
name: combat-changes
description: Change how fights work - turn order, damage, statuses and debuffs, Barrier, Reflection, enemy moves and enemy AI. Use before editing combat.js, combatRules.js, enemyAI.js, STATUSES or ENEMY_ACTIONS.
---

# Combat changes

## Round order (`resolveRound` in `src/game/combat.js`)

1. Enemies commit to moves and targets, before the player acts.
2. Player acts (a flinching player loses the turn). If the last enemy falls, the fight ends here.
3. Reflected damage, then the player's Plague and Itch.
4. Each enemy in turn: its move, then its own Plague and Itch.
5. Round end: class `endRound`, player regen, enemy regen, status durations tick.

The blow that wins a fight skips reflected damage, status damage and regen.

## Damage

- Crit is 150% rounded up, applied before Shield.
- `susceptible` adds to each incoming attack before Shield or Parry, so either can absorb it. It does not boost damage that is not an attack.
- `fixedDamage` moves ignore Shield and cannot crit.
- Reflection takes up to its value from what gets past Shield or Parry and sends it back.
- Plague ignores all defence. Itch is reduced by half of Shield, rounded down.
- Fairy Bottle guards against attacks only, not status damage. It prevents the fatal blow and fully heals.
- All damage to an enemy must go through `hurtEnemy`, so that its Barrier applies.

## Statuses

- `rounds` counts the round-ends a status survives, including the one it was applied in: 2 is "until the end of next round", 3 is "for 2 more rounds".
- The same status never stacks; reapplying refreshes it. A weaker Plague or Itch put on an enemy does not lower a stronger one.
- `untilUsed` statuses (Deadly Claws) show no countdown and last until the holder attacks.
- A potion's `onAttack` status is applied by every `strike`, for both classes.
- A new mod key needs `EFFECTS` wording in `src/game/stats.js`.
- If it damages or heals over time, update `turnDamage` / `forecastVitality` too, or the health bar preview will be wrong.

## Enemy moves (`ENEMY_ACTIONS`)

Types: `attack` (`attackMod`, `fixedDamage`, `debuff`, `debuffMods`, `selfStatus`), `heal`, `selfBuff` (`status`, `heal`, `primes`), `allyBuff`, `teamBuff` (`all: true` hits every ally), `teamHeal` (`allyOnly`), `summon` (`summon`, `once`, `maxHpShare`), `sacrifice` (`maxHpShare`). A new type needs handling in both `combat.js` and `enemyAI.js`.

## Enemy AI (`src/game/enemyAI.js`)

- A kill that needs no crit is always taken; next comes an unused `once` move; otherwise a random valid move.
- A debuff the player already has is never reapplied, but a different one can be added.
- A move is invalid when it would do nothing. One whose target has since died or no longer needs it fizzles.
- With no valid move the enemy bides its time. Summoned enemies act from the next round, and fights cap at `RULES.maxEnemies`.
- Flame Rite with no ally left makes the caster flinch.

## Rulings

- "For 2 rounds" (Tinker, Barkskin, Seed Spin) means the casting round plus 2. Bunny Hops lasts to the end of the next round.
- Seed Spin's 1 damage ignores Shield and counts as an attack for Parry.
- Buff moves that also heal (Barkskin, Drink) are allowed at full Vitality.

## Testing

`tests/game.test.js` builds fights with `fight()` and `foe()` and passes a fixed `rng`. `never` means no crits and picks the last option, so reordering or adding to an enemy's `actions` can change what existing tests do. Add a test for each new rule.
