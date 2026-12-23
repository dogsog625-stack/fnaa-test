import React, { useEffect, useRef, useState } from 'react';

interface StartupWarningScreenProps {
  onComplete: () => void;
}

export const StartupWarningScreen: React.FC<StartupWarningScreenProps> = ({
  onComplete,
}) => {
  const [visible, setVisible] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setVisible(true);
      });
    });

    // 2s fade in + 5s hold = 7000ms before 2s fade out
    const fadeOutTimer = window.setTimeout(() => {
      setVisible(false);
    }, 7000);

    // 2s fade in + 5s hold + 2s fade out = 9000ms total
    const completeTimer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 9000);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(fadeOutTimer);
      window.clearTimeout(completeTimer);
    };
  }, []);

  return (
    <div className="absolute -inset-[2px] z-50 bg-black overflow-hidden select-none">
      <div
        className={`w-full h-full flex flex-col items-center px-10 pt-[230px] transition-opacity duration-[2000ms] ease-linear ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <h1 className="font-display font-bold text-white text-7xl tracking-widest leading-none text-center">
          WARNING!
        </h1>
        <p className="mt-6 max-w-3xl font-display text-white text-4xl tracking-wide leading-snug text-center">
          This game contains flashing lights, loud noises, and lots of jumpscares!
        </p>
      </div>
    </div>
  );
};
