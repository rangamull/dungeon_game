// Everything only the Viking does. Base stats and level-up points stay in data/config.js.
// See spearman.js for what a class module provides.

import { STATUSES } from "../../data/config.js";
import { applyStatus } from "../combatRules.js";

const AXE_CRIT = STATUSES.keenAim.mods.crit;
const BLOODLUST_LIFESTEAL = STATUSES.bloodlust.mods.lifesteal;
const STRIP_BASE = 2;
const RAGE_BASE = 2;

// Strip: enemies take more from attacks, and the Viking gains Attack. Both grow with level.
const stripPower = (run) => STRIP_BASE + Math.floor(run.charLevel / 2);
const ragePower = (run) => RAGE_BASE + run.charLevel;

export default {
  actions: {
    axeThrow: {
      name: "Axe Throw",
      target: "enemy",
      desc: `Throw your axe at one enemy with full Attack. +${AXE_CRIT}% Crit Chance for this throw.`,
      hint: (stats) => `${stats.attack} damage, +${AXE_CRIT}% Crit this throw`,
      use(turn, targets) {
        turn.addStatus("keenAim");
        for (const enemy of targets) turn.strike(enemy, turn.stats.attack, this.name);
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
      desc: `+${STATUSES.feast.mods.regen}% Regen and +${STATUSES.feast.mods.crit}% Crit for 2 rounds.`,
      hint: () => `+${STATUSES.feast.mods.regen}% Regen, +${STATUSES.feast.mods.crit}% Crit for 2 rounds`,
      use(turn) {
        turn.addStatus("feast");
        turn.log(`${turn.run.name} feasts: +${STATUSES.feast.mods.regen}% Regen and +${STATUSES.feast.mods.crit}% Crit.`, "player");
      },
    },
    strip: {
      name: "Strip",
      target: "enemy",
      desc: "Shame one enemy: it takes more damage from attacks for 3 rounds. You gain Attack for 3 rounds.",
      hint: (_stats, run) => `Enemy takes +${stripPower(run)} damage for 3 rounds, you gain +${ragePower(run)} Attack`,
      use(turn, targets) {
        for (const enemy of targets) {
          // A Barrier stops the Strip, as it stops any other debuff. The Viking's own Rage still applies.
          const landed = turn.strike(enemy, 0, this.name, { hasEffect: true, fixed: true });
          if (landed && enemy.hp > 0) applyStatus(turn.run, enemy.statuses, "stripped", false, { susceptible: stripPower(turn.run) });
        }
        turn.addStatus("rage", { attack: ragePower(turn.run) }, 3);
        turn.log(`${turn.run.name} strips their foe and roars: +${ragePower(turn.run)} Attack.`, "player");
      },
    },
  },
};
