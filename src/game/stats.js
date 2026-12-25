import { CLASSES, POINT_VALUES, RELICS, RULES, STATUSES } from "../data/config.js";

export const STAT_KEYS = ["maxVitality", "shield", "attack", "crit", "regen"];

// A status applied with a level-based bonus carries its own mods.
export const statusMods = (status) => status.mods ?? STATUSES[status.id].mods;

function addMods(total, mods = {}) {
  // Mods that are not stats (susceptible, reflect and so on) are applied where damage is dealt.
  for (const key of Object.keys(mods)) if (key in total) total[key] += mods[key];
}

// Stats are whole numbers: fractions round down, then each stat is kept within its minimum (and Regen's cap).
function floor(stats) {
  for (const key of STAT_KEYS) stats[key] = Math.max(key === "maxVitality" ? 1 : 0, Math.floor(stats[key]));
  stats.regen = Math.min(RULES.maxRegen, stats.regen);
  return stats;
}

export function playerStats(run) {
  const cls = CLASSES[run.classId];
  const total = { ...cls.base };
  for (const key of STAT_KEYS) total[key] += cls.points[key] * POINT_VALUES[key] * run.charLevel + (run.trained?.[key] ?? 0);
  for (const id of run.relics) addMods(total, RELICS[id].mods);
  for (const buff of run.buffs) addMods(total, buff.mods);
  for (const s of run.combat?.statuses ?? []) addMods(total, statusMods(s));
  return floor(total);
}

// Stats a character can grow: those with level-up points, so the Spearman has no Regen.
export const availableStats = (classId) => STAT_KEYS.filter((key) => CLASSES[classId].points[key] > 0);

export const LABELS = { maxVitality: "Vitality", shield: "Shield", attack: "Attack", crit: "Crit", regen: "Regen" };

// Mods that are not plain stats are described in words.
const EFFECTS = {
  susceptible: (v) => `+${v} damage from attacks`,
  barrier: () => "blocks the next damage",
  claws: (v) => `next attack inflicts Plagued ${v}`,
  flinch: () => "misses the next turn",
  reflect: (v) => `reflects up to ${v} damage`,
  plagued: (v) => `${v} damage each turn`,
  itchy: (v) => `${v} damage each turn, reduced by half of Shield`,
  lifesteal: (v) => `heals ${v}% of damage dealt`,
};

export const describeMods = (mods) =>
  Object.entries(mods)
    .map(([k, v]) => EFFECTS[k]?.(v) ?? `${v > 0 ? "+" : "-"}${Math.abs(v)}${k === "crit" || k === "regen" ? "%" : ""} ${LABELS[k]}`)
    .join(", ");

export const statusTotal = (statuses, key) => statuses.reduce((sum, s) => sum + (statusMods(s)[key] ?? 0), 0);

export const extraDamageTaken = (statuses) => statusTotal(statuses, "susceptible");

export function enemyStats(enemy) {
  const total = { maxVitality: enemy.maxVitality, shield: enemy.shield, attack: enemy.attack, crit: enemy.crit, regen: 0 };
  for (const s of enemy.statuses) addMods(total, statusMods(s));
  return floor(total);
}

// Apply a change that may move Max Vitality; current Vitality rises by the same amount.
export function withVitalitySync(run, change) {
  const before = playerStats(run).maxVitality;
  change();
  const after = playerStats(run).maxVitality;
  if (after > before) run.hp += after - before;
  run.hp = Math.min(run.hp, after);
}

export function gainExp(run, amount) {
  const messages = [`+${amount} EXP`];
  const levelBefore = run.charLevel;
  run.exp += amount;
  while (run.exp >= RULES.expPerLevel) {
    run.exp -= RULES.expPerLevel;
    withVitalitySync(run, () => {
      run.charLevel += 1;
    });
    const healed = healPlayer(run, Math.ceil(playerStats(run).maxVitality * RULES.levelUpHeal));
    messages.push(`Level up! You are now level ${run.charLevel}.${healed ? ` You heal ${healed} Vitality.` : ""}`);
  }
  // The Level Up screen starts from the level before the first level gained in this event. Its stats are worked out
  // when shown (see levelUpStats), so relics and training collected before that screen are counted.
  if (run.charLevel > levelBefore) run.levelUp = { level: run.charLevel, fromLevel: run.levelUp?.fromLevel ?? levelBefore };
  return messages;
}

// The Level Up screen's before and after stats: the same run with and without the level gain.
export function levelUpStats(run) {
  const { levelUp } = run;
  return { from: playerStats({ ...run, charLevel: levelUp.fromLevel ?? levelUp.level - 1 }), to: playerStats(run) };
}

export function healPlayer(run, amount) {
  const healed = Math.max(0, Math.min(amount, playerStats(run).maxVitality - run.hp));
  run.hp += healed;
  return healed;
}
