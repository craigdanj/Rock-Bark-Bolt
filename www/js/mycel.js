// The Mycel: a living swarm. Workers turn into buildings, growth ("bloom") spreads around the base, wounds close by themselves.
(function (K) {
  K.UPGRADES.frenzy = { name: 'Frenzy', max: 1, ore: [100], gas: [100], time: [50], key: 'Z', desc: 'Nippers and Old Oaks attack 30% faster and move 10% faster.' };

  K.addFaction('mycel', {
    name: 'Treants', note: 'Walking woods. Cheap, fast and self-healing, strongest near their own trees.',
    worker: 'tender', build: 'morph', living: true, bloom: true,
    regen: { unit: 0.012, bld: 0.006, wait: 4 }, // share of full health per second, doubled for units on bloom
    upNames: { weapons: 'Venom', plating: 'Hide' },
    mix: { barracks: { nipper: 7, spitter: 5, popper: 1.5, webber: 1.5 }, factory: { mauler: 2, lobber: 1.2, brooder: 0.9 }, starport: { glider: 3, leviathan: 1 } },
  }, {
    tender: {
      name: 'Tender', hp: 42, armor: 0, r: 8, speed: 94, sight: 7, ore: 50, gas: 0, supply: 1, time: 12, key: 'R',
      tags: ['light', 'bio'], worker: true, w: { dmg: 5, cd: 1.2, range: 0.4, ground: true, fx: 'claw' },
      desc: 'Gathers ore and gas. Turns into a building, and is used up doing it.',
    },
    nipper: {
      name: 'Nipper', hp: 40, armor: 0, r: 6.5, speed: 122, sight: 7, ore: 50, gas: 0, supply: 0.5, count: 2, time: 15, key: 'N',
      tags: ['light', 'bio'], frenzy: true, w: { dmg: 5, cd: 0.56, range: 0.3, ground: true, fx: 'claw' },
      desc: 'Two hatch together. Fast biters that must get close, ground only.',
    },
    spitter: {
      name: 'Spitter', hp: 100, armor: 0, r: 10, speed: 84, sight: 8, ore: 75, gas: 25, supply: 1.5, time: 18, key: 'S',
      tags: ['bio'], w: { dmg: 12.5, cd: 0.95, range: 5, ground: true, air: true, fx: 'spit', proj: 460 },
      desc: 'Spits acid at ground and air.',
    },
    popper: {
      name: 'Popper', hp: 40, armor: 0, r: 8, speed: 130, sight: 7, ore: 50, gas: 25, supply: 1, time: 16, key: 'O',
      tags: ['light', 'bio'], w: { dmg: 26, bonus: 22, vs: 'light', cd: 1, range: 0.3, ground: true, fx: 'burst', splash: 58, suicide: true },
      desc: 'Bursts against the first enemy it reaches. Devastating to packed light infantry.',
    },
    mauler: {
      name: 'Old Oak', hp: 330, armor: 2, r: 15, speed: 84, sight: 8, ore: 175, gas: 100, supply: 4, time: 32, key: 'A',
      tags: ['armored', 'bio'], frenzy: true, w: { dmg: 27, cd: 0.95, range: 0.5, ground: true, fx: 'claw' },
      desc: 'Walking battering ram. Soaks up fire and tears through anything on the ground.',
    },
    lobber: {
      name: 'Lobber', hp: 115, armor: 0, r: 13, speed: 64, sight: 9, ore: 150, gas: 125, supply: 3, time: 32, key: 'L',
      tags: ['bio'], w: { dmg: 26, bonus: 12, vs: 'armored', cd: 2.8, range: 9.5, min: 2, ground: true, fx: 'spore', proj: 330, splash: 46 },
      desc: 'Lobs slow spore sacs a long way. Splash damage, but moving targets can dodge.',
    },
    glider: {
      name: 'Glider', hp: 100, armor: 0, r: 12, speed: 152, sight: 10, ore: 100, gas: 75, supply: 2, time: 24, key: 'G',
      tags: ['light', 'bio'], air: true, w: { dmg: 10, cd: 0.8, range: 3.6, ground: true, air: true, fx: 'spit', proj: 520 },
      desc: 'Very fast flyer for hunting workers and stragglers.',
    },
    leviathan: {
      name: 'Leviathan', hp: 420, armor: 2, r: 22, speed: 62, sight: 11, ore: 300, gas: 200, supply: 5, time: 52, key: 'V',
      tags: ['armored', 'bio'], air: true, req: 'gland', w: { dmg: 24, cd: 1.1, range: 5.6, ground: true, air: true, fx: 'spit', proj: 480, chain: 2 },
      desc: 'Vast floating beast. Its acid splatters on to two more enemies.',
    },
    webber: {
      name: 'Webber', hp: 95, armor: 0, r: 11, speed: 90, sight: 9, ore: 75, gas: 50, supply: 1.5, time: 20, key: 'W',
      tags: ['light', 'bio'], w: { dmg: 8, cd: 1.3, range: 6, ground: true, air: true, fx: 'web', proj: 420, slow: 2.4 },
      desc: 'Its webs slow enemies to half speed. Hits ground and air.',
    },
    brooder: {
      name: 'Brooder', hp: 210, armor: 1, r: 15, speed: 62, sight: 9, ore: 150, gas: 100, supply: 3, time: 32, key: 'B', req: 'nursery',
      tags: ['armored', 'bio'], w: { dmg: 8, cd: 3.6, range: 8, ground: true, fx: 'spore', proj: 380, hatch: 'mite' },
      desc: 'Fires eggs from afar. Each hatches a biter that lives for 9 seconds.',
    },
    mite: { // only ever hatched by a Brooder
      name: 'Mite', hp: 32, armor: 0, r: 6, speed: 128, sight: 6, ore: 0, gas: 0, supply: 0, time: 1, life: 9,
      tags: ['light', 'bio'], frenzy: true, w: { dmg: 5, cd: 0.7, range: 0.3, ground: true, fx: 'claw' },
      desc: 'Short-lived biter.',
    },
  }, {
    heart: {
      role: 'core', name: 'Heart', w: 4, h: 3, hp: 1450, armor: 1, sight: 10, ore: 350, gas: 0, time: 70, supply: 12, key: 'C', bloom: 11,
      trains: ['tender'], drop: true, desc: 'Grows Tenders and receives resources. Spreads bloom. Supports 12 supply.',
    },
    pod: {
      role: 'depot', name: 'Bloom Pod', w: 2, h: 2, hp: 380, armor: 0, sight: 7, ore: 75, gas: 0, time: 20, supply: 8, key: 'D', bloom: 9,
      desc: 'Supports 8 more supply and spreads bloom further.',
    },
    siphon: {
      role: 'extractor', name: 'Siphon', w: 2, h: 2, hp: 460, armor: 1, sight: 7, ore: 50, gas: 0, time: 20, key: 'E', onGas: true,
      desc: 'Grow it on a gas vent, then send three Tenders to it.',
    },
    den: {
      role: 'barracks', name: 'Den', w: 3, h: 3, hp: 950, armor: 1, sight: 8, ore: 125, gas: 0, time: 38, key: 'B',
      trains: ['nipper', 'spitter', 'popper', 'webber'], desc: 'Hatches Nippers, Spitters, Poppers and Webbers.',
    },
    spine: {
      role: 'turret', name: 'Spine', w: 1, h: 1, hp: 270, armor: 1, sight: 9, ore: 75, gas: 0, time: 18, key: 'T', req: 'den',
      w1: { dmg: 14, cd: 0.9, range: 7, ground: true, air: true, fx: 'spit', proj: 560 }, desc: 'Fixed defence against ground and air.',
    },
    gland: {
      role: 'forge', name: 'Gland', w: 3, h: 2, hp: 760, armor: 1, sight: 7, ore: 100, gas: 0, time: 30, key: 'F', req: 'den',
      research: ['weapons', 'plating', 'frenzy'], desc: 'Evolves the swarm. Unlocks Leviathans.',
    },
    warren: {
      role: 'factory', name: 'Warren', w: 3, h: 3, hp: 1100, armor: 1, sight: 8, ore: 125, gas: 100, time: 40, key: 'V', req: 'den',
      trains: ['mauler', 'lobber', 'brooder'], desc: 'Hatches heavy beasts.',
    },
    roost: {
      role: 'starport', name: 'Roost', w: 3, h: 3, hp: 1050, armor: 1, sight: 8, ore: 125, gas: 100, time: 42, key: 'S', req: 'warren',
      trains: ['glider', 'leviathan'], desc: 'Hatches flyers.',
    },
    nursery: {
      role: 'support', name: 'Nursery', w: 3, h: 2, hp: 700, armor: 1, sight: 7, ore: 100, gas: 75, time: 28, key: 'R', req: 'warren',
      haste: 1.25, desc: 'All your units hatch 25% faster. One is enough. Unlocks Brooders.',
    },
    lasher: {
      role: 'bulwark', name: 'Lasher', w: 2, h: 2, hp: 620, armor: 2, sight: 7, ore: 125, gas: 50, time: 26, key: 'H', req: 'warren',
      w1: { dmg: 38, cd: 1.1, range: 3.6, ground: true, fx: 'lash', splash: 26, slow: 1.2 }, desc: 'Tough tentacle that crushes and slows ground units that come close.',
    },
  });
})(globalThis.K);
