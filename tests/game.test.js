import assert from "node:assert/strict";
import test from "node:test";
import { CLASSES, ENEMIES, ENEMY_ACTIONS, POINT_VALUES, POTIONS, RELICS, RULES, STATUSES } from "../src/data/config.js";
import { CLOUD_PLAGUE } from "../src/game/characterClass/oldcoot.js";
import { prepareAttack } from "../src/game/characterClass/spearman.js";
import { ragePower, stripPower } from "../src/game/characterClass/viking.js";
import { resolveRound } from "../src/game/combat.js";
import { forecastVitality, rollAttack } from "../src/game/combatRules.js";
import { planEnemyTurns, validActions } from "../src/game/enemyAI.js";
import { addBuff, beginBossFight, chooseRelic, completeEvent, createEnemy, createRun, createTierRun, descend, drinkPotion, enterDoor, finishLevelUp, grantRelic, proceed, rerollDoors, takeRelic, trainStat } from "../src/game/run.js";
import { gainExp, playerStats } from "../src/game/stats.js";

const never = () => 0.999; // no crits; picks the last option
const last = (frames) => frames.at(-1).run;

function fight(enemies, overrides = {}) {
  const run = createRun("T", "spearman", () => 0);
  run.combat.enemies = enemies;
  delete run.combat.intents; // planned for the enemies createRun made, not these
  return Object.assign(run, overrides);
}
const foe = (type, extra = {}) => ({ uid: `${type}-${extra.n ?? 0}`, type, name: type, hp: 50, maxVitality: 50, shield: 0, attack: 6, crit: 0, statuses: [], ...extra });
// Spearman and Rascal expectations follow config.js, so retuning their stats does not break them.
const SPEAR = CLASSES.spearman.base;
const RASCAL = CLASSES.rascal.base;

test("level 1 is a standard fight with base stats", () => {
  const run = createRun("T", "spearman");
  assert.equal(run.combat.type, "standard");
  assert.deepEqual(playerStats(run), { ...SPEAR });
});

test("level up matches the tier 1 baseline, carries EXP and raises current Vitality", () => {
  const run = createRun("T", "spearman");
  run.hp = 10;
  run.exp = 2;
  gainExp(run, 2);
  assert.equal(run.charLevel, 1);
  assert.equal(run.exp, 1);
  assert.equal(run.hp, 22); // 10 + 6 from the level, then 25% of 24
  assert.deepEqual(playerStats(run), { maxVitality: 24, shield: 2, attack: 8, crit: 24, regen: 0 });
});

test("crit is 150% rounded up, then Shield applies", () => {
  const run = fight([foe("gnome", { shield: 2 })]);
  run.relics = ["rustyDagger"]; // attack 7
  const frames = resolveRound(run, "lunge", "gnome-0", () => 0);
  assert.equal(frames[0].run.combat.enemies[0].hp, 50 - (Math.ceil((SPEAR.attack + RELICS.rustyDagger.mods.attack) * RULES.critMultiplier) - 2));
});

test("sweep hits everyone with Attack minus the player's Shield", () => {
  const run = fight([foe("rabbit"), foe("rabbit", { n: 1 })]);
  const frames = resolveRound(run, "sweep", null, never);
  assert.deepEqual(
    frames[0].run.combat.enemies.map((e) => e.hp),
    [50 - (SPEAR.attack - SPEAR.shield), 50 - (SPEAR.attack - SPEAR.shield)],
  );
});

test("parry deflects only the first attack and ignores Shield for it", () => {
  const run = fight([foe("gnome", { attack: 10 }), foe("gnome", { n: 1, attack: 10 })]);
  // never => picks last gnome action (Drink); force Toss (index 1 of 3)
  const end = last(resolveRound(run, "parry", null, () => 0.5));
  // deflect = ceil((6+1)/2) = 4 -> first takes 10-4=6, second 10-1=9
  const deflect = Math.ceil((SPEAR.attack + SPEAR.shield) / 2);
  assert.equal(end.hp, SPEAR.maxVitality - (10 - deflect) - (10 - SPEAR.shield));
  assert.deepEqual(
    end.combat.enemies.map((e) => e.hp),
    [50 - deflect, 50],
  );
});

test("prepare lasts through the next round only", () => {
  const run = fight([foe("gnome", { attack: 0 })]);
  const a = last(resolveRound(run, "prepare", null, never));
  assert.equal(playerStats(a).attack, SPEAR.attack + prepareAttack(run));
  assert.equal(playerStats(a).crit, SPEAR.crit + STATUSES.prepare.mods.crit);
  const b = last(resolveRound(a, "lunge", "gnome-0", never));
  assert.equal(playerStats(b).attack, SPEAR.attack);
});

test("Seed Spin deals 1 through Shield and is not reused while active", () => {
  const run = fight([foe("treant")]);
  const end = last(resolveRound(run, "parry", null, never));
  // parried, so the 1 damage is fully deflected
  assert.equal(end.hp, SPEAR.maxVitality);
  const open = last(resolveRound(run, "prepare", null, never));
  assert.equal(open.hp, SPEAR.maxVitality - 1);
  assert.ok(!validActions(open.combat.enemies[0], open).includes("seedSpin"));
});

test("AI never picks invalid actions", () => {
  const run = fight([foe("rabbit")]);
  assert.deepEqual(validActions(run.combat.enemies[0], run), ["bounce"]);
});

test("winning grants EXP and Continue opens three unique doors", () => {
  const run = fight([foe("rabbit", { hp: 1 })]);
  const end = last(resolveRound(run, "lunge", "rabbit-0", never));
  assert.equal(end.combat.over, "victory");
  assert.equal(end.exp, 1);
  for (let i = 0; i < 200; i++) {
    const next = proceed(end);
    assert.equal(new Set(next.doors).size, 3);
  }
});

test("a new run starts with the configured Divining Rods, and a boss win adds one", () => {
  const run = createRun("T", "spearman", () => 0);
  assert.equal(run.divingRods, RULES.divingRods);
  const boss = fight([foe("rabbit", { hp: 1 })]);
  boss.combat.type = "boss";
  const end = last(resolveRound(boss, "lunge", "rabbit-0", never));
  assert.equal(end.divingRods, RULES.divingRods + RULES.divingRods);
});

