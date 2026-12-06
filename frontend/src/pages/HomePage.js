import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight, Wine, MapPin, Users, Info, UtensilsCrossed } from 'lucide-react';
import { fetchMenu, fetchPromos, fetchLocations } from '../api';
import { Reveal } from '../components/Reveal';
import { HeroCarousel, HScroll, PromoCard, PROMO_LINKS, LOGO_WHITE } from '../components/Media';
import BusinessHoursCard from '../components/BusinessHoursCard';
import { BANNERS } from '../lib/images';
import { useLang } from '../context/LangContext';

// Rotating home banners (same artwork as casagrecque.ca). Files: Supabase Storage -> images/banners/
// To change a picture, see frontend/src/lib/images.js.
const HERO_SLIDES = [
  { id: 'cartes-cadeaux', to: '/cartes-cadeaux', ...BANNERS.giftCards, alt: "Besoin d'une idée cadeau? Offrez une carte-cadeau Casa Grecque" },
  { id: 'forfaits-familiaux', to: '/menu', ...BANNERS.familyBundles, alt: 'Nouveauté : forfaits familiaux pour 4 personnes' },
  { id: 'groupes', to: '/reservation', ...BANNERS.groupEvents, alt: 'Planifiez un événement? Renseignez-vous sur nos offres pour les groupes' },
  { id: 'traiteur', to: '/traiteur', ...BANNERS.catering, alt: 'Le Traiteur Casa Grecque : laissez-nous vous simplifier la vie' },
];
const MARQUEE_ITEMS = ['Cuisine grecque authentique', 'Depuis 1980', 'Apportez votre vin', 'Grillades & fruits de mer', 'Fait maison'];

const EASE = [0.22, 1, 0.36, 1];

