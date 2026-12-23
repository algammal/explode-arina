import { useEffect, useRef } from 'react';
import { requestBombPlacement, requestDetonate, setInputDirection } from '../game/engine/Input';
import { isPressed, PadButton, PadState, steerPad } from './gamepad';
import { CENTERED, Steering } from './joystick';

interface Options {
  playing: boolean;
  /** A on the home screen. During a match A only drops bombs, so bombing on never skips a result. */
  onConfirm?: () => void;
  onStart?: () => void;
}

/** Gamepad for browsers. Does nothing on Android, where the browser part is missing. */
export function useGamepad(options: Options) {
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    const nav = (globalThis as any).navigator;
    if (typeof nav?.getGamepads !== 'function') return;
    let steering: Steering = CENTERED;
    let frame = 0;
    const down: Record<PadButton, boolean> = { bomb: false, detonate: false, start: false };

    const read = () => {
      frame = requestAnimationFrame(read);
      const pad: PadState | undefined = Array.from<any>(nav.getGamepads()).find(one => one?.connected);
      const { playing, onConfirm, onStart } = latest.current;

      // Only changes are passed on, so a resting pad never disturbs the thumb or the keyboard.
      const now = pad && playing ? steerPad(pad, steering) : CENTERED;
      if (now.dir !== steering.dir || now.fallback !== steering.fallback) {
        const isNewPush = now.dir !== steering.dir;
        steering = now;
        setInputDirection(now.dir, now.fallback, isNewPush);
      }

      const tapped = (name: PadButton) => {
        const was = down[name];
        down[name] = !!pad && isPressed(pad, name);
        return down[name] && !was;
      };
      if (tapped('bomb')) { if (playing) requestBombPlacement(); else onConfirm?.(); }
      if (tapped('detonate') && playing) requestDetonate();
      if (tapped('start')) onStart?.();
    };
    frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, []);
}
