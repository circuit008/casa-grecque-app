import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '../lib/utils';
import { fetchCatering, submitCateringRequest } from '../api';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';

const fmt = (n) => `${Number(n).toFixed(2).replace('.', ',')} $`;

export default function CateringPage() {
  const { t, content } = useLang();
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState('forfaits');
  const [form, setForm] = useState({ name: '', phone: '', email: '', event_date: '', guests: 20, event_type: 'Anniversaire', notes: '' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    fetchCatering().then((d) => setCategories(d.categories)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.event_date) {
      toast.error(t('Nom, téléphone et date sont requis.'));
      return;
    }
    setSending(true);
    try {
      const res = await submitCateringRequest({ ...form, guests: Number(form.guests), name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || null, notes: form.notes.trim() || null });
      setDone(res.request);
    } catch (err) {
      toast.error(t(apiErrorMessage(err, "La demande n'a pas pu être envoyée.")));
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div data-testid="catering-confirmation" className="px-4 pt-16 pb-8 text-center cg-rise">
        <CheckCircle2 size={64} className="mx-auto text-[#4A6741]" />
        <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Demande envoyée!')}</h2>
        <p className="text-sm text-[#6B6154] mt-2">{t('Référence')} <span className="font-bold text-[#1F1A15]">{done.reference}</span></p>
        <div className="mt-6 rounded-2xl bg-white border border-[#EBE0C8] p-4 text-left space-y-2 text-sm">
          <p><span className="text-[#6B6154]">{t('Événement :')}</span> <span className="font-semibold">{t(done.event_type)}</span></p>
          <p><span className="text-[#6B6154]">{t('Date :')}</span> <span className="font-semibold">{done.event_date}</span></p>
          <p><span className="text-[#6B6154]">{t('Invités :')}</span> <span className="font-semibold">{done.guests}</span></p>
        </div>
        <p className="text-xs text-[#6B6154] mt-4">{t('Notre équipe traiteur vous contactera sous peu.')}</p>
      </div>
    );
  }

  return (
    <div data-testid="catering-page">
      <Header title="Le Traiteur" subtitle="Événements et groupes" back backTo="/menu" />

      <div className="px-4 mt-4">
        <div className="rounded-2xl bg-[#E8862D] p-5 text-white">
          <p className="font-display font-bold text-lg">{t('Planifiez-vous un événement?')}</p>
          <p className="text-white/90 text-sm mt-1">{t('Menu personnalisé ou forfaits clé en main — « comme à la Casa », où que vous soyez!')}</p>
        </div>

        <h2 className="font-display text-xl font-bold text-[#1F1A15] mt-6 mb-3">{t('Notre menu traiteur')}</h2>
        <div className="space-y-2">
          {categories.map((cat) => (
            <div key={cat.slug} className="rounded-2xl bg-white border border-[#EBE0C8] overflow-hidden">
              <button
                data-testid={`catering-cat-${cat.slug}`}
                onClick={() => setOpen(open === cat.slug ? null : cat.slug)}
                className="w-full flex items-center justify-between px-4 py-3.5"
              >
                <p className="font-bold text-sm text-[#1F1A15]">{content('cateringCategory', cat.slug, cat.name)}</p>
                {open === cat.slug ? <ChevronUp size={18} className="text-[#E8862D]" /> : <ChevronDown size={18} className="text-[#6B6154]" />}
              </button>
              {open === cat.slug && (
                <div className="px-4 pb-3 space-y-3 border-t border-[#EBE0C8] pt-3">
                  {cat.items.map((item) => (
                    <div key={item.slug} className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#1F1A15]">{content('cateringItem', item.slug, item.name)}</p>
                        {item.description && <p className="text-xs text-[#6B6154] mt-0.5 leading-relaxed">{content('cateringDescription', item.slug, t(item.description))}</p>}
                      </div>
                      <p className="font-bold text-sm text-[#E8862D] whitespace-nowrap">{fmt(item.price)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <h2 className="font-display text-xl font-bold text-[#1F1A15] mt-6 mb-3">{t('Demande pour groupe')}</h2>
        <form onSubmit={submit} className="rounded-2xl bg-white border border-[#EBE0C8] p-4 space-y-3" data-testid="catering-form">
          <input data-testid="catering-name" value={form.name} onChange={set('name')} required placeholder={t('Nom complet')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <input data-testid="catering-phone" value={form.phone} onChange={set('phone')} required type="tel" inputMode="tel" placeholder={t('Téléphone')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <input data-testid="catering-email" value={form.email} onChange={set('email')} type="email" inputMode="email" placeholder={t('Courriel (optionnel)')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-[#6B6154]">{t("Date de l'événement")}</span>
              <input data-testid="catering-date" type="date" value={form.event_date} onChange={set('event_date')} required className="mt-1 w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#6B6154]">{t('Invités')}</span>
              <input data-testid="catering-guests" type="number" min="1" max="500" value={form.guests} onChange={set('guests')} required className="mt-1 w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-bold text-[#6B6154]">{t("Type d'événement")}</span>
            <select data-testid="catering-type" value={form.event_type} onChange={set('event_type')} className="mt-1 w-full min-h-12 rounded-xl border border-[#EBE0C8] bg-white px-3 text-base">
              {['Anniversaire', 'Bureau / corporatif', 'Mariage', 'Fête de famille', 'Autre'].map((type) => <option key={type} value={type}>{t(type)}</option>)}
            </select>
          </label>
          <textarea data-testid="catering-notes" value={form.notes} onChange={set('notes')} placeholder={t('Détails, allergies, demandes spéciales…')} rows={2} className="w-full rounded-xl border border-[#EBE0C8] px-3 py-2 text-base" />
          <button data-testid="catering-submit" type="submit" disabled={sending} className="w-full min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60">
            {sending ? t('Envoi…') : t('Envoyer la demande')}
          </button>
        </form>
      </div>
    </div>
  );
}
