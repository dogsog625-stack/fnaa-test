import React, { useEffect, useRef, useState } from 'react';

interface Night1NewspaperScreenProps {
  onComplete: () => void;
}

const FADE_IN_MS = 2000;
const HOLD_MS = 10000;
const FADE_OUT_MS = 2000;

export const Night1NewspaperScreen: React.FC<Night1NewspaperScreenProps> = ({
  onComplete,
}) => {
  const [imageOpacity, setImageOpacity] = useState<0 | 1>(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/night_1_newspaper_b366fe10.webp';

    let raf1 = 0;
    let raf2 = 0;
    let fadeOutTimer = 0;
    let completeTimer = 0;

    setImageOpacity(0);

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setImageOpacity(1);
      });
    });

    // 2s fade-in + 10s hold = 12s, then 2s fade-out -> start Night 1
    fadeOutTimer = window.setTimeout(() => {
      setImageOpacity(0);
    }, FADE_IN_MS + HOLD_MS);

    completeTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, FADE_IN_MS + HOLD_MS + FADE_OUT_MS);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(fadeOutTimer);
      window.clearTimeout(completeTimer);
    };
  }, []);

  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      <img
        src="/assets/aistudio/night_1_newspaper_b366fe10.webp"
        alt="Axcel International School Grand Opening"
        className={`absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill pointer-events-none transition-opacity duration-[2000ms] ease-in-out ${
          imageOpacity === 1 ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
