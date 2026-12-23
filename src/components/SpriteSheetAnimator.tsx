import React, { useEffect, useRef, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { HatId, HATS, SpriteAnimation } from '../game/assets/characterSprites';

interface Props {
  /** Every animation this character can switch to. */
  animations: SpriteAnimation[];
  /** The one playing now; must be one of `animations`. */
  animation: SpriteAnimation;
  size: number;
  fps?: number;
  mirror?: boolean;
  /** 0 to 1: a red layer in the exact shape of the drawing. */
  red?: number;
  hat?: HatId;
}

// Hat size compared with the frame, and how far it sinks over the head.
const HAT_WIDTH = 0.27;
const HAT_HEIGHT = HAT_WIDTH * 38 / 48;
const HAT_SINK = 0.055;

/**
 * Plays one frame-map + sheet pair by cropping a scaled Image inside a clipped box.
 * All sheets stay mounted and only the playing one is visible: swapping the source of a
 * single Image shows nothing until the new sheet is loaded, which made characters vanish.
 */
export const SpriteSheetAnimator: React.FC<Props> = ({ animations, animation, size, fps = 12, mirror = false, red = 0, hat = 'none' }) => {
  const { data } = animation;
  const frameKeys = Object.keys(data.frames);
  const frameCount = frameKeys.length;

  const [frameIndex, setFrameIndex] = useState(0);
  const elapsedRef = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const rafRef = useRef<number | undefined>(undefined);

  // Restart from frame 0 whenever the animation itself changes (new state/direction)
  useEffect(() => {
    setFrameIndex(0);
    elapsedRef.current = 0;
    lastTimeRef.current = Date.now();
  }, [data]);

  useEffect(() => {
    const frameDuration = 1000 / fps;
    const loop = () => {
      const now = Date.now();
      elapsedRef.current += now - lastTimeRef.current;
      lastTimeRef.current = now;
      if (elapsedRef.current >= frameDuration) {
        const steps = Math.floor(elapsedRef.current / frameDuration);
        elapsedRef.current -= steps * frameDuration;
        setFrameIndex(i => (i + steps) % frameCount);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [frameCount, fps]);

  // Modulo guards against the one-render window where `frameIndex` still holds
  // a value from the previous animation (effects run after render, so a switch
  // to an animation with fewer frames can briefly leave frameIndex out of range).
  const frame = data.frames[frameKeys[frameIndex % frameCount]];
  const scale = size / frame.w;

  return (
    <View style={[styles.clip, { width: size, height: size }, mirror && { transform: [{ scaleX: -1 }] }]}>
      {animations.map(a => {
        const active = a === animation;
        return (
          <Sheet
            key={a.sheet}
            animation={a}
            scale={active ? scale : size / a.data.meta.frame_size.w}
            x={active ? frame.x : 0}
            y={active ? frame.y : 0}
            visible={active}
          />
        );
      })}
      {red > 0 && (
        <Image
          source={animation.sheet}
          fadeDuration={0}
          tintColor="#ff1e1e"
          style={{
            position: 'absolute', width: data.meta.size.w * scale, height: data.meta.size.h * scale,
            left: -frame.x * scale, top: -frame.y * scale, opacity: red,
          }}
        />
      )}
      {hat !== 'none' && (
        <Image
          source={HATS[hat]}
          fadeDuration={0}
          style={{
            position: 'absolute', width: size * HAT_WIDTH, height: size * HAT_HEIGHT,
            left: frame.head.x * scale - size * HAT_WIDTH / 2, top: frame.head.y * scale - size * (HAT_HEIGHT - HAT_SINK),
          }}
        />
      )}
    </View>
  );
};

const Sheet = React.memo(({ animation, scale, x, y, visible }: {
  animation: SpriteAnimation; scale: number; x: number; y: number; visible: boolean;
}) => {
  const style = {
    position: 'absolute' as const,
    width: animation.data.meta.size.w * scale,
    height: animation.data.meta.size.h * scale,
    left: -x * scale,
    top: -y * scale,
    opacity: visible ? 1 : 0,
  };
  return (
    <>
      {animation.border !== null && <Image source={animation.border} fadeDuration={0} style={style} />}
      <Image source={animation.sheet} fadeDuration={0} style={style} />
    </>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
