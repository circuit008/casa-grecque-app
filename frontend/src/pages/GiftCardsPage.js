import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { toast } from 'sonner';
import { fetchGiftCards } from '../api';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import { LOGO_WHITE } from '../lib/images';

export default function GiftCardsPage() {
  const { t } = useLang();
  const [amounts, setAmounts] = useState([]);
  const [selected, setSelected] = useState(50);
  const [bought, setBought] = useState(false);

  useEffect(() => {
    fetchGiftCards().then((d) => setAmounts(d.amounts)).catch(() => setAmounts([25, 50, 75, 100]));
  }, []);

  const buy = () => {
    setBought(true);
    toast.success(t('Carte-cadeau de {amount} $ achetée (démo)!', { amount: selected }));
  };

  return (
    <div data-testid="giftcards-page">
      <Header title="Cartes-cadeaux" subtitle="L'idée cadeau parfaite" back backTo="/menu" />

      <div className="px-4 mt-5">
        <div className="rounded-3xl overflow-hidden shadow-lg cg-rise" data-testid="giftcard-visual">
          <div className="grid grid-cols-2 h-44">
            <div className="bg-[#FDF3E3] flex items-center justify-center p-4" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #EBE0C8 0, #EBE0C8 1px, transparent 1px, transparent 12px)' }}>
              <p className="font-logo font-bold text-[#1F1A15] text-lg tracking-wide">{t('CARTE CADEAU')}</p>
            </div>
            <div className="bg-[#E8862D] flex flex-col items-center justify-center p-4">
              <img src={LOGO_WHITE} alt="Casa Grecque" className="w-full max-w-[150px] h-auto" />
              <p className="text-white/90 text-2xl font-bold mt-2">{selected} $</p>
            </div>
          </div>
        </div>

        <p className="text-sm text-[#6B6154] mt-4 text-center">
          {t('Offrez une carte-cadeau Casa Grecque et créez des souvenirs gourmands avec vos proches!')}
        </p>

        <p className="font-display font-bold text-[#1F1A15] mt-6 mb-2">{t('Choisissez un montant')}</p>
        <div className="grid grid-cols-4 gap-2">
          {amounts.map((a) => (
            <button
              key={a}
              data-testid={`giftcard-amount-${a}`}
              onClick={() => { setSelected(a); setBought(false); }}
              className={`min-h-12 rounded-xl font-bold text-sm transition-colors ${
                selected === a ? 'bg-[#1F1A15] text-white' : 'bg-white border border-[#EBE0C8] text-[#6B6154]'
              }`}
            >
              {a} $
            </button>
          ))}
        </div>

        <button
          data-testid="giftcard-buy"
          onClick={buy}
          className="w-full mt-5 min-h-12 rounded-full bg-[#E8862D] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Gift size={17} /> {t('Acheter — {amount} $', { amount: selected })}
        </button>

        {bought && (
          <div data-testid="giftcard-success" className="mt-4 rounded-2xl bg-[#FDF3E3] border border-[#EBE0C8] p-4 text-center cg-rise">
            <p className="font-bold text-[#1F1A15]">{t('Carte-cadeau de {amount} $ prête!', { amount: selected })}</p>
            <p className="text-xs text-[#6B6154] mt-1">{t('Mode démo — aucun paiement réel. Un lien serait envoyé par courriel.')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
