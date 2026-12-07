'use client';

import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import type { AnimationItem } from 'lottie-web';

export default function GiftAnimation({ variant = 'profile' }: { variant?: 'profile' | 'home' }) {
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
      if (motion.matches) {
        // Gift assembles from an empty first frame; keep its completed present visible.
        const frame = variant === 'home' && animation ? Math.max(0, animation.totalFrames - 1) : 0;
        animation?.goToAndStop(frame, true);
      }
      else animation?.play();
    };

    void import('lottie-web/build/player/lottie_light').then(({ default: lottie }) => {
      if (!active) return;
      animation = lottie.loadAnimation({
        container: element,
        renderer: 'svg',
        path: variant === 'home' ? '/assets/animation/Gift.json' : '/assets/animation/' + encodeURIComponent('Groovy gift.json'),
        loop: true,
        autoplay: false,
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
      });
      animation.addEventListener('DOMLoaded', () => { ready = true; updateMotion(); });
      motion.addEventListener('change', updateMotion);
    }).catch(() => {
      // Decoration only: text and profile navigation remain available.
    });

    return () => {
      active = false;
      motion.removeEventListener('change', updateMotion);
      animation?.destroy();
    };
  }, [variant]);

  return <Box ref={container} aria-hidden="true" sx={{ width: { xs: 300, sm: 360 }, maxWidth: '100%', aspectRatio: variant === 'home' ? '315 / 280' : '1', alignSelf: 'center', '& svg': { display: 'block' } }} />;
}
