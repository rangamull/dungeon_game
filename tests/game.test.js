import assert from "node:assert/strict";
import test from "node:test";
import { ENEMIES, RULES } from "../src/data/config.js";
import { resolveRound } from "../src/game/combat.js";
import { planEnemyTurns, validActions } from "../src/game/enemyAI.js";
import { addBuff, beginBossFight, completeEvent, createRun, createTier2Run, descend, drinkPotion, enterDoor, grantRelic, proceed } from "../src/game/run.js";
import { gainExp, playerStats } from "../src/game/stats.js";

const never = () => 0.999; // no crits; picks the last option
const last = (frames) => frames.at(-1).run;

function fight(enemies, overrides = {}) {
  const run = createRun("T", "spearman", () => 0);
  run.combat.enemies = enemies;
  return Object.assign(run, overrides);
}
const foe = (type, extra = {}) => ({ uid: `${type}-${extra.n ?? 0}`, type, name: type, hp: 50, maxVitality: 50, shield: 0, attack: 6, crit: 0, statuses: [], ...extra });

test("level 1 is a standard fight with base stats", () => {
  const run = createRun("T", "spearman");
  assert.equal(run.combat.type, "standard");
  assert.deepEqual(playerStats(run), { maxVitality: 18, shield: 1, attack: 6, crit: 15, regen: 0 });
});

test("level up matches the tier 1 baseline, carries EXP and raises current Vitality", () => {
  const run = createRun("T", "spearman");
  run.hp = 10;
  run.exp = 2;
  gainExp(run, 2);
  assert.equal(run.charLevel, 1);
  assert.equal(run.exp, 1);
  assert.equal(run.hp, 22); // 10 + 6 from the level, then 25% of 24
  assert.deepEqual(playerStats(run), { maxVitality: 24, shield: 2, attack: 8, crit: 21, regen: 0 });
});

test("crit is 150% rounded up, then Shield applies", () => {
  const run = fight([foe("gnome", { shield: 2 })]);
  run.relics = ["rustyDagger"]; // attack 7
  const frames = resolveRound(run, "lunge", "gnome-0", () => 0);
  assert.equal(frames[0].run.combat.enemies[0].hp, 50 - (11 - 2));
});

test("sweep hits everyone with Attack minus the player's Shield", () => {
  const run = fight([foe("rabbit"), foe("rabbit", { n: 1 })]);
  const frames = resolveRound(run, "sweep", null, never);
  assert.deepEqual(
    frames[0].run.combat.enemies.map((e) => e.hp),
    [45, 45],
  );
});

test("parry deflects only the first attack and ignores Shield for it", () => {
  const run = fight([foe("gnome", { attack: 10 }), foe("gnome", { n: 1, attack: 10 })]);
  // never => picks last gnome action (Drink); force Toss (index 1 of 3)
  const end = last(resolveRound(run, "parry", null, () => 0.5));
  // deflect = ceil((6+1)/2) = 4 -> first takes 10-4=6, second 10-1=9
  assert.equal(end.hp, 18 - 6 - 9);
  assert.deepEqual(
    end.combat.enemies.map((e) => e.hp),
    [46, 50],
  );
});

test("prepare lasts through the next round only", () => {
  const run = fight([foe("gnome", { attack: 0 })]);
  const a = last(resolveRound(run, "prepare", null, never));
  assert.equal(playerStats(a).attack, 8);
  assert.equal(playerStats(a).crit, 115);
  const b = last(resolveRound(a, "lunge", "gnome-0", never));
  assert.equal(playerStats(b).attack, 6);
});

