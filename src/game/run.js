// Run progression. Every exported function takes a run and returns a new one.
import { CLASSES, ENEMIES, EVENTS, POTIONS, RELICS, RULES, TIERS } from "../data/config.js";
import { gainExp, healPlayer, playerStats, withVitalitySync } from "./stats.js";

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

function startFight(run, type, rng) {
  const group = pick(TIERS[run.tier][type], rng);
  const enemies = group.map((id, i) => {
    const def = ENEMIES[id];
    const suffix = group.filter((g) => g === id).length > 1 ? ` ${"ABC"[i]}` : "";
    return {
      uid: `${id}-${i}`,
      type: id,
      name: def.name + suffix,
      hp: def.maxVitality,
      maxVitality: def.maxVitality,
      shield: def.shield,
      attack: def.attack,
      crit: def.crit,
      statuses: [],
    };
  });
  run.screen = "combat";
  run.room = null;
  run.combat = {
    type,
    round: 1,
    enemies,
    statuses: [],
    classState: {},
    over: null,
    rewards: [],
    log: [{ kind: "info", text: `Tier ${run.tier}, level ${run.level}: ${EVENTS[type].name}. ${enemies.map((e) => e.name).join(", ")} appeared!` }],
  };
}

const durationFactor = (run) => (run.relics.some((id) => RELICS[id].doublesBuffs) ? 2 : 1);

export function addBuff(run, { id, name, text, mods, duration }) {
  run.buffs = run.buffs.filter((b) => b.id !== id); // same buff refreshes, never stacks
  run.buffs.push({ id, name, text, mods, remaining: duration * durationFactor(run), fresh: true });
}

export function grantRelic(run, id) {
  const relic = RELICS[id];
  const messages = [`Found relic: ${relic.name} — ${relic.text}.`];
  run.acquired.push(id);
  withVitalitySync(run, () => run.relics.push(id));
  if (relic.doublesBuffs) for (const b of run.buffs) b.remaining *= 2;
  if (relic.onPickup?.fullHeal) healPlayer(run, Infinity);
  if (relic.onPickup?.buff) addBuff(run, relic.onPickup.buff);
  if (relic.onPickup?.exp) messages.push(...gainExp(run, relic.onPickup.exp));
  return messages;
}

export function randomRelic(run, tier, rng) {
  const pool = Object.keys(RELICS).filter((id) => RELICS[id].tier === tier && !run.acquired.includes(id));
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
    const id = randomRelic(run, "major", rng);
    if (id) rewards.push(...grantRelic(run, id));
  }
  completeEvent(run);
  run.combat.rewards = rewards;
  run.combat.log.push({ kind: "good", text: "Victory!" }, ...rewards.map((text) => ({ kind: "good", text })));
}

function rollDoors(rng) {
  return sample(
    Object.keys(EVENTS).filter((k) => EVENTS[k].door),
    RULES.doorwayCount,
    rng,
  );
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
  if (run.level === RULES.finalLevel) {
    run.screen = run.tier === RULES.finalTier ? "victory" : "tierclear";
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
    run.doors = rollDoors(rng);
  }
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

// Development shortcut: a run that has just cleared Tier 1 with typical rewards.
export function createTier2Run(name, classId, rng = Math.random) {
  const run = createRun(name, classId, rng);
  Object.assign(run, { screen: "tierclear", level: RULES.finalLevel, levelsCleared: RULES.finalLevel, charLevel: 3 });
  grantRelic(run, randomRelic(run, "major", rng));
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
    const id = randomRelic(run, "minor", rng);
    room.messages.push(...(id ? grantRelic(run, id) : ["The chest is empty."]));
  } else if (type === "potion") {
    room.done = false;
    room.offers = sample(Object.keys(POTIONS), RULES.potionOfferCount, rng);
    return run;
  }
  completeEvent(run);
  return run;
}

export function drinkPotion(prev, id) {
  if (prev.room?.done !== false || !prev.room.offers.includes(id)) return prev;
  const run = structuredClone(prev);
  const potion = POTIONS[id];
  run.room.done = true;
  run.room.messages.push(`You drink the ${potion.name}: ${potion.text}.`);
  if (potion.exp) run.room.messages.push(...gainExp(run, potion.exp));
  else addBuff(run, { id, name: potion.name, text: potion.text, mods: potion.mods, duration: RULES.potionDuration });
  completeEvent(run);
  return run;
}

export { playerStats };