test("a Divining Rod re-rolls the doorways once; with none left nothing changes", () => {
  const run = createRun("T", "spearman", () => 0);
  Object.assign(run, { screen: "doorways", doors: ["chest", "potion", "tearoom"], divingRods: 1 });
  const next = rerollDoors(run, () => 0.5);
  assert.equal(next.divingRods, 0);
  assert.equal(new Set(next.doors).size, 3);
  assert.equal(run.divingRods, 1, "the previous run is not mutated");
  assert.equal(
    rerollDoors(next, () => 0.5),
    next,
  );
});

test("death records the killer", () => {
  const run = fight([foe("gnome", { attack: 99 })], { hp: 1 });
  const end = last(resolveRound(run, "prepare", null, () => 0.5));
  assert.equal(end.combat.over, "defeat");
  assert.equal(proceed(end).screen, "gameover");
  assert.equal(end.killedBy, "gnome");
});

test("Fairy Bottle prevents one fatal blow, fully heals and breaks", () => {
  const run = fight([foe("gnome", { attack: 99 })], { hp: 5, relics: ["fairyBottle"], acquired: ["fairyBottle"] });
  const end = last(resolveRound(run, "prepare", null, () => 0.5));
  assert.equal(end.hp, playerStats(run).maxVitality);
  assert.deepEqual(end.relics, []);
});

test("potion buffs last the next 2 levels, 4 with the Sewing Kit", () => {
  for (const [kit, levels] of [
    [false, 2],
    [true, 4],
  ]) {
    const run = createRun("T", "spearman");
    Object.assign(run, { screen: "room", level: 3, room: { type: "potion", done: false, offers: ["ember"], messages: [] } });
    const r = drinkPotion(run, "ember");
    if (kit) grantRelic(r, "sewingKit");
    for (let i = 0; i < levels; i++) {
      assert.equal(playerStats(r).attack, SPEAR.attack + POTIONS.ember.mods.attack);
      completeEvent(r);
    }
    assert.equal(playerStats(r).attack, SPEAR.attack);
  }
});

test("cake heals, and its buff lasts to the end of the next event", () => {
  const run = createRun("T", "spearman");
  run.hp = 3;
  grantRelic(run, "cake");
  completeEvent(run);
  assert.equal(run.hp, 3 + Math.ceil(SPEAR.maxVitality * RELICS.cake.onPickup.heal)); // 3 + half of Max Vitality, rounded up
  assert.equal(playerStats(run).attack, SPEAR.attack + RELICS.cake.onPickup.buff.mods.attack);
  completeEvent(run);
  assert.equal(playerStats(run).attack, SPEAR.attack);
  addBuff(run, { id: "x", name: "x", text: "x", mods: { attack: 1 }, duration: 1 });
});

test("a full run reaches the boss and Game Complete", () => {
  let run = createRun("T", "spearman");
  for (let guard = 0; guard < 200 && run.screen !== "victory"; guard++) {
    if (run.screen === "combat" && !run.combat.over) {
      run.combat.enemies.forEach((e) => {
        e.hp = 1;
        e.shield = 0;
        e.statuses = [];
      });
      run = last(resolveRound(run, "sweep", null, never));
    } else if (run.screen === "levelup") run = finishLevelUp(run);
    else if (run.screen === "tierclear") run = descend(run);
    else if (run.screen === "reward") run = chooseRelic(run, run.relicChoices[0]);
    else if (run.screen === "bossintro") run = beginBossFight(run);
    else if (run.screen === "doorways") run = enterDoor(run, run.doors[0]);
    else if (run.screen === "room" && !run.room.done) run = { chest: takeRelic, cellar: takeRelic, potion: drinkPotion, training: trainStat }[run.room.type](run, run.room.offers[0]);
    else run = proceed(run);
  }
  assert.equal(run.screen, "victory");
  assert.equal(run.levelsCleared, RULES.finalTier * RULES.finalLevel);
  // Tiers 1 and 2 bosses each give a Major Relic; the final boss does not.
  assert.equal(run.acquired.filter((id) => ["fairyBottle", "gauntlet", "kunai", "acupuncture", "tome"].includes(id)).length, 2);
});

test("a new tier fully heals, drops temporary buffs and keeps relics", () => {
  const run = createRun("T", "spearman");
  Object.assign(run, { screen: "tierclear", level: 7, hp: 2, relics: ["monocle"], acquired: ["monocle"] });
  addBuff(run, { id: "ember", name: "Ember", text: "+3 Attack", mods: { attack: 3 }, duration: 2 });
  const next = descend(run);
  assert.equal(next.tier, 2);
  assert.equal(next.level, 1);
  assert.equal(next.hp, playerStats(next).maxVitality);
  assert.deepEqual(next.buffs, []);
  assert.deepEqual(next.relics, ["monocle"]);
});

test("Tier 2 fights have the right line-ups", () => {
  const groups = new Set();
  for (let i = 0; i < 100; i++) {
    const run = createTierRun("T", "spearman", 2);
    groups.add(run.combat.enemies.map((e) => e.type).join("+"));
    run.screen = "doorways";
    run.level = 6;
    Object.assign(run, { screen: "room", room: { done: true }, combat: null });
    assert.ok(
      ["merman+mermaid", "orca"].includes(
        proceed(run)
          .combat.enemies.map((e) => e.type)
          .join("+"),
      ),
    );
  }
  assert.deepEqual([...groups].sort(), ["clam+diver", "jellyfish+jellyfish+jellyfish", "mudCrab+hermitCrab"]);
});

test("support moves are only used when they can do something", () => {
  const run = fight([foe("mermaid"), foe("merman")]);
  assert.ok(!validActions(run.combat.enemies[0], run).includes("soothingTide"));
  run.combat.enemies[1].hp = 1;
  assert.ok(validActions(run.combat.enemies[0], run).includes("soothingTide"));
});

test("only crit specialists may have more than 15% base crit", () => {
  for (const [id, enemy] of Object.entries(ENEMIES)) {
    if (!enemy.critSpecialist) assert.ok(enemy.crit <= RULES.enemyCritCap, `${id}: ${enemy.crit}`);
  }
});

test("Zapped adds 4 to incoming attacks, and leaves Shield alone", () => {
  const run = fight([foe("jellyfish", { attack: 4 })]);
  run.combat.statuses = [{ id: "zapped", rounds: 3 }];
  assert.equal(playerStats(run).shield, SPEAR.shield);
  const end = last(resolveRound(run, "prepare", null, () => 0.1));
  assert.equal(end.hp, SPEAR.maxVitality - (4 + STATUSES.zapped.mods.susceptible - SPEAR.shield));
});

