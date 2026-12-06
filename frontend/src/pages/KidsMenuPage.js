import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { fetchMenu } from '../api';
import { Header } from '../components/AppShell';
import { DishImage } from '../components/Media';
import { ItemSheet } from './MenuPage';
import { KIDS_HERO, KIDS_LINKS } from '../lib/images';

const fmt = (n) => `${n.toFixed(2).replace('.', ',')} $`;
// Tiles at the bottom of the page (pictures: Supabase Storage, see frontend/src/lib/images.js)
const MORE = [
  { to: '/menu', label: 'Menu', img: KIDS_LINKS.menu, testid: 'kids-link-menu' },
  { to: '/menu?cat=boissons', label: 'Breuvages', img: KIDS_LINKS.drinks, testid: 'kids-link-boissons' },
  { to: '/menu?cat=desserts', label: 'Desserts', img: KIDS_LINKS.desserts, testid: 'kids-link-desserts' },
];

/** Kids menu landing page — mirrors casagrecque.ca/menu-salle-a-manger/menu-pour-enfants/ */
export default function KidsMenuPage() {
  const { t, content } = useLang();
  const [cat, setCat] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchMenu()
      .then((d) => setCat(d.categories.find((c) => c.id === 'enfants') || null))
      .catch((err) => setError(err.message || 'Impossible de charger le menu. Vérifiez votre connexion et réessayez.'));
  }, []);

  return (
    <div data-testid="kids-menu-page">
      <Header title="Menu pour enfants" subtitle="12 ans et moins" back backTo="/menu" />

      <div className="bg-[#FFF4E2]">
        <img src={KIDS_HERO} alt={t('Menu pour enfants')} className="w-full aspect-[19/6] object-cover" />
      </div>

      <section className="px-4 mt-5 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1F1A15]">{t('Menu pour enfants')}</h1>
        <p className="text-sm text-[#6B6154] mt-2 leading-relaxed">
          {t('Un menu spécialement conçu pour les petits appétits qui aiment les grandes saveurs ! Pour les enfants de 12 ans et moins, découvrez une sélection de plats savoureux, allant des classiques réconfortants aux options méditerranéennes.')}
        </p>
        <p className="text-sm text-[#1F1A15] font-bold mt-3">{t('Chaque repas inclut un choix de boisson et de crème glacée.')}</p>
        <p className="text-xs text-[#6B6154] mt-1">{t('*Avec un choix de frites, riz ou salade maison.')}</p>
      </section>

      {error && (
        <p data-testid="kids-error" className="px-4 mt-6 text-sm text-[#8B1E2B]">
          {t(error)}
        </p>
      )}

      <section className="px-4 mt-5 grid grid-cols-2 gap-3">
        {!cat && !error && [1, 2, 3, 4].map((i) => <div key={i} className="h-48 rounded-2xl bg-[#F5EFE4] animate-pulse" />)}
        {cat?.items.map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`kids-item-${item.id}`}
            onClick={() => setSelected(item)}
            className="text-left rounded-2xl bg-white border border-[#EBE0C8] overflow-hidden flex flex-col active:scale-[0.98] transition-transform"
          >
            <div className="aspect-[4/3] border-b border-[#EBE0C8]">
              <DishImage src={item.image} alt={content('menuItem', item.id, item.name)} />
            </div>
            <div className="p-3 flex-1 flex flex-col">
              <p className="font-bold text-sm text-[#1F1A15] leading-tight">{content('menuItem', item.id, item.name)}</p>
              <div className="mt-auto pt-2 flex items-center justify-between">
                <p className="font-bold text-sm text-[#E8862D]">{fmt(item.price)}</p>
                <span className="w-8 h-8 rounded-full bg-[#1F1A15] text-white flex items-center justify-center">
                  <Plus size={16} />
                </span>
              </div>
            </div>
          </button>
        ))}
      </section>

      <section className="px-4 mt-8 mb-4 grid grid-cols-3 gap-3">
        {MORE.map((m) => (
          <Link key={m.to} to={m.to} data-testid={m.testid} className="rounded-2xl overflow-hidden bg-white border border-[#EBE0C8] active:scale-[0.97] transition-transform">
            <img src={m.img} alt={t(m.label)} className="w-full aspect-[3/2] object-cover" loading="lazy" />
            <p className="py-2 text-center font-display font-bold text-sm text-[#E8862D] uppercase">{t(m.label)}</p>
          </Link>
        ))}
      </section>

      {selected && <ItemSheet item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
