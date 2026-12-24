// Enemies commit to their moves before the player acts, so nothing the player does this round can sway them.
import { ENEMIES, ENEMY_ACTIONS, RULES } from "../data/config.js";
import { applyStatus, damageThrough, hasStatus, isFlinched, isImmune, reflectHit } from "./combatRules.js";
import { pick } from "./run.js";
import { enemyStats, playerStats } from "./stats.js";

const SUPPORT = ["allyBuff", "teamBuff", "teamHeal"];

function supportTargets(user, move, enemies) {
  if (move.type === "teamHeal") return enemies.filter((e) => e.hp < e.maxVitality && !(move.allyOnly && e === user));
  if (move.type === "sacrifice") return enemies.filter((e) => e !== user);
  const pool = move.type === "allyBuff" ? enemies.filter((e) => e !== user) : enemies;
  return pool.filter((e) => !hasStatus(e.statuses, move.status));
}

export function validActions(enemy, run) {
  const { enemies, statuses } = run.combat;
  return ENEMIES[enemy.type].actions.filter((id) => {
    const move = ENEMY_ACTIONS[id];
    if (move.once && (enemy.spent?.includes(id) || enemy.hp > enemy.maxVitality * move.maxHpShare)) return false;
    if (move.primes && hasStatus(statuses, move.primes)) return false;
    if (move.type === "summon") return enemies.length < RULES.maxEnemies;
    // A heal that also leaves a status (Shed) is only used while hurt, and not again while that status is active.
    if (move.type === "heal") return enemy.hp < enemy.maxVitality && !(move.status && hasStatus(enemy.statuses, move.status));
    if (move.type === "sacrifice") return enemy.hp <= enemy.maxVitality * move.maxHpShare && supportTargets(enemy, move, enemies).length > 0;
    if (move.type === "selfBuff") return !hasStatus(enemy.statuses, move.status);
    if (SUPPORT.includes(move.type)) return supportTargets(enemy, move, enemies).length > 0;
    if (move.debuff) return !hasStatus(statuses, move.debuff);
    return true;
  });
}

// True if the attack kills without needing a critical hit.
function isKillingBlow(enemy, move, run) {
  if (move.type !== "attack" || hasStatus(run.combat.statuses, "barrier")) return false;
  const fixed = move.fixedDamage !== undefined;
  const damage = fixed ? move.fixedDamage : Math.max(0, enemyStats(enemy).attack + (move.attackMod ?? 0));
  const through = damageThrough(damage, run.combat.statuses, fixed ? 0 : playerStats(run).shield);
  return reflectHit(through, run.combat.statuses).taken >= run.hp;
}

// Returns [{ uid, action, targetUid }] in turn order.
export function planEnemyTurns(run, rng) {
  // Earlier enemies' buffs and debuffs are noted on a copy, so later ones do not double them up.
  const expected = structuredClone(run);
  const { enemies, statuses } = expected.combat;
  return enemies.map((enemy) => {
    // A flinching enemy has nothing to plan.
    if (isFlinched(enemy.statuses)) return { uid: enemy.uid, action: null, targetUid: enemy.uid };
    const options = validActions(enemy, expected);
    const kills = options.filter((id) => isKillingBlow(enemy, ENEMY_ACTIONS[id], expected));
    // A once-per-fight move is used the moment it can be, unless there is a kill to take.
    const urgent = options.filter((id) => ENEMY_ACTIONS[id].once);
    const action = pick(kills.length ? kills : urgent.length ? urgent : options, rng);
    // Nothing it can do (or no moves at all): it waits.
    if (!action) return { uid: enemy.uid, action: null, targetUid: enemy.uid };
    const move = ENEMY_ACTIONS[action];
    const target = SUPPORT.includes(move.type) || move.type === "sacrifice" ? pick(supportTargets(enemy, move, enemies), rng) : enemy;

    if (move.status && move.type !== "teamHeal") for (const t of move.all ? enemies : [target]) applyStatus(expected, t.statuses, move.status, false);
    // A raised Barrier will soak up the first attack, debuff and all.
    const barrier = move.type === "attack" ? statuses.findIndex((s) => s.id === "barrier") : -1;
    if (barrier >= 0) statuses.splice(barrier, 1);
    else if (move.debuff && !isImmune(run, move.debuff)) applyStatus(expected, statuses, move.debuff, false, move.debuffMods);
    return { uid: enemy.uid, action, targetUid: target.uid };
  });
}