test("susceptible also applies to attacks on enemies", () => {
  const run = fight([foe("gnome", { statuses: [{ id: "zapped", rounds: 3 }] })]);
  const [first] = resolveRound(run, "lunge", "gnome-0", never);
  assert.equal(first.run.combat.enemies[0].hp, 50 - (SPEAR.attack + STATUSES.zapped.mods.susceptible));
});

test("Shield can fully block a boosted attack", () => {
  const run = fight([foe("jellyfish", { attack: 4 })], { relics: [], charLevel: 10 });
  run.hp = 20;
  run.combat.statuses = [{ id: "zapped", rounds: 3 }];
  assert.ok(playerStats(run).shield >= 9);
  assert.equal(last(resolveRound(run, "prepare", null, () => 0.1)).hp, 20);
});

test("a boss waits behind the intro screen until the player continues", () => {
  const run = createRun("T", "spearman");
  Object.assign(run, { screen: "room", level: 6, room: { done: true }, combat: null });
  const intro = proceed(run);
  assert.equal(intro.screen, "bossintro");
  assert.deepEqual(resolveRound(intro, "prepare", null), []);
  assert.equal(beginBossFight(intro).screen, "combat");
});

test("enemies commit before the player acts", () => {
  // A full-health rabbit cannot choose Graze, even though the player's hit lands first.
  const run = fight([foe("rabbit")]);
  const end = last(resolveRound(run, "lunge", "rabbit-0", () => 0.999));
  assert.ok(end.combat.log.some((l) => l.text.includes("Bunny Bounce")));
  assert.equal(end.combat.enemies[0].hp, 44);
});

test("an enemy that can kill always takes the killing blow", () => {
  const run = fight([foe("gnome")], { hp: 5 }); // Toss: 6 attack - 1 Shield = 5
  for (const roll of [0, 0.5, 0.999]) assert.equal(planEnemyTurns(run, () => roll)[0].action, "toss");
  run.hp = 6;
  assert.equal(planEnemyTurns(run, () => 0.999)[0].action, "drink");
});

test("two enemies do not plan the same debuff", () => {
  const run = fight([foe("jellyfish"), foe("jellyfish", { n: 1 })]);
  const plan = planEnemyTurns(run, () => 0.5); // the middle option is Zap
  assert.deepEqual(
    plan.map((p) => p.action),
    ["zap", "sting"],
  );
});

test("a support move on a defeated ally has no effect", () => {
  const run = fight([foe("rabbit", { hp: 1 }), foe("rabbit", { n: 1 })]);
  const end = last(resolveRound(run, "lunge", "rabbit-0", () => 0.2)); // rabbit B picks Bunny Hops
  assert.equal(end.combat.enemies.length, 1);
  assert.ok(end.combat.log.some((l) => l.text.includes("has no effect")));
});

test("Prepare's Attack bonus grows with level", () => {
  const run = fight([foe("gnome", { attack: 0 })], { charLevel: 6 });
  const next = last(resolveRound(run, "prepare", null, never));
  assert.equal(playerStats(next).attack, playerStats(run).attack + prepareAttack(run));
});

test("Prepare rounds half levels down", () => {
  const run = fight([foe("gnome", { attack: 0 })], { charLevel: 3 });
  const next = last(resolveRound(run, "prepare", null, never));
  assert.equal(playerStats(next).attack, playerStats(run).attack + prepareAttack(run));
});

test("crit above 100% is the chance to double instead", () => {
  assert.deepEqual(
    rollAttack(10, 110, () => 0.099),
    { isCrit: true, isDouble: true, damage: 20 },
  );
  assert.deepEqual(
    rollAttack(10, 110, () => 0.1),
    { isCrit: true, isDouble: false, damage: 15 },
  );
  assert.equal(rollAttack(10, 100, () => 0).damage, 15);
});

test("a Secret Tome picked from a boss reward shows the Level Up screen before the next stop", () => {
  const run = createRun("T", "spearman", () => 0);
  Object.assign(run, { screen: "reward", tier: 1, level: 7, relicChoices: ["tome", "kunai"] });
  run.combat = { ...run.combat, rewards: [], over: "victory", type: "boss" };
  const picked = chooseRelic(run, "tome");
  assert.equal(picked.screen, "levelup");
  assert.equal(picked.levelUp.level, picked.charLevel);
  const next = finishLevelUp(picked);
  assert.equal(next.levelUp, null);
  assert.equal(next.screen, "tierclear");
});

test("the final boss goes straight to victory, with no Level Up or relic choice", () => {
  const run = fight([foe("fireDragon", { hp: 1 })], { level: 7, tier: RULES.finalTier, screen: "combat" });
  run.combat.type = "boss";
  run.charLevel = 1;
  run.exp = RULES.expPerLevel - 1; // the boss's EXP would level the character up
  const won = last(resolveRound(run, "lunge", "fireDragon-0", never));
  const next = proceed(won);
  assert.equal(next.screen, "victory");
  assert.equal(next.levelUp, null);
  assert.deepEqual(next.relicChoices, []);
});

test("a beaten boss offers two relics and only one can be taken", () => {
  const run = fight([foe("treant", { hp: 1 })], { level: 7 });
  run.combat.type = "boss";
  const won = last(resolveRound(run, "lunge", "treant-0", never));
  assert.deepEqual(won.relics, []);
  const reward = finishLevelUp(proceed(won));
  assert.equal(reward.screen, "reward");
  assert.equal(new Set(reward.relicChoices).size, 2);
  const [first, second] = reward.relicChoices;
  const next = finishLevelUp(chooseRelic(reward, first)); // a Secret Tome first shows its Level Up
  assert.equal(next.screen, "tierclear");
  assert.deepEqual(next.relics, [first]);
  assert.equal(chooseRelic(next, second), next);
});

const afflict = (id) => [{ id, rounds: 3 }];

test("a flinching player misses the turn, then recovers", () => {
  const run = fight([foe("gnome", { attack: 0 })]);
  run.combat.statuses = afflict("flinch");
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.combat.enemies[0].hp, 50);
  assert.deepEqual(end.combat.statuses, []);
});

test("a flinching enemy does not act", () => {
  const run = fight([foe("gnome", { attack: 10, statuses: afflict("flinch") })]);
  const end = last(resolveRound(run, "prepare", null, () => 0.5));
  assert.equal(end.hp, SPEAR.maxVitality);
  assert.deepEqual(end.combat.enemies[0].statuses, []);
});

