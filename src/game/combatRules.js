// Small rules shared by the engine, enemy AI and character classes.
import { CLASSES, RELICS, RULES, STATUSES } from "../data/config.js";
import { extraDamageTaken, statusTotal } from "./stats.js";

export const hasStatus = (statuses, id) => statuses.some((s) => s.id === id);

// Immune to a status: a potion-style immunity blocks every debuff, a class trait blocks the ones it names.
export const isImmune = (run, id) => run.buffs.some((b) => b.immunity) || (CLASSES[run.classId]?.immunities ?? []).includes(id);

export function rollAttack(attack, crit, rng) {
  // One roll decides both: at 110% every attack crits, and one in ten of them doubles.
  const roll = rng() * 100;
  const isCrit = roll < crit;
  const isDouble = roll < crit - 100;
  const multiplier = isDouble ? RULES.doubleCritMultiplier : RULES.critMultiplier;
  return { isCrit, isDouble, damage: isCrit ? Math.ceil(attack * multiplier) : attack };
}

// What gets through: `susceptible` boosts the attack before Shield or a class defence reduces it.
export const damageThrough = (damage, targetStatuses, reduction) => Math.max(0, damage + extraDamageTaken(targetStatuses) - reduction);

// extraMods are added to the status's own mods, for bonuses worked out when it is applied.
export const isFlinched = (statuses) => statusTotal(statuses, "flinch") > 0;

// Reflection works on what got past Shield or Parry: that much is blocked and sent back.
export function reflectHit(damage, targetStatuses) {
  const reflected = Math.min(statusTotal(targetStatuses, "reflect"), damage);
  return { taken: damage - reflected, reflected };
}

// Damage owed at the end of a character's own turn. Only half of Shield (rounded down) helps against itching.
export function turnDamage(statuses, shield) {
  const itchy = statusTotal(statuses, "itchy");
  return [
    { source: "Plague", damage: statusTotal(statuses, "plagued") },
    { source: "Itch", damage: itchy ? Math.max(0, itchy - Math.floor(shield / 2)) : 0 },
  ].filter((hit) => hit.damage > 0);
}

// Regeneration at round end: a share of Max Vitality, rounded down, but at least 1 when Regen is above zero.
export function regenHeal(maxVitality, regen) {
  if (regen <= 0) return 0;
  return Math.max(1, Math.floor((maxVitality * regen) / 100));
}

// What the statuses already in place will do to Vitality this round, for the health bar preview.
// Damage lands first (end of the sufferer's turn), regeneration at round end. Enemy attacks are not predicted.
export function forecastVitality({ hp, maxVitality, statuses, shield, regen = 0 }) {
  let hits = turnDamage(statuses, shield);
  if (statuses.some((s) => s.id === "barrier")) hits = hits.slice(1); // the Barrier soaks up the first one
  const damage = Math.min(
    hp,
    hits.reduce((sum, hit) => sum + hit.damage, 0),
  );
  const left = hp - damage;
  const heal = left > 0 ? Math.max(0, Math.min(regenHeal(maxVitality, regen), maxVitality - left)) : 0;
  return { damage, heal };
}

// baseRounds overrides the status's own length, for a move that leaves it for longer or shorter.
export function applyStatus(run, list, id, isPlayer, extraMods, baseRounds) {
  const def = STATUSES[id];
  const doubled = isPlayer && def.buff && run.relics.some((r) => RELICS[r].doublesBuffs);
  const length = baseRounds ?? def.rounds;
  // Doubling applies to the rounds after the one the buff was cast in.
  const rounds = doubled ? 1 + (length - 1) * 2 : length;
  const existing = list.find((s) => s.id === id);
  const status = { id, rounds, ...(extraMods && { mods: { ...def.mods, ...extraMods } }) };
  if (existing) Object.assign(existing, status);
  else list.push(status);
}