export default function HomePage() {
  const reduce = useReducedMotion();
  const { lang, setLang, t, content } = useLang();
  const marqueeItems = MARQUEE_ITEMS.map((item) => t(item));
  // Kinetic hero reveal: banner eases in, then the two buttons rise in one after the other.
  const enter = (delay = 0, y = 18) => (reduce
    ? {}
    : { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: EASE } });
  const [menu, setMenu] = useState(null);
  const [promos, setPromos] = useState([]);
  const [locations, setLocations] = useState([]);
  const [error, setError] = useState('');
  const homePromos = promos.filter((promo) => promo.id !== 'enfants');

  useEffect(() => {
    fetchMenu().then((d) => setMenu(d.categories)).catch((err) => setError(err.message || 'Impossible de charger le menu. Vérifiez votre connexion et réessayez.'));
    fetchPromos().then((d) => setPromos(d.promos)).catch(() => {});
    fetchLocations().then((d) => setLocations(d.locations)).catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      <header className="sticky top-0 z-40 bg-[#E8862D] px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-4 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <img src="/icons/icon-192.png" alt="" aria-hidden="true" className="h-7 w-7 rounded-md" />
            <img src="/icons/casa-grecque-wordmark.png" alt="Casa Grecque" data-testid="header-logo" className="h-7 w-auto" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/90 text-[11px] font-bold uppercase tracking-widest">{t('since')}</span>
            <button
              data-testid="lang-toggle"
              onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
              className="min-h-9 px-3 rounded-full border border-white/70 bg-white/15 text-white text-[11px] font-bold active:scale-95 transition-transform"
              aria-label={t(lang === 'fr' ? 'Switch to English' : 'Passer au français')}
            >
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>
          </div>
        </div>
      </header>

      <motion.div
        {...(reduce ? {} : { initial: { opacity: 0, scale: 1.04 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.9, ease: EASE } })}
        className="overflow-hidden"
      >
        <HeroCarousel slides={HERO_SLIDES.map((slide) => ({ ...slide, alt: t(slide.alt) }))} />
      </motion.div>

      <div className="flex gap-3 px-4 py-4 bg-white border-b border-[#EBE0C8]">
        <motion.div {...enter(0.25)} className="flex-1 flex">
        <Link
          to="/menu"
          data-testid="home-order-button"
          className="flex-1 min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm flex items-center justify-center active:scale-[0.97] transition-transform"
        >
          {t('orderBtn')}
        </Link>
        </motion.div>
        <motion.div {...enter(0.38)} className="flex-1 flex">
        <Link
          to="/reservation"
          data-testid="home-reserve-button"
          className="flex-1 min-h-12 rounded-full bg-[#F2A93B] text-[#1F1A15] font-bold text-sm flex items-center justify-center active:scale-[0.97] transition-transform"
        >
          {t('reserveBtn')}
        </Link>
        </motion.div>
      </div>

      <div className="bg-[#F2A93B] text-[#1F1A15] overflow-hidden py-2.5">
        <div className="cg-marquee flex whitespace-nowrap">
          {[0, 1].map((n) => (
            <div key={n} className="flex shrink-0">
              {marqueeItems.map((item) => (
                <span key={`${n}-${item}`} className="mx-5 text-xs uppercase tracking-[0.25em] font-bold flex items-center gap-5">
                  {item} <span className="text-white">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <Reveal>
      <section className="px-4 mt-6">
        <div className="rounded-2xl bg-[#FDF3E3] border border-[#EBE0C8] p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#8B1E2B] flex items-center justify-center shrink-0">
            <Wine size={22} className="text-white" />
          </div>
          <div>
            <p className="font-display font-bold text-[#1F1A15]">{t('byowTitle')}</p>
            <p className="text-xs text-[#6B6154] mt-0.5">{t('byowSub')}</p>
          </div>
        </div>
      </section>
      </Reveal>

      {menu && (
        <Reveal>
        <section className="mt-8">
          <div className="flex items-center justify-between px-4 mb-3">
            <h2 className="font-display text-xl font-bold text-[#1F1A15]">{t('ourMenu')}</h2>
            <Link to="/menu" data-testid="home-see-menu-link" className="text-xs font-bold text-[#E8862D] flex items-center gap-0.5">
              {t('seeAll')} <ChevronRight size={14} />
            </Link>
          </div>
          <HScroll testid="home-menu-slider">
            {menu.filter((cat) => cat.id !== 'enfants').map((cat) => (
              <Link
                key={cat.id}
                to={`/menu?cat=${cat.id}`}
                data-testid={`home-category-${cat.id}`}
                draggable={false}
                className="shrink-0 w-36 snap-start rounded-2xl overflow-hidden bg-white border border-[#EBE0C8] active:scale-[0.97] transition-transform"
              >
                <div className="h-24 overflow-hidden">
                  <img src={cat.image} alt={content('menuCategory', cat.id, cat.name)} className="w-full h-full object-cover" loading="lazy" draggable={false} />
                </div>
                <p className="px-3 py-2.5 text-sm font-bold text-[#1F1A15] leading-tight">{content('menuCategory', cat.id, cat.name)}</p>
              </Link>
            ))}
          </HScroll>
        </section>
        </Reveal>
      )}

      {error && (
        <p data-testid="home-error" className="px-4 mt-6 text-sm text-[#8B1E2B]">
          {t(error)}
        </p>
      )}

      {homePromos.length > 0 && (
        <Reveal>
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold text-[#1F1A15] px-4 mb-3">{t('offersNow')}</h2>
          <HScroll testid="home-promo-slider" className="items-stretch">
            {homePromos.map((p) => (
              <PromoCard key={p.id} promo={p} to={PROMO_LINKS[p.id]} testid={`home-promo-${p.id}`} compact />
            ))}
          </HScroll>
        </section>
        </Reveal>
      )}

      <Reveal>
      <section className="px-4 mt-8 grid gap-3 md:grid-cols-2">
        <Link to="/cartes-cadeaux" data-testid="home-giftcard-link" className="block md:col-span-2 rounded-2xl overflow-hidden border border-[#EBE0C8] active:scale-[0.98] transition-transform">
          <div className="grid grid-cols-2">
            <div className="bg-[#FDF3E3] p-4 flex flex-col justify-center" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #EBE0C8 0, #EBE0C8 1px, transparent 1px, transparent 12px)' }}>
              <p className="font-logo font-bold text-[#1F1A15] text-sm leading-tight">{t('giftTitle')}</p>
              <p className="text-[11px] text-[#6B6154] mt-1.5">{t('giftSub')}</p>
            </div>
            <div className="bg-[#E8862D] p-4 flex items-center justify-center">
              <img src={LOGO_WHITE} alt="Casa Grecque" className="w-full max-w-[140px] h-auto" />
            </div>
          </div>
        </Link>

        <Link to="/traiteur" data-testid="home-catering-link" className="block h-full rounded-2xl bg-[#1F1A15] p-5 active:scale-[0.98] transition-transform">
          <div className="flex items-center gap-2 mb-1">
            <UtensilsCrossed size={18} className="text-[#F2A93B]" />
            <p className="font-display font-bold text-lg text-white">{t('cateringTitle')}</p>
          </div>
          <p className="text-white/85 text-sm">{t('cateringSub')}</p>
          <span className="inline-flex items-center gap-1 mt-3 text-[#F2A93B] font-bold text-sm">
            {t('cateringCta')} <ChevronRight size={15} />
          </span>
        </Link>

        <div className="h-full rounded-2xl bg-[#E8862D] p-5 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Users size={18} className="text-white" />
            <p className="font-display font-bold text-lg">{t('clubTitle')}</p>
          </div>
          <p className="text-white/85 text-sm">{t('clubSub')}</p>
          <Link
            to="/offres"
            data-testid="home-club-link"
            className="inline-flex items-center gap-1 mt-3 text-[#1F1A15] font-bold text-sm"
          >
            {t('clubCta')} <ChevronRight size={15} />
          </Link>
        </div>
      </section>
      </Reveal>

      {locations.some((location) => location.available) && (
        <Reveal>
        <section className="mt-8 px-4">
          <h2 className="font-display text-xl font-bold text-[#1F1A15] mb-3">{t('locationsTitle')}</h2>
          <div className="space-y-3">
            {locations.filter((location) => location.available).slice(0, 2).map((loc) => (
              <div key={loc.id} data-testid={`home-location-${loc.id}`} className="rounded-2xl bg-white border border-[#EBE0C8] p-4 flex gap-3">
                <MapPin size={20} className="text-[#E8862D] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#1F1A15]">{loc.city}</p>
                  <p className="text-xs text-[#6B6154] mt-0.5">{loc.address}</p>
                  <BusinessHoursCard compact showCutoff={false} testId={`home-location-hours-${loc.id}`} />
                  <p className="mt-2 text-xs text-[#6B6154]">{loc.phone}</p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/infos" data-testid="home-all-locations-link" className="inline-flex items-center gap-1.5 mt-3 text-[#E8862D] font-bold text-sm">
            <Info size={15} /> {t('allLocations')} <ChevronRight size={15} />
          </Link>
        </section>
        </Reveal>
      )}
    </div>
  );
}
