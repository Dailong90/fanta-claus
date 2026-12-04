'use client';

import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import type { AnimationItem } from 'lottie-web';

export default function WelcomeSanta() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element || typeof window.matchMedia !== 'function') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let active = true;
    let ready = false;
    let animation: AnimationItem | null = null;
    const updateMotion = () => {
      if (!active || !ready) return;
      if (motion.matches) animation?.goToAndStop(0, true);
      else animation?.play();
    };

    void import('lottie-web/build/player/lottie_light').then(({ default: lottie }) => {
      if (!active) return;
      animation = lottie.loadAnimation({
        container: element,
        renderer: 'svg',
        path: '/assets/animation/' + encodeURIComponent('Papa Noel, Santa Claus animation.json'),
        loop: true,
        autoplay: false,
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
      });
      animation.addEventListener('DOMLoaded', () => { ready = true; updateMotion(); });
      motion.addEventListener('change', updateMotion);
    }).catch(() => {
      // Decoration only: signup remains available if the player cannot load.
    });

    return () => {
      active = false;
      motion.removeEventListener('change', updateMotion);
      animation?.destroy();
    };
  }, []);

  return <Box ref={container} aria-hidden="true" sx={{ width: { xs: 300, sm: 360 }, maxWidth: '100%', aspectRatio: '1', alignSelf: 'center', '& svg': { display: 'block' } }} />;
}
