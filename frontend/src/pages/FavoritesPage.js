import { useEffect, useMemo, useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchMenu } from '../api';
import { Header } from '../components/AppShell';
import { DishImage } from '../components/Media';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLang } from '../context/LangContext';

const formatPrice = (price) => `${Number(price).toFixed(2).replace('.', ',')} $`;

export default function FavoritesPage() {
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { addItem } = useCart();
  const { t, content } = useLang();
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMenu()
      .then((data) => setMenu(data.categories))
      .catch(() => setError(t('menuLoadError')));
  }, [t]);

  const items = useMemo(() => {
    if (!menu) return [];
    const byId = new Map(menu.flatMap((category) => category.items).map((item) => [item.id, item]));
    return favoriteIds.map((id) => byId.get(id)).filter(Boolean);
  }, [favoriteIds, menu]);

  return (
    <div data-testid="favorites-page">
      <Header title="favorites" back backTo="/plus" />
      {error ? (
        <p data-testid="favorites-error" className="px-4 pt-6 text-sm text-[#8B1E2B]">{error}</p>
      ) : !menu ? (
        <div className="space-y-3 px-4 pt-6" data-testid="favorites-loading">
          {[1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-[#F5EFE4]" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="px-6 pt-20 text-center" data-testid="favorites-empty">
          <Heart size={48} className="mx-auto text-[#E8862D]" />
          <h2 className="mt-4 font-display text-xl font-bold text-[#1F1A15]">{t('favoritesEmptyTitle')}</h2>
          <p className="mt-2 text-sm text-[#6B6154]">{t('favoritesEmptyBody')}</p>
          <Link to="/menu" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#1F1A15] px-5 text-sm font-bold text-white">
            {t('exploreMenu')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3 px-4 pt-4">
          <p className="text-sm text-[#6B6154]">{t('favoriteCount', { count: items.length })}</p>
          {items.map((item) => (
            <article key={item.id} data-testid={`favorite-item-${item.id}`} className="flex overflow-hidden rounded-2xl border border-[#EBE0C8] bg-white">
              <div className="h-28 w-28 shrink-0 bg-[#F5EFE4]">
                <DishImage src={item.image} alt={content('menuItem', item.id, item.name)} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col p-3">
                <p className="font-bold text-sm text-[#1F1A15]">{content('menuItem', item.id, item.name)}</p>
                {item.description && <p className="mt-1 line-clamp-2 text-xs text-[#6B6154]">{content('menuDescription', item.id, t(item.description))}</p>}
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <span className="font-bold text-sm text-[#E8862D]">{formatPrice(item.price)}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid={`remove-favorite-${item.id}`}
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={t('removeFavorite')}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF3E3] text-[#8B1E2B]"
                    >
                      <Heart size={17} fill="currentColor" />
                    </button>
                    <button
                      type="button"
                      data-testid={`favorite-add-${item.id}`}
                      onClick={() => addItem(item, 1, { silent: true })}
                      aria-label={`${t('Ajouter au panier')} ${content('menuItem', item.id, item.name)}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1F1A15] text-white"
                    >
                      <ShoppingBag size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
