// Balance check. Usage: npm run sim -- --runs=1000 --rollouts=16 --seed=1 --class=oldcoot
// The same seed and code give the same result. Compare changes using the same settings.
import { availableParallelism } from "node:os";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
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
  const runs = Number(values.runs);
  const seed = Number(values.seed);
  const results = await simulate(
    Array.from({ length: runs }, (_, i) => seed * 1_000_000 + i),
    Number(values.rollouts),
    values.class,
  );

  const percent = (part, whole) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : "n/a");
  const wins = results.filter((r) => r.won).length;
  const tier1 = results.filter((r) => r.clearedTier1).length;
  const bosses = results.filter((r) => r.finalBoss);
  const average = (key) => (bosses.reduce((sum, r) => sum + r.finalBoss[key], 0) / bosses.length).toFixed(1);
  const margin = (196 * Math.sqrt(((wins / runs) * (1 - wins / runs)) / runs)).toFixed(1);

  console.log(`${values.class}: ${runs} runs, ${values.rollouts} rollouts, seed ${seed}`);
  console.log(`Full-run wins:            ${percent(wins, runs)} (±${margin})`);
  console.log(`Tier 1 cleared:           ${percent(tier1, runs)}`);
  console.log(`Tier 2 cleared once in:   ${percent(wins, tier1)}`);
  console.log(`Final boss won once met:  ${percent(wins, bosses.length)}`);
  if (bosses.length) console.log(`Average at final boss:    level ${average("level")}, ${average("maxVitality")} Vitality, ${average("shield")} Shield, ${average("attack")} Attack, ${average("crit")}% Crit`);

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
