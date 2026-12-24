// Run progression. Every exported function takes a run and returns a new one.
import { CLASSES, ENEMIES, EVENTS, POINT_VALUES, POTIONS, RELICS, RULES, TIERS } from "../data/config.js";
import { planEnemyTurns } from "./enemyAI.js";
import { availableStats, describeMods, gainExp, healPlayer, playerStats, withVitalitySync } from "./stats.js";

export const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function sample(list, count, rng) {
  const pool = [...list];
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

export function createRun(name, classId, rng = Math.random) {
  const run = {
    name,
    classId,
    tier: 1,
    level: 1,
    levelsCleared: 0,
    charLevel: 0,
    exp: 0,
    divingRods: RULES.divingRods,
    trained: {}, // stat points trained in the Training Room, keyed by stat
    trainingTier: null, // tier in which the Training Room was last offered
    cellarTier: null, // tier in which the Dank Cellar was last offered
    hp: CLASSES[classId].base.maxVitality,
    relics: [],
    acquired: [],
    buffs: [],
    screen: "combat",
    doors: [],
    room: null,
    combat: null,
    killedBy: null,
  };
  startFight(run, "standard", rng);
  return run;
}

// Statuses the player's active buffs grant at the start of a fight.
const openingStatuses = (run) => run.buffs.flatMap(({ opening }) => (opening ? [{ id: opening.status, mods: opening.mods, rounds: opening.rounds * durationFactor(run) }] : []));

// Permanent statuses from Cursed Relics: they are there at the start of every fight and never wear off.
const relicStatuses = (run) => run.relics.flatMap((id) => (RELICS[id].fightStatus ? [{ id: RELICS[id].fightStatus, rounds: 1, permanent: true }] : []));

export function createEnemy(type, uid, suffix = "") {
  const def = ENEMIES[type];
  return { uid, type, name: def.name + suffix, hp: def.maxVitality, maxVitality: def.maxVitality, shield: def.shield, attack: def.attack, crit: def.crit, statuses: [] };
}

function startFight(run, type, rng) {
  const group = pick(TIERS[run.tier][type], rng);
  const enemies = group.map((id, i) => {
    const suffix = group.filter((g) => g === id).length > 1 ? ` ${"ABC"[i]}` : "";
    return createEnemy(id, `${id}-${i}`, suffix);
  });
  run.screen = "combat";
  run.room = null;
  run.combat = {
    type,
    round: 1,
    enemies,
    statuses: [...openingStatuses(run), ...relicStatuses(run)],
    classState: {},
    over: null,
    rewards: [],
    log: [{ kind: "info", text: `Tier ${run.tier}, level ${run.level}: ${EVENTS[type].name}. ${enemies.map((e) => e.name).join(", ")} appeared!` }],
  };
  run.combat.intents = planEnemyTurns(run, rng); // shown to the player before their first move
}

const durationFactor = (run) => (run.relics.some((id) => RELICS[id].doublesBuffs) ? 2 : 1);

// effects holds anything beyond stat mods, such as a potion's opening or onAttack status.
export function addBuff(run, { id, name, text, mods, duration, ...effects }) {
  run.buffs = run.buffs.filter((b) => b.id !== id); // same buff refreshes, never stacks
  run.buffs.push({ id, name, text, mods, ...effects, remaining: duration * durationFactor(run), fresh: true });
}

export function grantRelic(run, id) {
  const relic = RELICS[id];
  const messages = [`Found relic: ${relic.name} — ${relic.text}.`];
  run.acquired.push(id);
  withVitalitySync(run, () => run.relics.push(id));
  if (relic.doublesBuffs) for (const b of run.buffs) b.remaining *= 2;
  if (relic.onPickup?.heal) healPlayer(run, Math.ceil(playerStats(run).maxVitality * relic.onPickup.heal));
  if (relic.onPickup?.buff) addBuff(run, relic.onPickup.buff);
  if (relic.onPickup?.exp) messages.push(...gainExp(run, relic.onPickup.exp));
  return messages;
}

const relicPool = (run, tier) => Object.keys(RELICS).filter((id) => RELICS[id].tier === tier && (RELICS[id].minTier ?? 1) <= run.tier && !run.acquired.includes(id) && !(RELICS[id].excludeClasses ?? []).includes(run.classId));

export function randomRelic(run, tier, rng) {
  const pool = relicPool(run, tier);
  return pool.length ? pick(pool, rng) : null;
}

// Called once when a level's event is finished. Buffs gained during it do not tick.
export function completeEvent(run) {
  run.levelsCleared = (run.tier - 1) * RULES.finalLevel + run.level;
  for (const b of run.buffs) {
    if (b.fresh) b.fresh = false;
    else b.remaining -= 1;
  }
  run.buffs = run.buffs.filter((b) => b.remaining > 0);
}

// Mutates `run`; used by the combat engine when the last enemy falls.
export function winFight(run, rng) {
  const { type } = run.combat;
  run.combat.over = "victory";
  run.combat.statuses = [];
  const rewards = [];
  const heal = run.relics.reduce((sum, id) => sum + (RELICS[id].healAfterFight ?? 0), 0);
  if (heal) {
    const healed = healPlayer(run, heal);
    if (healed) rewards.push(`Your relics restore ${healed} Vitality.`);
  }
  rewards.push(...gainExp(run, EVENTS[type].exp));
  if (type === "boss") {
    run.divingRods += RULES.divingRods;
    rewards.push(`You gain ${RULES.divingRods} Divining Rod${RULES.divingRods === 1 ? "" : "s"}.`);
  }
  // The player picks the boss relic on the next screen.
  if (type === "boss" && run.tier !== RULES.finalTier) run.relicChoices = sample(relicPool(run, "major"), RULES.relicChoiceCount, rng);
  completeEvent(run);
  run.combat.rewards = rewards;
  run.combat.log.push({ kind: "good", text: "Victory!" }, ...rewards.map((text) => ({ kind: "good", text })));
}

// The Training Room is offered at most once per tier.
function rollDoors(run, rng) {
  const trainingUsed = run.trainingTier === run.tier;
  const cellarUsed = run.cellarTier === run.tier;
  const doors = sample(
    Object.keys(EVENTS).filter((k) => EVENTS[k].door && !(k === "training" && trainingUsed) && !(k === "cellar" && cellarUsed)),
    RULES.doorwayCount,
    rng,
  );
  if (doors.includes("training")) run.trainingTier = run.tier;
  if (doors.includes("cellar")) run.cellarTier = run.tier;
  return doors;
}

const screenAfterBoss = (run) => (run.tier === RULES.finalTier ? "victory" : "tierclear");

export function chooseRelic(prev, id) {
  if (prev.screen !== "reward" || !prev.relicChoices.includes(id)) return prev;
  const run = structuredClone(prev);
  run.relicChoices = [];
  run.combat.rewards.push(...grantRelic(run, id));
  // A relic can grant EXP (the Secret Tome), so a level may be pending: show it before moving on.
  run.screen = run.levelUp ? "levelup" : screenAfterBoss(run);
  return run;
}

// Close the Level Up screen and leave the event as usual.
export function finishLevelUp(prev, rng = Math.random) {
  if (prev.screen !== "levelup") return prev;
  return proceed({ ...prev, levelUp: null }, rng);
}

// Leave the current screen once its event is over.
export function proceed(prev, rng = Math.random) {
  const run = structuredClone(prev);
  if (run.combat?.over === "defeat") {
    run.screen = "gameover";
    run.combat.statuses = []; // final stats exclude in-combat effects
    return run;
  }
  const finished = run.combat?.over === "victory" || run.room?.done;
  if (!finished) return prev;
  // The final boss ends the game: straight to the victory screen, no Level Up screen or Major Relic choice.
  if (run.combat?.type === "boss" && run.tier === RULES.finalTier) {
    run.levelUp = null;
    run.relicChoices = [];
    run.screen = "victory";
    return run;
  }
  // Show the Level Up screen first; finishLevelUp carries on from here.
  if (run.levelUp) {
    run.screen = "levelup";
    return run;
  }
  if (run.level === RULES.finalLevel) {
    run.screen = run.relicChoices?.length ? "reward" : screenAfterBoss(run);
    return run;
  }
  run.level += 1;
  run.combat = null;
  run.room = null;
  if (run.level === RULES.finalLevel) {
    startFight(run, "boss", rng);
    run.screen = "bossintro"; // the fight is set up, but waits for the player
  } else {
    run.screen = "doorways";
    run.doors = rollDoors(run, rng);
  }
  return run;
}

// Spend a Divining Rod to draw new doorways. The new draw may repeat the old one.
export function rerollDoors(prev, rng = Math.random) {
  if (prev.screen !== "doorways" || prev.divingRods < 1) return prev;
  const run = structuredClone(prev);
  run.divingRods -= 1;
  run.doors = rollDoors(run, rng);
  return run;
}

// A new tier: full heal, temporary buffs gone, relics kept.
export function descend(prev, rng = Math.random) {
  if (prev.screen !== "tierclear") return prev;
  const run = structuredClone(prev);
  run.tier += 1;
  run.level = 1;
  run.buffs = [];
  run.combat = null;
  run.hp = playerStats(run).maxVitality;
  startFight(run, "standard", rng);
  return run;
}

// Development shortcut: a run that has just cleared the tier before, with typical rewards.
export function createTierRun(name, classId, tier, rng = Math.random) {
  const run = createRun(name, classId, rng);
  const levels = (tier - 1) * RULES.finalLevel;
  Object.assign(run, { screen: "tierclear", tier: tier - 1, level: RULES.finalLevel, levelsCleared: levels, charLevel: tier + 1 });
  for (let boss = 1; boss < tier; boss++) grantRelic(run, randomRelic(run, "major", rng));
  run.levelUp = null; // the levels above are set, not earned, so no Level Up screen
  return descend(run, rng);
}

export function beginBossFight(prev) {
  if (prev.screen !== "bossintro") return prev;
  return { ...prev, screen: "combat" };
}

export function enterDoor(prev, type, rng = Math.random) {
  if (prev.screen !== "doorways" || !prev.doors.includes(type)) return prev;
  const run = structuredClone(prev);
  run.doors = [];
  if (EVENTS[type].fight) {
    startFight(run, type, rng);
    return run;
  }
  run.screen = "room";
  const room = { type, messages: [], done: true, offers: [] };
  run.room = room;
  if (type === "tearoom") {
    const healed = healPlayer(run, Infinity);
    room.messages.push(`You drink the warm tea and restore ${healed} Vitality.`);
  } else if (type === "chest") {
    room.offers = sample(relicPool(run, "minor"), RULES.chestOfferCount, rng);
    if (room.offers.length) {
      room.done = false;
      return run;
    }
    room.messages.push("The chest is empty.");
  } else if (type === "potion") {
    room.done = false;
    room.offers = sample(Object.keys(POTIONS), RULES.potionOfferCount, rng);
    return run;
  } else if (type === "training") {
    room.done = false;
    room.offers = availableStats(run.classId);
    return run;
  } else if (type === "cellar") {
    room.offers = sample(relicPool(run, "cursed"), RULES.cellarOfferCount, rng);
    if (room.offers.length) {
      room.done = false;
      return run;
    }
    room.messages.push("The cellar is bare.");
  }
  completeEvent(run);
  return run;
}

const canTake = (run, type, id) => run.room?.type === type && run.room.done === false && run.room.offers.includes(id);

// A Small Chest or the Dank Cellar: take one of the relics on offer.
export function takeRelic(prev, id) {
  if (!canTake(prev, "chest", id) && !canTake(prev, "cellar", id)) return prev;
  const run = structuredClone(prev);
  run.room.done = true;
  run.room.messages.push(...grantRelic(run, id));
  completeEvent(run);
  return run;
}

// Train one point's worth of a stat the character can grow.
export function trainStat(prev, id) {
  if (!canTake(prev, "training", id)) return prev;
  const run = structuredClone(prev);
  withVitalitySync(run, () => {
    run.trained[id] = (run.trained[id] ?? 0) + POINT_VALUES[id];
  });
  run.room.done = true;
  run.room.messages.push(`You train: ${describeMods({ [id]: POINT_VALUES[id] })}.`);
  completeEvent(run);
  return run;
}

export function drinkPotion(prev, id) {
  if (!canTake(prev, "potion", id)) return prev;
  const run = structuredClone(prev);
  const potion = POTIONS[id];
  run.room.done = true;
  run.room.messages.push(`You drink the ${potion.name}: ${potion.text}.`);
  if (potion.exp) run.room.messages.push(...gainExp(run, potion.exp));
  else if (potion.restore) {
    run.buffs = []; // the same clean slate as entering a new tier
    healPlayer(run, Infinity);
  } else addBuff(run, { id, ...potion, duration: RULES.potionDuration });
  completeEvent(run);
  return run;
}

export { playerStats };
