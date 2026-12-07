import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Baby, Gift, Plus, Minus, X, Star, Heart, Search, UtensilsCrossed } from 'lucide-react';
import { fetchMenu } from '../api';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLang } from '../context/LangContext';
import { useNativeBack } from '../context/NativeBackContext';
import { Header } from '../components/AppShell';
import { DishImage } from '../components/Media';
import { searchMenu } from '../lib/menuSearch';

const fmt = (n) => `${n.toFixed(2).replace('.', ',')} $`;
const MENU_SHORTCUTS = [
  { to: '/menu-enfants', label: 'Menu pour enfants', icon: Baby, id: 'kids' },
  { to: '/cartes-cadeaux', label: 'Cartes-cadeaux', icon: Gift, id: 'gift-cards' },
  { to: '/traiteur', label: 'Le Traiteur', icon: UtensilsCrossed, id: 'catering' },
];

export function ItemSheet({ item, onClose }) {
  const { addItem } = useCart();
  const { t, content } = useLang();
  const [qty, setQty] = useState(1);
  useNativeBack(onClose, true, 2);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 cg-fade" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} data-testid="item-sheet-backdrop" />
      <div data-lenis-prevent className="absolute inset-x-0 bottom-0 max-h-[85dvh] rounded-t-3xl bg-white overflow-y-auto cg-sheet-up pb-[env(safe-area-inset-bottom)]">
        <div className="relative h-52 bg-[#F5EFE4]">
          <DishImage src={item.image} alt={content('menuItem', item.id, item.name)} lazy={false} />
          <button
            data-testid="item-sheet-close"
            onClick={onClose}
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center active:scale-95"
            aria-label={t('Fermer')}
          >
            <X size={20} className="text-[#1F1A15]" />
          </button>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-[#1F1A15] leading-tight">{content('menuItem', item.id, item.name)}</h3>
            <p data-testid="item-sheet-price" className="font-bold text-[#E8862D] whitespace-nowrap">{fmt(item.price)}</p>
          </div>
          {item.description && <p className="text-sm text-[#6B6154] mt-2 leading-relaxed">{content('menuDescription', item.id, t(item.description))}</p>}
          <div className="flex items-center gap-4 mt-6">
            <div className="flex items-center gap-3 rounded-full border border-[#EBE0C8] px-2 py-1.5">
              <button
                data-testid="item-qty-minus"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-full flex items-center justify-center active:bg-[#F5EFE4]"
                aria-label={t('Réduire')}
              >
                <Minus size={18} />
              </button>
              <span data-testid="item-qty-value" className="font-bold w-6 text-center">{qty}</span>
              <button
                data-testid="item-qty-plus"
                onClick={() => setQty((q) => Math.min(50, q + 1))}
                className="w-9 h-9 rounded-full flex items-center justify-center active:bg-[#F5EFE4]"
                aria-label={t('Augmenter')}
              >
                <Plus size={18} />
              </button>
            </div>
            <button
              data-testid="add-to-cart-button"
              onClick={() => { addItem(item, qty); onClose(); }}
              className="flex-1 min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm active:scale-[0.98] transition-transform"
            >
              {t('Ajouter · {price}', { price: fmt(item.price * qty) })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuSearch({ menu, onClose }) {
  const { t, content } = useLang();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(null);
  const inputRef = useRef(null);
  useNativeBack(onClose, true, 1);
  const [viewport, setViewport] = useState(() => ({
    height: window.visualViewport?.height || window.innerHeight,
    top: window.visualViewport?.offsetTop || 0,
  }));
  const results = useMemo(() => searchMenu(menu, query, content), [menu, query, content]);

  useEffect(() => {
    inputRef.current?.focus();
    const updateViewport = () => setViewport({
      height: window.visualViewport?.height || window.innerHeight,
      top: window.visualViewport?.offsetTop || 0,
    });
    const visualViewport = window.visualViewport;
    visualViewport?.addEventListener('resize', updateViewport);
    visualViewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    return () => {
      visualViewport?.removeEventListener('resize', updateViewport);
      visualViewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    inputRef.current?.blur();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('menuSearchLabel')}
      data-testid="menu-search-screen"
      className="fixed inset-0 z-[60] mx-auto w-full max-w-md bg-[#FBF7F0] shadow-xl"
      onKeyDown={(event) => { if (event.key === 'Escape') { if (selected) setSelected(null); else onClose(); } }}
    >
      <div className="relative flex flex-col" style={{ top: viewport.top, height: viewport.height }}>
        <div className="bg-[#E8862D] px-4 pb-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <div className="mb-3 flex items-center gap-2">
            <button type="button" data-testid="menu-search-back" onClick={onClose} aria-label={t('Retour au menu')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white active:bg-black/10">
              <ArrowLeft size={22} />
            </button>
            <h1 className="font-display text-lg font-bold text-[#1F1A15]">{t('menuSearchLabel')}</h1>
          </div>
          <form onSubmit={submit} role="search" className="flex items-center gap-2 rounded-xl bg-white px-3 shadow-sm">
            <Search size={18} className="shrink-0 text-[#6B6154]" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              data-testid="menu-search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setSubmitted(false); }}
              placeholder={t('menuSearchPlaceholder')}
              aria-label={t('menuSearchLabel')}
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-[#1F1A15] outline-none"
            />
            {query && (
              <button type="button" data-testid="menu-search-clear" onClick={() => { setQuery(''); setSubmitted(false); inputRef.current?.focus(); }} aria-label={t('menuSearchClear')} className="flex h-10 w-10 shrink-0 items-center justify-center text-[#6B6154]">
                <X size={18} />
              </button>
            )}
          </form>
        </div>
        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[env(safe-area-inset-bottom)]">
          {!query.trim() ? (
            <p className="pt-6 text-sm text-[#6B6154]">{t('menuSearchHint')}</p>
          ) : results.length === 0 ? (
            <div data-testid="menu-search-empty" role="status" className="pt-10 text-center">
              <p className="font-display text-lg font-bold text-[#1F1A15]">{t('menuSearchEmpty')}</p>
              <p className="mt-2 text-sm text-[#6B6154]">{t('menuSearchTryAgain')}</p>
              {submitted && (
                <button type="button" onClick={onClose} data-testid="menu-search-return" className="mt-5 min-h-11 rounded-full bg-[#1F1A15] px-6 text-sm font-bold text-white">
                  {t('Retour au menu')}
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="pb-2 pt-5 text-xs font-bold uppercase tracking-wider text-[#6B6154]">{t(submitted ? 'menuSearchResults' : 'menuSearchSuggestions')}</p>
              <div className="space-y-2 pb-4">
                {results.map(({ item, category }) => (
                  <button
                    type="button"
                    key={`${category.id}-${item.id}`}
                    data-testid={`menu-suggestion-${item.id}`}
                    onClick={() => { inputRef.current?.blur(); setSelected(item); }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[#EBE0C8] bg-white p-2 text-left active:bg-[#FDF3E3]"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5EFE4]">
                      <DishImage src={item.image} alt="" />
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#1F1A15]">{content('menuItem', item.id, item.name)}</span>
                      <span className="mt-1 block text-xs text-[#6B6154]">{content('menuCategory', category.id, category.name)}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-[#E8862D]">{fmt(item.price)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      {selected && <ItemSheet item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default function MenuPage() {
  const { t, content } = useLang();
  const { addItem } = useCart();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const searchButtonRef = useRef(null);
  const activeCat = params.get('cat');
  const searchOpen = params.get('search') === '1';

  useEffect(() => {
    fetchMenu().then((d) => setMenu(d.categories)).catch((err) => setError(err.message || 'Impossible de charger le menu. Vérifiez votre connexion et réessayez.'));
  }, []);

  const current = useMemo(() => {
    if (!menu) return null;
    return menu.find((c) => c.id === activeCat) || menu[0];
  }, [menu, activeCat]);
  useEffect(() => {
    if (menu?.length && !activeCat) {
      const next = new URLSearchParams(params);
      next.set('cat', menu[0].id);
      setParams(next, { replace: true, state: location.state });
    }
  }, [menu, activeCat, params, setParams, location.state]);

  const toggleSearch = (open) => {
    const next = new URLSearchParams(params);
    if (open) {
      next.set('search', '1');
      setParams(next, { state: { ...location.state, menuSearchOpened: true } });
    } else {
      if (location.state?.menuSearchOpened) navigate(-1);
      else {
        next.delete('search');
        setParams(next, { replace: true });
      }
      searchButtonRef.current?.focus();
    }
  };

  return (
    <div data-testid="menu-page">
      <Header title="Menu" subtitle="Aussi disponible pour emporter" />

      {error && (
        <p data-testid="menu-error" className="px-4 mt-6 text-sm text-[#8B1E2B]">
          {t(error)}
        </p>
      )}

      {!menu && !error && (
        <div className="px-4 mt-6 space-y-3" data-testid="menu-loading">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-[#F5EFE4] animate-pulse" />
          ))}
        </div>
      )}

      {menu && (
        <>
          <section data-testid="menu-shortcuts" className="border-b border-[#EBE0C8] bg-[#FBF7F0] px-4 py-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#6B6154]">{t('menuExtraOptions')}</p>
            <div className="cg-scroll-x flex gap-2 overflow-x-auto">
              {MENU_SHORTCUTS.map(({ to, label, icon: Icon, id }) => (
                <Link
                  key={id}
                  to={to}
                  data-testid={`menu-shortcut-${id}`}
                  className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#EBE0C8] bg-white px-3 text-xs font-bold text-[#1F1A15] active:bg-[#FDF3E3]"
                >
                  <Icon size={16} className="text-[#E8862D]" />
                  {t(label)}
                </Link>
              ))}
            </div>
          </section>

          <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 flex items-center gap-2 border-b border-[#EBE0C8] bg-[#FBF7F0]/95 py-3 pl-4 backdrop-blur-md">
            <button ref={searchButtonRef} type="button" data-testid="menu-search-open" onClick={() => toggleSearch(true)} aria-label={t('menuSearchLabel')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#EBE0C8] bg-white text-[#1F1A15] active:bg-[#F5EFE4]">
              <Search size={19} />
            </button>
            <div className="cg-scroll-x flex min-w-0 flex-1 gap-2 overflow-x-auto pr-4">
              {menu.map((cat) => (
                <button
                  key={cat.id}
                  data-testid={`menu-category-${cat.id}`}
                  onClick={() => setParams({ cat: cat.id })}
                  className={`shrink-0 min-h-11 px-4 rounded-full text-sm font-bold transition-colors ${
                    current?.id === cat.id
                      ? 'bg-[#1F1A15] text-white'
                      : 'bg-white border border-[#EBE0C8] text-[#6B6154] active:bg-[#F5EFE4]'
                  }`}
                >
                  {content('menuCategory', cat.id, cat.name)}
                </button>
              ))}
            </div>
          </div>

          {current && (
            <div className="px-4 mt-4">
              <p className="text-xs text-[#6B6154] leading-relaxed mb-4">{content('menuCategoryDescription', current.id, t(current.description))}</p>
              <div className="space-y-3">
                {current.items.map((item) => (
                  <div
                    key={item.id}
                    className="relative w-full rounded-2xl bg-white border border-[#EBE0C8] overflow-hidden flex"
                  >
                    <button
                      type="button"
                      data-testid={`menu-item-${item.id}`}
                      onClick={() => setSelected(item)}
                      className="w-full min-w-0 text-left flex active:scale-[0.99] transition-transform"
                    >
                      <div className="w-28 h-28 shrink-0 bg-[#F5EFE4] border-r border-[#EBE0C8]">
                        <DishImage src={item.image} alt={content('menuItem', item.id, item.name)} />
                      </div>
                      <div className="flex-1 min-w-0 p-3 pr-14 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-[#1F1A15] leading-tight">{content('menuItem', item.id, item.name)}</p>
                          {item.popular && (
                            <span className="shrink-0 flex items-center gap-0.5 text-[10px] font-bold text-[#E8862D]">
                              <Star size={11} fill="currentColor" /> {t('Populaire')}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-[#6B6154] mt-1 line-clamp-2 leading-relaxed">{content('menuDescription', item.id, t(item.description))}</p>
                        )}
                        <p className="mt-auto pt-2 font-bold text-sm text-[#E8862D]">{fmt(item.price)}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      data-testid={`add-item-${item.id}`}
                      onClick={() => addItem(item, 1, { silent: true })}
                      aria-label={`${t('Ajouter au panier')} ${content('menuItem', item.id, item.name)}`}
                      className="absolute right-3 bottom-3 w-8 h-8 rounded-full bg-[#1F1A15] text-white flex items-center justify-center active:scale-95"
                    >
                      <Plus size={16} />
                    </button>
                    <button
                      type="button"
                      data-testid={`favorite-toggle-${item.id}`}
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={t(favoriteIds.includes(item.id) ? 'removeFavorite' : 'addFavorite')}
                      aria-pressed={favoriteIds.includes(item.id)}
                      className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-sm active:scale-95 ${
                        favoriteIds.includes(item.id) ? 'bg-[#FDF3E3] text-[#B63847]' : 'bg-white/95 text-[#6B6154]'
                      }`}
                    >
                      <Heart size={16} fill={favoriteIds.includes(item.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {menu && searchOpen && <MenuSearch menu={menu} onClose={() => toggleSearch(false)} />}
      {selected && <ItemSheet item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