test("reflection blocks and returns up to its value, after Shield", () => {
  const R = STATUSES.reflection.mods.reflect;
  for (const [attack, taken, returned] of [
    [10, 10 - SPEAR.shield - R, R],
    [3, 0, 3 - SPEAR.shield],
  ]) {
    const run = fight([foe("gnome", { attack })]);
    run.combat.statuses = afflict("reflection");
    const end = last(resolveRound(run, "prepare", null, () => 0.5));
    assert.equal(end.hp, SPEAR.maxVitality - taken);
    assert.equal(end.combat.enemies[0].hp, 50 - returned);
  }
});

test("an enemy with reflection hurts the attacker, unless the blow wins the fight", () => {
  const R = STATUSES.reflection.mods.reflect;
  const guarded = (hp) => fight([foe("gnome", { hp, attack: 0, statuses: afflict("reflection") })]);
  const hurt = resolveRound(guarded(50), "lunge", "gnome-0", never)[0].run;
  assert.equal(hurt.hp, SPEAR.maxVitality - R);
  assert.equal(hurt.combat.enemies[0].hp, 50 - (SPEAR.attack - R));
  const won = last(resolveRound(guarded(1), "lunge", "gnome-0", () => 0.5));
  assert.equal(won.combat.over, "victory");
  assert.equal(won.hp, SPEAR.maxVitality);
});

test("Plague ignores defences, Itch is reduced by half of Shield, both at the end of the turn", () => {
  // Itch loses half of Shield (rounded down) from the status's Itchy value; a +4 buff raises Shield by 4.
  for (const bonus of [0, 4]) {
    const run = fight([foe("gnome", { attack: 0 })]);
    if (bonus) addBuff(run, { id: "x", name: "x", text: "x", mods: { shield: bonus }, duration: 1 });
    run.combat.statuses = [...afflict("plagued"), ...afflict("itchy"), ...afflict("reflection")];
    const shield = SPEAR.shield + bonus;
    const itch = Math.max(0, STATUSES.itchy.mods.itchy - Math.floor(shield / 2));
    const end = last(resolveRound(run, "parry", null, never));
    assert.equal(end.hp, SPEAR.maxVitality - STATUSES.plagued.mods.plagued - itch);
  }
});

test("status damage can defeat the player or finish an enemy", () => {
  const dying = fight([foe("gnome")], { hp: 2 });
  dying.combat.statuses = afflict("plagued");
  const lost = last(resolveRound(dying, "prepare", null, never));
  assert.equal(lost.combat.over, "defeat");
  assert.equal(lost.killedBy, "Plague");

  const sick = fight([foe("gnome", { hp: 2, attack: 0, statuses: afflict("plagued") })]);
  assert.equal(last(resolveRound(sick, "prepare", null, () => 0.5)).combat.over, "victory"); // 0.5 picks Toss, not a heal
});

test("no status damage is taken on the turn that wins", () => {
  const run = fight([foe("gnome", { hp: 1 })], { hp: 1 });
  run.combat.statuses = afflict("plagued");
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.combat.over, "victory");
  assert.equal(end.hp, 1);
});

// Drink on the potion shelf, then walk into a fight.
function fightAfterDrinking(potion) {
  const run = createRun("T", "spearman");
  Object.assign(run, { screen: "room", level: 2, combat: null, room: { type: "potion", done: false, offers: [potion], messages: [] } });
  const next = proceed(drinkPotion(run, potion));
  next.doors = ["standard"];
  return enterDoor(next, "standard", () => 0.999);
}

test("Guardian's Rest opens fights with Reflection 2 for 2 rounds", () => {
  const run = fightAfterDrinking("guardian");
  const { opening } = POTIONS.guardian;
  assert.deepEqual(run.combat.statuses, [{ id: "reflection", mods: opening.mods, rounds: opening.rounds }]);
});

test("Toxic Goop and Histamine Spray put their status on whatever the player attacks", () => {
  for (const [potion, status, mods] of [
    ["goop", "plagued", POTIONS.goop.onAttack.mods],
    ["histamine", "itchy", POTIONS.histamine.onAttack.mods],
  ]) {
    const run = fightAfterDrinking(potion);
    run.combat.enemies = [foe("rabbit"), foe("rabbit", { n: 1 })];
    const [first] = resolveRound(run, "lunge", "rabbit-0", never);
    const [hit, missed] = first.run.combat.enemies;
    assert.deepEqual(hit.statuses, [{ id: status, rounds: STATUSES[status].rounds, mods }]);
    assert.deepEqual(missed.statuses, []);
    const [swept] = resolveRound(run, "sweep", null, never);
    assert.ok(swept.run.combat.enemies.every((e) => e.statuses.length === 1));
  }
});

test("each Tier 1 boss can be picked", () => {
  const bossAt = (rng) => {
    const run = createRun("T", "spearman");
    Object.assign(run, { screen: "room", level: 6, room: { done: true }, combat: null });
    return proceed(run, rng).combat.enemies[0].type;
  };
  assert.equal(
    bossAt(() => 0),
    "treant",
  );
  assert.equal(bossAt(never), "ivy");
});

test("the ivy's needles and vines deal 1 and leave Itchy 3 or Plagued 3", () => {
  for (const [roll, id] of [
    [0, "itchy"],
    [0.3, "plagued"],
  ]) {
    const run = fight([foe("ivy")]);
    const end = last(resolveRound(run, "prepare", null, () => roll));
    const move = ENEMY_ACTIONS[id === "itchy" ? "grapple" : "toxicShot"];
    assert.deepEqual(end.combat.statuses.find((s) => s.id === id).mods, move.debuffMods);
    assert.equal(end.hp, SPEAR.maxVitality - move.fixedDamage);
  }
});

test("an enemy never repeats a debuff the player has, but can add a different one", () => {
  const run = fight([foe("ivy")]);
  run.combat.statuses = [{ id: "itchy", rounds: 2 }];
  const options = validActions(run.combat.enemies[0], run);
  assert.ok(!options.includes("grapple"));
  assert.ok(options.includes("toxicShot"));
});

test("chum gives every ally +75% crit for three rounds", () => {
  const run = fight([foe("orca"), foe("jellyfish", { attack: 0 })]);
  // 0.4 picks Chum Bucket from the orca's three moves
  const end = last(resolveRound(run, "prepare", null, () => 0.4));
  for (const e of end.combat.enemies)
    assert.deepEqual(
      e.statuses.find((s) => s.id === "chum"),
      { id: "chum", rounds: STATUSES.chum.rounds - 1 }, // one round-end gone
    );
});

