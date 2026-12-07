import { useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Toaster, toast } from 'sonner';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LangProvider } from './context/LangContext';
import { NativeBackProvider } from './context/NativeBackProvider';
import { useLenis } from './hooks/useLenis';
import { AppShell, Header } from './components/AppShell';
import { useLang } from './context/LangContext';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import ReservationPage from './pages/ReservationPage';
import OffersPage from './pages/OffersPage';
import InfoPage from './pages/InfoPage';
import PaymentResultPage from './pages/PaymentResultPage';
import AdminPage from './pages/AdminPage';
import GiftCardsPage from './pages/GiftCardsPage';
import CateringPage from './pages/CateringPage';
import AccountPage from './pages/AccountPage';
import AccountDetailsPage from './pages/AccountDetailsPage';
import MorePage from './pages/MorePage';
import FavoritesPage from './pages/FavoritesPage';
import AllergensPage from './pages/AllergensPage';
import LegalPage from './pages/LegalPage';
import AuthCallback from './pages/AuthCallback';
import KidsMenuPage from './pages/KidsMenuPage';
import { googleSession } from './api';
import { exchangeNativeGoogleCode, isNativeGoogleCallback } from './lib/nativeGoogleAuth';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function NativeAuthCallback() {
  const handled = useRef(new Set());
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const { t } = useLang();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    let listener;
    const handleUrl = async ({ url }) => {
      if (!isNativeGoogleCallback(url) || handled.current.has(url)) return;
      handled.current.add(url);
      try {
        const tokens = await exchangeNativeGoogleCode(url);
        const result = await googleSession(tokens);
        signIn(result);
        toast.success(t('Bonjour {name}!', { name: result.user.name || '' }));
        navigate('/plus', { replace: true });
      } catch {
        toast.error(t('Connexion Google impossible. Réessayez.'));
        navigate('/compte', { replace: true });
      }
    };
    CapacitorApp.addListener('appUrlOpen', handleUrl).then((handle) => {
      if (!active) {
        handle.remove();
        return;
      }
      listener = handle;
      return CapacitorApp.getLaunchUrl().then((launch) => {
        if (active && launch?.url) handleUrl(launch);
      });
    }).catch(() => {
      toast.error(t('Connexion Google impossible. Réessayez.'));
    });
    return () => {
      active = false;
      if (listener) listener.remove();
    };
  }, [navigate, signIn, t]);
  return null;
}

function NotFoundPage() {
  const { t } = useLang();
  return (
    <div data-testid="not-found-page">
      <Header title="pageNotFound" />
      <div className="px-4 pt-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1F1A15]">{t('pageNotFound')}</h1>
        <p className="mt-2 text-sm text-[#6B6154]">{t('pageNotFoundDescription')}</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-[#1F1A15] px-8 py-3 text-sm font-bold text-white">
          {t("Retour à l'accueil")}
        </Link>
      </div>
    </div>
  );
}

function AppRouter() {
  const location = useLocation();
  // Detect Supabase OAuth tokens in the URL hash synchronously during render so the
  // callback runs before any auth check. Supabase returns #access_token=... after Google sign-in.
  if (location.hash?.includes('access_token=')) {
    return <AuthCallback />;
  }
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/menu-enfants" element={<KidsMenuPage />} />
        <Route path="/panier" element={<CartPage />} />
        <Route path="/commandes" element={<OrdersPage />} />
        <Route path="/reservation" element={<ReservationPage />} />
        <Route path="/offres" element={<OffersPage />} />
        <Route path="/infos" element={<InfoPage />} />
        <Route path="/payment/success" element={<PaymentResultPage success />} />
        <Route path="/payment/cancel" element={<PaymentResultPage success={false} />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/cartes-cadeaux" element={<GiftCardsPage />} />
        <Route path="/traiteur" element={<CateringPage />} />
        <Route path="/compte/details" element={<AccountDetailsPage />} />
        <Route path="/compte" element={<AccountPage />} />
        <Route path="/plus" element={<MorePage />} />
        <Route path="/favoris" element={<FavoritesPage />} />
        <Route path="/allergenes" element={<AllergensPage />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  useLenis();
  return (
    <CartProvider>
      <FavoritesProvider>
        <AuthProvider>
          <LangProvider>
            <BrowserRouter>
              <NativeBackProvider>
                <ScrollToTop />
                <NativeAuthCallback />
                <AppRouter />
              </NativeBackProvider>
            </BrowserRouter>
          </LangProvider>
        </AuthProvider>
      </FavoritesProvider>
      <Toaster position="top-center" richColors />
    </CartProvider>
  );
}
