// Everything only the Ol' Coot does. Base stats and level-up points stay in data/config.js.
// See spearman.js for what a class module provides.

import { STATUSES } from "../../data/config.js";

const REGEN_DIVISOR = 5;
const CLOUD_PLAGUE = 3;

// Toxic Cloud's damage scales with Regen.
const regenPower = (stats) => Math.floor(stats.regen / REGEN_DIVISOR);
const rejuvenateRegen = STATUSES.rejuvenate.mods.regen;

// Barrier is used up by whatever it blocks.
function breakBarrier(turn) {
  const { combat } = turn.run;
  if (!combat.statuses.some((s) => s.id === "barrier")) return false;
  combat.statuses = combat.statuses.filter((s) => s.id !== "barrier");
  return true;
}

export default {
  actions: {
    fireball: {
      name: "Fireball",
      target: "enemy",
      desc: "Burn one enemy with full Attack.",
      hint: (stats) => `${stats.attack} damage before Shield`,
      use(turn, targets) {
        for (const enemy of targets) turn.strike(enemy, turn.stats.attack, this.name);
      },
    },
    toxicCloud: {
      name: "Toxic Cloud",
      target: "all",
      desc: `Hit all enemies with a fifth of your Regen and leave them Plagued ${CLOUD_PLAGUE}.`,
      hint: (stats) => `${regenPower(stats)} damage to each, Plagued ${CLOUD_PLAGUE}`,
      use(turn, targets) {
        for (const enemy of targets) {
          const landed = turn.strike(enemy, regenPower(turn.stats), this.name, { hasEffect: true });
          if (landed && enemy.hp > 0) turn.afflict(enemy, "plagued", CLOUD_PLAGUE);
        }
      },
    },
    barrier: {
      name: "Barrier",
      target: "none",
      desc: "Block the next damage you would take, and anything that comes with it.",
      hint: () => "Block the next damage",
      use(turn) {
        turn.addStatus("barrier");
        turn.log(`${turn.run.name} raises a shimmering barrier.`, "player");
      },
    },
    rejuvenate: {
      name: "Rejuvenate",
      target: "none",
      desc: `Gain ${rejuvenateRegen}% Regen.`,
      hint: () => `+${rejuvenateRegen}% Regen`,
      use(turn) {
        turn.addStatus("rejuvenate");
        turn.log(`${turn.run.name} rejuvenates and gains ${rejuvenateRegen}% Regen.`, "good");
      },
    },
  },

  // An enemy attack. `threatens` is false if it could neither hurt nor debuff, which leaves the Barrier up.
  defend(turn, { threatens }) {
    return threatens && breakBarrier(turn) ? { block: true } : null;
  },

  // Damage that is not an attack: Plague, Itch and reflection.
  absorb(turn, source) {
    if (!breakBarrier(turn)) return false;
    turn.log(`The Barrier absorbs the damage from ${source}.`, "player");
    return true;
  },
};
