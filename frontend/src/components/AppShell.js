import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, UtensilsCrossed, Calendar, Tag, ShoppingBag, ArrowLeft, MoreHorizontal } from 'lucide-react';
import LogoMark from './LogoMark';
import { useCart } from '../context/CartContext';
import { useLang } from '../context/LangContext';

const TABS = [
  { to: '/', labelKey: 'home', icon: Home, testid: 'nav-tab-home', end: true },
  { to: '/menu', labelKey: 'menu', icon: UtensilsCrossed, testid: 'nav-tab-menu' },
  { to: '/reservation', labelKey: 'reserve', icon: Calendar, testid: 'nav-tab-reservation' },
  { to: '/offres', labelKey: 'offers', icon: Tag, testid: 'nav-tab-promos' },
  { to: '/panier', labelKey: 'cart', icon: ShoppingBag, testid: 'nav-tab-cart' },
  { to: '/plus', labelKey: 'more', icon: MoreHorizontal, testid: 'nav-tab-more' },
];

export function OfflineBanner() {
  const { t } = useLang();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div data-testid="offline-banner" className="fixed inset-x-0 top-0 z-50 bg-amber-500 pt-[env(safe-area-inset-top)] text-center text-sm font-medium text-black py-1">
      {t('Vous êtes hors ligne. Les commandes nécessitent une connexion.')}
    </div>
  );
}

export function Header({ title, subtitle, back, backTo, onBack, right, centeredLogo = false }) {
  const navigate = useNavigate();
  const { t } = useLang();
  return (
    <header className="sticky top-0 z-40 bg-[#E8862D] pt-[env(safe-area-inset-top)] shadow-md">
      <div className="relative flex items-center gap-2 px-4 py-3 min-h-14">
        {back && (
          <button
            data-testid="back-button"
            onClick={() => onBack ? onBack() : navigate(backTo || -1)}
            className="min-w-11 min-h-11 -ml-2 flex items-center justify-center rounded-full active:opacity-70"
            aria-label={t('Retour')}
          >
            <ArrowLeft size={22} className="text-white" />
          </button>
        )}
        {centeredLogo ? (
          <LogoMark size={40} className="absolute left-1/2 -translate-x-1/2" />
        ) : (
          <>
            <LogoMark size={40} className="shrink-0" />
            <span className="h-9 w-px shrink-0 bg-white/90" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {title && <p className="font-display text-base font-semibold leading-5 text-[#292323] md:text-lg truncate">{t(title)}</p>}
              {subtitle && <p className="text-xs font-normal leading-4 text-[#FFF5E8] truncate">{t(subtitle)}</p>}
            </div>
          </>
        )}
        {centeredLogo ? (right && <div className="ml-auto shrink-0">{right}</div>) : right}
      </div>
    </header>
  );
}

export function AppShell({ children }) {
  const { count } = useCart();
  const { t } = useLang();
  const isAdminRoute = useLocation().pathname === '/admin';
  return (
    <div className="min-h-[100dvh] w-full min-w-0 bg-[#F0EAE0]">
      <OfflineBanner />
      <main className={`mx-auto min-h-[100dvh] w-full min-w-0 max-w-md border-x border-[#EBE0C8] bg-[#FBF7F0] ${isAdminRoute ? '' : 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]'} shadow-xl`}>
        {children}
      </main>
      {!isAdminRoute && (
        <nav
          data-testid="bottom-tab-bar"
          className="fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-md border-x border-t border-[#EBE0C8] bg-white/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,37,55,0.08)]"
        >
          {TABS.map(({ to, labelKey, icon: Icon, testid, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              data-testid={testid}
              className={({ isActive }) =>
                `relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-14 text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-[#E8862D]' : 'text-[#6B6154] active:text-[#1F1A15]'
                }`
              }
            >
              <span className="relative">
                <Icon size={19} strokeWidth={2.2} />
                {testid === 'nav-tab-cart' && count > 0 && (
                  <span
                    data-testid="cart-badge"
                    className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#E8862D] text-white text-[10px] font-bold flex items-center justify-center"
                  >
                    {count}
                  </span>
                )}
              </span>
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
