import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Receipt, RotateCcw } from 'lucide-react';
import { getOrderHistory, updateOrderStatus } from '../lib/orderHistory';
import { fetchOrder, fetchAccountOrders, cancelOrder, logout } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';

const fmt = (n) => `${Number(n).toFixed(2).replace('.', ',')} $`;

const STATUS_LABEL = {
  pending: 'Reçue',
  confirmed: 'Confirmée',
  preparing: 'En préparation',
  ready: 'Prête à ramasser!',
  completed: 'Complétée',
  cancelled: 'Annulée',
};

export default function OrdersPage() {
  const { lang, t } = useLang();
  const [history, setHistory] = useState([]);
  const { addItem } = useCart();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      fetchAccountOrders()
        .then((res) => {
          setHistory(res.orders);
        })
        .catch((err) => {
          if (err.response?.status === 401) { signOut(); toast.error(t('Session expirée. Veuillez vous reconnecter.')); }
          setHistory(getOrderHistory());
        });
      return;
    }
    const local = getOrderHistory();
    setHistory(local);
    local.forEach((o) => {
      fetchOrder(o.order_number)
        .then((res) => {
          const fresh = res.order;
          updateOrderStatus(o.order_number, fresh.payment_status, fresh.status);
          setHistory(getOrderHistory());
        })
        .catch(() => {});
    });
  }, [user, signOut, t]);

  const reorder = (order) => {
    // Add items without a toast each, then show one combined toast.
    order.items.forEach((i) => addItem({ id: i.id, name: i.name, price: i.price, image: null }, i.qty, { silent: true }));
    toast.success(`${order.items.length} ${t('article(s) ajouté(s) au panier')}`);
    navigate('/panier');
  };

  // Cancel a pending/confirmed order (signed-in users). Updates the order in the DB.
  const cancelOrderNow = async (orderNumber) => {
    try {
      await cancelOrder(orderNumber);
      setHistory((h) => h.map((o) => (o.order_number === orderNumber ? { ...o, status: 'cancelled' } : o)));
      toast.success(t('Commande annulée'));
    } catch (err) {
      toast.error(t(err.response?.data?.detail || "Impossible d'annuler la commande."));
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      signOut();
      toast.success(t('Déconnecté'));
    } catch {
      toast.error(t('Une erreur est survenue.'));
    }
  };

  return (
    <div data-testid="orders-page">
      <Header
        title={user ? t('Bonjour {name}', { name: user.name }) : 'Mes commandes'}
        subtitle={user ? user.email : 'Sur ce téléphone'}
        back
        backTo="/plus"
        right={
          user ? (
            <button data-testid="signout-button" onClick={handleSignOut} className="min-w-11 min-h-11 flex items-center justify-center rounded-full active:opacity-70" aria-label={t('Déconnexion')}>
              <LogOut size={19} className="text-white" />
            </button>
          ) : null
        }
      />

      {!user && (
        <div className="px-4 mt-4">
          <Link to="/compte" data-testid="orders-signin-link" className="flex items-center gap-3 rounded-2xl bg-[#FDF3E3] border border-[#EBE0C8] p-4">
            <User size={20} className="text-[#E8862D]" />
            <div>
              <p className="font-bold text-sm text-[#1F1A15]">{t('Connectez-vous')}</p>
              <p className="text-xs text-[#6B6154]">{t('Pour retrouver vos commandes sur tous vos appareils.')}</p>
            </div>
          </Link>
        </div>
      )}

      {history.length === 0 ? (
        <div className="px-4 pt-20 text-center cg-rise" data-testid="orders-empty">
          <Receipt size={56} className="mx-auto text-[#EBE0C8]" />
          <p className="font-display text-xl font-bold text-[#1F1A15] mt-4">{t('Aucune commande')}</p>
          <p className="text-sm text-[#6B6154] mt-1">{t('Vos commandes passées sur ce téléphone apparaîtront ici.')}</p>
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-3">
          {history.map((order) => (
            <div key={order.order_number} data-testid={`order-history-${order.order_number}`} className="rounded-2xl bg-white border border-[#EBE0C8] p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-bold text-[#1F1A15]">{order.order_number}</p>
                  <p className="text-xs text-[#6B6154] mt-0.5">{order.location} · {new Date(order.created_at).toLocaleDateString(lang === 'fr' ? 'fr-CA' : 'en-CA')}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${order.status === 'ready' ? 'bg-[#4A6741] text-white' : 'bg-[#F5EFE4] text-[#6B6154]'}`}>
                    {t(STATUS_LABEL[order.status] || order.status || 'Reçue')}
                  </span>
                  <span className="text-[10px] text-[#6B6154]">{t(order.payment_status === 'paid' ? 'Payée' : 'À la collecte')}</span>
                </div>
              </div>
              <div className="mt-2 space-y-0.5 text-sm text-[#6B6154]">
                {order.items.map((i, idx) => (
                  <p key={idx}>{i.qty} × {i.name}</p>
                ))}
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#EBE0C8]">
                <p className="font-bold text-[#E8862D]">{fmt(order.total)}</p>
                <div className="flex items-center gap-2">
                  {user && ['pending', 'confirmed'].includes(order.status) && (
                    <button
                      data-testid={`cancel-order-${order.order_number}`}
                      onClick={() => cancelOrderNow(order.order_number)}
                      className="min-h-10 px-3 rounded-full bg-[#8B1E2B] text-white text-xs font-bold active:scale-[0.97] transition-transform"
                    >
                      {t('Annuler')}
                    </button>
                  )}
                  <button
                    data-testid={`reorder-${order.order_number}`}
                    onClick={() => reorder(order)}
                    className="min-h-10 px-4 rounded-full bg-[#1F1A15] text-white text-xs font-bold flex items-center gap-1.5 active:scale-[0.97] transition-transform"
                  >
                    <RotateCcw size={13} /> {t('Recommander')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
