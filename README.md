# Bomb Duel (حرب القنابل)

Called Explode Arena before. The Expo slug and the Android package keep the old name, so EAS builds and updates of the installed app go on working.

Bomb arena game for Android and the web. Expo SDK 58, React Native, TypeScript.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install packages |
| `npm start` | Development server for Expo Go |
| `npm run check` | Types and engine tests: run before every push |
| `npm run build:web` | Web version into `dist/` |
| `npm run test:ui` | Plays the web build with two fingers and with the keyboard (once: `npx playwright install chromium-headless-shell`) |
| `npm run art` | Redraw the board: floors, walls, crates, bombs, blasts, power-ups |
| `npm run sounds` | Remake the sound files from their formulas |
| `npm run sprites` | Remake the small sprite sheets after changing art |
| `npm run publish:test` | Check, build, and update the test site in `build/site/` |
| `VERCEL_SCOPE=<team> npm run publish:live` | Send the build on the test site to Vercel, only when the owner says so |

## Where things are

- `src/game/engine/` rules, AI, saved progress. No drawing code here, so it can be tested alone.
- `src/game/config/` speeds, drop rates, XP, characters, arenas.
- `src/components/` drawing and controls. Controls use raw touches (`touch.ts`): with `Pressable` or `PanResponder` a second finger is ignored while the first one moves.
- `src/components/charecters/` full-size original art. The game loads the small copies in `assets/sprites/`.
- `src/components/useKeyboard.ts` keys for browsers; `joystick.ts` turns the thumb into a direction; `boardLayout.ts` places everything for phones and computers.
- `scripts/art.mjs` draws the board art as code; a new arena look needs an entry there, in `src/game/assets/boardArt.ts` and in `src/game/engine/Settings.ts`.
- `src/components/motion.ts` all animations as functions of game time (they freeze on pause); `boardEvents.ts` notices what just broke, blew up or was taken.
- `src/audio/` sound: `player.ts` for browsers, `player.native.ts` for Android, `watchSounds.ts` decides what is heard when.
- `src/components/SettingsPanel.tsx` character, arena and sound settings; `src/game/engine/Settings.ts` keeps them. `src/game/assets/characterSheets.ts` is written by `npm run sprites`.
