import { Platform } from 'react-native';

// The game moved with its new name. A visit to the old address continues at the new one, and
// takes the saved progress along, because a browser keeps that separately for each address.
const OLD_HOST = 'explode-arena.vercel.app';
const NEW_ADDRESS = 'https://bombduel.vercel.app/';
const NAMES = ['progress', 'lifetime-stats', 'settings'];
const MARK = '#saved=';

/** Returns true when the page is about to leave for the new address. */
export function moveAddress(): boolean {
  if (Platform.OS !== 'web') return false;
  const { location, localStorage, history } = globalThis as any;
  try {
    if (location.hostname === OLD_HOST) {
      const saved = Object.fromEntries(NAMES
        .map(n => [n, localStorage.getItem(`bomb-duel:${n}`) ?? localStorage.getItem(`explode-arena:${n}`)])
        .filter(([, value]) => value !== null));
      location.replace(NEW_ADDRESS + (Object.keys(saved).length ? MARK + encodeURIComponent(JSON.stringify(saved)) : ''));
      return true;
    }
    if (location.hash.startsWith(MARK)) {
      const saved = JSON.parse(decodeURIComponent(location.hash.slice(MARK.length)));
      history.replaceState(null, '', location.pathname);
      // Never over a game already started here. The loaders check every value.
      if (NAMES.every(n => localStorage.getItem(`bomb-duel:${n}`) === null)) {
        for (const n of NAMES) if (typeof saved[n] === 'string') localStorage.setItem(`bomb-duel:${n}`, saved[n]);
      }
    }
  } catch {
    // Storage switched off or a damaged link: just play.
  }
  return false;
}