test("Wiggle Wiggle summons a jellyfish, up to three enemies", () => {
  const run = fight([foe("orca")]);
  let next = last(resolveRound(run, "prepare", null, never));
  assert.deepEqual(
    next.combat.enemies.map((e) => e.name),
    ["orca", "Jellyfish A"],
  );
  next.hp = SPEAR.maxVitality;
  next = last(resolveRound(next, "prepare", null, never));
  assert.equal(next.combat.enemies.length, RULES.maxEnemies);
  assert.equal(new Set(next.combat.enemies.map((e) => e.uid)).size, RULES.maxEnemies);
  assert.ok(!validActions(next.combat.enemies[0], next).includes("wiggle"));
});

const room = (type, offers, extra = {}) => Object.assign(createRun("T", "spearman"), { screen: "room", level: 3, combat: null, room: { type, done: false, offers, messages: [] }, ...extra });

test("a Small Chest offers two relics and only one can be taken", () => {
  const run = createRun("T", "spearman");
  Object.assign(run, { screen: "doorways", doors: ["chest"] });
  const open = enterDoor(run, "chest");
  assert.equal(new Set(open.room.offers).size, 2);
  const [first, second] = open.room.offers;
  const taken = takeRelic(open, first);
  assert.deepEqual(taken.relics, [first]);
  assert.equal(takeRelic(taken, second), taken);
});

test("the new minor relics only appear from Tier 2", () => {
  const offered = (tier) => {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const run = createRun("T", "spearman");
      Object.assign(run, { tier, screen: "doorways", doors: ["chest"] });
      for (const id of enterDoor(run, "chest").room.offers) seen.add(id);
    }
    return ["silveredDagger", "eyeglass", "ironBracer"].filter((id) => seen.has(id)).length;
  };
  assert.equal(offered(1), 0);
  assert.equal(offered(2), 3);
});

test("Alchemist's Tonic blocks debuffs for the next 2 events, though the hit still lands", () => {
  const drunk = drinkPotion(room("potion", ["tonic"]), "tonic");
  const run = fight([foe("ivy")], { buffs: drunk.buffs });
  const end = last(resolveRound(run, "prepare", null, () => 0));
  assert.equal(end.hp, SPEAR.maxVitality - ENEMY_ACTIONS.grapple.fixedDamage);
  assert.ok(!end.combat.statuses.some((s) => s.id === "itchy"));
  completeEvent(drunk);
  assert.equal(drunk.buffs.length, 1);
  completeEvent(drunk);
  assert.equal(drunk.buffs.length, 0);
});

test("Phoenix Tear heals fully and removes active buffs but keeps relics", () => {
  const run = room("potion", ["phoenix"], { hp: 2, relics: ["monocle"] });
  addBuff(run, { id: "ember", name: "Ember", text: "+3 Attack", mods: { attack: 3 }, duration: 2 });
  const end = drinkPotion(run, "phoenix");
  assert.equal(end.hp, SPEAR.maxVitality);
  assert.deepEqual(end.buffs, []);
  assert.deepEqual(end.relics, ["monocle"]);
});

// Coot expectations follow config.js, so retuning its stats does not break them.
const { maxVitality: cootHp, attack: cootAttack, regen: cootRegen } = CLASSES.oldcoot.base;
const regenHeal = (bonus = 0) => Math.max(1, Math.floor((cootHp * (cootRegen + bonus)) / 100));

const coot = (enemies, overrides = {}) => {
  const run = createRun("C", "oldcoot", () => 0);
  run.combat.enemies = enemies;
  delete run.combat.intents; // planned for the enemies createRun made, not these
  return Object.assign(run, overrides);
};

test("Fireball hits one enemy and the round ends with regen", () => {
  const run = coot([foe("gnome", { attack: 5, shield: 2 })]);
  const end = last(resolveRound(run, "fireball", "gnome-0", () => 0.5));
  assert.equal(end.combat.enemies[0].hp, 50 - (cootAttack - 2));
  assert.equal(end.hp, cootHp - 5 + regenHeal());
});

test("Toxic Cloud hits all for a fifth of Regen and leaves Plagued 3", () => {
  const run = coot([foe("gnome", { attack: 0 }), foe("gnome", { n: 1, attack: 0 })]);
  const end = last(resolveRound(run, "toxicCloud", null, () => 0.5));
  for (const enemy of end.combat.enemies) {
    assert.equal(enemy.hp, 50 - Math.floor(cootRegen / 5) - CLOUD_PLAGUE); // a fifth of Regen from the cloud, the plague at the end of its turn
    assert.equal(enemy.statuses.find((s) => s.id === "plagued").mods.plagued, CLOUD_PLAGUE);
  }
});

test("Barrier blocks one attack with its debuff, then is gone", () => {
  const run = coot([foe("ivy", { attack: 5 }), foe("clam", { attack: 5 })]);
  const end = last(resolveRound(run, "barrier", null, () => 0)); // ivy opens with Grapple
  assert.equal(end.combat.statuses.length, 0);
  assert.equal(end.hp, cootHp - 5 + regenHeal()); // only the clam's hit lands, then regen
});

test("Barrier soaks up Plague before anything else", () => {
  const run = coot([foe("gnome", { attack: 4 })]);
  run.combat.statuses = [{ id: "plagued", rounds: 3 }];
  const end = last(resolveRound(run, "barrier", null, () => 0.5));
  assert.equal(end.hp, cootHp - 4 + regenHeal());
  assert.ok(!end.combat.statuses.some((s) => s.id === "barrier"));
});

test("Barrier expires after three rounds if nothing hits it", () => {
  let run = coot([foe("gnome", { attack: 0 })]);
  run = last(resolveRound(run, "barrier", null, () => 0));
  for (let i = 0; i < 2; i++) {
    assert.ok(run.combat.statuses.some((s) => s.id === "barrier"));
    run = last(resolveRound(run, "fireball", "gnome-0", () => 0));
  }
  assert.ok(!run.combat.statuses.some((s) => s.id === "barrier"));
});

test("Rejuvenate only raises Regen, for three rounds", () => {
  const run = coot([foe("gnome", { attack: 0 })], { hp: 1 });
  let next = last(resolveRound(run, "rejuvenate", null, never));
  const bonus = STATUSES.rejuvenate.mods.regen;
  assert.equal(next.hp, 1 + regenHeal(bonus)); // no heal on cast, only the round-end regen
  assert.equal(playerStats(next).regen, cootRegen + bonus);
  for (let i = 0; i < 2; i++) next = last(resolveRound(next, "fireball", "gnome-0", never));
  assert.equal(playerStats(next).regen, cootRegen);
});

