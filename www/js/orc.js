// The Orcs: brutes who hit harder the more they are hurt and live off what they wreck. Poor diggers with flimsy defences.
(function (K) {
  K.UPGRADES.gore = { name: 'Blood Frenzy', max: 1, ore: [100], gas: [100], time: [50], key: 'O', desc: 'Rage runs deeper. Badly hurt Orcs hit up to 90% harder instead of 60%.' };

  K.addFaction('orc', {
    name: 'Orcs', note: 'Brutal and filthy. They hit harder as they bleed and loot whatever they kill. Weak at home.',
    worker: 'drudge', build: 'hand', repair: true,
    rage: [0.6, 0.9],                  // extra damage when nearly dead, before and after Blood Frenzy
    plunder: { unit: 0.15, bld: 0.3 },  // share of a victim's gems
    gather: 0.89,                      // how much of each load gets home
    upNames: { weapons: 'Jagged Iron', plating: 'Scarred Hide' },
    mix: { barracks: { brute: 5, impaler: 5, gutter: 1.5, bloodcaller: 1.5 }, factory: { warhog: 1.5, crusher: 2, hurler: 1 }, starport: { gorewing: 3, drake: 1 } },
  }, {
    drudge: {
      name: 'Drudge', hp: 48, armor: 0, r: 8, speed: 92, sight: 7, ore: 50, gas: 0, supply: 1, time: 12, key: 'R',
      tags: ['light', 'bio'], worker: true, w: { dmg: 5, cd: 1.2, range: 0.4, ground: true, fx: 'cut' },
      desc: 'Lowest of the clan. Digs gems, hauls magic, builds, repairs, and gets kicked for it.',
    },
    brute: {
      name: 'Brute', hp: 94, armor: 0, r: 10, speed: 90, sight: 8, ore: 75, gas: 0, supply: 1.5, time: 17, key: 'B',
      tags: ['light', 'bio'], w: { dmg: 11.8, cd: 0.95, range: 0.5, ground: true, fx: 'blade' },
      desc: 'Stinking muscle and a notched axe. Ground only.',
    },
    impaler: {
      name: 'Impaler', hp: 62, armor: 0, r: 9, speed: 86, sight: 8, ore: 75, gas: 0, supply: 1.5, time: 17, key: 'I',
      tags: ['light', 'bio'], w: { dmg: 10.5, cd: 1.15, range: 4.8, ground: true, air: true, fx: 'spear', proj: 560 },
      desc: 'Hurls barbed spears through ground and air targets.',
    },
    gutter: {
      name: 'Gutter', hp: 62, armor: 0, r: 9, speed: 138, sight: 8, ore: 50, gas: 25, supply: 1, time: 16, key: 'G',
      tags: ['light', 'bio'], w: { dmg: 8, bonus: 7, vs: 'light', cd: 0.6, range: 0.4, ground: true, fx: 'blade' },
      desc: 'Fast, spiteful knife fighter. Slits workers and light troops open.',
    },
    bloodcaller: {
      name: 'Bloodcaller', hp: 78, armor: 0, r: 9.5, speed: 84, sight: 9, ore: 75, gas: 75, supply: 2, time: 24, key: 'C',
      tags: ['bio'], w: { dmg: 11, cd: 1.2, range: 5, ground: true, air: true, fx: 'arc', chain: 1, leech: 0.6 },
      desc: 'Rips the life out of two enemies at once and drinks it to close its own wounds.',
    },
    warhog: {
      name: 'Warhog', hp: 155, armor: 1, r: 13, speed: 132, sight: 9, ore: 125, gas: 50, supply: 2.5, time: 24, key: 'H',
      tags: ['armored', 'bio'], w: { dmg: 15, bonus: 6, vs: 'light', cd: 1, range: 0.6, ground: true, fx: 'claw' },
      desc: 'A starved boar and the savage on its back. Runs light troops down.',
    },
    crusher: {
      name: 'Skullcrusher', hp: 330, armor: 2, r: 15, speed: 66, sight: 8, ore: 200, gas: 125, supply: 4, time: 34, key: 'S',
      tags: ['armored', 'bio'], w: { dmg: 30, cd: 1.5, range: 0.7, ground: true, fx: 'lash', splash: 34 },
      desc: 'Huge, slow and vicious. One swing of its maul breaks everything in front of it.',
    },
    hurler: {
      name: 'Hellhurler', hp: 120, armor: 1, r: 14, speed: 60, sight: 9, ore: 150, gas: 125, supply: 3, time: 34, key: 'L',
      tags: ['armored', 'mech'], w: { dmg: 28, bonus: 16, vs: 'armored', cd: 3, range: 9.5, min: 2, ground: true, fx: 'siege', proj: 360, splash: 46 },
      desc: 'Catapult that throws burning pitch a long way. Helpless up close.',
    },
    gorewing: {
      name: 'Gorewing', hp: 118, armor: 0, r: 13, speed: 146, sight: 10, ore: 125, gas: 75, supply: 2, time: 26, key: 'W',
      tags: ['light', 'bio'], air: true, w: { dmg: 10.5, cd: 0.95, range: 4.2, ground: true, air: true, fx: 'spear', proj: 600 },
      desc: 'Carrion bird with a spearman on its back. Hits ground and air.',
    },
    drake: {
      name: 'Dread Drake', hp: 420, armor: 2, r: 22, speed: 66, sight: 11, ore: 300, gas: 200, supply: 5, time: 52, key: 'D', req: 'butchery',
      tags: ['armored', 'bio'], air: true, w: { dmg: 26, cd: 1, range: 4.6, ground: true, air: true, fx: 'flame', chain: 1 },
      desc: 'Beaten, chained and furious. Its fire leaps on to a second enemy.',
    },
  }, {
    stronghold: {
      role: 'core', name: 'Stronghold', w: 4, h: 3, hp: 1400, armor: 1, sight: 10, ore: 375, gas: 0, time: 70, supply: 12, key: 'C',
      trains: ['drudge'], drop: true, desc: 'Drives Drudges out to work and takes in the loot. Room for 12.',
    },
    hovel: {
      role: 'depot', name: 'Hide Hovel', w: 2, h: 2, hp: 340, armor: 0, sight: 7, ore: 90, gas: 0, time: 18, supply: 8, key: 'D',
      desc: 'Rotten hides over sticks. Room for 8 more.',
    },
    sump: {
      role: 'extractor', name: 'Bleeder', w: 2, h: 2, hp: 440, armor: 0, sight: 7, ore: 65, gas: 0, time: 20, key: 'E', onGas: true,
      desc: 'Bleeds a magic spring dry. Needs three Drudges.',
    },
    warpit: {
      role: 'barracks', name: 'Fighting Pit', w: 3, h: 3, hp: 900, armor: 0, sight: 8, ore: 140, gas: 0, time: 36, key: 'B',
      trains: ['brute', 'impaler', 'gutter', 'bloodcaller'], desc: 'The ones who climb out become Brutes, Impalers, Gutters and Bloodcallers.',
    },
    spiker: {
      role: 'turret', name: 'Spike Tower', w: 1, h: 1, hp: 210, armor: 0, sight: 9, ore: 85, gas: 0, time: 17, key: 'T', req: 'warpit',
      w1: { dmg: 13, cd: 0.95, range: 6.5, ground: true, air: true, fx: 'spear', proj: 640 }, desc: 'Shoddy tower with a spear thrower. Hits ground and air.',
    },
    butchery: {
      role: 'forge', name: 'Slaughterhouse', w: 3, h: 2, hp: 720, armor: 0, sight: 7, ore: 115, gas: 0, time: 30, key: 'F', req: 'warpit',
      research: ['weapons', 'plating', 'gore'], desc: 'Sharpens iron and hardens hides. Unlocks Dread Drakes.',
    },
    pens: {
      role: 'factory', name: 'Beast Pens', w: 3, h: 3, hp: 1000, armor: 0, sight: 8, ore: 140, gas: 100, time: 40, key: 'V', req: 'warpit',
      trains: ['warhog', 'crusher', 'hurler'], desc: 'Turns out Warhogs, Skullcrushers and Hellhurlers.',
    },
    carrion: {
      role: 'starport', name: 'Carrion Roost', w: 3, h: 3, hp: 950, armor: 0, sight: 8, ore: 140, gas: 100, time: 42, key: 'S', req: 'pens',
      trains: ['gorewing', 'drake'], desc: 'Meat on hooks brings the flyers in.',
    },
    drums: {
      role: 'support', name: 'War Drums', w: 3, h: 2, hp: 600, armor: 0, sight: 8, ore: 100, gas: 50, time: 26, key: 'R', req: 'pens',
      aura: { range: 9, fury: 1.2 }, desc: 'Orcs within earshot hit 20% harder. Build them near the fighting.',
    },
    ballista: {
      role: 'bulwark', name: 'Bone Ballista', w: 2, h: 2, hp: 360, armor: 0, sight: 9, ore: 125, gas: 50, time: 26, key: 'H', req: 'pens',
      w1: { dmg: 38, bonus: 22, vs: 'armored', cd: 2.4, range: 8.5, min: 1, ground: true, air: true, fx: 'spear', proj: 760 }, desc: 'Drives one great bolt through the biggest thing in sight. Hits ground and air, but splinters easily.',
    },
  });
})(globalThis.K);
