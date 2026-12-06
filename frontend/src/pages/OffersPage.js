import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { toast } from 'sonner';
import { fetchPromos, joinClub } from '../api';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import { PromoCard, PROMO_LINKS } from '../components/Media';

export default function OffersPage() {
  const { t } = useLang();
  const [promos, setPromos] = useState(null);
  const [form, setForm] = useState({ name: '', email: '' });
  const [joined, setJoined] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchPromos().then((d) => setPromos(d.promos)).catch(() => setPromos([]));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error(t('Nom et courriel sont requis.'));
      return;
    }
    setSending(true);
    try {
      const res = await joinClub({ name: form.name.trim(), email: form.email.trim() });
      toast.success(t(res.message));
      setJoined(true);
    } catch {
      toast.error(t("L'inscription n'a pas fonctionné. Réessayez."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div data-testid="offers-page">
      <Header title="Offres et promotions" subtitle="Club Casa" />

      <div className="px-4 mt-4 space-y-4">
        {!promos && [1, 2].map((i) => <div key={i} className="h-48 rounded-2xl bg-[#F5EFE4] animate-pulse" />)}

        {promos?.map((p) => (
          <PromoCard key={p.id} promo={p} to={PROMO_LINKS[p.id]} testid={`promo-card-${p.id}`} />
        ))}

        <div className="rounded-2xl bg-[#E8862D] p-5 text-white" data-testid="club-casa-card">
          <div className="flex items-center gap-2 mb-1">
            <Users size={18} className="text-white" />
            <p className="font-display font-bold text-lg">{t("S'inscrire au Club Casa")}</p>
          </div>
          <p className="text-white/85 text-sm">{t('Pour recevoir des offres exclusives.')}</p>
          {joined ? (
            <p data-testid="club-joined" className="mt-4 text-white font-bold text-sm">
              {t('Bienvenue au Club Casa! Vous recevrez nos offres exclusives.')}
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3" data-testid="club-form">
              <input
                data-testid="club-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
                placeholder={t('Nom complet')}
                className="w-full min-h-12 rounded-xl border border-white/20 bg-white/10 px-3 text-base text-white placeholder:text-white/50"
              />
              <input
                data-testid="club-email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                type="email"
                inputMode="email"
                placeholder={t('Courriel')}
                className="w-full min-h-12 rounded-xl border border-white/20 bg-white/10 px-3 text-base text-white placeholder:text-white/50"
              />
              <button
                data-testid="club-signup-submit"
                type="submit"
                disabled={sending}
                className="w-full min-h-12 rounded-full bg-[#1F1A15] text-white font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {sending ? t('Inscription…') : t("S'inscrire")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