test("health bar forecast: status damage first, then regen up to the maximum", () => {
  const sick = [
    { id: "plagued", rounds: 3, mods: { plagued: 3 } },
    { id: "itchy", rounds: 3 },
  ];
  assert.deepEqual(forecastVitality({ hp: 15, maxVitality: 20, statuses: sick, shield: 0 }), { damage: 6, heal: 0 });
  assert.deepEqual(forecastVitality({ hp: 5, maxVitality: 20, statuses: [], shield: 0, regen: 35 }), { damage: 0, heal: 7 });
  assert.deepEqual(forecastVitality({ hp: 19, maxVitality: 20, statuses: sick, shield: 0, regen: 50 }), { damage: 6, heal: 7 });
  assert.deepEqual(forecastVitality({ hp: 4, maxVitality: 20, statuses: sick, shield: 0, regen: 50 }), { damage: 4, heal: 0 });
  assert.deepEqual(forecastVitality({ hp: 15, maxVitality: 20, statuses: [...sick, { id: "barrier", rounds: 2 }], shield: 0 }), { damage: 3, heal: 0 });
});

const lavaFight = (enemy) => {
  const run = createTierRun("T", "spearman", 3);
  run.combat.type = "boss";
  run.combat.enemies = [createEnemy(enemy, "boss")];
  return run;
};

test("the Fire Dragon summons its Fire Elemental once, at half Vitality", () => {
  const run = lavaFight("fireDragon");
  const dragon = run.combat.enemies[0];
  assert.ok(!validActions(dragon, run).includes("summonElemental"));
  dragon.hp = Math.floor(dragon.maxVitality / 2);
  assert.equal(planEnemyTurns(run, never)[0].action, "summonElemental");
  delete run.combat.intents; // set up after the round was planned, so plan again
  const next = last(resolveRound(run, "prepare", null, never));
  assert.equal(next.combat.enemies[1].name, "Fire Elemental");
  next.combat.enemies = [next.combat.enemies[0]]; // even once the elemental has fallen
  assert.ok(!validActions(next.combat.enemies[0], next).includes("summonElemental"));
});

test("Deadly Claws puts Plague on the next attack only", () => {
  const run = lavaFight("fireDragon");
  run.combat.enemies[0].statuses = [{ id: "deadlyClaws", rounds: 99 }];
  run.combat.enemies[0].shield = 0;
  run.hp = 200;
  delete run.combat.intents;
  const next = last(resolveRound(run, "prepare", null, never));
  assert.ok(next.combat.statuses.some((s) => s.id === "plagued"));
  assert.ok(!next.combat.enemies[0].statuses.some((s) => s.id === "deadlyClaws"));
});

test("an enemy Barrier stops a cloud's damage and its Plague", () => {
  const run = createTierRun("T", "oldcoot", 3);
  run.combat.enemies = [createEnemy("fireSpirit", "spirit")];
  run.combat.enemies[0].statuses = [{ id: "barrier", rounds: 3 }];
  const next = last(resolveRound(run, "toxicCloud", null, never));
  assert.equal(next.combat.enemies[0].hp, run.combat.enemies[0].hp);
  assert.ok(!next.combat.enemies[0].statuses.some((s) => s.id === "plagued" || s.id === "barrier"));
});

test("a Flame Rite with no ally left makes the caster flinch", () => {
  const run = createTierRun("T", "spearman", 3);
  run.combat.enemies = [createEnemy("fireSpirit", "spirit"), createEnemy("flamePixie", "pixie")];
  run.combat.enemies[0].hp = 10;
  run.combat.enemies[1].hp = 1;
  run.combat.enemies[1].shield = 0;
  // Make the Rite the only choice, then kill its target before it is cast.
  run.combat.enemies[0].statuses = [{ id: "barrier", rounds: 3 }];
  delete run.combat.intents;
  assert.equal(planEnemyTurns(run, never)[0].action, "flameRite");
  const next = last(resolveRound(run, "lunge", "pixie", never));
  assert.equal(next.combat.enemies.length, 1);
  assert.equal(next.combat.enemies[0].hp, 10);
  assert.ok(next.combat.enemies[0].statuses.some((s) => s.id === "flinch"));
});

test("the moves shown before a round are the ones the enemies carry out", () => {
  const run = fight([foe("rabbit")]);
  run.combat.intents = planEnemyTurns(run, () => 0.5);
  const [{ action: planned }] = run.combat.intents;
  assert.ok(planned, "the rabbit has a move to show");
  // Rolls that would plan something else must not change what is shown and carried out.
  const end = last(resolveRound(run, "lunge", "rabbit-0", () => 0.999));
  assert.ok(end.combat.log.some((l) => l.text.includes(ENEMY_ACTIONS[planned].name)));
  // The next round's moves are committed at the end of this one.
  assert.equal(end.combat.intents.length, end.combat.enemies.length);
  assert.equal(end.combat.intents[0].uid, "rabbit-0");
});

test("the Training Room offers only stats the class can grow, and trains one point of it", () => {
  const run = enterDoor(Object.assign(createRun("T", "spearman"), { screen: "doorways", doors: ["training"] }), "training");
  assert.equal(run.screen, "room");
  assert.deepEqual(run.room.offers, ["maxVitality", "shield", "attack", "crit"]);
  assert.equal(trainStat(run, "regen"), run, "the Spearman cannot train Regen");
  const next = trainStat(run, "attack");
  assert.equal(playerStats(next).attack, playerStats(run).attack + POINT_VALUES.attack);
  assert.equal(next.room.done, true);
  assert.equal(trainStat(next, "crit"), next, "one stat per visit");
});

test("training Vitality raises current Vitality by the same amount", () => {
  const run = enterDoor(Object.assign(createRun("T", "spearman"), { screen: "doorways", doors: ["training"] }), "training");
  const next = trainStat(run, "maxVitality");
  assert.equal(next.hp, run.hp + POINT_VALUES.maxVitality);
});

test("the Training Room is offered at most once per tier", () => {
  let seed = 7;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const run = Object.assign(createRun("T", "spearman"), { screen: "doorways", divingRods: 500, doors: [] });
  let offered = 0;
  for (let i = 0; i < 300; i++) {
    const next = rerollDoors(run, rng);
    if (next.doors.includes("training")) offered++;
    Object.assign(run, next, { screen: "doorways", divingRods: 500 });
  }
  assert.equal(offered, 1);
  assert.equal(run.trainingTier, run.tier);
});

