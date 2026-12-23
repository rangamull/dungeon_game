// All tunable numbers live here.

export const RULES = {
  expPerLevel: 3,
  critMultiplier: 1.5,
  finalLevel: 7, // levels per tier
  finalTier: 2,
  enemyCritCap: 15, // base crit limit for enemies without critSpecialist
  levelUpHeal: 0.25, // share of Max Vitality, rounded up
  doorwayCount: 3,
  potionOfferCount: 2,
  potionDuration: 2, // dungeon levels
};

// Value of one level-up point.
export const POINT_VALUES = {
  maxVitality: 3,
  shield: 1,
  attack: 1,
  crit: 2,
  regen: 5,
};

export const CLASSES = {
  spearman: {
    id: "spearman",
    name: "Spearman",
    blurb: "A sturdy lancer who strikes hard and crits often.",
    sprite: "spearman",
    base: { maxVitality: 18, shield: 1, attack: 6, crit: 15, regen: 0 },
    points: { maxVitality: 2, shield: 1, attack: 2, crit: 3, regen: 0 },
    actions: ["lunge", "sweep", "parry", "prepare"],
  },
};

// The `susceptible` mod adds that much to every incoming attack, before Shield and Parry.
// `rounds` counts the round-ends a status survives, including the one it was applied in.
// So 2 = "until the end of next round", 3 = "for 2 more rounds".
// Prepare also gets an Attack bonus that grows with level; see characterClass/spearman.js.
export const STATUSES = {
  prepare: {
    name: "Prepare",
    icon: "⚔",
    buff: true,
    mods: { crit: 100 },
    rounds: 2,
  },
  hops: {
    name: "Bunny Hops",
    icon: "➚",
    buff: true,
    mods: { crit: 50 },
    rounds: 2,
  },
  tinker: {
    name: "Tinker",
    icon: "🛡",
    buff: true,
    mods: { shield: 2 },
    rounds: 3,
  },
  drink: {
    name: "Drink",
    icon: "⚗",
    buff: true,
    mods: { attack: 2 },
    rounds: 2,
  },
  barkskin: {
    name: "Barkskin",
    icon: "🛡",
    buff: true,
    mods: { shield: 1 },
    rounds: 3,
  },
  seedspin: {
    name: "Seed Spin",
    icon: "☠",
    buff: false,
    mods: { attack: -2, shield: -2 },
    rounds: 3,
  },
  zapped: {
    name: "Zapped",
    icon: "⚡",
    buff: false,
    mods: { susceptible: 5 },
    rounds: 3,
  },
  clamped: {
    name: "Clamp Shut",
    icon: "🛡",
    buff: true,
    mods: { shield: 5 },
    rounds: 3,
  },
  breath: {
    name: "Deep Breath",
    icon: "○",
    buff: true,
    mods: { attack: 2, shield: 1 },
    rounds: 2,
  },
  warcry: {
    name: "War Cry",
    icon: "⚔",
    buff: true,
    mods: { attack: 4 },
    rounds: 3,
  },
  ward: {
    name: "Coral Ward",
    icon: "🛡",
    buff: true,
    mods: { shield: 3 },
    rounds: 3,
  },
  siren: {
    name: "Siren Song",
    icon: "♪",
    buff: false,
    mods: { attack: -3, susceptible: 1 },
    rounds: 3,
  },
  undertow: {
    name: "Undertow",
    icon: "≈",
    buff: false,
    mods: { shield: -1, crit: -50 },
    rounds: 3,
  },
};

