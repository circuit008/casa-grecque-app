import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { AuthProvider } from './context/AuthContext';
import { LangProvider } from './context/LangContext';
import { useLenis } from './hooks/useLenis';
import { AppShell } from './components/AppShell';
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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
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
              <ScrollToTop />
              <AppRouter />
            </BrowserRouter>
          </LangProvider>
        </AuthProvider>
      </FavoritesProvider>
      <Toaster position="top-center" richColors />
    </CartProvider>
  );
}
