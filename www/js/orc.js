// The Orcs: a mob, not an army. They drag, pin, bait and shove, and hit harder the more of them are on the same victim.
// No unit here stands in for one from another game: each is built round something it does to the fight.
(function (K) {
  K.UPGRADES.gore = { name: 'Dogpile', max: 1, ore: [100], gas: [100], time: [50], key: 'O', desc: 'Every other Orc on the same victim adds 9% damage instead of 5%, up to four of them.' };

  K.addFaction('orc', {
    name: 'Orcs', note: 'A filthy mob. They drag you in, hold you down and pile on. Flimsy at home.',
    worker: 'drudge', build: 'hand', repair: true,
    gang: { most: 4, each: [0.05, 0.09], wait: 2.5 }, // extra damage for each other Orc on the same victim, before and after Dogpile; how long a hit counts, in seconds
    scent: 0.6,                                       // seconds each kill takes off all training, for every place in the army the victim took up
    gather: 0.98,                                     // how much of each load gets home
    upNames: { weapons: 'Rusty Hooks', plating: 'Scabbed Hide' },
    mix: { barracks: { dragger: 4, retcher: 5, clinger: 1.5, foulmouth: 1 }, factory: { ramhog: 1.5, glutton: 2, bonehorn: 1.2 }, starport: { snatcher: 3, gutbag: 1 } },
  }, {
    drudge: {
      name: 'Drudge', hp: 48, armor: 0, r: 8, speed: 92, sight: 7, ore: 50, gas: 0, supply: 1, time: 12, key: 'R',
      tags: ['light', 'bio'], worker: true, w: { dmg: 5, cd: 1.2, range: 0.4, ground: true, fx: 'cut' },
      desc: 'Lowest of the clan. Digs gems, hauls magic, builds, repairs, and gets kicked for it.',
    },
    dragger: {
      name: 'Dragger', hp: 100, armor: 0, r: 10, speed: 88, sight: 8, ore: 75, gas: 0, supply: 1.5, time: 17, key: 'D',
      tags: ['light', 'bio'], w: { dmg: 14, cd: 1.35, range: 2.8, ground: true, fx: 'chain', pull: 44 },
      desc: 'Sinks a hook in and hauls the victim out of its line, into the mob. Ground only.',
    },
    retcher: {
      name: 'Retcher', hp: 66, armor: 0, r: 9.5, speed: 82, sight: 8, ore: 75, gas: 0, supply: 1.5, time: 17, key: 'E',
      tags: ['bio'], w: { dmg: 10, cd: 1.15, range: 4.6, ground: true, air: true, fx: 'spit', proj: 460, foul: 4 },
      desc: 'Spews acid over ground and air. Whatever it coats takes 15% more damage from everyone.',
    },
    clinger: {
      name: 'Clinger', hp: 60, armor: 0, r: 8.5, speed: 140, sight: 8, ore: 50, gas: 25, supply: 1, time: 15, key: 'C',
      tags: ['light', 'bio'], w: { dmg: 7, cd: 0.6, range: 0.4, ground: true, fx: 'claw', slow: 1 },
      desc: 'Sprints in, claws on and will not let go. Its victim can only crawl.',
    },
    foulmouth: {
      name: 'Foulmouth', hp: 185, armor: 1, r: 11, speed: 86, sight: 8, ore: 100, gas: 50, supply: 2, time: 22, key: 'F',
      tags: ['armored', 'bio'], taunt: { range: 5, every: 6, last: 2.5 }, w: { dmg: 9, cd: 1, range: 0.5, ground: true, fx: 'blade' },
      desc: 'Screams filth until enemies nearby turn on him, and takes the beating behind a slab of iron.',
    },
    ramhog: {
      name: 'Ramhog', hp: 165, armor: 1, r: 13, speed: 130, sight: 9, ore: 125, gas: 50, supply: 2.5, time: 24, key: 'H',
      tags: ['armored', 'bio'], w: { dmg: 24, cd: 1.7, range: 0.6, ground: true, fx: 'ram', splash: 34, knock: 34 },
      desc: 'Nobody rides it. Nobody could. Smashes into a line and throws everything there aside.',
    },
    glutton: {
      name: 'Glutton', hp: 290, armor: 1, r: 14, speed: 68, sight: 8, ore: 175, gas: 100, supply: 4, time: 33, key: 'G',
      tags: ['armored', 'bio'], glut: { most: 5, grow: 0.12, heal: 0.25 }, w: { dmg: 28, cd: 1.25, range: 0.6, ground: true, fx: 'blade' },
      desc: 'Eats what it kills. Each of its first five kills makes it bigger, tougher and stronger for good.',
    },
    bonehorn: {
      name: 'Bonehorn', hp: 125, armor: 1, r: 14, speed: 62, sight: 9, ore: 150, gas: 100, supply: 3, time: 32, key: 'B',
      tags: ['armored', 'mech'], w: { dmg: 24, bonus: 18, vs: 'armored', cd: 2.6, range: 7.5, ground: true, fx: 'howl', line: 15 },
      desc: 'A huge horn on wheels. Its blast tears through everything in a straight line, buildings too.',
    },
    snatcher: {
      name: 'Snatcher', hp: 122, armor: 0, r: 13, speed: 148, sight: 10, ore: 125, gas: 75, supply: 2, time: 26, key: 'S',
      tags: ['light', 'bio'], air: true, w: { dmg: 11, cd: 0.9, range: 1.4, ground: true, air: true, fx: 'claw', hold: 1.6, again: 6 },
      desc: 'Starved carrion bird. Every few seconds it hoists a small ground unit, which hangs there helpless.',
    },
    gutbag: {
      name: 'Gutbag', hp: 430, armor: 1, r: 21, speed: 64, sight: 10, ore: 275, gas: 175, supply: 5, time: 50, key: 'U', req: 'bonemill',
      tags: ['armored', 'bio'], air: true, rupture: { dmg: 60, splash: 74, fx: 'burst' }, w: { dmg: 24, cd: 0.9, range: 0.8, ground: true, fx: 'drip', splash: 46, foul: 3 },
      desc: 'A dead thing sewn shut and pumped with gas. Drips acid on all below and bursts when shot down. Cannot hit flyers.',
    },
  }, {
    guthall: {
      role: 'core', name: 'Gut Hall', w: 4, h: 3, hp: 1400, armor: 1, sight: 10, ore: 375, gas: 0, time: 70, supply: 12, key: 'C',
      trains: ['drudge'], drop: true, desc: 'Drives Drudges out to work and takes in what they dig. Room for 12.',
    },
    hovel: {
      role: 'depot', name: 'Flea Pit', w: 2, h: 2, hp: 340, armor: 0, sight: 7, ore: 90, gas: 0, time: 18, supply: 8, key: 'D',
      desc: 'Rotten hides over sticks. Room for 8 more.',
    },
    sump: {
      role: 'extractor', name: 'Bleeder', w: 2, h: 2, hp: 440, armor: 0, sight: 7, ore: 65, gas: 0, time: 20, key: 'E', onGas: true,
      desc: 'Bleeds a magic spring dry. Needs three Drudges.',
    },
    warpit: {
      role: 'barracks', name: 'Fighting Pit', w: 3, h: 3, hp: 900, armor: 0, sight: 8, ore: 140, gas: 0, time: 36, key: 'B',
      trains: ['dragger', 'retcher', 'clinger', 'foulmouth'], desc: 'The ones who climb out become Draggers, Retchers, Clingers and Foulmouths.',
    },
    slops: {
      role: 'turret', name: 'Slop Tower', w: 1, h: 1, hp: 210, armor: 0, sight: 9, ore: 85, gas: 0, time: 17, key: 'T', req: 'warpit',
      w1: { dmg: 13, cd: 0.95, range: 6.5, ground: true, air: true, fx: 'spit', proj: 560, foul: 4 }, desc: 'Flings acid slops at ground and air. Whatever they coat takes 15% more damage.',
    },
    bonemill: {
      role: 'forge', name: 'Bone Mill', w: 3, h: 2, hp: 720, armor: 0, sight: 7, ore: 115, gas: 0, time: 30, key: 'F', req: 'warpit',
      research: ['weapons', 'plating', 'gore'], desc: 'Grinds the dead into better gear. Unlocks Gutbags.',
    },
    pens: {
      role: 'factory', name: 'Filth Pens', w: 3, h: 3, hp: 1000, armor: 0, sight: 8, ore: 140, gas: 100, time: 40, key: 'V', req: 'warpit',
      trains: ['ramhog', 'glutton', 'bonehorn'], desc: 'Turns out Ramhogs, Gluttons and Bonehorns.',
    },
    carrion: {
      role: 'starport', name: 'Carrion Tree', w: 3, h: 3, hp: 950, armor: 0, sight: 8, ore: 140, gas: 100, time: 42, key: 'S', req: 'pens',
      trains: ['snatcher', 'gutbag'], desc: 'Meat on hooks brings Snatchers in. What is left over goes into Gutbags.',
    },
    skullheap: {
      role: 'support', name: 'Skull Heap', w: 3, h: 2, hp: 600, armor: 0, sight: 8, ore: 100, gas: 50, time: 26, key: 'R', req: 'pens',
      heap: { each: 0.01, most: 20 }, desc: 'Every enemy killed adds a skull, and every skull makes all Orcs hit 1% harder, up to 20%. Lose the heap, lose the skulls.',
    },
    winch: {
      role: 'bulwark', name: 'Meat Winch', w: 2, h: 2, hp: 380, armor: 0, sight: 9, ore: 125, gas: 50, time: 26, key: 'H', req: 'pens',
      w1: { dmg: 40, bonus: 16, vs: 'armored', cd: 2.4, range: 8, ground: true, air: true, fx: 'chain', pull: 120 }, desc: 'Hooks an enemy from far off and reels it in to be butchered. Flyers are hit but not reeled in.',
    },
  });
})(globalThis.K);
