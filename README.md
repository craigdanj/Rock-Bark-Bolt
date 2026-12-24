# Golems, Treants & Robots

Working title. A playful strategy game for Android phones, started from Kleos on 24 December 2026 and being changed into its own game: Golems take over from Lumen, Treants from Mycel and Robots from Vanguard. Until then the text below describes Kleos. Style samples: `node art/styles/styles.js painted` (or `comic`).

A short real-time strategy game for Android phones, held sideways. It shares its engine, three races and artwork with the original browser game, but has its own smaller maps, faster pacing and touch controls. A match takes about 10 minutes, against the computer.

## Playing

- **Build:** open Build and drag a building on to the map. It floats above your finger and snaps to a spot that works. Tap ✓ and a worker is sent. If you can't afford it yet, it waits. Tap a planned building to cancel it.
- **Train:** tap a building, then a unit. Hold the unit button to keep repeating it. "Joins squad" picks the squad its units go to.
- **Fight:** tap a squad, then tap the ground to advance or an enemy to attack. Tap the squad again to jump to it. Move and Retreat ignore enemies on the way.
- **Workers:** they mine and repair by themselves. To choose for one, tap it and press Ore, Gas or Repair, or tap an ore patch, a gas building or something damaged. It keeps that job until the ore or gas runs out. Mycel workers can't repair.
- **Look around:** drag with one finger, pinch to zoom, or tap the minimap.

Each race has nine fighting or support units and ten kinds of building. The newest:

- **Vanguard:** the Scorcher's flames burn groups of light units. The Repair Bay mends vehicles, aircraft and buildings near it, and unlocks the Tug, a flying repairer. The Howitzer is a gun with a very long reach.
- **Mycel:** the Webber slows what it hits, on the ground or in the air. The Nursery hatches units 25% faster and unlocks the Brooder, which fires eggs that hatch into short-lived biters. The Lasher crushes and slows whatever comes close.
- **Lumen:** the Reaver is a fast raider that refills its shield by attacking. The Aegis Spire restores shields near it and unlocks the Helion, a bomber. The Obelisk's lightning jumps between enemies.

A line about each building shows while you place it, and about each unit the first time you train it.

**Survival** is endless: you start with a small base and hold it against waves that keep growing. Ore and gas never run out, so you can keep building. Vehicles join from wave 3, flyers from wave 5, and every fifth wave is led by something big. Beating a wave pays ore and gas. It ends when your last main building falls. The waves are the same strength for everyone, and your best score is kept.

**Campaign** is nine short missions, three with each race. Each has its own goal, such as beating a few waves, holding out for five minutes, stopping a convoy or winning without a Warren, and early missions offer fewer buildings. Winning a mission opens the next.

There are six maps. On Golden Crater, the golden ore in the middle pays 60% more.

New workers are trained for you. The switch for that is on your main building.

## Building the app

`./build.sh` makes `build/kleos.apk`, and `./build.sh install` also puts it on a phone connected with USB debugging on. It needs JDK 17 and Android's build tools, platform 36 and platform tools, by default in `../.android-tools`.

The first build creates `debug.keystore`, which git ignores. Keep it: Android only accepts an update signed with the same key.

To play in a browser instead, open `www/index.html` in a window that is wider than it is tall.

## Layout

- `www/js/data.js`, `mycel.js`, `lumen.js`: the races. `pace.js` adjusts them for short matches.
- `www/js/sim.js`, `nav.js`, `map.js`, `ai.js`: the match itself, which runs without a screen.
- `www/js/waves.js` sends the survival waves. `missions.js` holds the campaign and its convoys.
- `www/js/ui.js`, `main.js`: touch controls, menus and the game loop.
- `www/js/render.js`, `art*.js`, `audio.js`: drawing and sound, all made in code.
- `www/js/iso.js`: the isometric view, and a small 3D kit that turns models into lit pictures facing 16 directions. They are made on the phone, a little per frame.
- `www/js/iso-vanguard.js`, `iso-mycel.js`, `iso-lumen.js`: the model of every unit and building. `iso-props.js` holds ore, gas vents and each map's scenery. `ground.js` paints the ground and the cliffs.
- `test/models.html` shows every model of one race. Serve this folder and open it with `?race=mycel` (or `vanguard`, `lumen`, `props`).
- `www/loading.jpg`: the loading picture, painted from the game's own models by `node tools/keyart.js`. The bar follows the real work: the match behind the menu, the ground, then the pictures of everything in view.
- `android/`: the app around the page.
- `node test/rules.js` checks the rules. `node test/balance.js` plays the races against each other. `node test/survival.js` counts the waves a computer defender beats, `node test/campaign.js` has the computer play every mission, and `node test/show.js` prints the maps as text.
