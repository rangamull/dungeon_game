// All tunable numbers live here.

export const RULES = {
  expPerLevel: 3,
  critMultiplier: 1.5,
  // Crit above 100% is the chance for a critical hit to double the damage instead.
  doubleCritMultiplier: 2,
  relicChoiceCount: 2, // Major Relics offered after a boss
  finalLevel: 7, // levels per tier
  finalTier: 3,
  maxEnemies: 3, // a summon needs a free slot
  enemyCritCap: 15, // base crit limit for enemies without critSpecialist
  maxRegen: 50, // Regen can never exceed this share of Max Vitality per round
  levelUpHeal: 0.25, // share of Max Vitality, rounded up
  doorwayCount: 3,
  potionOfferCount: 3,
  chestOfferCount: 2, // Minor Relics offered by a Small Chest; take one
  cellarOfferCount: 2, // Cursed Relics offered by the Dank Cellar; take one
  potionDuration: 2, // dungeon levels
  divingRods: 1, // Divining Rods a new run starts with, and gained per boss won
};

// Value of one level-up point.
export const POINT_VALUES = {
  maxVitality: 3,
  shield: 1,
  attack: 1,
  crit: 3,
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
  oldcoot: {
    id: "oldcoot",
    name: "Ol' Coot",
    blurb: "An aging fellow who casts powerful spells from their tome",
    sprite: "wizard",
    base: { maxVitality: 11, shield: 0, attack: 8, crit: 10, regen: 10 },
    points: { maxVitality: 1, shield: 0, attack: 3, crit: 1, regen: 1 },
    actions: ["fireball", "toxicCloud", "barrier", "rejuvenate"],
  },
  rascal: {
    id: "rascal",
    name: "Rascal",
    blurb: "A cheeky street urchin who fights dirty, plays tricks and crits hard.",
    sprite: "rascal",
    base: { maxVitality: 14, shield: 1, attack: 5, crit: 25, regen: 0 },
    points: { maxVitality: 2, shield: 0, attack: 2, crit: 3, regen: 1 },
    actions: ["peekABoo", "undercover", "toxicCaltrops", "honedBlade"],
  },
  viking: {
    id: "viking",
    name: "Viking",
    blurb: "A topless axe-wielder with a blazing orange beard. Hits very hard and has a lot of Vitality.",
    sprite: "viking",
    base: { maxVitality: 20, shield: 0, attack: 8, crit: 15, regen: 0 },
    points: { maxVitality: 3, shield: 1, attack: 2, crit: 1, regen: 0 },
    actions: ["axeThrow", "axeFlurry", "feast", "strip"],
  },
};

