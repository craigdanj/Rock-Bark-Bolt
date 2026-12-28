// What makes this the phone version: a richer, faster economy, small armies and bigger units. Load after the races.
(function (K) {
  K.MAX_SUPPLY = 70;
  K.SCALE = 1.25;      // units are drawn and collide this much larger
  K.START_ORE = 250;
  const INCOME = 1.5, SHIELD = 0.8, FORCE = 0.9, LIFE = 1.5;
  for (const d of Object.values(K.UNITS)) { d.time = Math.round(d.time * 0.6); d.r = Math.round(d.r * K.SCALE * 2) / 2; }
  for (const d of Object.values(K.BUILDINGS)) { d.time = Math.round(d.time * 0.5); if (d.supply) { d.supply += 4; d.desc = d.desc.replace(/(Room for )\d+/, '$1' + d.supply); } }
  for (const d of Object.values(K.UPGRADES)) { d.time = d.time.map((t) => Math.round(t * 0.6)); }
  // Short matches suit the Lumen's few strong units, so they are a little weaker here.
  for (const d of Object.values(K.UNITS)) if (d.faction === 'lumen' && !d.worker) { d.sh = Math.round(d.sh * SHIELD); if (d.w) d.w.dmg = Math.round(d.w.dmg * FORCE * 10) / 10; }
  // Fights last longer, which leaves time to retreat, flank or use an ability. Buildings fall as fast as before, and the wagons of convoy missions too.
  for (const d of Object.values(K.UNITS)) if (!d.extra) { d.hp = Math.round(d.hp * LIFE); if (d.sh) d.sh = Math.round(d.sh * LIFE); }
  // What kind of match it is. The settings are read by the match itself, the computer player and the menus.
  const TROOPS = { vanguard: ['trooper', 'trooper', 'trooper', 'trooper'], mycel: ['nipper', 'nipper', 'nipper', 'nipper', 'spitter'], lumen: ['sentinel', 'sentinel'], orc: ['dragger', 'dragger', 'retcher'] };
  // opening: when the computer may first attack, in seconds, and how big that army is.
  K.MODES = {
    full: { name: 'Match', speed: 0.75, income: 0.75, opening: { easy: [270, 8], normal: [240, 8], hard: [210, 9] }, note: 'Build a base, raise an army and wipe out the enemy. A match takes about 13 minutes.' },
    campaign: { name: 'Campaign', note: 'Nine short missions, each with its own goal.' }, // the missions themselves are in missions.js
    survival: {
      name: 'Survival', note: 'Endless waves, and gems that never run out. Keep building and beat as many as you can.',
      waves: true, endless: true, speed: 1.6, income: 1.3, ore: 400, gas: 150, workers: 10, base: ['depot', 'barracks', 'extractor'], army: TROOPS,
    },
  };
  K.LEVELS = {
    easy: { name: 'Easygoing', think: 1.4, workers: 14, wave: 8, grow: 3, firstAttack: 170, income: 0.7 * INCOME, bases: 1, army: 20, queue: 1, note: 'Small army, attacks late, gathers 30% less.' },
    normal: { name: 'Fair Fight', think: 0.8, workers: 22, wave: 16, grow: 6, firstAttack: 130, income: INCOME, bases: 2, army: 999, queue: 1, note: 'Plays by the same rules as you.' },
    hard: { name: 'Merciless', think: 0.4, workers: 28, wave: 18, grow: 9, firstAttack: 105, income: 1.2 * INCOME, bases: 3, army: 999, queue: 2, note: 'Fast and relentless, gathers 20% more.' },
    // Looks after the player's workers. Never fights or builds.
    steward: { name: 'Steward', think: 0.5, workers: 26, wave: 0, grow: 0, firstAttack: 1e9, income: INCOME, bases: 3, army: 0, queue: 1 },
  };
})(globalThis.K);
