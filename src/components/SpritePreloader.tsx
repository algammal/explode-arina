import React, { useEffect, useRef } from 'react';
import { Image, View } from 'react-native';
import { ALL_ART } from '../game/assets/boardArt';
import { Dress, picturesOf } from '../game/assets/characterSprites';

// Never keep the player waiting forever for a picture that does not arrive.
const GIVE_UP_MS = 10_000;

interface Props {
  /** The characters of the next match. */
  dresses: Dress[];
  /** Called with false while pictures are on their way, and true once they are all here. */
  onReady: (ready: boolean) => void;
}

/**
 * Loads every picture of the next match while the home screen shows.
 * Keep it mounted: the images then stay in memory between matches.
 */
export const SpritePreloader: React.FC<Props> = React.memo(({ dresses, onReady }) => {
  const settled = useRef(new Set<number>());
  const pictures = [...new Set([...ALL_ART, ...dresses.flatMap(picturesOf)])];
  const wanted = useRef(pictures);
  wanted.current = pictures;
  const key = pictures.join();

  const check = () => onReady(wanted.current.every(p => settled.current.has(p)));

  useEffect(() => {
    check();
    const timer = setTimeout(() => onReady(true), GIVE_UP_MS);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, onReady]);

  const settle = (picture: number) => {
    settled.current.add(picture);
    check();
  };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
      {pictures.map(picture => (
        <Image
          key={picture}
          source={picture}
          fadeDuration={0}
          style={{ position: 'absolute', width: 1, height: 1 }}
          onLoad={() => settle(picture)}
          onError={() => settle(picture)}
        />
      ))}
    </View>
  );
});
