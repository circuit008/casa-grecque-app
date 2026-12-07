import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Baby, Gift, Plus, Minus, X, Star, Heart, Search, UtensilsCrossed } from 'lucide-react';
import { fetchMenu } from '../api';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import { DishImage } from '../components/Media';

const fmt = (n) => `${n.toFixed(2).replace('.', ',')} $`;
const normalizeSearch = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const MENU_SHORTCUTS = [
  { to: '/menu-enfants', label: 'Menu pour enfants', icon: Baby, id: 'kids' },
  { to: '/cartes-cadeaux', label: 'Cartes-cadeaux', icon: Gift, id: 'gift-cards' },
  { to: '/traiteur', label: 'Le Traiteur', icon: UtensilsCrossed, id: 'catering' },
];

export function ItemSheet({ item, onClose }) {
  const { addItem } = useCart();
  const { t, content } = useLang();
  const [qty, setQty] = useState(1);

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

export default function MenuPage() {
  const { t, content } = useLang();
  const { addItem } = useCart();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [params, setParams] = useSearchParams();
  const activeCat = params.get('cat');

  useEffect(() => {
    fetchMenu().then((d) => setMenu(d.categories)).catch((err) => setError(err.message || 'Impossible de charger le menu. Vérifiez votre connexion et réessayez.'));
  }, []);

  const current = useMemo(() => {
    if (!menu) return null;
    return menu.find((c) => c.id === activeCat) || menu[0];
  }, [menu, activeCat]);
  const query = normalizeSearch(search);
  const visibleCategories = query
    ? (menu || []).map((category) => ({
      ...category,
      items: category.items.filter((item) =>
        [item.name, content('menuItem', item.id, item.name)]
          .some((name) => normalizeSearch(name).includes(query))),
    })).filter((category) => category.items.length > 0)
    : current ? [current] : [];

  useEffect(() => {
    if (menu && !activeCat) setParams({ cat: menu[0].id }, { replace: true });
  }, [menu, activeCat, setParams]);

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
          <div className="px-4 pt-4">
            <div className="flex items-center gap-2 rounded-xl border border-[#EBE0C8] bg-white px-3">
              <Search size={18} className="shrink-0 text-[#6B6154]" aria-hidden="true" />
              <input
                type="search"
                data-testid="menu-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('menuSearchPlaceholder')}
                aria-label={t('menuSearchLabel')}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-sm text-[#1F1A15] outline-none"
              />
              {search && (
                <button type="button" data-testid="menu-search-clear" onClick={() => setSearch('')} aria-label={t('menuSearchClear')} className="flex h-10 w-10 shrink-0 items-center justify-center text-[#6B6154]">
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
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

          <div className="cg-scroll-x sticky top-14 z-30 bg-[#FBF7F0]/95 backdrop-blur-md border-b border-[#EBE0C8] flex gap-2 overflow-x-auto px-4 py-3">
            {menu.map((cat) => (
              <button
                key={cat.id}
                data-testid={`menu-category-${cat.id}`}
                onClick={() => { setSearch(''); setParams({ cat: cat.id }); }}
                className={`shrink-0 min-h-11 px-4 rounded-full text-sm font-bold transition-colors ${
                  !query && current?.id === cat.id
                    ? 'bg-[#1F1A15] text-white'
                    : 'bg-white border border-[#EBE0C8] text-[#6B6154] active:bg-[#F5EFE4]'
                }`}
              >
                {content('menuCategory', cat.id, cat.name)}
              </button>
            ))}
          </div>

          {query && visibleCategories.length === 0 && (
            <p data-testid="menu-search-empty" role="status" className="px-4 pt-8 text-center text-sm text-[#6B6154]">
              {t('menuSearchEmpty')}
            </p>
          )}
          {visibleCategories.map((category) => (
            <div key={category.id} data-testid={`menu-results-${category.id}`} className="px-4 mt-4">
              {query ? (
                <h2 className="font-display font-bold text-[#1F1A15] mb-3">{content('menuCategory', category.id, category.name)}</h2>
              ) : (
                <p className="text-xs text-[#6B6154] leading-relaxed mb-4">{content('menuCategoryDescription', category.id, t(category.description))}</p>
              )}
              <div className="space-y-3">
                {category.items.map((item) => (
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
          ))}
        </>
      )}

      {selected && <ItemSheet item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
