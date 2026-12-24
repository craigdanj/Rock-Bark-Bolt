// Game rules: every unit, building and upgrade. Distances are in tiles, speeds in pixels per second.
(function (K) {
  K.TILE = 32;
  K.DT = 1 / 30;
  K.MAX_SUPPLY = 150;

  K.UNITS = {
    rigger: {
      name: 'Rigger', hp: 45, armor: 0, r: 8, speed: 92, sight: 7, ore: 50, gas: 0, supply: 1, time: 12, key: 'R',
      tags: ['light', 'mech'], worker: true, w: { dmg: 5, cd: 1.2, range: 0.4, ground: true, fx: 'cut' },
      desc: 'Gathers ore and gas, builds and repairs.',
    },
    trooper: {
      name: 'Trooper', hp: 50, armor: 0, r: 8, speed: 82, sight: 8, ore: 50, gas: 0, supply: 1, time: 14, key: 'T',
      tags: ['light', 'bio'], w: { dmg: 6, cd: 0.62, range: 4.6, ground: true, air: true, fx: 'rifle' },
      desc: 'Cheap rifle infantry. Hits ground and air.',
    },
    breaker: {
      name: 'Breaker', hp: 115, armor: 1, r: 11, speed: 76, sight: 8, ore: 100, gas: 25, supply: 2, time: 20, key: 'B',
      tags: ['armored', 'bio'], w: { dmg: 10, bonus: 10, vs: 'armored', cd: 1.25, range: 5.4, ground: true, fx: 'slug', proj: 520 },
      desc: 'Heavy infantry. Double damage to armored targets, ground only.',
    },
    medic: {
      name: 'Medic', hp: 60, armor: 0, r: 8, speed: 84, sight: 8, ore: 75, gas: 25, supply: 1, time: 18, key: 'M',
      tags: ['light', 'bio'], heal: { rate: 11, range: 2.6 },
      desc: 'Heals nearby infantry. Cannot attack.',
    },
    dart: {
      name: 'Dart', hp: 85, armor: 0, r: 11, speed: 152, sight: 9, ore: 75, gas: 0, supply: 2, time: 16, key: 'D',
      tags: ['light', 'mech'], w: { dmg: 9, bonus: 8, vs: 'light', cd: 1, range: 4.6, ground: true, fx: 'rifle' },
      desc: 'Fast raider. Extra damage to light targets, ground only.',
    },
    bastion: {
      name: 'Bastion', hp: 175, armor: 1, r: 15, speed: 68, sight: 10, ore: 150, gas: 100, supply: 3, time: 30, key: 'B',
      tags: ['armored', 'mech'], turret: true,
      w: { dmg: 15, bonus: 10, vs: 'armored', cd: 1.1, range: 6.2, ground: true, fx: 'shell', proj: 640 },
      siege: { dmg: 34, bonus: 22, vs: 'armored', cd: 2.6, range: 11.5, min: 2, ground: true, fx: 'siege', proj: 760, splash: 44 },
      desc: 'Tank. Anchor it for long-range splash fire.',
    },
    kestrel: {
      name: 'Kestrel', hp: 125, armor: 0, r: 13, speed: 138, sight: 10, ore: 125, gas: 75, supply: 2, time: 26, key: 'K',
      tags: ['light', 'mech'], air: true, w: { dmg: 11, cd: 0.85, range: 4.8, ground: true, air: true, fx: 'laser' },
      desc: 'Fast aircraft. Flies over cliffs, hits ground and air.',
    },
    warden: {
      name: 'Warden', hp: 340, armor: 3, r: 22, speed: 62, sight: 11, ore: 300, gas: 200, supply: 5, time: 52, key: 'W',
      tags: ['armored', 'mech'], air: true, req: 'forge', w: { dmg: 24, cd: 0.95, range: 6, ground: true, air: true, fx: 'beam' },
      desc: 'Capital ship. Slow, armored and heavily armed.',
    },
    scorcher: {
      name: 'Scorcher', hp: 120, armor: 1, r: 13, speed: 104, sight: 8, ore: 125, gas: 50, supply: 2.5, time: 20, key: 'S',
      tags: ['light', 'mech'], w: { dmg: 7, bonus: 6, vs: 'light', cd: 0.7, range: 2.6, ground: true, fx: 'flame', splash: 34 },
      desc: 'Flamethrower. Burns whole groups of light targets, but only at close range.',
    },
    hauler: { // the trucks of convoy missions
      name: 'Truck', hp: 230, armor: 1, r: 14, speed: 48, sight: 5, ore: 0, gas: 0, supply: 0, time: 1, extra: true,
      tags: ['armored', 'mech'], desc: 'Carries supplies. Unarmed.',
    },
    tug: {
      name: 'Tug', hp: 95, armor: 0, r: 13, speed: 112, sight: 9, ore: 100, gas: 50, supply: 1.5, time: 20, key: 'U', req: 'station',
      tags: ['light', 'mech'], air: true, heal: { rate: 8, range: 2.8, tag: 'mech' },
      desc: 'Flying repair craft for vehicles and aircraft. Cannot attack.',
    },
  };

  K.BUILDINGS = {
    core: {
      name: 'Command Core', w: 4, h: 3, hp: 1500, armor: 1, sight: 10, ore: 400, gas: 0, time: 70, supply: 12, key: 'C',
      trains: ['rigger'], drop: true, desc: 'Trains Riggers and receives resources. Supports 12 supply.',
    },
    depot: {
      name: 'Supply Depot', w: 2, h: 2, hp: 420, armor: 1, sight: 7, ore: 100, gas: 0, time: 20, supply: 8, key: 'D',
      desc: 'Supports 8 more supply.',
    },
    extractor: {
      name: 'Gas Extractor', w: 2, h: 2, hp: 480, armor: 1, sight: 7, ore: 75, gas: 0, time: 20, key: 'E', onGas: true,
      desc: 'Build it on a gas vent. Three Riggers keep it busy.',
    },
    barracks: {
      name: 'Barracks', w: 3, h: 3, hp: 1000, armor: 1, sight: 8, ore: 150, gas: 0, time: 38, key: 'B',
      trains: ['trooper', 'breaker', 'medic'], desc: 'Trains infantry.',
    },
    turret: {
      name: 'Sentry Turret', w: 1, h: 1, hp: 260, armor: 1, sight: 9, ore: 100, gas: 0, time: 18, key: 'T', req: 'barracks',
      w1: { dmg: 13, cd: 0.8, range: 7, ground: true, air: true, fx: 'shell', proj: 700 }, desc: 'Fixed defence against ground and air.',
    },
    forge: {
      name: 'Forge', w: 3, h: 2, hp: 800, armor: 1, sight: 7, ore: 125, gas: 0, time: 30, key: 'F', req: 'barracks',
      research: ['weapons', 'plating', 'overdrive'], desc: 'Researches army upgrades. Unlocks Wardens.',
    },
    factory: {
      name: 'Factory', w: 3, h: 3, hp: 1150, armor: 1, sight: 8, ore: 150, gas: 100, time: 40, key: 'V', req: 'barracks',
      trains: ['dart', 'bastion', 'scorcher'], desc: 'Builds vehicles.',
    },
    starport: {
      name: 'Starport', w: 3, h: 3, hp: 1100, armor: 1, sight: 8, ore: 150, gas: 100, time: 42, key: 'S', req: 'factory',
      trains: ['kestrel', 'warden', 'tug'], desc: 'Builds aircraft.',
    },
    station: {
      name: 'Repair Bay', w: 3, h: 2, hp: 700, armor: 1, sight: 7, ore: 100, gas: 50, time: 28, key: 'R', req: 'factory', role: 'support',
      aura: { range: 7, hp: 5, tag: 'mech' }, desc: 'Repairs vehicles, aircraft and buildings around it for free. Unlocks Tugs.',
    },
    howitzer: {
      name: 'Howitzer', w: 2, h: 2, hp: 420, armor: 1, sight: 9, ore: 150, gas: 75, time: 28, key: 'H', req: 'factory', role: 'bulwark',
      w1: { dmg: 32, bonus: 14, vs: 'armored', cd: 3, range: 11, min: 3, ground: true, fx: 'siege', proj: 620, splash: 46 }, desc: 'Heavy gun with a very long reach. Cannot hit aircraft or anything close to it.',
    },
  };

  K.UPGRADES = {
    weapons: { name: 'Weapons', max: 3, ore: [100, 150, 200], gas: [75, 125, 175], time: [45, 60, 75], key: 'W', desc: '+12% damage for all units per level.' },
    plating: { name: 'Plating', max: 3, ore: [100, 150, 200], gas: [75, 125, 175], time: [45, 60, 75], key: 'A', desc: '+1 armor for all units per level.' },
    overdrive: { name: 'Overdrive', max: 1, ore: [100], gas: [100], time: [50], key: 'O', desc: 'Troopers can spend 10 HP to move and fire 50% faster for 9 seconds.' },
  };

  // Buildings fill the same ten roles in every faction, so the AI, the hotkeys and the goals work for all of them.
  K.ROLES = ['core', 'depot', 'extractor', 'barracks', 'forge', 'factory', 'starport', 'turret', 'bulwark', 'support'];
  K.FACTIONS = {};
  // f.b maps each role to a building id. f.build says how buildings go up:
  // 'hand' (a worker stays and builds), 'morph' (the worker becomes the building) or 'warp' (it finishes by itself).
  K.addFaction = function (id, f, units, buildings) {
    f.id = id; K.FACTIONS[id] = f; f.b = {};
    for (const [k, d] of Object.entries(units)) { K.UNITS[k] = d; d.id = k; d.unit = true; d.faction = id; }
    for (const [k, d] of Object.entries(buildings)) {
      K.BUILDINGS[k] = d; d.id = k; d.bld = true; d.faction = id; d.role = d.role || k; f.b[d.role] = k;
      d.tags = ['armored', f.living ? 'bio' : 'mech', 'structure'];
    }
  };
  K.upName = (fid, up) => (K.FACTIONS[fid].upNames || {})[up] || K.UPGRADES[up].name;

  K.addFaction('vanguard', {
    name: 'Vanguard', note: 'Soldiers and machines. Long-range fire, medics and repairs.',
    worker: 'rigger', build: 'hand', repair: true,
    mix: { barracks: { trooper: 6, breaker: 3, medic: 1.2 }, factory: { bastion: 2, dart: 1, scorcher: 0.7 }, starport: { kestrel: 3, warden: 1, tug: 0.4 } },
  }, K.UNITS, K.BUILDINGS);

  K.LEVELS = {
    easy: { name: 'Recruit', think: 1.6, workers: 18, wave: 8, grow: 4, firstAttack: 360, income: 0.7, bases: 2, army: 26, queue: 1, note: 'Small army, attacks late, mines 30% less.' },
    normal: { name: 'Veteran', think: 0.8, workers: 34, wave: 24, grow: 9, army: 999, firstAttack: 240, income: 1, bases: 3, queue: 1, note: 'Plays by the same rules as you.' },
    hard: { name: 'Elite', think: 0.4, workers: 48, wave: 26, grow: 14, army: 999, firstAttack: 200, income: 1.2, bases: 4, queue: 2, note: 'Fast and relentless, mines 20% more.' },
  };
})(globalThis.K = globalThis.K || {});