test("Seed Spin deals 1 through Shield and is not reused while active", () => {
  const run = fight([foe("treant")]);
  const end = last(resolveRound(run, "parry", null, never));
  // parried, so the 1 damage is fully deflected
  assert.equal(end.hp, 18);
  const open = last(resolveRound(run, "prepare", null, never));
  assert.equal(open.hp, 17);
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

test("death records the killer", () => {
  const run = fight([foe("gnome", { attack: 99 })], { hp: 1 });
  const end = last(resolveRound(run, "prepare", null, () => 0.5));
  assert.equal(end.combat.over, "defeat");
  assert.equal(proceed(end).screen, "gameover");
  assert.equal(end.killedBy, "gnome");
});

test("Bloody Sash prevents one fatal blow and breaks", () => {
  const run = fight([foe("gnome", { attack: 99 })], { hp: 5, relics: ["bloodySash"], acquired: ["bloodySash"] });
  const end = last(resolveRound(run, "prepare", null, () => 0.5));
  assert.equal(end.hp, 5);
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
      assert.equal(playerStats(r).attack, 9);
      completeEvent(r);
    }
    assert.equal(playerStats(r).attack, 6);
  }
});

test("cake heals, and its buff lasts to the end of the next event", () => {
  const run = createRun("T", "spearman");
  run.hp = 3;
  grantRelic(run, "cake");
  completeEvent(run);
  assert.equal(run.hp, 18);
  assert.equal(playerStats(run).attack, 8);
  completeEvent(run);
  assert.equal(playerStats(run).attack, 6);
  addBuff(run, { id: "x", name: "x", text: "x", mods: { attack: 1 }, duration: 1 });
});

test("a full run reaches the boss and Demo Complete", () => {
  let run = createRun("T", "spearman");
  for (let guard = 0; guard < 200 && run.screen !== "victory"; guard++) {
    if (run.screen === "combat" && !run.combat.over) {
      run.combat.enemies.forEach((e) => {
        e.hp = 1;
        e.shield = 0;
        e.statuses = [];
      });
      run = last(resolveRound(run, "sweep", null, never));
    } else if (run.screen === "tierclear") run = descend(run);
    else if (run.screen === "bossintro") run = beginBossFight(run);
    else if (run.screen === "doorways") run = enterDoor(run, run.doors[0]);
    else if (run.screen === "room" && !run.room.done) run = drinkPotion(run, run.room.offers[0]);
    else run = proceed(run);
  }
  assert.equal(run.screen, "victory");
  assert.equal(run.levelsCleared, 14);
  assert.equal(run.acquired.filter((id) => ["bloodySash", "gauntlet", "kunai", "acupuncture", "tome"].includes(id)).length, 2);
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
    const run = createTier2Run("T", "spearman");
    groups.add(run.combat.enemies.map((e) => e.type).join("+"));
    run.screen = "doorways";
    run.level = 6;
    Object.assign(run, { screen: "room", room: { done: true }, combat: null });
    assert.deepEqual(
      proceed(run).combat.enemies.map((e) => e.type),
      ["merman", "mermaid"],
    );
  }
  assert.deepEqual([...groups].sort(), ["clam+diver", "jellyfish+jellyfish+jellyfish"]);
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

test("Zapped adds 5 to incoming attacks, and leaves Shield alone", () => {
  const run = fight([foe("jellyfish", { attack: 4 })]);
  run.combat.statuses = [{ id: "zapped", rounds: 3 }];
  assert.equal(playerStats(run).shield, 1);
  const end = last(resolveRound(run, "prepare", null, () => 0.1));
  assert.equal(end.hp, 18 - (4 + 5 - 1));
});

test("susceptible also applies to attacks on enemies", () => {
  const run = fight([foe("gnome", { statuses: [{ id: "zapped", rounds: 3 }] })]);
  const [first] = resolveRound(run, "lunge", "gnome-0", never);
  assert.equal(first.run.combat.enemies[0].hp, 50 - (6 + 5));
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
  assert.equal(playerStats(next).attack, 18 + 5);
});

test("Prepare rounds half levels down", () => {
  const run = fight([foe("gnome", { attack: 0 })], { charLevel: 3 });
  const next = last(resolveRound(run, "prepare", null, never));
  assert.equal(playerStats(next).attack, 12 + 3);
});
