// Everything only the Viking does. Base stats and level-up points stay in data/config.js.
// See spearman.js for what a class module provides.

import { STATUSES } from "../../data/config.js";

const AXE_CRIT = STATUSES.keenAim.mods.crit;
const BLOODLUST_LIFESTEAL = STATUSES.bloodlust.mods.lifesteal;
const STRIP_BASE = 2;
const RAGE_BASE = 2;
const AXE_THROW_PENALTY_BASE = 2;

// Strip: the Viking takes more from attacks and gains Attack. Both grow with level.
export const stripPower = (run) => STRIP_BASE + Math.floor(run.charLevel / 2);
export const ragePower = (run) => RAGE_BASE + Math.floor(run.charLevel / 2);
// Axe Throw's damage is lowered by this much; it grows with level. Never below 0.
const axeThrowPenalty = (run) => AXE_THROW_PENALTY_BASE + Math.floor(run.charLevel / 2);
const axeThrowDamage = (stats, run) => Math.max(0, stats.attack - axeThrowPenalty(run));

export default {
  actions: {
    axeThrow: {
      name: "Axe Throw",
      target: "enemy",
      desc: `Throw your axe at one enemy: Attack minus 2 plus half your level (rounded down). +${AXE_CRIT}% Crit Chance for this throw.`,
      hint: (stats, run) => `${axeThrowDamage(stats, run)} damage, +${AXE_CRIT}% Crit this throw`,
      use(turn, targets) {
        turn.addStatus("keenAim");
        for (const enemy of targets) turn.strike(enemy, axeThrowDamage(turn.stats, turn.run), this.name);
      },
    },
    axeFlurry: {
      name: "Axe Flurry",
      target: "all",
      desc: `Swing at every enemy with full Attack. Heal ${BLOODLUST_LIFESTEAL}% of the damage dealt.`,
      hint: (stats) => `${stats.attack} damage to each, heal ${BLOODLUST_LIFESTEAL}%`,
      use(turn, targets) {
        turn.addStatus("bloodlust");
        for (const enemy of targets) turn.strike(enemy, turn.stats.attack, this.name);
      },
    },
    feast: {
      name: "Feast",
      target: "none",
      desc: `+${STATUSES.feast.mods.regen}% Regen for 2 rounds.`,
      hint: () => `+${STATUSES.feast.mods.regen}% Regen for 2 rounds`,
      use(turn) {
        turn.addStatus("feast");
        turn.log(`${turn.run.name} feasts: +${STATUSES.feast.mods.regen}% Regen.`, "player");
      },
    },
    strip: {
      name: "Strip",
      target: "none",
      desc: "Strip yourself bare for 3 rounds: every attack against you hits harder, but you gain Attack.",
      hint: (_stats, run) => `+${stripPower(run)} damage taken, +${ragePower(run)} Attack for 3 rounds`,
      use(turn) {
        turn.addStatus("stripped", { susceptible: stripPower(turn.run) }, 3);
        turn.addStatus("rage", { attack: ragePower(turn.run) }, 3);
        turn.log(`${turn.run.name} strips bare and roars: +${ragePower(turn.run)} Attack, but +${stripPower(turn.run)} damage taken.`, "player");
      },
    },
  },
};
