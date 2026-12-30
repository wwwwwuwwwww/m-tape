import React, { useEffect, useRef, useState } from 'react';
import type { HardwareDeckProps } from './types';
import { PhotorealCassette } from './PhotorealCassette';
import { FieldReelDeck } from './FieldReelDeck';
import { StudioReelDeck } from './StudioReelDeck';
import { SculpturalDiscDeck } from './SculpturalDiscDeck';

export const HardwareDeck: React.FC<HardwareDeckProps> = (props) => {
  const { model, title, swapAnimation = true } = props;
  const prevTitleRef = useRef(title);
  const [swapping, setSwapping] = useState(false);

  useEffect(() => {
    if (prevTitleRef.current !== title) {
      prevTitleRef.current = title;
      if (swapAnimation && title) {
        setSwapping(true);
        const t = window.setTimeout(() => setSwapping(false), 320);
        return () => window.clearTimeout(t);
      }
    }
  }, [title, swapAnimation]);

  return (
    <div
      className="w-full flex items-center justify-center transition-all duration-300 ease-out"
      style={{
        transform: swapping ? 'translateY(-6px) scale(0.985)' : 'translateY(0) scale(1)',
        opacity: swapping ? 0.86 : 1,
      }}
    >
      {model === 'cassette' && <PhotorealCassette {...props} />}
      {model === 'field-reel' && <FieldReelDeck {...props} />}
      {model === 'studio-reel' && <StudioReelDeck {...props} />}
      {model === 'sculptural-disc' && <SculpturalDiscDeck {...props} />}
    </div>
  );
};
