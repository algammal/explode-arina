import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { boardPictures, PANEL_PICTURES } from '../game/assets/boardArt';
import { Dress, HATS, picturesOf } from '../game/assets/characterSprites';
import { BombSkin, LookId } from '../game/engine/Settings';

// Never keep the player waiting forever for a picture that does not arrive. Counted from the last
// one that did: starting while others still load would leave the characters waiting behind them.
const GIVE_UP_MS = 10_000;

interface Props {
  /** The characters of the next match. */
  dresses: Dress[];
  look: LookId;
  bomb: BombSkin;
  /** Called with false while pictures are on their way, and true once they are all here. */
  onReady: (ready: boolean) => void;
}

/**
 * Loads every picture of the next match while the home screen shows.
 * Keep it mounted: the images then stay in memory between matches.
 */
export const SpritePreloader: React.FC<Props> = React.memo(({ dresses, look, bomb, onReady }) => {
  const settled = useRef(new Set<number>());
  const pictures = [...new Set([...dresses.flatMap(picturesOf), ...dresses.flatMap(d => (d.hat === 'none' ? [] : [HATS[d.hat]])), ...boardPictures(look, bomb)])];
  const wanted = useRef(pictures);
  wanted.current = pictures;
  const key = pictures.join();
  const [loaded, setLoaded] = useState(false); // then the panels' pictures may follow, without anyone waiting for them

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const check = () => {
    clearTimeout(timer.current);
    const ready = wanted.current.every(p => settled.current.has(p));
    onReady(ready);
    if (ready) setLoaded(true);
    if (!ready) timer.current = setTimeout(() => onReady(true), GIVE_UP_MS);
  };

  useEffect(() => {
    check();
    return () => clearTimeout(timer.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, onReady]);

  const settle = (picture: number) => {
    settled.current.add(picture);
    check();
  };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
      {[...new Set([...pictures, ...(loaded ? PANEL_PICTURES : [])])].map(picture => (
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
