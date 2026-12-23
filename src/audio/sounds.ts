// The sounds, made by `npm run sounds`. Metro needs every require written out.
export const SOUNDS = {
  click: require('../../assets/sounds/click.wav') as number,
  place: require('../../assets/sounds/place.wav') as number,
  boom: require('../../assets/sounds/boom.wav') as number,
  pickup: require('../../assets/sounds/pickup.wav') as number,
  hit: require('../../assets/sounds/hit.wav') as number,
  strike: require('../../assets/sounds/strike.wav') as number,
  tick: require('../../assets/sounds/tick.wav') as number,
  go: require('../../assets/sounds/go.wav') as number,
  win: require('../../assets/sounds/win.wav') as number,
  lose: require('../../assets/sounds/lose.wav') as number,
};
export type SoundId = keyof typeof SOUNDS;
