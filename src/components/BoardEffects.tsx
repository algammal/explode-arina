import React from 'react';
import { View } from 'react-native';
import { CRATE_MS, Effect, PICKUP_MS } from './boardEvents';

const WOOD = ['#ffb454', '#f08a2c', '#c9651a'];

/** Flying splinters and power-up rings. */
export const BoardEffects: React.FC<{ effects: Effect[]; now: number; cellSize: number }> = ({ effects, now, cellSize }) => (
  <>
    {effects.map(e => {
      const cx = (e.x + 0.5) * cellSize;
      const cy = (e.y + 0.5) * cellSize;
      if (e.kind === 'pickup') {
        const t = (now - e.at) / PICKUP_MS;
        const size = cellSize * (0.7 + 1.2 * t);
        return (
          <View
            key={e.key}
            pointerEvents="none"
            style={{
              position: 'absolute', zIndex: 12, left: cx - size / 2, top: cy - size / 2, width: size, height: size,
              borderRadius: size / 2, borderWidth: Math.max(1, cellSize * 0.14 * (1 - t)), borderColor: e.color, opacity: 1 - t,
            }}
          />
        );
      }
      const t = (now - e.at) / CRATE_MS;
      return Array.from({ length: 7 }, (_, i) => {
        const angle = (i / 7) * 2 * Math.PI + e.x + e.y * 2;
        const far = cellSize * (0.55 + 0.25 * (i % 3)) * (1 - (1 - t) ** 2);
        const [w, h] = [cellSize * (0.2 + 0.05 * (i % 3)), cellSize * 0.11];
        return (
          <View
            key={`${e.key}-${i}`}
            pointerEvents="none"
            style={{
              position: 'absolute', zIndex: 8, width: w, height: h, borderRadius: 2,
              left: cx - w / 2 + Math.cos(angle) * far,
              top: cy - h / 2 + Math.sin(angle) * far + cellSize * (0.9 * t * t - 0.5 * t),
              backgroundColor: WOOD[i % 3], borderWidth: 1, borderColor: '#5b2a10',
              opacity: t < 0.6 ? 1 : (1 - t) / 0.4, transform: [{ rotate: `${angle * 57 + t * 400}deg` }],
            }}
          />
        );
      });
    })}
  </>
);
