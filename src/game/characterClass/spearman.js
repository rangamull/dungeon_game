// Everything only the Spearman does. Base stats and level-up points stay in data/config.js.
//
// A class module provides:
//   actions[id]      { name, target: "enemy" | "all" | "none", desc, hint?(stats, run), use(turn, targets) }
//   defend?(turn, { threatens })  called per incoming attack; return null, { block: true },
//                                 or { reduction, returnDamage, note, message(enemyName) }
//   absorb?(turn, source)         called before non-attack damage; return true to prevent it
//   endRound?(turn)  called after every enemy has acted
// `turn` is { run, stats, state, log, strike(enemy, attack, actionName, { hasEffect }) → false if a Barrier blocked it, afflict(enemy, id, strength), addStatus(id, extraMods) }.
// `state` is scratch space that is emptied at the start of each round.

import { STATUSES } from "../../data/config.js";

const PREPARE_BASE_ATTACK = 2;

const prepareCrit = STATUSES.prepare.mods.crit;

// Sweep gives up as much Attack as the Spearman has Shield.
const sweepAttack = (stats) => Math.max(0, stats.attack - stats.shield);
const prepareAttack = (run) => PREPARE_BASE_ATTACK + Math.floor(run.charLevel / 2);
const deflectValue = (stats) => Math.ceil((stats.attack + stats.shield) / 2);

export default {
  actions: {
    lunge: {
      name: "Lunge",
      target: "enemy",
      desc: "Strike one enemy with full Attack.",
      hint: (stats) => `${stats.attack} damage before Shield`,
      use(turn, targets) {
        for (const enemy of targets) turn.strike(enemy, turn.stats.attack, this.name);
      },
    },
    sweep: {
      name: "Sweep",
      target: "all",
      desc: "Hit all enemies with Attack minus your Shield.",
      hint: (stats) => `${sweepAttack(stats)} damage to each`,
      use(turn, targets) {
        for (const enemy of targets) turn.strike(enemy, sweepAttack(turn.stats), this.name);
      },
    },
    parry: {
      name: "Parry",
      target: "none",
      desc: "Deflect the first enemy attack this round.",
      hint: (stats) => `Deflect ${deflectValue(stats)}`,
      use(turn) {
        turn.state.parry = true;
        turn.log(`${turn.run.name} raises their spear to parry.`, "player");
      },
    },
    prepare: {
      name: "Prepare",
      target: "none",
      desc: `+2 Attack (+1 per 2 levels) and +${prepareCrit}% Crit on your next turn.`,
      hint: (_stats, run) => `+${prepareAttack(run)} Attack, +${prepareCrit}% Crit on your next turn`,
      use(turn) {
        const attack = prepareAttack(turn.run);
        turn.addStatus("prepare", { attack });
        turn.log(`${turn.run.name} prepares: +${attack} Attack and +${prepareCrit}% Crit Chance.`, "player");
      },
    },
  },

  // Parry replaces Shield for the first attack and sends the same amount back.
  defend(turn) {
    if (!turn.state.parry) return null;
    turn.state.parry = false;
    const deflect = deflectValue(turn.stats);
    return {
      reduction: deflect,
      returnDamage: deflect,
      note: " after parry",
      message: (enemyName) => `Parry! ${deflect} damage deflected back at ${enemyName}.`,
    };
  },

  endRound(turn) {
    if (turn.state.parry) turn.log("No attack to parry — the stance is wasted.");
  },
};
