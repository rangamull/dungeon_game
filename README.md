# Verdant Depths — demo (Tiers 1–2)

Turn-based dungeon-crawler roguelike in React. No backend; the run is saved in `localStorage`.

```bash
npm install
npm run dev     # play (the title screen also has a "start at Tier 2" shortcut)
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

## Tier 2: the Reef

Fights: 3 Jellyfish, or a Clam and a Pearl Diver. Boss: Merman (offence) and Mermaid (defence and debuffs) together.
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

| Topic                   | Now                                                                      |
| ----------------------- | ------------------------------------------------------------------------ |
| Crit per level-up point | 2% (was 5%), so a Spearman gains +6% per level.                          |
| Sweep                   | Attack minus your own Shield, then enemy Shield applies.                 |
| Prepare                 | +2 Attack plus half your character level (rounded down), and +100% Crit. |

`npm run sim -- --runs=1000 --rollouts=16 --seed=1` shows win rates. Use the same settings before and after a change.
