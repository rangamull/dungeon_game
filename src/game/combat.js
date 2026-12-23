// One combat round: enemies commit to moves, the player acts, the enemies carry them out, then round end.
// resolveRound returns a list of frames so the UI can play the round step by step.
// Class-specific behaviour lives in ./characterClass.
import { ENEMY_ACTIONS, RELICS, STATUSES } from "../data/config.js";
import { CLASS_LOGIC } from "./characterClass/index.js";
import { applyStatus, damageThrough, hasStatus, rollAttack } from "./combatRules.js";
import { planEnemyTurns } from "./enemyAI.js";
import { winFight } from "./run.js";
import { describeMods, enemyStats, healPlayer, playerStats } from "./stats.js";

export function resolveRound(prev, actionId, targetUid, rng = Math.random) {
  const combat = prev.combat;
  if (prev.screen !== "combat" || !combat || combat.over) return [];
  const cls = CLASS_LOGIC[prev.classId];
  const action = cls.actions[actionId];
  if (!action) return [];
  if (action.target === "enemy" && !combat.enemies.some((e) => e.uid === targetUid)) return [];

  const run = structuredClone(prev);
  const c = run.combat;
  const frames = [];
  const log = (text, kind = "info") => c.log.push({ text, kind });
  const snap = (fx = {}) => frames.push({ run: structuredClone(run), fx });

  const removeDead = () => {
    for (const e of c.enemies.filter((x) => x.hp <= 0)) log(`${e.name} is defeated!`, "good");
    c.enemies = c.enemies.filter((x) => x.hp > 0);
  };

  const won = (fx) => {
    removeDead();
    if (c.enemies.length) return false;
    winFight(run, rng);
    snap(fx);
    return true;
  };

  // Enemies decide first, from the state the player is looking at.
  const plan = planEnemyTurns(run, rng);

  // Player turn
  c.classState = {};
  const fx = { actor: "player", hits: {} };
  const turn = {
    run,
    state: c.classState,
    log,
    get stats() {
      return playerStats(run);
    },
    addStatus: (id, extraMods) => applyStatus(run, c.statuses, id, true, extraMods),
    strike(enemy, attack, actionName) {
      const { isCrit, damage } = rollAttack(attack, this.stats.crit, rng);
      const dealt = damageThrough(damage, enemy.statuses, enemyStats(enemy).shield);
      enemy.hp = Math.max(0, enemy.hp - dealt);
      fx.hits[enemy.uid] = { text: `-${dealt}`, crit: isCrit };
      log(`${run.name} uses ${actionName} on ${enemy.name}: ${isCrit ? "CRIT! " : ""}${dealt} damage.`, isCrit ? "crit" : "player");
    },
  };
  const targets = action.target === "enemy" ? c.enemies.filter((e) => e.uid === targetUid) : action.target === "all" ? c.enemies : [];
  action.use(turn, targets);
  if (won(fx)) return frames;
  snap(fx);

  // Enemy turns
  for (const { uid, action: id, targetUid: aim } of plan) {
    const enemy = c.enemies.find((e) => e.uid === uid);
    if (!enemy) continue;
    const move = ENEMY_ACTIONS[id];
    const efx = { actor: uid, hits: {} };
    const ally = c.enemies.find((e) => e.uid === aim);
    const fizzle = () => log(`${enemy.name} tries to use ${move.name}, but it has no effect.`, "buff");

    if (move.type === "attack") {
      enemyAttack(turn, cls, enemy, move, efx, rng);
    } else if (move.type === "allyBuff" || move.type === "teamBuff") {
      if (!ally || hasStatus(ally.statuses, move.status)) fizzle();
      else {
        applyStatus(run, ally.statuses, move.status, false);
        const who = ally === enemy ? "itself" : ally.name;
        log(`${enemy.name} uses ${move.name} on ${who}: ${describeMods(STATUSES[move.status].mods)}.`, "buff");
      }
    } else if (move.type === "teamHeal") {
      const healed = ally ? Math.min(move.heal, ally.maxVitality - ally.hp) : 0;
      if (!healed) fizzle();
      else {
        ally.hp += healed;
        efx.hits[ally.uid] = { text: `+${healed}`, heal: true };
        log(`${enemy.name} uses ${move.name}: ${ally === enemy ? "itself" : ally.name} heals ${healed}.`, "buff");
      }
    } else {
      const parts = [];
      if (move.status) {
        applyStatus(run, enemy.statuses, move.status, false);
        parts.push(describeMods(STATUSES[move.status].mods));
      }
      if (move.heal) {
        const healed = Math.min(move.heal, enemy.maxVitality - enemy.hp);
        enemy.hp += healed;
        if (healed) {
          parts.push(`heals ${healed}`);
          efx.hits[uid] = { text: `+${healed}`, heal: true };
        }
      }
      log(`${enemy.name} uses ${move.name}: ${parts.join(" and ")}.`, "buff");
    }

    if (run.hp <= 0) {
      c.over = "defeat";
      run.killedBy = enemy.name;
      log(`${run.name} has fallen to ${enemy.name}...`, "bad");
      snap(efx);
      return frames;
    }
    if (won(efx)) return frames;
    snap(efx);
  }

  // Round end
  cls.endRound?.(turn);
  c.classState = {};
  const endFx = { hits: {} };
  const stats = playerStats(run);
  const healed = healPlayer(run, Math.ceil((stats.maxVitality * stats.regen) / 100));
  if (healed) {
    log(`${run.name} regenerates ${healed} Vitality.`, "good");
    endFx.hits.player = { text: `+${healed}`, heal: true };
  }
  const tick = (list, owner) => {
    for (const s of list) {
      s.rounds -= 1;
      if (s.rounds <= 0) log(`${STATUSES[s.id].name} wore off ${owner}.`);
    }
    return list.filter((s) => s.rounds > 0);
  };
  c.statuses = tick(c.statuses, run.name);
  for (const e of c.enemies) e.statuses = tick(e.statuses, e.name);
  c.round += 1;
  snap(endFx);
  return frames;
}

