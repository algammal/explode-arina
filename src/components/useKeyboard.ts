import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { requestBombPlacement, requestDetonate, setInputDirection } from '../game/engine/Input';
import { Direction } from '../game/types';

// Key positions, not letters, so WASD also works with an Arabic or French keyboard.
const MOVES: Record<string, Direction> = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  KeyW: 'UP', KeyS: 'DOWN', KeyA: 'LEFT', KeyD: 'RIGHT',
};
// E does the same as Shift: Windows shows its Sticky Keys question after five quick Shifts.
const DETONATE = ['ShiftLeft', 'ShiftRight', 'KeyE'];
const PAUSE = ['Escape', 'KeyP'];
const OPPOSITE: Record<Direction, Direction> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };

interface Options {
  /** Keys move the character. */
  playing: boolean;
  /** Space never presses a button or scrolls, so bombing on cannot skip the result screen. */
  blockSpace: boolean;
  onPauseKey?: () => void;
  onEnter?: () => void;
  onMuteKey: () => void;
}

/** Keyboard for browsers. Does nothing on Android. */
export function useKeyboard(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const held = useRef<string[]>([]);

  const letGo = () => {
    if (held.current.length === 0) return;
    held.current = [];
    setInputDirection(null);
  };

  useEffect(() => { if (!options.playing) letGo(); }, [options.playing]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const w = globalThis as any;

    /** The newest key leads; an older one still held helps when that way is blocked. */
    const move = (isNewPush: boolean) => {
      const dirs = held.current.map(code => MOVES[code]).reverse();
      const dir = dirs[0] ?? null;
      setInputDirection(dir, dirs.find(d => d !== dir && d !== OPPOSITE[dir!]) ?? null, isNewPush);
    };

    const onDown = (e: any) => {
      // Browser shortcuts stay as they are. A Mac also swallows key releases during them.
      if (e.ctrlKey || e.metaKey || e.altKey) return letGo();
      if (e.target?.tagName === 'INPUT' && e.code !== 'Escape') return; // typing a name
      const { playing, blockSpace, onPauseKey, onEnter, onMuteKey } = latest.current;
      const use = () => { e.preventDefault(); e.stopPropagation(); };

      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (e.repeat) return use();
        // A focused button handles Enter itself.
        if (onEnter && w.document.activeElement === w.document.body) { use(); onEnter(); }
      } else if (e.code === 'Space') {
        if (!blockSpace) return;
        use();
        if (playing && !e.repeat) requestBombPlacement();
      } else if (e.code === 'KeyM') {
        use();
        if (!e.repeat) onMuteKey();
      } else if (PAUSE.includes(e.code)) {
        if (!onPauseKey) return;
        use();
        if (!e.repeat) onPauseKey();
      } else if (playing && DETONATE.includes(e.code)) {
        use();
        if (!e.repeat) requestDetonate();
      } else if (playing && MOVES[e.code]) {
        use();
        if (held.current.includes(e.code)) return;
        held.current.push(e.code);
        move(true);
      }
    };
    const onUp = (e: any) => {
      if (e.code === 'Space' && latest.current.blockSpace) { e.preventDefault(); e.stopPropagation(); }
      if (!held.current.includes(e.code)) return;
      held.current = held.current.filter(code => code !== e.code);
      move(false);
    };

    w.addEventListener('keydown', onDown, true);
    w.addEventListener('keyup', onUp, true);
    w.addEventListener('blur', letGo);
    return () => {
      w.removeEventListener('keydown', onDown, true);
      w.removeEventListener('keyup', onUp, true);
      w.removeEventListener('blur', letGo);
    };
  }, []);
}
