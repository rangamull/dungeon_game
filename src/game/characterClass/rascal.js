// Everything only the Rascal does. Base stats and level-up points stay in data/config.js.
// See spearman.js for what a class module provides.

import { STATUSES } from "../../data/config.js";

const ITCH_BASE = 2;
const ITCH_LEVELS = 2; // one point of Itch per this many levels
const PLAGUE_BASE = 2;
const PLAGUE_LEVELS = 2; // one point of Plague per this many levels
const CALTROPS_DAMAGE = 1; // flat, ignores Shield and cannot crit
const CALTROPS_ROUNDS = 5; // how long Caltrops' Plague lasts on each enemy
const honedCrit = STATUSES.honed.mods.crit;

// Itch and Plague strengths grow slowly with level.
const itchPower = (run) => ITCH_BASE + Math.floor(run.charLevel / ITCH_LEVELS);
const plaguePower = (run) => PLAGUE_BASE + Math.floor(run.charLevel / PLAGUE_LEVELS);
// Undercover Operation heals half of Attack plus Shield, rounded up.
const undercoverHeal = (stats) => Math.ceil((stats.attack + stats.shield) / 2);
// Peek-a-Boo! hits for Attack minus the Rascal's level, never below 0.
const peekDamage = (stats, run) => Math.max(0, stats.attack - run.charLevel);

export default {
  actions: {
    peekABoo: {
      name: "Peek-a-Boo!",
      target: "enemy",
      desc: "Strike one enemy for Attack minus your level. The first time, it's also caught off guard and flinches.",
      hint: (stats, run) => `${peekDamage(stats, run)} damage before Shield, Flinch the first time`,
      use(turn, targets) {
        for (const enemy of targets) {
          const landed = turn.strike(enemy, peekDamage(turn.stats, turn.run), this.name, { hasEffect: true });
          if (landed && enemy.hp > 0 && !enemy.peeked) {
            turn.afflict(enemy, "flinch", 1);
            enemy.peeked = true; // the same enemy isn't caught off guard twice in one fight
          }
        }
      },
    },
    undercover: {
      name: "Undercover Operation",
      target: "none",
      desc: "Heal half of Attack plus Shield. Take half damage from attacks this round.",
      hint: (stats) => `Heal ${undercoverHeal(stats)}, half damage this round`,
      use(turn) {
        const healed = Math.min(undercoverHeal(turn.stats), turn.stats.maxVitality - turn.run.hp);
        turn.run.hp += healed;
        turn.state.undercover = true;
        turn.log(`${turn.run.name} slips into a disguise and heals ${healed}. Half damage this round.`, "player");
      },
    },
    toxicCaltrops: {
      name: "Toxic Caltrops",
      target: "all",
      desc: `Scatter poisoned caltrops: ${CALTROPS_DAMAGE} damage to every enemy, which leave them Plagued for ${CALTROPS_ROUNDS} rounds and Itchy.`,
      hint: (_stats, run) => `${CALTROPS_DAMAGE} damage to each, Plagued ${plaguePower(run)} for ${CALTROPS_ROUNDS} rounds, Itchy ${itchPower(run)}`,
      use(turn, targets) {
        for (const enemy of targets) {
          const landed = turn.strike(enemy, CALTROPS_DAMAGE, this.name, { hasEffect: true, fixed: true });
          if (!landed || enemy.hp <= 0) continue;
          turn.afflict(enemy, "plagued", plaguePower(turn.run), CALTROPS_ROUNDS);
          turn.afflict(enemy, "itchy", itchPower(turn.run));
        }
      },
    },
    honedBlade: {
      name: "Honed Blade",
      target: "none",
      desc: `+${honedCrit}% Crit Chance on your next turn.`,
      hint: () => `+${honedCrit}% Crit on your next turn`,
      use(turn) {
        turn.addStatus("honed");
        turn.log(`${turn.run.name} hones a blade: +${honedCrit}% Crit Chance.`, "player");
      },
    },
  },

  // Undercover halves what gets through every attack this round. It is cleared at round end with the rest of the state.
  // The defence replaces Shield in combat.js, so keep Shield in the reduction.
  defend(turn) {
    if (!turn.state.undercover) return null;
    return { reduction: turn.stats.shield, halve: true, note: " (halved by Undercover)" };
  },
};
