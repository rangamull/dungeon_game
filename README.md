# Verdant Depths — demo (Tiers 1–3)

Turn-based dungeon-crawler roguelike in React. No backend; the run is saved in `localStorage`.

```bash
npm install
npm run dev     # play (the title screen also has a "start at Tier 2 / Tier 3" shortcuts)
npm test        # rules tests
npm run sim     # balance simulation; see tests/bot.js for how the bot plays
npm run build   # static site in dist/
npm run lint    # update formatting based on biome linter
```

- Tuning numbers: `src/data/config.js`
- Rules: `src/game/` (no React)
- Character classes: `src/game/characterClass/` (one file per class; register it in `index.js`)
- Art: `src/components/Sprite.jsx` (set `png` on a sprite to replace its placeholder)

## Rule calls where the spec was open

Change these if you meant otherwise.

| Topic                                        | Choice                                                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Seed Spin                                    | Its 1 damage ignores Shield (otherwise Shield would always block it). Counts as an attack for Parry. Not reused while the debuff is active. |
| "For 2 rounds" (Tinker, Barkskin, Seed Spin) | The rest of the casting round plus 2 more.                                                                                                  |
| Bunny Hops                                   | Lasts until the end of the next round.                                                                                                      |
| Barkskin / Drink at full Vitality            | Allowed, because they are primarily buffs.                                                                                                  |
| Parry deflect damage                         | Ignores enemy Shield.                                                                                                                       |
| Potion buffs                                 | The 2 levels after the one where you drink. Drinking the same potion again refreshes it.                                                    |
| Sewing Kit                                   | Doubles potion, cake and Prepare durations.                                                                                                 |
| Regen                                        | Not applied on the round that wins a fight.                                                                                                 |
| Fight results                                | A Continue button keeps the combat log readable before moving on.                                                                           |

## Ol' Coot

A magic user. Fireball hits one enemy; Toxic Cloud hits all for a fifth of Regen and leaves Plagued 3; Barrier blocks the next damage; Rejuvenate adds 10% Regen (no immediate heal).

| Topic              | Choice                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Barrier            | Stops the next damage of any kind, including Plague, Itch and reflection. A blocked attack leaves no debuff. |
| Barrier duration   | The casting round plus 2 more.                                                                               |
| Toxic Cloud damage | An ordinary hit: it can crit and Shield blocks it. A fifth of Regen is rounded down.                         |
| Plague and Itch    | A weaker dose refreshes a stronger one without lowering it.                                                  |
| Simulation         | `npm run sim -- --class=oldcoot`                                                                             |

## Chests and potions

- A Small Chest offers 2 Minor Relics; take 1. Silvered Dagger, Eyeglass and Iron Bracer are only offered from Tier 2.
- Alchemist's Tonic: immune to enemy debuffs for the next 2 levels. Attacks that carry a debuff still do their damage.
- Phoenix Tear: full heal and every active buff removed. Relics stay.

## Tier 1 bosses

The boss is picked at random: the Infected Treant or the Swarm of Ivy. The Ivy uses Grapple (1 damage, Itchy 3), Toxic Shot (1 damage, Plagued 3), Barkskin and Whomp. Its Vitality, Shield, Attack and Crit copy the Treant's.

## Tier 3: the Caldera

The last tier, on lava. Fights: 2 Flame Pixies and a Rock Golem, 2 Rock Golems, or a Fire Spirit. Each has a mutant version. The boss is the Fire Dragon.

- Flame Pixies only support: War Cry, Flame Boost (+2 Attack, +2 Shield on an ally) and Life Spark (heals an ally). Rock Golems use Whomp, Clamp Shut and Sharpen.
- The Fire Spirit uses Fireball, Barrier (blocks the next damage and what comes with it), Summon Flame Pixie and Flame Rite (consumes an ally to heal fully; only chosen at 60% Vitality or lower). If every ally has fallen by the time the Rite is cast, the Fire Spirit flinches and loses its next turn.
- The Fire Dragon uses Fire Breath (attacks and gains +10% Regen for 2 rounds), Whomp and Deadly Claws (its next attack also inflicts Plagued 4). The first time it starts a round at half Vitality or lower it summons a Fire Elemental, a sturdier Flame Pixie, once per fight.

## Tier 2: the Reef

Fights: 3 Jellyfish, or a Clam and a Pearl Diver. The boss is picked at random: Merman (offence) and Mermaid (defence and debuffs) together, or the Orcish Orca.

The Orca uses Chomp (a plain attack), Chum Bucket (+75% crit for every ally, the round it is used and the next two) and Wiggle Wiggle (summons a Jellyfish, while there are fewer than 3 enemies). A summoned Jellyfish acts from the next round and must be defeated too.
Enemy stats and move sets are first-pass numbers, not from a spec; tune them in `config.js`.

| Topic                | Choice                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enemy crit           | Base crit is capped at 15% unless the enemy is a crit specialist. Only Rabbits are (Bunny Hops adds +50%).                                        |
| Level-up heal        | 25% of Max Vitality (rounded up), on top of the Vitality the level itself adds.                                                                   |
| New tier             | Full heal, temporary buffs cleared, relics, level and EXP kept.                                                                                   |
| Zapped (susceptible) | Each incoming attack gets +5 before Shield and Parry, so either can still absorb it. Parry's returned damage is not an attack and is not boosted. |

## Enemy AI

Enemies pick their moves and targets before the player acts. If an attack would kill without a critical hit, they choose it. A move whose target has since died or no longer needs it has no effect.

## Balance changes to the original spec

| Topic                   | Now                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| Crit per level-up point | 2% (was 5%), so a Spearman gains +6% per level.                                                 |
| Sweep                   | Attack minus your own Shield, then enemy Shield applies.                                        |
| Prepare                 | +2 Attack plus half your character level (rounded down), and the Crit bonus set in `config.js`. |

`npm run sim -- --runs=1000 --rollouts=16 --seed=1` shows win rates. Use the same settings before and after a change.
| Boss reward | Choose 1 of 2 Major Relics. |
| Crit over 100% | The amount over 100 is the chance for a hit to do 200% instead of 150%. |

## Extra statuses

These work on the player and on enemies, and they come from the potions below and, for Itchy and Plagued, the Swarm of Ivy.

| Status     | Effect                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------- |
| Flinch     | Misses the next turn, then clears.                                                        |
| Reflection | Blocks up to its value of what gets past Shield or Parry, and returns it to the attacker. |
| Plagued    | Takes its value at the end of each of its turns; nothing reduces it.                      |
| Itchy      | Takes its value, less half its Shield (rounded down), at the end of each of its turns.    |

Reflected and status damage is skipped by the blow that wins the fight. Bloody Sash guards against attacks only, so it does not stop status damage.

## Added potions

Each lasts the next 2 levels, like the other buff potions.

| Potion          | Effect                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------- |
| Guardian's Rest | Every fight opens with Reflection 2 for 2 rounds.                                              |
| Toxic Goop      | Lunge and Sweep apply Plagued 2 to each target. Hitting again refreshes it; it does not stack. |
| Histamine Spray | The same with Itchy 3. Half the enemy's Shield reduces the itch.                               |
