import { GestureResponderEvent, Platform } from 'react-native';

export interface TouchPoint { id: number | string; x: number; y: number }

interface Handlers {
  onStart: (p: TouchPoint) => void;
  onMove?: (p: TouchPoint) => void;
  onEnd?: (p: TouchPoint) => void;
}

/**
 * Raw touch handlers for game controls.
 *
 * Pressable and PanResponder share one "responder" for the whole screen, so while a
 * finger holds the joystick a second finger cannot press the bomb button. Raw touch
 * events reach every view on their own, which is what a two-thumb game needs.
 */
export function touchHandlers({ onStart, onMove, onEnd }: Handlers) {
  const forEachChanged = (fn?: (p: TouchPoint) => void) => (e: GestureResponderEvent) => {
    if (!fn) return;
    for (const t of Array.from(e.nativeEvent.changedTouches)) {
      fn({ id: t.identifier, x: t.pageX, y: t.pageY });
    }
  };
  const handlers = {
    onTouchStart: forEachChanged(onStart),
    onTouchMove: forEachChanged(onMove),
    onTouchEnd: forEachChanged(onEnd),
    onTouchCancel: forEachChanged(onEnd),
  };
  if (Platform.OS !== 'web') return handlers;

  // Desktop browser: a mouse sends no touch events. Follow it on the window so a drag
  // that leaves the joystick still ends. Phones also send a fake mouse event after each
  // touch; pointerType tells the two apart.
  const point = (e: any): TouchPoint => ({ id: 'mouse', x: e.pageX, y: e.pageY });
  return {
    ...handlers,
    onPointerDown: (e: any) => {
      if (e.nativeEvent.pointerType !== 'mouse') return;
      onStart(point(e.nativeEvent));
      const w = globalThis as any;
      const move = (ev: any) => onMove?.(point(ev));
      const up = (ev: any) => {
        w.removeEventListener('pointermove', move);
        w.removeEventListener('pointerup', up);
        onEnd?.(point(ev));
      };
      w.addEventListener('pointermove', move);
      w.addEventListener('pointerup', up);
    },
  };
}

/** Stops the browser from scrolling, zooming or selecting text under the controls. */
export const noBrowserGestures: any = Platform.OS === 'web'
  ? { touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }
  : null;