// The `susceptible` mod adds that much to every incoming attack, before Shield and Parry.
// `rounds` counts the round-ends a status survives, including the one it was applied in.
// So 2 = "until the end of next round", 3 = "for 2 more rounds".
// Prepare also gets an Attack bonus that grows with level; see characterClass/spearman.js.
export const STATUSES = {
  prepare: {
    name: "Prepare",
    desc: "Gathering strength for the next strike.",
    icon: "⚔",
    buff: true,
    mods: { crit: 85 },
    rounds: 2,
  },
  hops: {
    name: "Bunny Hops",
    desc: "An excited ally makes this enemy far more likely to crit.",
    icon: "➚",
    buff: true,
    mods: { crit: 75 },
    rounds: 2,
  },
  tinker: {
    name: "Tinker",
    desc: "Makeshift armour blocks more of each hit.",
    icon: "🛡",
    buff: true,
    mods: { shield: 2 },
    rounds: 2,
  },
  drink: {
    name: "Drink",
    desc: "Attacks hit harder for a few rounds.",
    icon: "⚗",
    buff: true,
    mods: { attack: 2 },
    rounds: 2,
  },
  barkskin: {
    name: "Barkskin",
    desc: "Toughened bark blocks more of each hit.",
    icon: "🛡",
    buff: true,
    mods: { shield: 1 },
    rounds: 2,
  },
  seedspin: {
    name: "Seed Spin",
    desc: "Tangled in seeds: weaker attacks and weaker defence.",
    icon: "☠",
    buff: false,
    mods: { attack: -2, susceptible: 1 },
    rounds: 3,
  },
  zapped: {
    name: "Zapped",
    desc: "Electrified: every incoming attack hits harder. Shield still blocks.",
    icon: "⚡",
    buff: false,
    mods: { susceptible: 4 },
    rounds: 3,
  },
  clamped: {
    name: "Clamp Shut",
    desc: "Shut tight, blocking much more of each hit.",
    icon: "🛡",
    buff: true,
    mods: { shield: 6 },
    rounds: 2,
  },
  shed: {
    name: "Shed Shell",
    desc: "Shell shed: thinner armour.",
    icon: "◌",
    buff: false,
    mods: { shield: -2 },
    rounds: 2,
  },
  pumpiron: {
    name: "Pump Iron",
    desc: "Bulked up: hits harder, but armour is thinner.",
    icon: "⚒",
    buff: true,
    mods: { attack: 4, shield: -2 },
    rounds: 3,
  },
  breath: {
    name: "Deep Breath",
    desc: "A deep breath steadies both attack and defence.",
    icon: "○",
    buff: true,
    mods: { attack: 3, shield: 1 },
    rounds: 2,
  },
  warcry: {
    name: "War Cry",
    desc: "Rallied to hit harder.",
    icon: "⚔",
    buff: true,
    mods: { attack: 4 },
    rounds: 3,
  },
  ward: {
    name: "Coral Ward",
    desc: "Protected by living coral.",
    icon: "🛡",
    buff: true,
    mods: { shield: 3 },
    rounds: 3,
  },
  siren: {
    name: "Siren Song",
    desc: "Entranced: weaker attacks and easier to hurt.",
    icon: "♪",
    buff: false,
    mods: { attack: -3, susceptible: 1 },
    rounds: 3,
  },
  undertow: {
    name: "Undertow",
    desc: "Dragged off balance: easier to hit and less likely to crit.",
    icon: "≈",
    buff: false,
    mods: { shield: -1, crit: -50 },
    rounds: 3,
  },
  chum: {
    name: "Chum Bucket",
    desc: "Frenzied by the chum in the water, far more likely to crit.",
    icon: "➚",
    buff: true,
    mods: { crit: 75 },
    rounds: 3,
  },
  barrier: {
    name: "Barrier",
    desc: "A magic ward that stops the next damage, along with its effects.",
    icon: "◎",
    buff: true,
    mods: { barrier: 1 },
    rounds: 3,
  },
  rejuvenate: {
    name: "Rejuvenate",
    desc: "Old bones knit back together faster.",
    icon: "✚",
    buff: true,
    mods: { regen: 10 },
    rounds: 3,
  },
  flameboost: {
    name: "Flame Boost",
    desc: "Wreathed in flame: hits harder and blocks more.",
    icon: "♨",
    buff: true,
    mods: { attack: 2, shield: 2 },
    rounds: 3,
  },
  sharpen: {
    name: "Sharpen",
    desc: "Edges honed: hits harder and crits more often.",
    icon: "⚒",
    buff: true,
    mods: { attack: 3, crit: 20 },
    rounds: 3,
  },
  // Curses from Cursed Relics. `permanent` statuses are added at the start of every fight and never wear off.
  cursedGauntlets: {
    name: "Cursed Gauntlets",
    desc: "The gauntlets' curse festers: Plagued every turn, and nothing blocks it.",
    icon: "✣",
    buff: false,
    mods: { plagued: 2 },
    rounds: 1,
    permanent: true,
  },
  crimsonMail: {
    name: "Crimson Mail",
    desc: "Blood-red armour: attacks hit harder, but each blow you land heals you.",
    icon: "♥",
    buff: false,
    mods: { susceptible: 2, lifesteal: 25 },
    rounds: 1,
    permanent: true,
  },
  cursedMirror: {
    name: "Cursed Mirror",
    desc: "The mirror's curse turns part of each attack back on the attacker, after Shield.",
    icon: "◇",
    buff: false,
    mods: { reflect: 2 },
    rounds: 1,
    permanent: true,
  },
  leechRing: {
    name: "Leech Ring",
    desc: "The ring drinks from each blow you land, healing a share of the damage dealt.",
    icon: "♥",
    buff: false,
    mods: { lifesteal: 15 },
    rounds: 1,
    permanent: true,
  },
  // Like Prepare, it lasts through the next turn, so the 2 rounds cover this round's end and the next turn.
  keenAim: {
    name: "Keen Aim",
    desc: "Eyes fixed on the target: much more likely to crit this strike.",
    icon: "◎",
    buff: true,
    mods: { crit: 40 },
    rounds: 1,
  },
  bloodlust: {
    name: "Bloodlust",
    desc: "Each blow drains life back into the wielder.",
    icon: "♥",
    buff: true,
    mods: { lifesteal: 20 },
    rounds: 1,
  },
  feast: {
    name: "Feast",
    desc: "Well fed: regenerates faster and crits more often.",
    icon: "🍖",
    buff: true,
    mods: { regen: 50, crit: 20 },
    rounds: 2,
  },
  rage: {
    name: "Rage",
    desc: "Stripped of pride, the Viking swings harder.",
    icon: "⚔",
    buff: true,
    mods: { attack: 2 },
    rounds: 3,
  },
  stripped: {
    name: "Stripped",
    desc: "Armour and dignity gone: every attack hits harder.",
    icon: "◌",
    buff: false,
    mods: { susceptible: 2 },
    rounds: 3,
  },
  honed: {
    name: "Honed Blade",
    desc: "A killing edge: far more likely to crit on your next turn.",
    icon: "⚒",
    buff: true,
    mods: { crit: 95 },
    rounds: 2,
  },
  emberhide: {
    name: "Ember Hide",
    desc: "Warmed by its own flames, wounds close over.",
    icon: "✚",
    buff: true,
    mods: { regen: 10 },
    rounds: 2,
  },
  // untilUsed: stays until the holder's next attack, so no round count is shown.
  deadlyClaws: {
    name: "Deadly Claws",
    desc: "Claws dripping with venom.",
    icon: "✦",
    buff: true,
    mods: { claws: 4 },
    rounds: 99,
    untilUsed: true,
  },
  flinch: {
    name: "Flinch",
    desc: "The chance to strike is lost in fright.",
    icon: "!",
    buff: false,
    mods: { flinch: 1 },
    rounds: 2,
  },
  reflection: {
    name: "Reflection",
    desc: "Turns part of each attack back on the attacker, after Shield.",
    icon: "◇",
    buff: true,
    mods: { reflect: 3 },
    rounds: 3,
  },
  plagued: {
    name: "Plagued",
    desc: "Sickness gnaws at the end of each turn. Nothing blocks it.",
    icon: "✣",
    buff: false,
    mods: { plagued: 2 },
    rounds: 3,
  },
  itchy: {
    name: "Itchy",
    desc: "Frantic scratching hurts at the end of each turn. Only half your Shield helps.",
    icon: "※",
    buff: false,
    mods: { itchy: 3 },
    rounds: 3,
  },
};

