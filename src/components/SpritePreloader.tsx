import React, { useEffect, useRef } from 'react';
import { Image, View } from 'react-native';
import { ALL_ART } from '../game/assets/boardArt';
import { ALL_SHEETS } from '../game/assets/characterSprites';

const PICTURES = [...ALL_SHEETS, ...ALL_ART];

// Never keep the player waiting forever for a picture that does not arrive.
const GIVE_UP_MS = 10_000;

/**
 * Loads every picture while the home screen shows, and calls onReady once.
 * Keep it mounted: the images then stay in memory between matches.
 */
export const SpritePreloader: React.FC<{ onReady: () => void }> = React.memo(({ onReady }) => {
  const settled = useRef(new Set<number>());

  useEffect(() => {
    const timer = setTimeout(onReady, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [onReady]);

  const settle = (sheet: number) => {
    settled.current.add(sheet);
    if (settled.current.size === PICTURES.length) onReady();
  };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
      {PICTURES.map(sheet => (
        <Image
          key={sheet}
          source={sheet}
          fadeDuration={0}
          style={{ position: 'absolute', width: 1, height: 1 }}
          onLoad={() => settle(sheet)}
          onError={() => settle(sheet)}
        />
      ))}
    </View>
  );
});
