import React, { useEffect, useRef, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { SpriteAnimation } from '../game/assets/characterSprites';

interface Props {
  animation: SpriteAnimation;
  size: number;
  fps?: number;
  mirror?: boolean;
}

/** Plays one frame-map + sheet pair by cropping a scaled Image inside a clipped box. */
export const SpriteSheetAnimator: React.FC<Props> = ({ animation, size, fps = 12, mirror = false }) => {
  const { data, sheet } = animation;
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
      <Image
        source={sheet}
        fadeDuration={0}
        style={{
          position: 'absolute',
          width: data.meta.size.w * scale,
          height: data.meta.size.h * scale,
          left: -frame.x * scale,
          top: -frame.y * scale,
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
