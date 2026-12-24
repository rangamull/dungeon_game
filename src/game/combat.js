// One combat round: enemies commit to moves, the player acts, the enemies carry them out, then round end.
// resolveRound returns a list of frames so the UI can play the round step by step.
// Class-specific behaviour lives in ./characterClass.
import { ENEMIES, ENEMY_ACTIONS, RELICS, RULES, STATUSES } from "../data/config.js";
import { CLASS_LOGIC } from "./characterClass/index.js";
import { applyStatus, damageThrough, hasStatus, isFlinched, isImmune, reflectHit, regenHeal, rollAttack, turnDamage } from "./combatRules.js";
import { planEnemyTurns } from "./enemyAI.js";
import { createEnemy, winFight } from "./run.js";
import { describeMods, enemyStats, healPlayer, playerStats, statusMods, statusTotal } from "./stats.js";

const critLabel = (isCrit, isDouble) => (isDouble ? "DOUBLE CRIT! " : isCrit ? "CRIT! " : "");

export function resolveRound(prev, actionId, targetUid, rng = Math.random) {
  const combat = prev.combat;
  if (prev.screen !== "combat" || !combat || combat.over) return [];
  const cls = CLASS_LOGIC[prev.classId];
  // A flinching player loses the turn, whatever was chosen.
  const flinched = isFlinched(combat.statuses);
  const action = cls.actions[actionId];
  if (!flinched) {
    if (!action) return [];
    if (action.target === "enemy" && !combat.enemies.some((e) => e.uid === targetUid)) return [];
  }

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
    // A killing blow that a Cursed Relic's self-damage finishes off is still a death.
    if (run.hp <= 0) {
      defeat(selfHarm ?? "a Cursed Relic", fx);
      return true;
    }
    winFight(run, rng);
    snap(fx);
    return true;
  };

  const defeat = (killer, fx) => {
    c.over = "defeat";
    run.killedBy = killer;
    log(`${run.name} has fallen to ${killer}...`, "bad");
    snap(fx);
    return frames;
  };

  // Flinching is used up by the turn it costs.
  const loseTurn = (statuses, name) => {
    log(`${name} flinches and loses the chance to strike.`, "bad");
    return statuses.filter((s) => !STATUSES[s.id].mods.flinch);
  };

  // All damage to an enemy goes through here, so a Barrier stops the next instance whatever its source.
  // hasEffect: the hit carries something besides damage, which the Barrier blocks too. Returns false if blocked.
  const hurtEnemy = (enemy, damage, fx, hasEffect = false) => {
    if ((damage > 0 || hasEffect) && hasStatus(enemy.statuses, "barrier")) {
      enemy.statuses = enemy.statuses.filter((s) => s.id !== "barrier");
      fx.hits[enemy.uid] = { text: "Block" };
      log(`${enemy.name}'s Barrier blocks the damage!`, "buff");
      return false;
    }
    enemy.hp = Math.max(0, enemy.hp - damage);
    return true;
  };

  // Plague and itching hit at the end of the sufferer's own turn. Returns the last source, for the death message.
  const suffer = (target, statuses, shield, name, key, fx) => {
    let source = null;
    for (const hit of turnDamage(statuses, shield)) {
      if (target.hp <= 0) break;
      if (key === "player" && cls.absorb?.(turn, hit.source)) continue;
      if (key !== "player" && !hurtEnemy(target, hit.damage, fx)) continue;
      if (key === "player") target.hp = Math.max(0, target.hp - hit.damage);
      source = hit.source;
      fx.hits[key] = { text: `-${hit.damage}` };
      log(`${name} takes ${hit.damage} damage from ${hit.source}.`, "bad");
    }
    return source;
  };

  // Enemies decide first. Their moves were committed at the end of the last round (or at the start of the fight),
  // so the player has already seen them; planEnemyTurns only runs here for a save made before intents existed.
  const plan = c.intents ?? planEnemyTurns(run, rng);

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
    addStatus: (id, extraMods, rounds) => applyStatus(run, c.statuses, id, true, extraMods, rounds),
    // Puts Plague or Itch on an enemy. A weaker dose refreshes a stronger one without lowering it.
    // rounds: how long it lasts, if not the status's usual length.
    afflict(enemy, id, strength, rounds) {
      const current = enemy.statuses.find((s) => s.id === id);
      if (!current) log(`${enemy.name} is now ${STATUSES[id].name}.`, "player");
      applyStatus(run, enemy.statuses, id, false, { [id]: Math.max(strength, current ? statusMods(current)[id] : 0) }, rounds);
    },
    // Returns false if a Barrier stopped it. hasEffect: the move goes on to leave a status.
    // fixed: flat damage that ignores Shield and cannot crit.
    strike(enemy, attack, actionName, { hasEffect = false, fixed = false } = {}) {
      const { isCrit, isDouble, damage } = fixed ? { isCrit: false, isDouble: false, damage: attack } : rollAttack(attack, this.stats.crit, rng);
      const shield = fixed ? 0 : enemyStats(enemy).shield;
      const { taken, reflected } = reflectHit(damageThrough(damage, enemy.statuses, shield), enemy.statuses);
      const onHits = run.relics.map((id) => RELICS[id].onHit).filter(Boolean);
      if (!hurtEnemy(enemy, taken, fx, hasEffect || run.buffs.some((b) => b.onAttack) || onHits.length > 0)) return false;
      fx.hits[enemy.uid] = { text: `-${taken}`, crit: isCrit };
      log(`${run.name} uses ${actionName} on ${enemy.name}: ${critLabel(isCrit, isDouble)}${taken} damage.`, isCrit ? "crit" : "player");
      if (reflected) reflections.push({ name: enemy.name, damage: reflected });
      // Lifesteal: heal a share of the damage this blow dealt, rounded down.
      const lifesteal = statusTotal(c.statuses, "lifesteal");
      const drained = lifesteal && taken > 0 ? healPlayer(run, Math.floor((taken * lifesteal) / 100)) : 0;
      if (drained) {
        fx.hits.player = { text: `+${drained}`, heal: true };
        log(`${run.name} drinks in the blow and heals ${drained}.`, "good");
      }
      // Relics such as Hungry Blade cost the player Vitality for each landed attack.
      const bladeId = run.relics.find((id) => RELICS[id].selfDamage);
      if (bladeId) {
        const bleed = RELICS[bladeId].selfDamage;
        run.hp = Math.max(0, run.hp - bleed);
        fx.hits.player = { text: `-${bleed}` };
        log(`${RELICS[bladeId].name} costs ${run.name} ${bleed} Vitality.`, "bad");
        if (run.hp <= 0) selfHarm = RELICS[bladeId].name;
      }
      for (const { onAttack } of run.buffs) {
        if (onAttack) this.afflict(enemy, onAttack.status, onAttack.mods[onAttack.status]);
      }
      for (const hit of onHits) {
        this.afflict(enemy, hit.status, hit.mods[hit.status], hit.rounds);
        if (hit.self) this.addStatus(hit.status, hit.mods, hit.rounds);
      }
      return true;
    },
  };
  const reflections = [];
  let selfHarm = null; // a Cursed Relic that cost the player Vitality during their own turn
  if (flinched) c.statuses = loseTurn(c.statuses, run.name);
  else {
    const targets = action.target === "enemy" ? c.enemies.filter((e) => e.uid === targetUid) : action.target === "all" ? c.enemies : [];
    action.use(turn, targets);
  }
  // Winning ends the fight before any reflected or status damage lands.
  if (won(fx)) return frames;
  for (const { name, damage } of reflections) {
    if (cls.absorb?.(turn, name)) continue;
    run.hp = Math.max(0, run.hp - damage);
    fx.hits.player = { text: `-${damage}` };
    log(`${name} reflects ${damage} damage back at ${run.name}.`, "bad");
    if (run.hp <= 0) return defeat(name, fx);
  }
  const ailment = suffer(run, c.statuses, turn.stats.shield, run.name, "player", fx);
  if (run.hp <= 0) return defeat(ailment ?? selfHarm, fx);
  snap(fx);

  // Enemy turns
  for (const { uid, action: id, targetUid: aim } of plan) {
    const enemy = c.enemies.find((e) => e.uid === uid);
    if (!enemy) continue;
    const move = ENEMY_ACTIONS[id];
    const flinching = isFlinched(enemy.statuses);
    const efx = { actor: uid, hits: {} };
    const ally = c.enemies.find((e) => e.uid === aim);
    const fizzle = () => log(`${enemy.name} tries to use ${move.name}, but it has no effect.`, "buff");

    if (!move && !flinching) {
      log(`${enemy.name} bides its time.`);
    } else if (flinching) {
      enemy.statuses = loseTurn(enemy.statuses, enemy.name);
    } else if (move.type === "attack") {
      enemyAttack(turn, cls, enemy, move, efx, rng, hurtEnemy);
    } else if (move.type === "summon") {
      if (c.enemies.length >= RULES.maxEnemies) fizzle();
      else {
        const base = ENEMIES[move.summon].name;
        const letter = [..."ABC"].find((l) => !c.enemies.some((e) => e.name === `${base} ${l}`));
        const ally = createEnemy(move.summon, `${move.summon}-r${c.round}-${uid}`, move.once ? "" : ` ${letter}`);
        if (move.once) enemy.spent = [...(enemy.spent ?? []), id];
        c.enemies.push(ally); // it has no planned move until next round
        log(`${enemy.name} uses ${move.name}: ${ally.name} joins the fight!`, "buff");
      }
    } else if (move.type === "sacrifice") {
      // The planned ally may have fallen since; any other will do. With none left, the caster flinches.
      const victim = ally ?? c.enemies.find((e) => e !== enemy);
      if (!victim) {
        applyStatus(run, enemy.statuses, "flinch", false);
        log(`${enemy.name} tries to use ${move.name}, finds no ally to consume and flinches!`, "good");
      } else {
        const healed = enemy.maxVitality - enemy.hp;
        c.enemies = c.enemies.filter((e) => e !== victim);
        enemy.hp = enemy.maxVitality;
        efx.hits[uid] = { text: `+${healed}`, heal: true };
        log(`${enemy.name} uses ${move.name}: ${victim.name} is consumed and ${enemy.name} heals ${healed}.`, "buff");
      }
    } else if (move.all) {
      for (const each of c.enemies) applyStatus(run, each.statuses, move.status, false);
      log(`${enemy.name} uses ${move.name} on every ally: ${describeMods(STATUSES[move.status].mods)}.`, "buff");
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

    if (run.hp <= 0) return defeat(enemy.name, efx);
    // No status damage once the last enemy is down.
    const standing = c.enemies.some((e) => e.hp > 0);
    if (standing && enemy.hp > 0) suffer(enemy, enemy.statuses, enemyStats(enemy).shield, enemy.name, enemy.uid, efx);
    if (won(efx)) return frames;
    snap(efx);
  }

  // Round end
  cls.endRound?.(turn);
  c.classState = {};
  const endFx = { hits: {} };
  const stats = playerStats(run);
  const healed = healPlayer(run, regenHeal(stats.maxVitality, stats.regen));
  if (healed) {
    log(`${run.name} regenerates ${healed} Vitality.`, "good");
    endFx.hits.player = { text: `+${healed}`, heal: true };
  }
  for (const e of c.enemies) {
    const regen = Math.min(regenHeal(e.maxVitality, enemyStats(e).regen), e.maxVitality - e.hp);
    if (!regen) continue;
    e.hp += regen;
    log(`${e.name} regenerates ${regen} Vitality.`, "buff");
    endFx.hits[e.uid] = { text: `+${regen}`, heal: true };
  }
  const tick = (list, owner) => {
    for (const s of list) {
      if (s.permanent) continue; // a curse from a Cursed Relic never wears off
      s.rounds -= 1;
      if (s.rounds <= 0) log(`${STATUSES[s.id].name} wore off ${owner}.`);
    }
    return list.filter((s) => s.rounds > 0);
  };
  c.statuses = tick(c.statuses, run.name);
  for (const e of c.enemies) e.statuses = tick(e.statuses, e.name);
  c.round += 1;
  // Next round's moves are committed now, from the state the player will see.
  c.intents = planEnemyTurns(run, rng);
  snap(endFx);
  return frames;
}

