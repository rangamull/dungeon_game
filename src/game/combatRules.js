// Small rules shared by the engine, enemy AI and character classes.
import { RELICS, RULES, STATUSES } from "../data/config.js";
import { extraDamageTaken } from "./stats.js";

export const hasStatus = (statuses, id) => statuses.some((s) => s.id === id);

export function rollAttack(attack, crit, rng) {
  const isCrit = rng() * 100 < crit;
  return { isCrit, damage: isCrit ? Math.ceil(attack * RULES.critMultiplier) : attack };
}

// What gets through: `susceptible` boosts the attack before Shield or a class defence reduces it.
export const damageThrough = (damage, targetStatuses, reduction) => Math.max(0, damage + extraDamageTaken(targetStatuses) - reduction);

export function applyStatus(run, list, id, isPlayer) {
  const def = STATUSES[id];
  const doubled = isPlayer && def.buff && run.relics.some((r) => RELICS[r].doublesBuffs);
  // Doubling applies to the rounds after the one the buff was cast in.
  const rounds = doubled ? 1 + (def.rounds - 1) * 2 : def.rounds;
  const existing = list.find((s) => s.id === id);
  if (existing) existing.rounds = rounds;
  else list.push({ id, rounds });
}