export const ENEMY_ACTIONS = {
  hops: { name: "Bunny Hops", type: "allyBuff", status: "hops" },
  bounce: { name: "Bunny Bounce", type: "attack" },
  graze: { name: "Graze", type: "heal", heal: 3 },
  tinker: { name: "Tinker", type: "selfBuff", status: "tinker" },
  toss: { name: "Toss", type: "attack" },
  drink: { name: "Drink", type: "selfBuff", status: "drink", heal: 2 },
  barkskin: { name: "Barkskin", type: "selfBuff", status: "barkskin", heal: 3 },
  whomp: { name: "Whomp", type: "attack" },
  // fixedDamage ignores Shield and cannot crit.
  seedSpin: {
    name: "Seed Spin",
    type: "attack",
    fixedDamage: 1,
    debuff: "seedspin",
  },

  // Tier 2. attackMod adjusts the attacker's Attack for that hit.
  // allyBuff targets another enemy; teamBuff and teamHeal may also target the user.
  sting: { name: "Sting", type: "attack" },
  zap: { name: "Zap", type: "attack", fixedDamage: 1, debuff: "zapped" },
  pulse: { name: "Pulse", type: "heal", heal: 3 },
  snap: { name: "Snap", type: "attack" },
  clamp: { name: "Clamp Shut", type: "selfBuff", status: "clamped" },
  harpoon: { name: "Harpoon", type: "attack" },
  breath: { name: "Deep Breath", type: "selfBuff", status: "breath", heal: 2 },
  pearl: { name: "Pearl Gift", type: "teamHeal", heal: 4 },
  trident: { name: "Trident Thrust", type: "attack" },
  riptide: { name: "Riptide Slash", type: "attack", attackMod: 3 },
  warCry: { name: "War Cry", type: "teamBuff", status: "warcry" },
  tailSlap: { name: "Tail Slap", type: "attack" },
  sirenSong: {
    name: "Siren Song",
    type: "attack",
    fixedDamage: 1,
    debuff: "siren",
  },
  undertow: {
    name: "Undertow",
    type: "attack",
    attackMod: -2,
    debuff: "undertow",
  },
  coralWard: { name: "Coral Ward", type: "teamBuff", status: "ward" },
  soothingTide: { name: "Soothing Tide", type: "teamHeal", heal: 5 },
};

export const ENEMIES = {
  rabbit: {
    name: "Rabbit",
    sprite: "rabbit",
    maxVitality: 10,
    shield: 0,
    attack: 4,
    crit: 15,
    critSpecialist: true,
    actions: ["hops", "bounce", "graze"],
  },
  mutantRabbit: {
    name: "Mutant Rabbit",
    sprite: "rabbit",
    mutant: true,
    maxVitality: 13,
    shield: 0,
    attack: 5,
    crit: 20,
    critSpecialist: true,
    actions: ["hops", "bounce", "graze"],
  },
  gnome: {
    name: "Gnome",
    sprite: "gnome",
    maxVitality: 18,
    shield: 2,
    attack: 6,
    crit: 10,
    actions: ["tinker", "toss", "drink"],
  },
  mutantGnome: {
    name: "Mutant Gnome",
    sprite: "gnome",
    mutant: true,
    maxVitality: 23,
    shield: 2,
    attack: 7,
    crit: 10,
    actions: ["tinker", "toss", "drink"],
  },
  treant: {
    name: "Infected Treant",
    sprite: "treant",
    boss: true,
    maxVitality: 32,
    shield: 2,
    attack: 7,
    crit: 15,
    actions: ["barkskin", "whomp", "seedSpin"],
  },
};

// Tier 2 (the Reef). Tuned up after playtesting: about +30% Vitality and +15% Attack and Shield on the first pass.
Object.assign(ENEMIES, {
  jellyfish: {
    name: "Jellyfish",
    sprite: "jellyfish",
    maxVitality: 16,
    shield: 0,
    attack: 5,
    crit: 9,
    actions: ["sting", "zap", "pulse"],
  },
  clam: {
    name: "Clam",
    sprite: "clam",
    maxVitality: 26,
    shield: 5,
    attack: 6,
    crit: 6,
    actions: ["snap", "clamp"],
  },
  diver: {
    name: "Pearl Diver",
    sprite: "diver",
    maxVitality: 23,
    shield: 3,
    attack: 9,
    crit: 15,
    actions: ["harpoon", "breath", "pearl"],
  },
  merman: {
    name: "Merman",
    sprite: "merman",
    boss: true,
    maxVitality: 39,
    shield: 3,
    attack: 10,
    crit: 15,
    actions: ["trident", "riptide", "warCry"],
  },
  mermaid: {
    name: "Mermaid",
    sprite: "mermaid",
    boss: true,
    maxVitality: 36,
    shield: 3,
    attack: 8,
    crit: 9,
    actions: ["tailSlap", "sirenSong", "undertow", "coralWard", "soothingTide"],
  },
});

// Mutants are +30% on every stat, rounded down.
const mutate = (id) => {
  const base = ENEMIES[id];
  const up = (n) => Math.floor((n * 13) / 10);
  const key = `mutant${id[0].toUpperCase()}${id.slice(1)}`;
  ENEMIES[key] = {
    ...base,
    name: `Mutant ${base.name}`,
    mutant: true,
    maxVitality: up(base.maxVitality),
    shield: up(base.shield),
    attack: up(base.attack),
    crit: base.critSpecialist ? up(base.crit) : Math.min(RULES.enemyCritCap, up(base.crit)),
  };
  return key;
};
const [mutantJelly, mutantClam, mutantDiver] = ["jellyfish", "clam", "diver"].map(mutate);

