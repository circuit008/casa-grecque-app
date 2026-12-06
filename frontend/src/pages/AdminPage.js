import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { RefreshCw, ShoppingBag, Calendar, Lock, LogOut } from 'lucide-react';
import {
  fetchAdminOrders, fetchAdminReservations, updateOrderStatusApi, updateReservationStatusApi,
  getAdminKey, setAdminKey, verifyAdminKey,
} from '../api';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';

const fmt = (n) => `${Number(n).toFixed(2).replace('.', ',')} $`;

const ORDER_STATUSES = [
  { id: 'pending', label: 'Reçue' },
  { id: 'confirmed', label: 'Confirmée' },
  { id: 'preparing', label: 'En préparation' },
  { id: 'ready', label: 'Prête' },
  { id: 'completed', label: 'Complétée' },
];

const STATUS_COLOR = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-[#FDF3E3] text-[#E8862D]',
  ready: 'bg-[#4A6741]/15 text-[#4A6741]',
  completed: 'bg-[#F5EFE4] text-[#6B6154]',
  cancelled: 'bg-[#8B1E2B]/10 text-[#8B1E2B]',
};

function AdminLogin({ onOk }) {
  const { t } = useLang();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await verifyAdminKey(key.trim());
      setAdminKey(key.trim());
      onOk();
    } catch (err) {
      const st = err.response?.status;
      toast.error(t(st === 429 ? 'Trop de tentatives. Réessayez plus tard.' : st === 503 ? 'Administration non configurée sur le serveur.' : 'Clé administrateur invalide.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div data-testid="admin-login">
      <Header title="Administration" subtitle="Accès réservé au personnel" back backTo="/plus" />
      <form onSubmit={submit} className="mx-4 mt-6 rounded-2xl bg-white border border-[#EBE0C8] p-4 space-y-3">
        <div className="flex items-center gap-2 text-[#1F1A15] font-bold"><Lock size={16} /> {t('Clé administrateur')}</div>
        <input
          data-testid="admin-key-input"
          type="password"
          autoComplete="current-password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          required
          maxLength={200}
          placeholder={t('Entrez la clé')}
          className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
        />
        <button data-testid="admin-key-submit" type="submit" disabled={busy || !key.trim()} className="w-full min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm disabled:opacity-60">
          {t('Accéder')}
        </button>
        <p className="text-xs text-[#6B6154]">{t("La clé est vérifiée par le serveur et n'est conservée que pour cet onglet.")}</p>
      </form>
    </div>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(() => Boolean(getAdminKey()));
  const navigate = useNavigate();
  const logout = useCallback(() => {
    setAdminKey('');
    setAuthed(false);
    navigate('/plus', { replace: true });
  }, [navigate]);
  if (!authed) return <AdminLogin onOk={() => setAuthed(true)} />;
  return <AdminDashboard onLogout={logout} />;
}

function AdminDashboard({ onLogout }) {
  const { t } = useLang();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([fetchAdminOrders(), fetchAdminReservations()])
      .then(([o, r]) => { setOrders(o.orders); setReservations(r.reservations); })
      .catch((err) => {
        if (err.response?.status === 401) { toast.error(t('Clé administrateur expirée ou invalide.')); onLogout(); return; }
        toast.error(t('Impossible de charger les données.'));
      })
      .finally(() => setLoading(false));
  }, [onLogout, t]);

  useEffect(() => { load(); }, [load]);

  const setOrderStatus = async (orderNumber, status) => {
    try {
      await updateOrderStatusApi(orderNumber, status);
      setOrders((prev) => prev.map((o) => (o.order_number === orderNumber ? { ...o, status } : o)));
      if (status === 'ready') toast.success(t('Commande {number} marquée prête — le client est avisé.', { number: orderNumber }));
      else toast.success(t('Statut mis à jour : {status}', { status: t(ORDER_STATUSES.find((entry) => entry.id === status)?.label || status) }));
    } catch {
      toast.error(t('La mise à jour a échoué.'));
    }
  };

  const setReservationStatus = async (confirmation, status) => {
    try {
      await updateReservationStatusApi(confirmation, status);
      setReservations((prev) => prev.map((r) => (r.confirmation === confirmation ? { ...r, status } : r)));
      toast.success(t('Réservation mise à jour.'));
    } catch {
      toast.error(t('La mise à jour a échoué.'));
    }
  };

  return (
    <div data-testid="admin-page">
      <Header
        title="Administration"
        subtitle="Commandes et réservations"
        right={
          <div className="flex">
            <button data-testid="admin-refresh" onClick={load} className="min-w-11 min-h-11 flex items-center justify-center rounded-full active:opacity-70"             aria-label={t('Rafraîchir')}>
              <RefreshCw size={19} className="text-white" />
            </button>
            <button data-testid="admin-logout" onClick={onLogout} className="min-w-11 min-h-11 flex items-center justify-center rounded-full active:opacity-70"             aria-label={t("Quitter l'administration")}>
              <LogOut size={19} className="text-white" />
            </button>
          </div>
        }
      />

      <div className="px-4 mt-4 flex gap-2">
        <button
          data-testid="admin-tab-orders"
          onClick={() => setTab('orders')}
          className={`flex-1 min-h-11 rounded-full text-sm font-bold flex items-center justify-center gap-1.5 ${tab === 'orders' ? 'bg-[#1F1A15] text-white' : 'bg-white border border-[#EBE0C8] text-[#6B6154]'}`}
        >
          <ShoppingBag size={15} /> {t('Commandes ({count})', { count: orders.length })}
        </button>
        <button
          data-testid="admin-tab-reservations"
          onClick={() => setTab('reservations')}
          className={`flex-1 min-h-11 rounded-full text-sm font-bold flex items-center justify-center gap-1.5 ${tab === 'reservations' ? 'bg-[#1F1A15] text-white' : 'bg-white border border-[#EBE0C8] text-[#6B6154]'}`}
        >
          <Calendar size={15} /> {t('Réservations ({count})', { count: reservations.length })}
        </button>
      </div>

      {loading ? (
        <div className="px-4 mt-4 space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-[#F5EFE4] animate-pulse" />)}</div>
      ) : tab === 'orders' ? (
        <div className="px-4 mt-4 space-y-3">
          {orders.length === 0 && <p className="text-center text-sm text-[#6B6154] pt-16" data-testid="admin-no-orders">{t('Aucune commande pour le moment.')}</p>}
          {orders.map((o) => (
            <div key={o.order_number} data-testid={`admin-order-${o.order_number}`} className="rounded-2xl bg-white border border-[#EBE0C8] p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-bold text-[#1F1A15]">{o.order_number}</p>
                  <p className="text-xs text-[#6B6154] mt-0.5">{o.name} · {o.phone}</p>
                  <p className="text-xs text-[#6B6154]">{o.location}{o.pickup_time ? ` · ${o.pickup_time}` : ''}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${STATUS_COLOR[o.status] || STATUS_COLOR.pending}`}>
                  {t(ORDER_STATUSES.find((s) => s.id === o.status)?.label || o.status)}
                </span>
              </div>
              <div className="mt-2 space-y-0.5 text-sm text-[#6B6154]">
                {o.items.map((i, idx) => <p key={idx}>{i.qty} × {i.name}</p>)}
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#EBE0C8]">
                <p className="font-bold text-[#E8862D]">{fmt(o.total)} <span className="text-[10px] font-semibold text-[#6B6154]">({t(o.payment_status === 'paid' ? 'payée' : 'à la collecte')})</span></p>
              </div>
              <div className="flex gap-1.5 mt-3 flex-wrap">
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s.id}
                    data-testid={`admin-order-${o.order_number}-${s.id}`}
                    onClick={() => setOrderStatus(o.order_number, s.id)}
                    className={`min-h-9 px-3 rounded-full text-[11px] font-bold ${o.status === s.id ? 'bg-[#1F1A15] text-white' : 'bg-[#F5EFE4] text-[#6B6154]'}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-3">
          {reservations.length === 0 && <p className="text-center text-sm text-[#6B6154] pt-16" data-testid="admin-no-reservations">{t('Aucune réservation pour le moment.')}</p>}
          {reservations.map((r) => (
            <div key={r.confirmation} data-testid={`admin-reservation-${r.confirmation}`} className="rounded-2xl bg-white border border-[#EBE0C8] p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-bold text-[#1F1A15]">{r.confirmation}</p>
                  <p className="text-xs text-[#6B6154] mt-0.5">{r.name} · {r.phone}</p>
                  <p className="text-xs text-[#6B6154]">{r.location} · {r.date} à {r.time} · {r.guests} pers.</p>
                  {r.notes && <p className="text-xs text-[#6B6154] italic mt-1">« {r.notes} »</p>}
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${STATUS_COLOR[r.status] || STATUS_COLOR.pending}`}>
                  {t(r.status === 'pending' ? 'En attente' : r.status === 'confirmed' ? 'Confirmée' : r.status === 'cancelled' ? 'Annulée' : r.status)}
                </span>
              </div>
              <div className="flex gap-1.5 mt-3">
                {['confirmed', 'cancelled'].map((s) => (
                  <button
                    key={s}
                    data-testid={`admin-reservation-${r.confirmation}-${s}`}
                    onClick={() => setReservationStatus(r.confirmation, s)}
                    className={`min-h-9 px-3 rounded-full text-[11px] font-bold ${r.status === s ? 'bg-[#1F1A15] text-white' : 'bg-[#F5EFE4] text-[#6B6154]'}`}
                  >
                    {t(s === 'confirmed' ? 'Confirmer' : 'Annuler')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
