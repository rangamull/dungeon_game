// Balance check. Usage: npm run sim -- --runs=1000 --rollouts=16 --seed=1 --class=oldcoot (or --class=all for every class in turn)
// The same seed and code give the same result. Compare changes using the same settings.
import { availableParallelism } from "node:os";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { CLASSES, RULES } from "../src/data/config.js";
import { playRun } from "./bot.js";

if (isMainThread) await report();
else parentPort.postMessage(workerData.seeds.map((seed) => playRun(seed, workerData.rollouts, workerData.classId)));

async function simulate(seeds, rollouts, classId) {
  const count = Math.min(seeds.length, Math.max(1, availableParallelism() - 1));
  const batches = Array.from({ length: count }, (_, w) => seeds.filter((_, i) => i % count === w));
  const results = await Promise.all(
    batches.map(
      (batch) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), { workerData: { seeds: batch, rollouts, classId } });
          worker.once("message", resolve);
          worker.once("error", reject);
        }),
    ),
  );
  return results.flat();
}

async function report() {
  const { values } = parseArgs({ options: { runs: { type: "string", default: "1000" }, rollouts: { type: "string", default: "16" }, seed: { type: "string", default: "1" }, class: { type: "string", default: "spearman" } } });
  // --class=all runs every class one after another, each with the same settings and seed.
  const classes = values.class === "all" ? Object.keys(CLASSES) : [values.class];
  for (const classId of classes) await reportClass(classId, values);
}

async function reportClass(classId, values) {
  const runs = Number(values.runs);
  const seed = Number(values.seed);
  const results = await simulate(
    Array.from({ length: runs }, (_, i) => seed * 1_000_000 + i),
    Number(values.rollouts),
    classId,
  );

  const percent = (part, whole) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : "n/a");
  const wins = results.filter((r) => r.won).length;
  const bosses = results.filter((r) => r.finalBoss);
  const average = (key) => (bosses.reduce((sum, r) => sum + r.finalBoss[key], 0) / bosses.length).toFixed(1);
  const margin = (196 * Math.sqrt(((wins / runs) * (1 - wins / runs)) / runs)).toFixed(1);

  console.log(`${classId}: ${runs} runs, ${values.rollouts} rollouts, seed ${seed}`);
  console.log(`Full-run wins:            ${percent(wins, runs)} (±${margin})`);
  for (let tier = 1; tier <= RULES.finalTier; tier++) {
    const reached = results.filter((r) => r.tiersCleared >= tier - 1).length;
    const cleared = results.filter((r) => r.tiersCleared >= tier).length;
    console.log(`Tier ${tier} cleared once in:   ${percent(cleared, reached)}`);
    const arrivals = results.flatMap((r) => r.entered[tier] ?? []);
    if (arrivals.length) {
      const mean = (key) => (arrivals.reduce((sum, a) => sum + a[key], 0) / arrivals.length).toFixed(1);
      console.log(`  arriving at:            level ${mean("level")}, ${mean("maxVitality")} Vitality, ${mean("shield")} Shield, ${mean("attack")} Attack, ${mean("crit")}% Crit, ${mean("regen")}% Regen`);
    }
  }
  console.log(`Final boss won once met:  ${percent(wins, bosses.length)}`);
  if (bosses.length) console.log(`Average at final boss:    level ${average("level")}, ${average("maxVitality")} Vitality, ${average("shield")} Shield, ${average("attack")} Attack, ${average("crit")}% Crit, ${average("regen")}% Regen`);

  const deaths = {};
  for (const { death } of results) if (death) deaths[death] = (deaths[death] ?? 0) + 1;
  console.table(
    Object.fromEntries(
      Object.entries(deaths)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
    ),
  );
}
