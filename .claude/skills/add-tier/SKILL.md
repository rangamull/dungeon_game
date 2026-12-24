---
name: add-tier
description: Add a dungeon tier, new enemies or bosses, fight line-ups, and biome art. Use for new encounters, monsters, sprites or a themed arena.
---

# New tiers and enemies

## Steps

1. `ENEMIES` entries in `src/data/config.js`: `{ name, sprite, boss?, maxVitality, shield, attack, crit, critSpecialist?, actions }`.
2. Moves in `ENEMY_ACTIONS` and any new `STATUSES` (see the `combat-changes` skill for move types).
3. Mutants: `mutate(id)` for each non-boss enemy.
4. `TIERS[n] = { name, standard, mutant, boss }`, each a list of groups with one picked at random, and raise `RULES.finalTier`. A boss that summons starts alone in its group.
5. Sprites in `src/components/Sprite.jsx` (16-character rows plus a palette).
6. In `src/styles.css`: `.tier-n .arena`, `body[data-tier="n"]` and `.boss-intro.tier-n` (the heading and boss outline colour). `.tier-3 .footing` shows how to put something under each fighter.
7. Set `minTier` on relics that should only appear from this tier.
8. Size the numbers with the `balance-tuning` skill. State what level you assumed the player would be.

## Places that name tiers directly

- `TitleScreen.jsx`: the subtitle, and the dev-button list of tiers.
- `OtherScreens.jsx`: the victory message.
- `CombatScreen.jsx`: the level count in the header.
- `tests/game.test.js`: the full-run test counts levels and Major Relics.

The simulator follows `RULES.finalTier` by itself.

## Current content

- Tier 1, the Forest: boss is the Infected Treant or the Swarm of Ivy. The Ivy shares the Treant's stats.
- Tier 2, the Reef: boss is the Merman and Mermaid together (offence, and defence with debuffs) or the Orcish Orca, which summons Jellyfish.
- Tier 3, the Caldera: boss is the Fire Dragon, alone, which summons a Fire Elemental once. Flame Pixies and the Elemental only support and have no attacks.

Line-ups and stats are in `TIERS` and `ENEMIES`.