function enemyAttack(turn, cls, enemy, move, fx, rng) {
  const { run, log } = turn;
  const c = run.combat;
  const fixed = move.fixedDamage !== undefined;
  let damage = move.fixedDamage;
  let isCrit = false;
  if (!fixed) {
    const es = enemyStats(enemy);
    ({ damage, isCrit } = rollAttack(Math.max(0, es.attack + (move.attackMod ?? 0)), es.crit, rng));
  }

  const defence = cls.defend?.(turn);
  const taken = damageThrough(damage, c.statuses, defence ? defence.reduction : fixed ? 0 : turn.stats.shield);

  const sash = run.relics.find((id) => RELICS[id].preventsDeath);
  const saved = sash && taken >= run.hp;
  if (!saved) run.hp = Math.max(0, run.hp - taken);
  fx.hits.player = { text: `-${saved ? 0 : taken}`, crit: isCrit };
  log(`${enemy.name} uses ${move.name}: ${isCrit ? "CRIT! " : ""}${taken} damage${defence?.note ?? ""}.`, isCrit ? "crit" : "enemy");
  if (saved) {
    run.relics = run.relics.filter((id) => id !== sash);
    log(`${RELICS[sash].name} absorbs the fatal blow and crumbles!`, "good");
  }

  if (move.debuff && run.hp > 0) {
    applyStatus(run, c.statuses, move.debuff, false);
    log(`${run.name} suffers ${describeMods(STATUSES[move.debuff].mods)}.`, "bad");
  }
  if (defence?.returnDamage) {
    enemy.hp = Math.max(0, enemy.hp - defence.returnDamage);
    fx.hits[enemy.uid] = { text: `-${defence.returnDamage}` };
    log(defence.message(enemy.name), "player");
  }
}
