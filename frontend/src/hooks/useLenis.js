import { useEffect } from 'react';
import Lenis from 'lenis';

// Smooth (inertial) mouse-wheel scrolling for the whole page. Touch scrolling stays native.
// Skipped for visitors who ask their system for reduced motion.
// Scrollable pop-ups opt out with the `data-lenis-prevent` attribute.
export function useLenis() {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    let raf;
    const loop = (time) => { lenis.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
}

export default useLenis;
