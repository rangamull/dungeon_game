// Everything only the Spearman does. Base stats and level-up points stay in data/config.js.
//
// A class module provides:
//   actions[id]      { name, target: "enemy" | "all" | "none", desc, hint?(stats), use(turn, targets) }
//   defend?(turn)    called per incoming attack; return null, or { reduction, returnDamage, note, message(enemyName) }
//   endRound?(turn)  called after every enemy has acted
// `turn` is { run, stats, state, log, strike(enemy, attack, actionName), addStatus(id) }.
// `state` is scratch space that is emptied at the start of each round.

const SWEEP_ATTACK_MOD = -2;

const sweepAttack = (stats) => Math.max(0, stats.attack + SWEEP_ATTACK_MOD);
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
      desc: "Hit all enemies with Attack -2.",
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
      desc: "+3 Attack, +100% Crit on your next turn.",
      use(turn) {
        turn.addStatus("prepare");
        turn.log(`${turn.run.name} prepares: +3 Attack and +100% Crit Chance.`, "player");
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