export const TIERS = {
  1: {
    name: "The Forest",
    standard: [["rabbit", "rabbit"], ["gnome"]],
    mutant: [["mutantRabbit", "mutantRabbit"], ["mutantGnome"]],
    boss: [["treant"]],
  },
  2: {
    name: "The Reef",
    standard: [
      ["jellyfish", "jellyfish", "jellyfish"],
      ["clam", "diver"],
    ],
    mutant: [
      [mutantJelly, mutantJelly, mutantJelly],
      [mutantClam, mutantDiver],
    ],
    boss: [["merman", "mermaid"]],
  },
};

export const EVENTS = {
  standard: {
    name: "Standard Fight",
    desc: "Win for +1 EXP.",
    fight: true,
    exp: 1,
    door: true,
  },
  mutant: {
    name: "Mutant Fight",
    desc: "Tougher foes. Win for +2 EXP.",
    fight: true,
    exp: 2,
    door: true,
  },
  tearoom: { name: "Tearoom", desc: "Restore all Vitality.", door: true },
  potion: { name: "Potion Shelf", desc: "Take 1 of 2 potions.", door: true },
  chest: { name: "Small Chest", desc: "A random Minor Relic.", door: true },
  boss: {
    name: "Boss Fight",
    desc: "+3 EXP and a Major Relic.",
    fight: true,
    exp: 3,
  },
};

export const POTIONS = {
  stone: { name: "Stone Potion", text: "+2 Shield", mods: { shield: 2 } },
  moss: { name: "Moss Potion", text: "+10% Regen", mods: { regen: 10 } },
  ember: { name: "Ember Potion", text: "+3 Attack", mods: { attack: 3 } },
  hawk: { name: "Hawk Potion", text: "+25% Crit Chance", mods: { crit: 25 } },
  insight: { name: "Instant Potion", text: "+1 EXP", exp: 1 },
};

// mods: passive stats. healAfterFight: after each won fight. onPickup: one-off effects.
export const RELICS = {
  brokenShield: {
    name: "Broken Shield",
    tier: "minor",
    text: "+1 Shield",
    mods: { shield: 1 },
  },
  rustyDagger: {
    name: "Rusty Dagger",
    tier: "minor",
    text: "+1 Attack",
    mods: { attack: 1 },
  },
  monocle: {
    name: "Monocle",
    tier: "minor",
    text: "+15% Crit Chance",
    mods: { crit: 15 },
  },
  bandaid: {
    name: "Bandaid",
    tier: "minor",
    text: "Heal 1 after each fight",
    healAfterFight: 1,
  },
  injectable: {
    name: "Small Injectable",
    tier: "minor",
    text: "+3 Max and current Vitality",
    mods: { maxVitality: 3 },
  },
  sewingKit: {
    name: "Sewing Kit",
    tier: "minor",
    text: "Doubles your buff durations",
    doublesBuffs: true,
  },
  cake: {
    name: "Chocolate Cake",
    tier: "minor",
    text: "Full heal, +2 Attack until the end of the next event",
    onPickup: {
      fullHeal: true,
      buff: {
        id: "cake",
        name: "Chocolate Cake",
        text: "+2 Attack",
        mods: { attack: 2 },
        duration: 1,
      },
    },
  },
  bloodySash: {
    name: "Bloody Sash",
    tier: "major",
    text: "Prevents one fatal attack, then breaks",
    preventsDeath: true,
  },
  gauntlet: {
    name: "Spiked Gauntlet",
    tier: "major",
    text: "+1 Shield, +2 Attack",
    mods: { shield: 1, attack: 2 },
  },
  kunai: {
    name: "Kunai",
    tier: "major",
    text: "+15% Crit Chance, +2 Attack",
    mods: { crit: 15, attack: 2 },
  },
  acupuncture: {
    name: "Acupuncture Kit",
    tier: "major",
    text: "+3 Max Vitality, heal 2 after each fight",
    mods: { maxVitality: 3 },
    healAfterFight: 2,
  },
  tome: {
    name: "Secret Tome",
    tier: "major",
    text: "+3 EXP on pickup",
    onPickup: { exp: 3 },
  },
};