export const ENEMY_ACTIONS = {
  hops: { name: "Bunny Hops", type: "allyBuff", status: "hops", desc: "Hops around an ally, making it far more likely to crit." },
  bounce: { name: "Bunny Bounce", type: "attack", desc: "A quick hop and a strike." },
  graze: { name: "Graze", type: "heal", heal: 3, desc: "Nibbles at its own wounds, restoring a little Vitality." },
  tinker: { name: "Tinker", type: "selfBuff", status: "tinker", desc: "Improvises armour, gaining Shield for a few rounds." },
  toss: { name: "Toss", type: "attack", desc: "Hurls something at the target." },
  drink: { name: "Drink", type: "selfBuff", status: "drink", heal: 2, desc: "Takes a swig of brew: restores a little Vitality and hits harder." },
  barkskin: { name: "Barkskin", type: "selfBuff", status: "barkskin", heal: 2, desc: "Hardens its bark, gaining Shield and restoring a little Vitality." },
  whomp: { name: "Whomp", type: "attack", desc: "A heavy blow." },
  // fixedDamage ignores Shield and cannot crit.
  seedSpin: {
    desc: "A spinning burst that ignores Shield and cannot crit. The target is Seed Spun: weaker attacks and defence.",
    name: "Seed Spin",
    type: "attack",
    fixedDamage: 1,
    debuff: "seedspin",
  },

  // debuffMods sets the strength of the status this particular move leaves.
  grapple: { name: "Grapple", type: "attack", fixedDamage: 1, debuff: "itchy", debuffMods: { itchy: 3 }, desc: "Grabs hold of the target. Ignores Shield and cannot crit, and leaves it Itchy." },
  toxicShot: { name: "Toxic Shot", type: "attack", fixedDamage: 1, debuff: "plagued", debuffMods: { plagued: 3 }, desc: "A poisoned shot that ignores Shield and cannot crit, leaving the target Plagued." },

  // Tier 2. attackMod adjusts the attacker's Attack for that hit.
  // allyBuff targets another enemy; teamBuff and teamHeal may also target the user.
  sting: { name: "Sting", type: "attack", desc: "A quick jab." },
  zap: { name: "Zap", type: "attack", fixedDamage: 1, debuff: "zapped", desc: "A jolt that ignores Shield and cannot crit, leaving the target Zapped." },
  pulse: { name: "Pulse", type: "heal", heal: 3, desc: "Restores a little of its own Vitality." },
  snap: { name: "Snap", type: "attack", desc: "A snapping bite." },
  clamp: { name: "Clamp Shut", type: "selfBuff", status: "clamped", desc: "Shuts tight, gaining a lot of Shield for a few rounds." },
  harpoon: { name: "Harpoon", type: "attack", desc: "A barbed spear thrust." },
  breath: { name: "Deep Breath", type: "selfBuff", status: "breath", heal: 2, desc: "A deep breath that steadies its attack and defence, and restores a little Vitality." },
  pearl: { name: "Pearl Gift", type: "teamHeal", heal: 4, desc: "Restores Vitality to an ally, or to itself." },
  trident: { name: "Trident Thrust", type: "attack", desc: "A thrust with a trident." },
  riptide: { name: "Riptide Slash", type: "attack", attackMod: 3, desc: "A heavier strike, with extra Attack." },
  warCry: { name: "War Cry", type: "teamBuff", status: "warcry", desc: "Rallies its allies, who hit harder for a few rounds." },
  tailSlap: { name: "Tail Slap", type: "attack", desc: "A sweeping blow from the tail." },
  sirenSong: {
    desc: "A hypnotic song that ignores Shield and cannot crit. The target is Entranced: weaker attacks and easier to hurt.",
    name: "Siren Song",
    type: "attack",
    fixedDamage: 1,
    debuff: "siren",
  },
  undertow: {
    desc: "A weaker strike that drags the target off balance, leaving it easier to hit and less likely to crit.",
    name: "Undertow",
    type: "attack",
    attackMod: -2,
    debuff: "undertow",
  },
  coralWard: { name: "Coral Ward", type: "teamBuff", status: "ward", desc: "Coral grows around its allies, adding Shield." },
  soothingTide: { name: "Soothing Tide", type: "teamHeal", heal: 5, desc: "Restores a good amount of Vitality to an ally, or to itself." },
  chomp: { name: "Chomp", type: "attack", desc: "A bite." },
  chumBucket: { name: "Chum Bucket", type: "teamBuff", status: "chum", all: true, desc: "Tips chum into the water, making every ally far more likely to crit." }, // all: every ally at once
  wiggle: { name: "Wiggle Wiggle", type: "summon", summon: "jellyfish", desc: "Summons a Jellyfish to join the fight." },

  // Tier 3. allyOnly: cannot target the user.
  // sacrifice: destroys an ally to restore all Vitality, only once Vitality is down to maxHpShare.
  flameBoost: { name: "Flame Boost", type: "allyBuff", status: "flameboost", desc: "Wreathes an ally in flame, boosting its Attack and Shield." },
  lifeSpark: { name: "Life Spark", type: "teamHeal", heal: 8, allyOnly: true, desc: "Restores a lot of Vitality to an ally. Cannot heal itself." },
  sharpen: { name: "Sharpen", type: "selfBuff", status: "sharpen", desc: "Hones its edges, adding Attack and crit chance." },
  fireball: { name: "Fireball", type: "attack", attackMod: 2, desc: "A fiery blast with extra dmg." },
  barrier: { name: "Barrier", type: "selfBuff", status: "barrier", desc: "Raises a Barrier that stops the next damage, along with its effects." },
  summonPixie: { name: "Summon Flame Pixie", type: "summon", summon: "flamePixie", desc: "Summons a Flame Pixie to join the fight." },
  flameRite: { name: "Flame Rite", type: "sacrifice", maxHpShare: 0.6, desc: "Destroys an ally to fully restore its own Vitality, once it is badly hurt." },
  // selfStatus: a buff the attacker gains as it attacks. primes: the debuff its next attack will carry.
  fireBreath: { name: "Fire Breath", type: "attack", selfStatus: "emberhide", desc: "A blast of flame that also leaves the attacker with Ember Hide." },
  deadlyClaws: { name: "Deadly Claws", type: "selfBuff", status: "deadlyClaws", primes: "plagued", desc: "Venom coats its claws, so its next attack leaves the target Plagued." },
  // once: one use per fight, taken as soon as Vitality is down to maxHpShare.
  summonElemental: { name: "Summon Fire Elemental", type: "summon", summon: "fireElemental", once: true, maxHpShare: 0.5, desc: "Summons a Fire Elemental to join the fight. Only once per fight." },

  // Crabs. shed heals itself but thins its Shield; snipSnip leaves the attacker riled up; suture heals an ally only.
  shed: { name: "Shed", type: "heal", status: "shed", heal: 6, desc: "Sheds its shell, healing itself but thinning its Shield for a few rounds." },
  snipSnip: { name: "Snip Snip", type: "attack", selfStatus: "drink", desc: "Snips and clips at the target, and grows riled up, hitting harder for a few rounds." },
  suture: { name: "Suture", type: "teamHeal", heal: 5, allyOnly: true, desc: "Attends to an ally, healing its wounds. Cannot heal itself." },
  pumpIron: { name: "Pump Iron", type: "selfBuff", status: "pumpiron", desc: "Rapidly trains its body, gaining Attack but losing Shield for a few rounds." },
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
  mudCrab: {
    name: "Mud Crab",
    sprite: "mudCrab",
    maxVitality: 15,
    shield: 3,
    attack: 3,
    crit: 0,
    actions: ["whomp", "clamp", "shed"],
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
  ivy: {
    name: "Swarm of Ivy",
    sprite: "ivy",
    boss: true,
    maxVitality: 32,
    shield: 2,
    attack: 7,
    crit: 15,
    actions: ["grapple", "toxicShot", "barkskin", "whomp"],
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
  hermitCrab: {
    name: "Hermit Crab",
    sprite: "hermitCrab",
    maxVitality: 24,
    shield: 4,
    attack: 7,
    crit: 15,
    actions: ["snipSnip", "clamp", "suture"],
  },
  diver: {
    name: "Pearl Diver",
    sprite: "diver",
    maxVitality: 24,
    shield: 3,
    attack: 9,
    crit: 15,
    actions: ["harpoon", "breath", "pearl"],
  },
  merman: {
    name: "Merman",
    sprite: "merman",
    boss: true,
    maxVitality: 40,
    shield: 4,
    attack: 11,
    crit: 15,
    actions: ["trident", "riptide", "warCry"],
  },
  mermaid: {
    name: "Mermaid",
    sprite: "mermaid",
    boss: true,
    maxVitality: 37,
    shield: 3,
    attack: 8,
    crit: 10,
    actions: ["tailSlap", "sirenSong", "undertow", "coralWard", "soothingTide"],
  },
  orca: {
    name: "Orcish Orca",
    sprite: "orca",
    boss: true,
    maxVitality: 75,
    shield: 3,
    attack: 12,
    crit: 15,
    actions: ["chomp", "chumBucket", "wiggle"],
  },
});

// Tier 3 (the Caldera). Sized for a level 4 character.
Object.assign(ENEMIES, {
  flamePixie: {
    name: "Flame Pixie",
    sprite: "flamePixie",
    maxVitality: 20,
    shield: 0,
    attack: 8,
    crit: 0,
    actions: ["warCry", "flameBoost", "lifeSpark", "fireball"],
  },
  rockGolem: {
    name: "Rock Golem",
    sprite: "rockGolem",
    maxVitality: 51,
    shield: 6,
    attack: 12,
    crit: 10,
    actions: ["whomp", "clamp", "sharpen"],
  },
  fireSpirit: {
    name: "Fire Spirit",
    sprite: "fireSpirit",
    maxVitality: 50,
    shield: 2,
    attack: 12,
    crit: 10,
    actions: ["fireball", "barrier", "summonPixie", "flameRite"],
  },
  lavaCrab: {
    name: "Lava Crab",
    sprite: "lavaCrab",
    maxVitality: 45,
    shield: 6,
    attack: 11,
    crit: 10,
    actions: ["whomp", "fireball", "clamp", "pumpIron"],
  },
  fireElemental: {
    name: "Fire Elemental",
    sprite: "flamePixie",
    maxVitality: 40,
    shield: 2,
    attack: 12,
    crit: 10,
    actions: ["warCry", "flameBoost", "lifeSpark", "fireball"],
  },
  fireDragon: {
    name: "Fire Dragon",
    sprite: "fireDragon",
    boss: true,
    maxVitality: 140,
    shield: 7,
    attack: 19,
    crit: 15,
    actions: ["fireBreath", "flameRite", "deadlyClaws", "summonElemental"],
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
const [mutantPixie, mutantGolem, mutantSpirit] = ["flamePixie", "rockGolem", "fireSpirit"].map(mutate);
const [mutantMudCrab, mutantHermitCrab, mutantLavaCrab] = ["mudCrab", "hermitCrab", "lavaCrab"].map(mutate);

export const TIERS = {
  1: {
    name: "The Forest",
    standard: [["rabbit", "rabbit"], ["gnome"], ["rabbit", "mudCrab"]],
    mutant: [["mutantRabbit", "mutantRabbit"], ["mutantGnome"], ["mutantRabbit", "mutantMudCrab"]],
    boss: [["treant"], ["ivy"]], // one group is picked at random
  },
  2: {
    name: "The Reef",
    standard: [
      ["jellyfish", "jellyfish", "jellyfish"],
      ["clam", "diver"],
      ["mudCrab", "hermitCrab"],
    ],
    mutant: [
      [mutantJelly, mutantJelly, mutantJelly],
      [mutantClam, mutantDiver],
      [mutantMudCrab, mutantHermitCrab],
    ],
    boss: [["merman", "mermaid"], ["orca"]],
  },
  3: {
    name: "The Caldera",
    standard: [
      ["flamePixie", "flamePixie", "rockGolem"],
      ["flamePixie", "fireSpirit"],
      [mutantMudCrab, mutantHermitCrab, "lavaCrab"],
    ],
    mutant: [
      [mutantPixie, mutantPixie, mutantGolem],
      ["flamePixie", mutantSpirit],
      [mutantMudCrab, mutantHermitCrab, mutantLavaCrab],
    ],
    boss: [["fireDragon"]],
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
  potion: { name: "Potion Shelf", desc: `Take 1 of ${RULES.potionOfferCount} potions.`, door: true },
  chest: { name: "Small Chest", desc: `Take 1 of ${RULES.chestOfferCount} Minor Relics.`, door: true },
  training: { name: "Training Room", desc: "Train one point in a stat your character can grow. Once per tier.", door: true },
  cellar: { name: "Dank Cellar", desc: `Take 1 of ${RULES.cellarOfferCount} Cursed Relics. Once per tier.`, door: true },
  boss: {
    name: "Boss Fight",
    desc: "+2 EXP and your choice of Major Relic.",
    fight: true,
    exp: 2,
  },
};

export const POTIONS = {
  stone: { sprite: "potionStone", name: "Stone Potion", text: "+2 Shield", mods: { shield: 2 } },
  moss: { sprite: "potionMoss", name: "Moss Potion", text: "+10% Regen", mods: { regen: 10 } },
  ember: { sprite: "potionEmber", name: "Ember Potion", text: "+3 Attack", mods: { attack: 3 } },
  hawk: { sprite: "potionHawk", name: "Hawk Potion", text: "+25% Crit Chance", mods: { crit: 25 } },
  // opening: a status the user starts each fight with. onAttack: a status the user's attacks put on their targets.
  guardian: { sprite: "potionGuardian", name: "Guardian's Rest", text: "Start fights with Reflection 2 for 2 rounds", opening: { status: "reflection", mods: { reflect: 2 }, rounds: 2 } },
  goop: { sprite: "potionGoop", name: "Toxic Goop", text: "Your attacks apply Plagued 2", onAttack: { status: "plagued", mods: { plagued: 2 } } },
  histamine: { sprite: "potionHistamine", name: "Histamine Spray", text: "Your attacks apply Itchy 3", onAttack: { status: "itchy", mods: { itchy: 3 } } },
  // immunity: enemy debuffs do not stick. restore: full heal and drop every active buff.
  tonic: { sprite: "potionTonic", name: "Alchemist's Tonic", text: "Immune to debuffs", immunity: true },
  phoenix: { sprite: "potionPhoenix", name: "Phoenix Tear", text: "Full heal, but removes all active buffs", restore: true },
  insight: { sprite: "potionInsight", name: "Instant Potion", text: "+1 EXP", exp: 1 },
};

// minTier: first tier the relic can be found in.
// mods: passive stats. healAfterFight: after each won fight. onPickup: one-off effects.
export const RELICS = {
  brokenShield: { sprite: "relicBrokenShield", name: "Broken Shield", tier: "minor", text: "+1 Shield", mods: { shield: 1 } },
  rustyDagger: { sprite: "relicRustyDagger", name: "Rusty Dagger", tier: "minor", text: "+1 Attack", mods: { attack: 1 } },
  monocle: { sprite: "relicMonocle", name: "Monocle", tier: "minor", text: "+15% Crit Chance", mods: { crit: 15 } },
  bandaid: { sprite: "relicBandaid", name: "Bandaid", tier: "minor", text: "Heal 1 after each fight", healAfterFight: 1 },
  injectable: { sprite: "relicInjectable", name: "Small Injectable", tier: "minor", text: "+3 Max and current Vitality", mods: { maxVitality: 3 } },
  sewingKit: { sprite: "relicSewingKit", name: "Sewing Kit", tier: "minor", text: "Doubles your buff durations", minTier: 2, doublesBuffs: true },
  cake: {
    sprite: "relicCake",
    name: "Chocolate Cake",
    tier: "minor",
    text: "Heal 50% of Max Vitality, +2 Attack until the end of the next event",
    minTier: 2,
    onPickup: {
      heal: 0.5, // share of Max Vitality, rounded up
      buff: {
        id: "cake",
        name: "Chocolate Cake",
        text: "+2 Attack",
        mods: { attack: 2 },
        duration: 1,
      },
    },
  },
  silveredDagger: { sprite: "relicSilveredDagger", name: "Silvered Dagger", tier: "minor", minTier: 2, text: "+2 Attack", mods: { attack: 2 } },
  eyeglass: { sprite: "relicEyeglass", name: "Eyeglass", tier: "minor", minTier: 2, text: "+20% Crit Chance", mods: { crit: 20 } },
  ironBracer: { sprite: "relicIronBracer", name: "Iron Bracer", tier: "minor", minTier: 2, text: "+2 Shield", mods: { shield: 2 } },
  roids: { sprite: "relicRoids", name: "Steroid Injection", tier: "minor", text: "+4 Max Vitality & +1 Attack", minTier: 2, mods: { maxVitality: 4, attack: 1 } },
  // Flavour: a small fairy living peacefully, which is set free when the bottle is smashed.
  fairyBottle: { sprite: "relicFairyBottle", name: "Fairy Bottle", tier: "major", text: "Prevents death from one fatal attack and fully heals you, then breaks", preventsDeath: true },
  gauntlet: { sprite: "relicGauntlet", name: "Spiked Gauntlet", tier: "major", text: "+1 Shield, +2 Attack", mods: { shield: 1, attack: 2 } },
  kunai: { sprite: "relicKunai", name: "Kunai", tier: "major", text: "+15% Crit Chance, +2 Attack", mods: { crit: 15, attack: 2 } },
  acupuncture: { sprite: "relicAcupuncture", name: "Acupuncture Kit", tier: "major", text: "+3 Max Vitality, heal 2 after each fight", mods: { maxVitality: 3 }, healAfterFight: 2 },
  tome: { sprite: "relicTome", name: "Secret Tome", tier: "major", text: "+3 EXP on pickup", onPickup: { exp: 3 } },
  // Cursed Relics come from the Dank Cellar. excludeClasses: never offered to that class.
  // fightStatus: a permanent status the character starts every fight with. onHit: a status put on the target of
  // every landed attack, and on the attacker too when self is set.
  monkeyPaw: { sprite: "relicMonkeyPaw", name: "Monkey Paw", tier: "cursed", text: "+2 Attack, +5% Crit Chance, -1 Shield", mods: { attack: 2, crit: 5, shield: -1 }, excludeClasses: ["oldcoot"] },
  mankeyGauntlets: { sprite: "relicMankeyGauntlets", name: "Mankey Gauntlets", tier: "cursed", text: "+2 Shield, +1 Attack, permanent Plagued 2", mods: { shield: 2, attack: 1 }, fightStatus: "cursedGauntlets", excludeClasses: ["rascal"] },
  crimsonMail: { sprite: "relicCrimsonMail", name: "Crimson Mail", tier: "cursed", text: "Susceptible 2, Lifesteal 25%", fightStatus: "crimsonMail" },
  thornyDagger: { sprite: "relicThornyDagger", name: "Thorny Dagger", tier: "cursed", text: "Each attack inflicts Itchy 2 for 2 rounds on the target and on you", onHit: { status: "itchy", mods: { itchy: 2 }, rounds: 2, self: true } },
  cursedMirror: { sprite: "relicCursedMirror", name: "Cursed Mirror", tier: "cursed", text: "Permanent Reflection 2, -4 Max Vitality", mods: { maxVitality: -4 }, fightStatus: "cursedMirror" },
  leechRing: { sprite: "relicLeechRing", name: "Leech Ring", tier: "cursed", text: "Lifesteal 15%, -2 Attack", mods: { attack: -2 }, fightStatus: "leechRing" },
  hungryBlade: {
    sprite: "relicHungryBlade",
    name: "Hungry Blade",
    tier: "cursed",
    text: "+4 Attack, but each attack that lands costs you 1 Vitality",
    mods: { attack: 4 },
    selfDamage: 1, // Vitality the player loses for each landed attack
  },
};
