import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Minus, Plus, Trash2, ShoppingBag, CheckCircle2, CreditCard, Store } from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '../lib/utils';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { placeOrder, demoCheckout, updateAccountProfile } from '../api';
import { Header } from '../components/AppShell';
import LocationSelect from '../components/LocationSelect';
import BusinessHoursCard from '../components/BusinessHoursCard';
import { saveOrderToHistory } from '../lib/orderHistory';
import { getPickupTimeBounds, isOnlineOrderingOpen, isPickupTimeAllowed } from '../lib/businessHours';

const fmt = (n) => `${n.toFixed(2).replace('.', ',')} $`;

export default function CartPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const { items, updateQty, removeItem, clearCart } = useCart();
  const { user, updateProfile } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const [form, setForm] = useState({ name: user?.name || '', phone: '', email: user?.email || '', location: '', pickup_time: '', notes: '' });
  const [paymentMethod, setPaymentMethod] = useState('pickup');
  const [placing, setPlacing] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [pendingCheckout, setPendingCheckout] = useState(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || '',
      phone: current.phone || user.phone || '',
      email: current.email || user.email || '',
    }));
  }, [user]);

  const orderingOpen = isOnlineOrderingOpen(now);
  const pickupTimeBounds = getPickupTimeBounds(now);

  const subtotalCents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.qty, 0);
  const tpsCents = Math.floor((subtotalCents * 5 + 50) / 100);
  const tvqCents = Math.floor((subtotalCents * 399 + 2000) / 4000);
  const subtotal = subtotalCents / 100;
  const tps = tpsCents / 100;
  const tvq = tvqCents / 100;
  const total = (subtotalCents + tpsCents + tvqCents) / 100;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.location) {
      toast.error(t('Nom, téléphone et restaurant sont requis.'));
      return;
    }
    if (!isOnlineOrderingOpen(new Date())) {
      toast.error(t('onlineOrderingClosed'));
      return;
    }
    if (!isPickupTimeAllowed(form.pickup_time, new Date())) {
      toast.error(t('pickupTimeOutsideHours'));
      return;
    }
    const cardNumber = form.card || '4242424242424242';
    if (paymentMethod === 'card' && (!/^[0-9\s-]{1,25}$/.test(cardNumber) || cardNumber.replace(/[^0-9]/g, '').length < 12)) {
      toast.error(t('Numéro de carte invalide.'));
      return;
    }
    const checkoutOrigin = Capacitor.isNativePlatform() ? process.env.REACT_APP_WEB_ORIGIN : window.location.origin;
    if (paymentMethod === 'card' && !checkoutOrigin) {
      toast.error(t('nativeCheckoutConfigError'));
      return;
    }
    setPlacing(true);
    try {
      const payload = {
        items: items.map((i) => ({ id: i.id, qty: i.qty })),
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        location: form.location,
        pickup_time: form.pickup_time || null,
        notes: form.notes.trim() || null,
        payment_method: paymentMethod,
      };
      const checkoutKey = JSON.stringify(payload);
      const reuseOrder = paymentMethod === 'card' && pendingCheckout?.key === checkoutKey;
      const order = reuseOrder ? pendingCheckout.order : (await placeOrder(payload)).order;
      if (!reuseOrder && paymentMethod === 'card') {
        setPendingCheckout({ key: checkoutKey, order });
      }
      if (!reuseOrder && user) {
        try {
          const profile = await updateAccountProfile({
            name: form.name.trim(),
            phone: form.phone.trim(),
            address: user.address || null,
          });
          updateProfile(profile.user);
        } catch {
          toast.error(t('profileDetailsSaveFailed'));
        }
      }
      if (!reuseOrder) saveOrderToHistory(order);
      if (paymentMethod === 'card') {
        const checkout = await demoCheckout(order.order_number, cardNumber, checkoutOrigin);
        clearCart();
        if (Capacitor.isNativePlatform()) {
          navigate(`/payment/success?session_id=${encodeURIComponent(checkout.session_id)}`);
        } else {
          window.location.href = checkout.checkout_url;
        }
        return;
      }
      setConfirmation(order);
      clearCart();
    } catch (err) {
      if (err.response?.data?.detail === 'Cette commande est annulée ou expirée. Veuillez recommencer.') {
        setPendingCheckout(null);
      }
      toast.error(t(apiErrorMessage(err, "La commande n'a pas pu être envoyée. Réessayez.")));
    } finally {
      setPlacing(false);
    }
  };

  if (confirmation) {
    return (
      <div data-testid="order-confirmation" className="px-4 pt-16 pb-8 text-center cg-rise">
        <CheckCircle2 size={64} className="mx-auto text-[#4A6741]" />
        <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Commande reçue!')}</h2>
        <p className="text-sm text-[#6B6154] mt-2">
          {t('Merci {name}. Votre commande {number} sera prête au restaurant {location}.', {
            name: confirmation.name,
            number: confirmation.order_number,
            location: confirmation.location,
          })}
        </p>
        <div className="mt-6 rounded-2xl bg-white border border-[#EBE0C8] p-4 text-left space-y-1.5">
          {confirmation.items.map((i) => (
            <div key={i.id} className="flex justify-between text-sm">
              <span>{i.qty} × {i.name}</span>
              <span className="font-semibold">{fmt(i.line_total)}</span>
            </div>
          ))}
          <div className="border-t border-[#EBE0C8] pt-2 mt-2 space-y-1 text-sm text-[#6B6154]">
            <div className="flex justify-between"><span>{t('Sous-total')}</span><span>{fmt(confirmation.subtotal)}</span></div>
            <div className="flex justify-between"><span>TPS (5 %)</span><span>{fmt(confirmation.tps)}</span></div>
            <div className="flex justify-between"><span>TVQ (9,975 %)</span><span>{fmt(confirmation.tvq)}</span></div>
            <div className="flex justify-between font-bold text-[#1F1A15] text-base pt-1"><span>Total</span><span>{fmt(confirmation.total)}</span></div>
          </div>
        </div>
        <p className="text-xs text-[#6B6154] mt-4">{t('Paiement à la collecte.')}</p>
        <Link
          to="/menu"
          data-testid="order-confirmation-back-menu"
          className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#1F1A15] text-white font-bold text-sm leading-[3rem]"
        >
          {t('Retour au menu')}
        </Link>
      </div>
    );
  }

  return (
    <div data-testid="cart-page">
      <Header title="Panier" subtitle="Commande pour emporter" />

      {items.length === 0 ? (
        <div className="px-4 pt-20 text-center cg-rise" data-testid="cart-empty">
          <ShoppingBag size={56} className="mx-auto text-[#EBE0C8]" />
          <p className="font-display text-xl font-bold text-[#1F1A15] mt-4">{t('Votre panier est vide')}</p>
          <p className="text-sm text-[#6B6154] mt-1">{t('Parcourez le menu et ajoutez vos plats préférés.')}</p>
          <Link
            to="/menu"
            data-testid="cart-browse-menu-button"
            className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#E8862D] text-[#1F1A15] font-bold text-sm leading-[3rem]"
          >
            {t('Voir le menu')}
          </Link>
        </div>
      ) : (
        <div className="px-4 mt-4">
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} data-testid={`cart-item-${item.id}`} className="rounded-2xl bg-white border border-[#EBE0C8] p-3 flex gap-3">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F5EFE4] shrink-0">
                  {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <p className="font-bold text-sm text-[#1F1A15] leading-tight">{item.name}</p>
                    <button
                      data-testid={`cart-remove-${item.id}`}
                      onClick={() => removeItem(item.id)}
                      className="text-[#8B1E2B] min-w-8 min-h-8 flex items-center justify-center"
                      aria-label={t('Retirer')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2 rounded-full border border-[#EBE0C8] px-1 py-0.5">
                      <button data-testid={`cart-minus-${item.id}`} onClick={() => updateQty(item.id, item.qty - 1)} className="w-8 h-8 flex items-center justify-center" aria-label={t('Réduire')}>
                        <Minus size={14} />
                      </button>
                      <span className="font-bold text-sm w-5 text-center">{item.qty}</span>
                      <button data-testid={`cart-plus-${item.id}`} onClick={() => updateQty(item.id, item.qty + 1)} className="w-8 h-8 flex items-center justify-center" aria-label={t('Augmenter')}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <p className="font-bold text-sm text-[#E8862D]">{fmt(item.price * item.qty)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 rounded-2xl bg-white border border-[#EBE0C8] p-4 space-y-3" data-testid="checkout-form">
            <LocationSelect
              testId="checkout-location"
              value={form.location}
              onChange={(location) => setForm((current) => ({ ...current, location }))}
            />

            {!form.location ? (
              <p className="text-sm text-[#6B6154]">{t('chooseLocationToContinue')}</p>
            ) : (
              <div data-testid="checkout-details" className="space-y-3">
                <p className="font-display font-bold text-[#1F1A15]">{t('Vos informations')}</p>
                {user && <p className="text-xs text-[#6B6154]">{t('contactDetailsSavedToAccount')}</p>}
                <p data-testid="online-order-hours" className={`text-xs ${orderingOpen ? 'text-[#4A6741]' : 'text-[#8B1E2B]'}`}>
                  {t(orderingOpen ? 'onlineOrderingOpen' : 'onlineOrderingClosed')}
                </p>
                <BusinessHoursCard compact testId="checkout-business-hours" />

                <input
                  data-testid="checkout-name"
                  value={form.name}
                  onChange={set('name')}
                  required
                  placeholder={t('Nom complet')}
                  className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
                />
                <input
                  data-testid="checkout-phone"
                  value={form.phone}
                  onChange={set('phone')}
                  required
                  type="tel"
                  inputMode="tel"
                  placeholder={t('Téléphone')}
                  className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
                />
                <input
                  data-testid="checkout-email"
                  value={form.email}
                  onChange={set('email')}
                  type="email"
                  inputMode="email"
                  placeholder={t('Courriel (optionnel)')}
                  className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
                />
                <label className="block">
                  <span className="mb-1 flex items-center justify-between gap-2 text-xs font-bold text-[#6B6154]">
                    <span>{t('pickupTimeLabel')}</span>
                    <span className="text-[10px] font-normal">{t('timeFormat24')}</span>
                  </span>
                  <input
                    data-testid="checkout-pickup-time"
                    value={form.pickup_time}
                    onChange={set('pickup_time')}
                    type="time"
                    lang={lang === 'fr' ? 'fr-CA' : 'en-GB'}
                    step="60"
                    min={pickupTimeBounds?.min}
                    max={pickupTimeBounds?.max}
                    disabled={!orderingOpen}
                    className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base disabled:bg-[#F5EFE4]"
                  />
                </label>
                <textarea
                  data-testid="checkout-notes"
                  value={form.notes}
                  onChange={set('notes')}
                  placeholder={t('Notes pour la cuisine (allergies, etc.)')}
                  rows={2}
                  className="w-full rounded-xl border border-[#EBE0C8] px-3 py-2 text-base"
                />

                <div className="border-t border-[#EBE0C8] pt-3 space-y-1 text-sm text-[#6B6154]">
                  <div className="flex justify-between" data-testid="cart-subtotal"><span>{t('Sous-total')}</span><span>{fmt(subtotal)}</span></div>
                  <div className="flex justify-between"><span>TPS (5 %)</span><span>{fmt(tps)}</span></div>
                  <div className="flex justify-between"><span>TVQ (9,975 %)</span><span>{fmt(tvq)}</span></div>
                  <div className="flex justify-between font-bold text-[#1F1A15] text-base pt-1" data-testid="cart-total">
                    <span>{t('Total')}</span><span>{fmt(total)}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1" data-testid="payment-method-group">
                  <p className="text-xs font-bold text-[#6B6154] uppercase tracking-wider">{t('Mode de paiement')}</p>
              <button
                type="button"
                data-testid="payment-pickup"
                onClick={() => setPaymentMethod('pickup')}
                className={`w-full min-h-12 rounded-xl border px-3 flex items-center gap-3 text-sm font-bold transition-colors ${
                  paymentMethod === 'pickup' ? 'border-[#1F1A15] bg-[#F5EFE4] text-[#1F1A15]' : 'border-[#EBE0C8] text-[#6B6154]'
                }`}
              >
                <Store size={18} /> {t('Payer à la collecte')}
              </button>
              <button
                type="button"
                data-testid="payment-card"
                onClick={() => setPaymentMethod('card')}
                className={`w-full min-h-12 rounded-xl border px-3 flex items-center gap-3 text-sm font-bold transition-colors ${
                  paymentMethod === 'card' ? 'border-[#1F1A15] bg-[#F5EFE4] text-[#1F1A15]' : 'border-[#EBE0C8] text-[#6B6154]'
                }`}
              >
                <CreditCard size={18} /> {t('Payer par carte (démo)')}
              </button>
              {paymentMethod === 'card' && (
                <div className="space-y-2 rounded-xl bg-[#FDF3E3] border border-[#EBE0C8] p-3" data-testid="demo-card-form">
                  <p className="text-[11px] font-bold text-[#E8862D] uppercase tracking-wider">{t('Mode démo — aucune vraie transaction')}</p>
                  <input
                    data-testid="demo-card-number"
                    value={form.card || ''}
                    onChange={set('card')}
                    inputMode="numeric"
                    placeholder="4242 4242 4242 4242"
                    className="w-full min-h-12 rounded-xl border border-[#EBE0C8] bg-white px-3 text-base"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      data-testid="demo-card-expiry"
                      defaultValue="12/28"
                      placeholder="MM/AA"
                      className="w-full min-h-12 rounded-xl border border-[#EBE0C8] bg-white px-3 text-base"
                    />
                    <input
                      data-testid="demo-card-cvc"
                      defaultValue="123"
                      inputMode="numeric"
                      placeholder="CVC"
                      className="w-full min-h-12 rounded-xl border border-[#EBE0C8] bg-white px-3 text-base"
                    />
                  </div>
                  <p className="text-[11px] text-[#6B6154]">{t('Toute carte factice est approuvée automatiquement (démo).')}</p>
                </div>
              )}
                </div>

                <button
                  data-testid="guest-checkout-submit"
                  type="submit"
                  disabled={placing || !orderingOpen}
                  className="w-full min-h-12 rounded-full bg-[#E8862D] text-[#1F1A15] font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60"
                >
                  {placing
                    ? t('Envoi en cours…')
                    : paymentMethod === 'card'
                      ? t('Payer par carte · {total}', { total: fmt(total) })
                      : t('Passer la commande · {total}', { total: fmt(total) })}
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