// Rascal expectations follow config.js, so retuning its stats or tuning does not break them.
const rascal = (enemies, overrides = {}) => {
  const run = createRun("R", "rascal", () => 0);
  run.combat.enemies = enemies;
  delete run.combat.intents; // planned for the enemies createRun made, not these
  return Object.assign(run, overrides);
};
const logText = (run) => run.combat.log.map((l) => l.text).join("\n");

test("Peek-a-Boo! strikes for Attack minus the Rascal's level and leaves the enemy Flinching", () => {
  const run = rascal([foe("gnome", { attack: 0 })]);
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }]; // the gnome bides its time this round
  const { attack } = playerStats(run);
  const end = last(resolveRound(run, "peekABoo", "gnome-0", never));
  assert.equal(end.combat.enemies[0].hp, 50 - Math.max(0, attack - run.charLevel));
  assert.ok(!end.combat.enemies[0].statuses.some((s) => s.id === "itchy"));
});

test("Peek-a-Boo! makes the enemy lose its next turn", () => {
  const run = rascal([foe("gnome", { attack: 10 })]);
  run.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  const end = last(resolveRound(run, "peekABoo", "gnome-0", never));
  assert.ok(logText(end).includes("flinches and loses the chance to strike."));
  assert.equal(end.hp, run.hp); // the planned Toss never lands
});

test("Peek-a-Boo! only catches each enemy off guard once per fight", () => {
  let run = rascal([foe("gnome", { attack: 10 })]);
  const startHp = run.hp;
  run.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  run = last(resolveRound(run, "peekABoo", "gnome-0", never)); // first use: flinches, Toss never lands
  assert.equal(run.hp, startHp);
  run.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  const end = last(resolveRound(run, "peekABoo", "gnome-0", never)); // second use: no more surprise, Toss lands
  assert.equal(end.hp, startHp - (10 - playerStats(run).shield));
});

test("Toxic Caltrops deals 1 to every enemy, ignoring Shield, and leaves Plagued for four rounds", () => {
  let run = rascal([foe("gnome", { attack: 0, shield: 5 }), foe("gnome", { n: 1, attack: 0, shield: 5 })]);
  run = last(resolveRound(run, "toxicCaltrops", null, never));
  for (const enemy of run.combat.enemies) {
    assert.equal(enemy.statuses.find((s) => s.id === "plagued").rounds, 3); // four rounds, one round-end gone
    assert.ok(enemy.statuses.some((s) => s.id === "itchy")); // and Itchy
  }
  for (let i = 0; i < 2; i++) run = last(resolveRound(run, "honedBlade", null, never));
  assert.ok(run.combat.enemies.every((e) => e.statuses.some((s) => s.id === "plagued")));
  run = last(resolveRound(run, "honedBlade", null, never));
  assert.ok(run.combat.enemies.every((e) => !e.statuses.some((s) => s.id === "plagued")));
});

test("Undercover Operation heals a third of Attack plus Shield and does not make the Rascal Itchy", () => {
  const run = rascal([foe("gnome", { attack: 0 })], { hp: 5 });
  const { attack, shield } = playerStats(run);
  const end = last(resolveRound(run, "undercover", null, never));
  assert.ok(logText(end).includes(`heals ${Math.ceil((attack + shield) / 3)}.`));
  assert.ok(!end.combat.statuses.some((s) => s.id === "itchy"));
});

test("Undercover halves the damage of every attack that round", () => {
  const run = rascal([foe("gnome", { attack: 10 })]);
  run.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  const hit = last(resolveRound(run, "undercover", null, never));
  const halved = Math.floor((10 - RASCAL.shield) / 2); // Shield taken off, then halved and rounded down
  assert.ok(logText(hit).includes(`${halved} damage (halved by Undercover)`));
  const plain = rascal([foe("gnome", { attack: 10 })]);
  plain.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  assert.ok(logText(last(resolveRound(plain, "honedBlade", null, never))).includes(`${10 - RASCAL.shield} damage.`));
});

test("Honed Blade adds Crit for the next turn only", () => {
  let run = rascal([foe("gnome", { attack: 0 })]);
  const { crit } = playerStats(run);
  run = last(resolveRound(run, "honedBlade", null, never));
  assert.equal(playerStats(run).crit, crit + STATUSES.honed.mods.crit);
  run = last(resolveRound(run, "peekABoo", "gnome-0", never));
  assert.equal(playerStats(run).crit, crit);
});

// Dank Cellar and Cursed Relics.
const seqRng = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

test("the Dank Cellar offers Cursed Relics, but never one banned for the class", () => {
  const run = Object.assign(
    createRun("O", "oldcoot", () => 0),
    { screen: "doorways", doors: ["cellar"] },
  );
  const cellar = enterDoor(run, "cellar", () => 0);
  assert.equal(cellar.room.type, "cellar");
  assert.equal(cellar.room.offers.length, RULES.cellarOfferCount);
  assert.ok(!cellar.room.offers.includes("monkeyPaw"));
  assert.ok(cellar.room.offers.every((id) => RELICS[id].tier === "cursed"));
  const taken = takeRelic(cellar, cellar.room.offers[0]);
  assert.deepEqual(taken.relics, [cellar.room.offers[0]]);
  assert.equal(taken.room.done, true);
});

test("the Rascal is never offered Mankey Gauntlets", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const run = Object.assign(
      createRun("R", "rascal", () => 0),
      { screen: "doorways", doors: ["cellar"] },
    );
    assert.ok(!enterDoor(run, "cellar", seqRng(seed)).room.offers.includes("mankeyGauntlets"));
  }
});

test("the Dank Cellar is offered at most once per tier", () => {
  const run = Object.assign(
    createRun("D", "spearman", () => 0),
    { screen: "doorways", divingRods: 50, cellarTier: 1 },
  );
  for (let seed = 1; seed <= 40; seed++) assert.ok(!rerollDoors(run, seqRng(seed)).doors.includes("cellar"));
  const fresh = Object.assign(
    createRun("D", "spearman", () => 0),
    { screen: "doorways", divingRods: 50, cellarTier: null },
  );
  const offered = [...Array(40).keys()].map((i) => rerollDoors(fresh, seqRng(i + 1))).find((r) => r.doors.includes("cellar"));
  assert.equal(offered.cellarTier, offered.tier);
});

