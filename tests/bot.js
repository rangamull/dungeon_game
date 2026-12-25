// The simulated player. In fights it tries each legal action, plays the fight out several times with its own dice
// and keeps the action that did best. It never sees the game's real upcoming rolls or enemy moves.
import { RULES } from "../src/data/config.js";
import { CLASS_LOGIC } from "../src/game/characterClass/index.js";
import { resolveRound } from "../src/game/combat.js";
import { isFlinched } from "../src/game/combatRules.js";
import { beginBossFight, chooseRelic, createRun, descend, drinkPotion, enterDoor, finishLevelUp, proceed, takeRelic, trainStat } from "../src/game/run.js";
import { playerStats } from "../src/game/stats.js";

const MAX_ROUNDS = 40;
const STALL_ROUNDS = 100; // a fight this long is counted as a loss, so a simulation cannot hang
const RELIC_PREFERENCE = ["kunai", "gauntlet", "tome", "acupuncture", "fairyBottle"];
const POTION_PREFERENCE = ["insight", "ember", "goop", "histamine", "stone", "guardian", "tonic", "hawk", "moss", "phoenix"];
const CURSED_PREFERENCE = ["monkeyPaw", "crimsonMail", "leechRing", "cursedMirror", "mankeyGauntlets", "thornyDagger", "hungryBlade"];
const MINOR_PREFERENCE = ["roids", "silveredDagger", "ironBracer", "eyeglass", "cake", "rustyDagger", "monocle", "brokenShield", "injectable", "bandaid", "sewingKit"];

// Small seeded generator, so a simulation can be repeated exactly.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The log only matters to people, and copying it slows the search down.
const quiet = (run) => ({ ...run, combat: { ...run.combat, log: [] } });
const act = (run, [action, target], rng) => resolveRound(quiet(run), action, target, rng).at(-1).run;

function options(run) {
  const { enemies, statuses } = run.combat;
  if (isFlinched(statuses)) return [[null]];
  return Object.entries(CLASS_LOGIC[run.classId].actions).flatMap(([id, action]) => {
    if (action.target === "enemy") return enemies.map((e) => [id, e.uid]);
    if (id === "sweep" && enemies.length < 2) return [];
    return [[id]];
  });
}

// Cheap policies used to finish a fight during the search.
const ROLLOUTS = { oldcoot: (run) => cootRollout(run), rascal: (run) => rascalRollout(run), viking: (run) => vikingRollout(run) };
const rolloutAction = (run) => (ROLLOUTS[run.classId] ?? spearmanRollout)(run);

// Peek-a-Boo! finishes or softens a target; Caltrops when several enemies can be plagued; Honed Blade before a hit.
function rascalRollout(run) {
  const { enemies, statuses } = run.combat;
  const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0];
  const has = (list, id) => list.some((s) => s.id === id);
  if (weakest.hp <= playerStats(run).attack - weakest.shield) return ["peekABoo", weakest.uid];
  if (enemies.length > 1 && enemies.some((e) => !has(e.statuses, "plagued"))) return ["toxicCaltrops"];
  if (!has(statuses, "honed")) return ["honedBlade"];
  return ["peekABoo", weakest.uid];
}

function cootRollout(run) {
  const { enemies, statuses } = run.combat;
  const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0];
  const has = (list, id) => list.some((s) => s.id === id);
  const style = process.env.COOT ?? "cloud";
  if (weakest.hp <= playerStats(run).attack - weakest.shield) return ["fireball", weakest.uid];
  if (style !== "blast" && enemies.some((e) => !has(e.statuses, "plagued"))) return ["toxicCloud"];
  if ((style === "guard" || style === "wall") && !has(statuses, "barrier")) return ["barrier"];
  if ((style === "heal" || style === "wall") && !has(statuses, "rejuvenate") && run.hp < playerStats(run).maxVitality) return ["rejuvenate"];
  return ["fireball", weakest.uid];
}

// Axe Throw finishes a weak enemy; Axe Flurry when three or more are left; Strip the toughest foe first; Feast when hurt.
function vikingRollout(run) {
  const { enemies, statuses } = run.combat;
  const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0];
  const has = (list, id) => list.some((s) => s.id === id);
  const stats = playerStats(run);
  if (weakest.hp <= stats.attack - weakest.shield) return ["axeThrow", weakest.uid];
  if (enemies.length > 2) return ["axeFlurry"];
  if (run.hp < stats.maxVitality * 0.6 && !has(statuses, "feast")) return ["feast"];
  const unstripped = enemies.find((e) => !has(e.statuses, "stripped"));
  if (unstripped && !has(statuses, "rage")) return ["strip", unstripped.uid];
  return ["axeThrow", weakest.uid];
}

