import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { LOGO_BLACK, LOGO_TILE_FILE, LOGO_WHITE } from '../lib/images';
import { useLang } from '../context/LangContext';

export { LOGO_WHITE, LOGO_BLACK };
// Dishes without a photo carry the logo tile (or no image at all) -> show the logo on white.
// '6985a0de-…' is the old uEat id of the same tile, kept so older database rows still render right.
export const isLogoImage = (src) => !src || src.includes(LOGO_TILE_FILE) || src.includes('6985a0de-f4fa-4f4f-b4d0-30f674ac7187');

/** Dish image: real photo (cover) or the Casa Grecque logo (contain on white), like casagrecque.ca. */
export function DishImage({ src, alt, className = '', lazy = true }) {
  if (isLogoImage(src)) {
    return (
      <div className={`w-full h-full bg-white flex items-center justify-center ${className}`} data-testid="dish-logo-placeholder">
        <img src={LOGO_BLACK} alt={alt} className="w-3/4 max-w-[220px] h-auto object-contain" loading={lazy ? 'lazy' : undefined} />
      </div>
    );
  }
  return <img src={src} alt={alt} className={`w-full h-full object-cover ${className}`} loading={lazy ? 'lazy' : undefined} />;
}

/**
 * Horizontal slider: native touch swipe + scroll-snap, mouse drag, and arrow buttons
 * (arrows make it usable on desktop where there is no swipe and the scrollbar is hidden).
 */
export function HScroll({ children, testid, className = '', gap = 'gap-3' }) {
  const { t } = useLang();
  const ref = useRef(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return undefined;
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, [update, children]);

  const by = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.75), behavior: 'smooth' });
  };

  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    drag.current = { down: true, x: e.clientX, left: ref.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.down) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    if (d.moved) ref.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => { drag.current.down = false; };
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const arrow = 'absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#EBE0C8] shadow-md flex items-center justify-center text-[#1F1A15] active:scale-95 transition-opacity';

  return (
    <div className="relative">
      <div
        ref={ref}
        data-testid={testid}
        className={`cg-scroll-x cg-hscroll flex ${gap} overflow-x-auto snap-x snap-mandatory scroll-px-4 px-4 pb-1 ${className}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
        <div className="shrink-0 w-1" aria-hidden="true" />
      </div>
      <button
        type="button"
        data-testid={testid ? `${testid}-prev` : undefined}
        onClick={() => by(-1)}
        aria-label={t('Précédent')}
        className={`${arrow} left-1 ${canPrev ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        data-testid={testid ? `${testid}-next` : undefined}
        onClick={() => by(1)}
        aria-label={t('Suivant')}
        className={`${arrow} right-1 ${canNext ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/** Auto-sliding banner carousel (like the rotating banners on casagrecque.ca). */
export function HeroCarousel({ slides, interval = 5000 }) {
  const { t } = useLang();
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);
  const resumeTimer = useRef(null);

  const goTo = useCallback((i) => {
    const el = ref.current;
    if (!el) return;
    const n = slides.length;
    const next = ((i % n) + n) % n;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  }, [slides.length]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onScroll = () => {
      const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
      setIndex(i);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      if (!paused.current && document.visibilityState === 'visible') goTo(index + 1);
    }, interval);
    return () => clearInterval(t);
  }, [index, interval, goTo]);

  const pause = () => {
    paused.current = true;
    clearTimeout(resumeTimer.current);
  };
  const resume = () => {
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => { paused.current = false; }, 4000);
  };
  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  return (
    <section className="relative bg-[#FDF3E3]" data-testid="home-hero-carousel">
      <div
        ref={ref}
        className="cg-scroll-x flex overflow-x-auto snap-x snap-mandatory"
        onTouchStart={pause}
        onTouchEnd={resume}
        onMouseEnter={pause}
        onMouseLeave={resume}
      >
        {slides.map((s, i) => (
          <Link
            key={s.id}
            to={s.to}
            data-testid={`hero-slide-${s.id}`}
            className="relative shrink-0 w-full snap-center block aspect-[800/1155] md:aspect-[5/2]"
            aria-label={t(s.alt)}
            draggable={false}
          >
            <picture>
              <source media="(min-width: 768px)" srcSet={s.desktop} />
              <img
                src={s.mobile}
                alt={t(s.alt)}
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover"
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            </picture>
          </Link>
        ))}
      </div>
      <button
        type="button"
        data-testid="hero-prev"
        onClick={() => { pause(); goTo(index - 1); resume(); }}
        aria-label={t('Bannière précédente')}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-[#1F1A15] shadow active:scale-95"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        data-testid="hero-next"
        onClick={() => { pause(); goTo(index + 1); resume(); }}
        aria-label={t('Bannière suivante')}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-[#1F1A15] shadow active:scale-95"
      >
        <ChevronRight size={20} />
      </button>
      <div className="absolute bottom-3 inset-x-0 flex justify-center gap-2">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            data-testid={`hero-dot-${i}`}
            onClick={() => { pause(); goTo(i); resume(); }}
            aria-label={t('Bannière {number}', { number: i + 1 })}
            className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-[#E8862D]' : 'w-2.5 bg-white/80 border border-black/10'}`}
          />
        ))}
      </div>
    </section>
  );
}

/** Promo card that shows the whole picture (no cropping) and opens the related content. */
export function PromoCard({ promo, to, testid, compact = false }) {
  const { t, content } = useLang();
  const body = (
    <>
      <div className="aspect-[3/2] bg-[#FDF3E3] flex items-center justify-center overflow-hidden">
        <img src={promo.image} alt={content('promoTitle', promo.id, t(promo.title))} className="w-full h-full object-contain" loading="lazy" draggable={false} />
      </div>
      <div className={compact ? 'p-3' : 'p-4'}>
        <span className="text-[10px] uppercase tracking-widest font-bold text-[#8B1E2B]">{t(promo.tag)}</span>
        <p className={`font-bold text-[#1F1A15] mt-0.5 ${compact ? 'text-sm' : 'font-display text-lg'}`}>{content('promoTitle', promo.id, t(promo.title))}</p>
        <p className={`text-[#6B6154] mt-1 ${compact ? 'text-xs line-clamp-2' : 'text-sm leading-relaxed'}`}>{content('promoDescription', promo.id, t(promo.description))}</p>
        {to && (
          <span className="inline-flex items-center gap-0.5 mt-2 text-xs font-bold text-[#E8862D]">
            {t('Voir')} <ChevronRight size={14} />
          </span>
        )}
      </div>
    </>
  );
  const cls = `block rounded-2xl overflow-hidden bg-white border border-[#EBE0C8] ${compact ? 'shrink-0 w-64 snap-start' : ''}`;
  if (!to) return <div data-testid={testid} className={cls}>{body}</div>;
  return (
    <Link to={to} data-testid={testid} className={`${cls} active:scale-[0.98] transition-transform`} draggable={false}>
      {body}
    </Link>
  );
}

export const PROMO_LINKS = {
  byow: '/reservation',
  'duo-pates': '/menu?cat=pates',
  'menu-midi': '/menu?cat=midi',
  enfants: '/menu-enfants',
};