function enemyAttack(turn, cls, enemy, move, fx, rng, hurtEnemy) {
  const { run, log } = turn;
  const c = run.combat;
  const fixed = move.fixedDamage !== undefined;
  let damage = move.fixedDamage;
  let isCrit = false;
  let isDouble = false;
  if (!fixed) {
    const es = enemyStats(enemy);
    ({ damage, isCrit, isDouble } = rollAttack(Math.max(0, es.attack + (move.attackMod ?? 0)), es.crit, rng));
  }

  // What the attack leaves behind: the move's own debuff, plus anything the attacker primed earlier.
  const debuffs = move.debuff ? [{ id: move.debuff, mods: move.debuffMods }] : [];
  const claws = statusTotal(enemy.statuses, "claws");
  if (claws) {
    debuffs.push({ id: "plagued", mods: { plagued: claws } });
    enemy.statuses = enemy.statuses.filter((s) => !STATUSES[s.id].mods.claws);
  }
  if (move.selfStatus) {
    applyStatus(run, enemy.statuses, move.selfStatus, false);
    log(`${enemy.name} gains ${STATUSES[move.selfStatus].name}: ${describeMods(STATUSES[move.selfStatus].mods)}.`, "buff");
  }

  const shield = fixed ? 0 : turn.stats.shield;
  const threatens = damageThrough(damage, c.statuses, shield) > 0 || debuffs.some((d) => !isImmune(run, d.id));
  const defence = cls.defend?.(turn, { threatens });
  if (defence?.block) {
    fx.hits.player = { text: "Block" };
    log(`${enemy.name} uses ${move.name}: blocked by the Barrier!`, "player");
    return;
  }
  const through = damageThrough(damage, c.statuses, defence ? defence.reduction : shield);
  const { taken, reflected } = reflectHit(defence?.halve ? Math.floor(through / 2) : through, c.statuses);

  const bottle = run.relics.find((id) => RELICS[id].preventsDeath);
  const saved = bottle && taken >= run.hp;
  if (saved) {
    // The fairy heals the player fully instead of the blow landing.
    const healed = healPlayer(run, Infinity);
    fx.hits.player = { text: `+${healed}`, heal: true };
    run.relics = run.relics.filter((id) => id !== bottle);
    log(`${enemy.name} uses ${move.name}, but the ${RELICS[bottle].name} shatters: the fairy heals ${run.name} fully!`, "good");
  } else {
    run.hp = Math.max(0, run.hp - taken);
    fx.hits.player = { text: `-${taken}`, crit: isCrit };
    log(`${enemy.name} uses ${move.name}: ${critLabel(isCrit, isDouble)}${taken} damage${defence?.note ?? ""}.`, isCrit ? "crit" : "enemy");
  }

  for (const { id, mods } of run.hp > 0 ? debuffs : []) {
    if (isImmune(run, id)) log(`${run.name} is immune to ${STATUSES[id].name}.`, "good");
    else {
      applyStatus(run, c.statuses, id, false, mods);
      log(`${run.name} is hit by ${STATUSES[id].name}: ${describeMods(mods ?? STATUSES[id].mods)}.`, "bad");
    }
  }
  if (reflected) {
    if (hurtEnemy(enemy, reflected, fx)) {
      fx.hits[enemy.uid] = { text: `-${reflected}` };
      log(`${run.name} reflects ${reflected} damage back at ${enemy.name}.`, "player");
    }
  }
  if (defence?.returnDamage) {
    if (hurtEnemy(enemy, defence.returnDamage, fx)) {
      fx.hits[enemy.uid] = { text: `-${defence.returnDamage + reflected}` };
      log(defence.message(enemy.name), "player");
    }
  }
}