test("Monkey Paw adds Attack and Crit and takes a point of Shield", () => {
  const run = createRun("M", "spearman", () => 0);
  const before = playerStats(run);
  grantRelic(run, "monkeyPaw");
  const after = playerStats(run);
  const { mods } = RELICS.monkeyPaw;
  assert.equal(after.attack, before.attack + mods.attack);
  assert.equal(after.crit, before.crit + mods.crit);
  assert.equal(after.shield, before.shield + mods.shield);
});

test("Mankey Gauntlets keep Plagued 2 on the player through every round of a fight", () => {
  const run = createRun("G", "spearman", () => 0);
  run.relics = ["mankeyGauntlets"];
  run.screen = "doorways";
  run.doors = ["standard"];
  let next = enterDoor(run, "standard", () => 0);
  assert.ok(next.combat.statuses.some((s) => s.id === "cursedGauntlets" && s.permanent));
  next.combat.enemies = [foe("gnome", { attack: 0 })];
  next.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  for (let i = 0; i < 5; i++) next = last(resolveRound(next, "prepare", null, never)); // a Spearman's no-target action
  assert.ok(next.combat.statuses.some((s) => s.id === "cursedGauntlets"));
});

test("Crimson Mail makes attacks hit the Vitality harder by 2 before Shield", () => {
  const run = createRun("C", "spearman", () => 0);
  run.combat.enemies = [foe("gnome", { attack: 10 })];
  run.combat.intents = [{ uid: "gnome-0", action: "toss", targetUid: null }];
  run.combat.statuses = [{ id: "crimsonMail", rounds: 1, permanent: true }];
  const end = last(resolveRound(run, "prepare", null, never));
  assert.ok(logText(end).includes(`${10 + STATUSES.crimsonMail.mods.susceptible - SPEAR.shield} damage.`)); // 10 + susceptible - Shield
});

test("Crimson Mail lifesteal heals 25% of the damage a blow dealt, rounded down", () => {
  const run = createRun("C", "spearman", () => 0);
  run.combat.enemies = [foe("gnome", { attack: 0 })];
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  run.combat.statuses = [{ id: "crimsonMail", rounds: 1, permanent: true }];
  run.hp = 10;
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.hp, 10 + Math.floor((playerStats(run).attack * STATUSES.crimsonMail.mods.lifesteal) / 100)); // lifesteal share of the damage, rounded down
  assert.ok(logText(end).includes("heals 1"));
});

test("Thorny Dagger: a landed attack leaves Itchy 2 for 2 rounds on the target and on you", () => {
  const run = createRun("T", "spearman", () => 0);
  run.relics = ["thornyDagger"];
  run.combat.enemies = [foe("gnome", { attack: 0 })];
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  for (const statuses of [end.combat.enemies[0].statuses, end.combat.statuses]) {
    const itch = statuses.find((s) => s.id === "itchy");
    assert.equal(itch.mods.itchy, RELICS.thornyDagger.onHit.mods.itchy);
    assert.equal(itch.rounds, RELICS.thornyDagger.onHit.rounds - 1); // one round-end gone
  }
});

test("Cursed Mirror: permanent Reflection 2, and -4 Max Vitality", () => {
  const run = createRun("M", "spearman", () => 0);
  const before = playerStats(run).maxVitality;
  grantRelic(run, "cursedMirror");
  assert.equal(playerStats(run).maxVitality, before + RELICS.cursedMirror.mods.maxVitality);
  const fight = enterDoor(
    Object.assign(
      createRun("M", "spearman", () => 0),
      { screen: "doorways", doors: ["standard"], relics: ["cursedMirror"] },
    ),
    "standard",
    () => 0,
  );
  assert.ok(fight.combat.statuses.some((s) => s.id === "cursedMirror" && s.permanent));
});

test("Leech Ring: -2 Attack, and Lifesteal 15 from the start of each fight", () => {
  const run = createRun("L", "spearman", () => 0);
  const before = playerStats(run).attack;
  grantRelic(run, "leechRing");
  assert.equal(playerStats(run).attack, before + RELICS.leechRing.mods.attack);
  const fight = enterDoor(
    Object.assign(
      createRun("L", "spearman", () => 0),
      { screen: "doorways", doors: ["standard"], relics: ["leechRing"] },
    ),
    "standard",
    () => 0,
  );
  assert.ok(fight.combat.statuses.some((s) => s.id === "leechRing" && s.permanent));
});

test("Hungry Blade: +4 Attack, and each landed attack costs 1 Vitality", () => {
  const run = createRun("H", "spearman", () => 0);
  const before = playerStats(run).attack;
  grantRelic(run, "hungryBlade");
  assert.equal(playerStats(run).attack, before + RELICS.hungryBlade.mods.attack);
  run.combat.enemies = [foe("gnome", { attack: 0 })];
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  run.hp = 10;
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.hp, 10 - RELICS.hungryBlade.selfDamage); // Hungry Blade costs Vitality per landed attack
});

test("Hungry Blade can kill the player, and is named as the cause", () => {
  const run = createRun("H", "spearman", () => 0);
  grantRelic(run, "hungryBlade");
  run.combat.enemies = [foe("gnome", { attack: 0 })];
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  run.hp = 1;
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.combat.over, "defeat");
  assert.equal(end.killedBy, RELICS.hungryBlade.name);
});

test("Hungry Blade that drops the player to zero on the killing blow is a defeat, not a win", () => {
  const run = createRun("H", "spearman", () => 0);
  grantRelic(run, "hungryBlade");
  run.combat.enemies = [foe("gnome", { hp: 1, attack: 0 })];
  run.combat.intents = [{ uid: "gnome-0", action: null, targetUid: null }];
  run.hp = 1;
  const end = last(resolveRound(run, "lunge", "gnome-0", never));
  assert.equal(end.hp, 0);
  assert.equal(end.combat.over, "defeat");
  assert.equal(end.killedBy, RELICS.hungryBlade.name);
});

test("viking base stats match the design", () => {
  const run = createRun("T", "viking");
  assert.deepEqual(playerStats(run), { ...CLASSES.viking.base });
});

test("viking Strip makes the Viking take more damage and raises their Attack", () => {
  const run = fight([foe("gnome")], { classId: "viking" });
  const next = last(resolveRound(run, "strip", null, never));
  const stripped = next.combat.statuses.find((s) => s.id === "stripped");
  assert.equal(stripped.mods.susceptible, stripPower(run));
  assert.equal(
    next.combat.enemies[0].statuses.some((s) => s.id === "stripped"),
    false,
  );
  const rage = next.combat.statuses.find((s) => s.id === "rage");
  assert.equal(rage.mods.attack, ragePower(run));
});