function spearmanRollout(run) {
  const { enemies, statuses } = run.combat;
  const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0];
  if (enemies.length > 2) return ["sweep"];
  const finishes = weakest.hp <= playerStats(run).attack - weakest.shield;
  if (!finishes && !statuses.some((s) => s.id === "prepare")) return ["prepare"];
  return ["lunge", weakest.uid];
}

// Winning beats everything, then keeping Vitality. A lost or stalled fight still prefers hurting the enemy.
function score(run, startingEnemyHp) {
  if (run.combat.over === "victory") return 1 + run.hp / playerStats(run).maxVitality;
  const left = run.combat.enemies.reduce((sum, e) => sum + e.hp, 0);
  return 0.5 * (1 - left / startingEnemyHp) - (run.combat.over === "defeat" ? 0.5 : 0);
}

export function chooseAction(run, rollouts, rng) {
  const startingEnemyHp = run.combat.enemies.reduce((sum, e) => sum + e.hp, 0);
  let best;
  let bestTotal = -Infinity;
  for (const option of options(run)) {
    let total = 0;
    for (let i = 0; i < rollouts; i++) {
      let next = act(run, option, rng);
      for (let round = 0; round < MAX_ROUNDS && !next.combat.over; round++) next = act(next, rolloutAction(next), rng);
      total += score(next, startingEnemyHp);
    }
    if (total > bestTotal) {
      bestTotal = total;
      best = option;
    }
  }
  return best;
}

// Heal when hurt (and before a boss); otherwise chase EXP and relics, as a player building strength would.
export function chooseDoor(run) {
  const health = run.hp / playerStats(run).maxVitality;
  const beforeBoss = run.level === 6;
  let order = ["mutant", "chest", "cellar", "potion", "standard", "tearoom"];
  if (health < 0.55 || (beforeBoss && health < 0.9)) order = ["tearoom", "chest", "cellar", "potion", "standard", "mutant"];
  else if (health < 0.8) order = ["chest", "cellar", "potion", "standard", "mutant", "tearoom"];
  return order.find((door) => run.doors.includes(door));
}

function visitRoom(run) {
  const offered = (list) => list.find((id) => run.room.offers.includes(id)) ?? run.room.offers[0]; // anything not ranked
  if (run.room.type === "chest") return takeRelic(run, offered(MINOR_PREFERENCE));
  if (run.room.type === "cellar") return takeRelic(run, offered(CURSED_PREFERENCE));
  if (run.room.type === "training") return trainStat(run, offered(["maxVitality", "attack", "crit", "shield", "regen"]));
  const hurt = run.hp / playerStats(run).maxVitality < 0.5;
  return drinkPotion(run, offered(hurt ? ["phoenix", ...POTION_PREFERENCE] : POTION_PREFERENCE));
}

export function playRun(seed, rollouts, classId = "spearman") {
  const dice = seeded(seed * 2 + 1);
  const imagination = seeded(seed * 2 + 2);
  let run = createRun("Bot", classId, dice);
  let tiersCleared = 0;
  const entered = {}; // character on arriving at each later tier
  let finalBoss = null;
  while (run.screen !== "victory" && run.screen !== "gameover") {
    if (run.combat?.round > STALL_ROUNDS && !run.combat.over) return { won: false, tiersCleared, entered, finalBoss, death: `tier ${run.tier} level ${run.level}: stalled` };
    if (run.screen === "combat" && !run.combat.over) {
      const [action, target] = chooseAction(run, rollouts, imagination);
      run = resolveRound(run, action, target, dice).at(-1).run;
    } else if (run.screen === "bossintro") {
      if (run.tier === RULES.finalTier) finalBoss = { level: run.charLevel, ...playerStats(run) };
      run = beginBossFight(run);
    } else if (run.screen === "reward") {
      run = chooseRelic(run, RELIC_PREFERENCE.find((id) => run.relicChoices.includes(id)) ?? run.relicChoices[0]);
    } else if (run.screen === "tierclear") {
      tiersCleared += 1;
      run = descend(run, dice);
      entered[run.tier] = { level: run.charLevel, ...playerStats(run) };
    } else if (run.screen === "doorways") run = enterDoor(run, chooseDoor(run), dice);
    else if (run.screen === "room" && !run.room.done) run = visitRoom(run);
    else if (run.screen === "levelup") run = finishLevelUp(run, dice);
    else run = proceed(run, dice);
  }
  const won = run.screen === "victory";
  if (won) tiersCleared += 1;
  return { won, tiersCleared, entered, finalBoss, death: won ? null : `tier ${run.tier} level ${run.level}: ${run.killedBy.replace(/ [ABC]$/, "")}` };
}
