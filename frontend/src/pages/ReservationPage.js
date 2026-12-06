import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '../lib/utils';
import { placeReservation, updateAccountProfile } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import LocationSelect from '../components/LocationSelect';
import BusinessHoursCard from '../components/BusinessHoursCard';
import { getMinimumReservationDate, getReservationTimeRange, isReservationTimeAllowed } from '../lib/businessHours';

export default function ReservationPage() {
  const { t, lang } = useLang();
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ location: '', date: '', time: '18:00', guests: 2, name: user?.name || '', phone: user?.phone || '', email: user?.email || '', notes: '' });
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || '',
      phone: current.phone || user.phone || '',
      email: current.email || user.email || '',
    }));
  }, [user]);

  const minDate = useMemo(() => {
    return getMinimumReservationDate();
  }, []);
  const reservationTimeRange = getReservationTimeRange(form.date);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.location || !form.date || !form.time || !form.name.trim() || !form.phone.trim()) {
      toast.error(t('Veuillez remplir tous les champs requis.'));
      return;
    }
    if (!isReservationTimeAllowed(form.date, form.time)) {
      toast.error(t('reservationHoursNotice'));
      return;
    }
    setSending(true);
    try {
      const res = await placeReservation({
        ...form,
        guests: Number(form.guests),
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        notes: form.notes.trim() || null,
      });
      if (user) {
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
      setConfirmation(res.reservation);
    } catch (err) {
      toast.error(t(apiErrorMessage(err, "La réservation n'a pas pu être envoyée. Réessayez.")));
    } finally {
      setSending(false);
    }
  };

  if (confirmation) {
    return (
      <div data-testid="reservation-confirmation" className="px-4 pt-16 pb-8 text-center cg-rise">
        <CheckCircle2 size={64} className="mx-auto text-[#4A6741]" />
        <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Demande envoyée!')}</h2>
        <p className="text-sm text-[#6B6154] mt-2">
          {t('Confirmation')} <span className="font-bold text-[#1F1A15]">{confirmation.confirmation}</span>
        </p>
        <div className="mt-6 rounded-2xl bg-white border border-[#EBE0C8] p-4 text-left space-y-2 text-sm">
          <p><span className="text-[#6B6154]">{t('Restaurant :')}</span> <span className="font-semibold">{confirmation.location}</span></p>
          <p><span className="text-[#6B6154]">{t('Date :')}</span> <span className="font-semibold">{confirmation.date}</span></p>
          <p><span className="text-[#6B6154]">{t('Heure :')}</span> <span className="font-semibold">{confirmation.time}</span></p>
          <p><span className="text-[#6B6154]">{t('Invités :')}</span> <span className="font-semibold">{confirmation.guests}</span></p>
          <p><span className="text-[#6B6154]">{t('Nom :')}</span> <span className="font-semibold">{confirmation.name}</span></p>
        </div>
        <p className="text-xs text-[#6B6154] mt-4">{t('Le restaurant confirmera votre réservation par téléphone.')}</p>
        <Link
          to="/"
          data-testid="reservation-confirmation-home"
          className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#1F1A15] text-white font-bold text-sm leading-[3rem]"
        >
          {t("Retour à l'accueil")}
        </Link>
      </div>
    );
  }

  return (
    <div data-testid="reservation-page">
      <Header title="Réservez votre table" subtitle="Grillades & fruits de mer" />

      <div className="px-4 mt-4">
        <div className="rounded-2xl bg-[#FDF3E3] border border-[#EBE0C8] p-3.5 flex gap-3" data-testid="reservation-48h-notice">
          <AlertCircle size={20} className="text-[#E8862D] shrink-0 mt-0.5" />
          <p className="text-xs text-[#6B6154] leading-relaxed">
            {t('Les demandes de réservation en ligne doivent être faites au moins ')}<span className="font-bold text-[#1F1A15]">48{t(" heures à l'avance")}</span>.
          </p>
        </div>

        <form onSubmit={submit} className="mt-4 w-full min-w-0 rounded-2xl bg-white border border-[#EBE0C8] p-4 space-y-3" data-testid="reservation-form">
          <LocationSelect
            testId="reservation-location"
            value={form.location}
            onChange={(location) => setForm((current) => ({ ...current, location }))}
          />

          {!form.location ? (
            <p className="text-sm text-[#6B6154]">{t('chooseLocationToContinue')}</p>
          ) : (
          <div data-testid="reservation-details" className="min-w-0 space-y-3">
          <BusinessHoursCard testId="reservation-hours" />
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="text-xs font-bold text-[#6B6154]">{t('Date')}</span>
              <input
                data-testid="reservation-date"
                type="date"
                min={minDate}
                value={form.date}
                onChange={set('date')}
                required
                className="mt-1 w-full min-w-0 min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
              />
            </label>
            <label className="block min-w-0">
              <span className="text-xs font-bold text-[#6B6154]">{t('Heure')}</span>
              <input
                data-testid="reservation-time"
                type="time"
                lang={lang === 'fr' ? 'fr-CA' : 'en-GB'}
                step="60"
                value={form.time}
                onChange={set('time')}
                required
                min={reservationTimeRange?.min}
                max={reservationTimeRange?.max}
                disabled={!reservationTimeRange}
                className="mt-1 w-full min-w-0 min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base disabled:bg-[#F5EFE4]"
              />
            </label>
          </div>
          {form.date && !reservationTimeRange && (
            <p role="alert" data-testid="reservation-closed-day" className="text-sm text-[#8B1E2B]">
              {t('reservationClosedDay')}
            </p>
          )}

          <label className="block">
            <span className="text-xs font-bold text-[#6B6154]">{t("Nombre d'invités")}</span>
            <input
              data-testid="reservation-guests"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              step={1}
              required
              value={form.guests}
              onChange={set('guests')}
              className="mt-1 w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base"
            />
          </label>

          {user && <p className="text-xs text-[#6B6154]">{t('contactDetailsSavedToAccount')}</p>}
          <input data-testid="reservation-name" value={form.name} onChange={set('name')} required placeholder={t('Nom complet')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <input data-testid="reservation-phone" value={form.phone} onChange={set('phone')} required type="tel" inputMode="tel" placeholder={t('Téléphone')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <input data-testid="reservation-email" value={form.email} onChange={set('email')} type="email" inputMode="email" placeholder={t('Courriel (optionnel)')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <textarea
            data-testid="reservation-notes"
            value={form.notes}
            onChange={set('notes')}
            placeholder={t('Demandes spéciales (anniversaire, chaise haute…)')}
            rows={2}
            className="w-full rounded-xl border border-[#EBE0C8] px-3 py-2 text-base"
          />

          <button
            data-testid="table-reservation-submit"
            type="submit"
            disabled={sending || !reservationTimeRange}
            className="w-full min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {sending ? t('Envoi en cours…') : t('Réserver maintenant')}
          </button>
          </div>
          )}
        </form>
      </div>
    </div>
  );
}
