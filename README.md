# Rock, Bark & Bolt

A playful real-time strategy game for Android phones, held sideways. Grumpy stone Golems, walking tree Treants, magic-powered Robots and brutal Orcs fight over gems and magic, against the computer. A match takes about 13 minutes.

## Playing

- **Build:** open Build and drag a building on to the map. It floats above your finger and snaps to a spot that works. Tap ✓ and a worker is sent. If you can't afford it yet, it waits. Tap a planned building to cancel it.
- **Train:** tap a building, then a unit. Hold the unit button to keep repeating it. "Joins squad" picks the squad its units go to.
- **Fight:** tap a squad, then tap the ground to advance or an enemy to attack. Tap the squad again to jump to it. Move and Retreat ignore enemies on the way.
- **Workers:** they gather and repair by themselves. To choose for one, tap it and press Gems, Magic or Repair. It keeps that job until there is nothing left. Treant workers can't repair.
- **Look around:** drag with one finger, pinch to zoom, or tap the minimap.

The races:

- **Golems:** few, slow and strong. A crust protects them and grows back. Most of their buildings need a Runestone nearby.
- **Treants:** many and cheap. Their buildings grow on moss, and each uses up the Sprout that started it.
- **Robots:** all-rounders with long guns, repairs and a toaster. Each has a build of its own: a scorpion, a cannon walker, a furnace on tracks, a hooded medic, a one-wheeled hunter.
- **Orcs:** savage and crude, never played for laughs. A mob that drags enemies in, pins them, baits them and throws them about, and hits harder the more of them are on one victim. Every kill speeds up training. Their buildings are flimsy. Their units are meant to match nothing in other strategy games, so keep it that way when adding to them.

**Match** is one battle on one of six maps. **Campaign** is nine short missions, three each with the Robots, Treants and Golems. **Survival** is endless waves, and your best score is kept.

**Wi-Fi** is for two to four people, each on their own phone, on the same Wi-Fi or one phone's hotspot. One person taps Host and the others tap that room. The host picks teams: two against two, everyone alone, or all together in Survival. Computer players can fill empty places. Every phone needs the same version of the game. The match can't be paused, and if someone drops out the computer plays on for them.

## Building the app

`./build.sh` makes `build/game.apk`, and `./build.sh install` also puts it on a phone connected with USB debugging on. It needs JDK 17 and Android's build tools, platform 36 and platform tools, by default in `../.android-tools`.

The first build creates `debug.keystore`, which git ignores. Keep it: Android only accepts an update signed with the same key.

To play in a browser, serve this folder and open `www/index.html` in a window that is wider than it is tall.

## Art

Everything is sculpted in code and painted ahead of time; the phone only shows pictures.

- `art/sculpt.js`: the shapes, colours and painter. `art/models/`: every unit, building, plant and the title.
- `node tools/paint.js [names or races]` paints them into `www/pics/`. `node tools/paint.js draft <names>` makes a quick look in `build/draft.png`.
- `art/supplied/` holds supplied unit and building pictures, and `places.json` says how each sits on its tiles. `node tools/supplied.js` puts them into `www/pics/` in place of the painted ones; `paint.js` then leaves those alone. The Fixbot, Slugger, Patchbot, Wheelie, Toaster and Hoverwrench pictures in there are earlier ones, kept but no longer used: the game has the painted designs from `art/models/robots.js`. `overview.webp` is for reference only.
- The app icon, `android/res/drawable-nodpi/icon_art.jpg`, is made from the supplied `art/supplied/icon.webp`, with its gold frame carried out to the corners. The selection screen is put together from supplied pictures too, cut into the pieces in `www/art/menu`; the game writes the words on them.
- The HUD, the pause menu and the end screens are cut out of thirteen supplied screens in `art/supplied/hud`. `node tools/hud.js` cuts them into `www/art/hud`, without the words, which the game writes itself.
- `www/art/title.webp`, `heroes.webp`, `forest.webp` and `loadbar.webp` are the layers of the loading screen, supplied as pictures. `index.html` puts them together, and the bar's lightning follows the real loading.
- Everything is painted for the blue player. The game turns blue to red for the enemy.

## Layout

The code keeps short names from the game it grew out of: `vanguard` is the Robots, `mycel` the Treants, `lumen` the Golems and `orc` the Orcs; `ore` is gems and `gas` is magic.

- `www/js/data.js`, `mycel.js`, `lumen.js`, `orc.js`: the races. `pace.js` adjusts them for short matches.
- `www/js/sim.js`, `nav.js`, `map.js`, `ai.js`: the match itself, which runs without a screen.
- `www/js/table.js` is one match with everyone in it, and `room.js` keeps several phones in step: each works out the whole match and only orders are sent. So the rules must give the same result everywhere: use `K.hyp`, `K.sin`, `K.cos` and `K.atan2` in them, never `Math.random` or the `Math` versions. `link.js` carries the messages, through `Wifi.java` on a phone or between two tabs of a browser. `lobby.js` is the Wi-Fi page.
- `www/js/waves.js` sends the survival waves. `missions.js` holds the campaign.
- `www/js/ui.js`, `main.js`: touch controls, menus and the game loop.
- `www/js/iso.js`, `render.js`, `scenery.js`, `ground.js`, `art.js`, `audio.js`: the view and the sound.
- `www/js/music.js` is the theme for the loading screen and the menu, written and played by `node tools/music.js` (macOS only, for its `afconvert`). It fades out when a match starts.
- `android/`: the app around the page.
- `node test/rules.js` checks the rules, and `room.js` plays Wi-Fi matches between pretend phones on good and bad networks. `four.js` plays four computers against each other. `balance.js` plays the races against each other, `survival.js` counts the waves a computer defender beats, `campaign.js` has the computer play every mission, and `show.js` prints the maps as text.
