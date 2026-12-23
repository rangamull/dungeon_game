// Balance check: many runs with a simple bot. Usage: npm run sim

import { resolveRound } from "../src/game/combat.js";
import { beginBossFight, createRun, descend, drinkPotion, enterDoor, proceed } from "../src/game/run.js";
import { playerStats } from "../src/game/stats.js";

const RUNS = 2000;

function botAction(run) {
  const { enemies, statuses } = run.combat;
  const weakest = [...enemies].sort((a, b) => a.hp - b.hp)[0];
  if (enemies.length > 2) return ["sweep"];
  if (!statuses.some((s) => s.id === "prepare") && weakest.hp > 7) return ["prepare"];
  return ["lunge", weakest.uid];
}

function botDoor(run) {
  const low = run.hp < playerStats(run).maxVitality * 0.6;
  const order = low ? ["tearoom", "chest", "potion", "standard", "mutant"] : ["chest", "potion", "standard", "mutant", "tearoom"];
  return order.find((d) => run.doors.includes(d));
}

let wins = 0;
let cleared1 = 0;
const deaths = {};
for (let i = 0; i < RUNS; i++) {
  let run = createRun("Bot", "spearman");
  while (run.screen !== "victory" && run.screen !== "gameover") {
    if (run.screen === "combat" && !run.combat.over) {
      const [action, target] = botAction(run);
      run = resolveRound(run, action, target).at(-1).run;
    } else if (run.screen === "bossintro") run = beginBossFight(run);
    else if (run.screen === "tierclear") {
      cleared1++;
      run = descend(run);
    } else if (run.screen === "doorways") run = enterDoor(run, botDoor(run));
    else if (run.screen === "room" && !run.room.done) run = drinkPotion(run, run.room.offers.includes("insight") ? "insight" : run.room.offers[0]);
    else run = proceed(run);
  }
  if (run.screen === "victory") wins++;
  else deaths[`tier ${run.tier} level ${run.level}: ${run.killedBy.replace(/ [ABC]$/, "")}`] = (deaths[`tier ${run.tier} level ${run.level}: ${run.killedBy.replace(/ [ABC]$/, "")}`] ?? 0) + 1;
}
console.log(`Win rate: ${((100 * wins) / RUNS).toFixed(1)}% of ${RUNS} runs; Tier 1 cleared in ${((100 * cleared1) / RUNS).toFixed(1)}%`);
console.table(
  Object.fromEntries(
    Object.entries(deaths)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
  ),
);
