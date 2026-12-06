import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { getPaymentStatus } from '../api';
import { updateOrderStatus } from '../lib/orderHistory';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';

export default function PaymentResultPage({ success }) {
  const { t } = useLang();
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const [expired, setExpired] = useState(false);
  const attempts = useRef(0);

  useEffect(() => {
    if (!success || !sessionId) return;
    const poll = async () => {
      try {
        const res = await getPaymentStatus(sessionId);
        if (res.payment_status === 'paid') {
          setResult(res);
          updateOrderStatus(res.order_number, 'paid', 'confirmée');
        } else if (attempts.current < 20) {
          attempts.current += 1;
          setTimeout(poll, 2000);
        } else {
          setFailed(true);
        }
      } catch (err) {
        setExpired(err.response?.data?.detail === 'Cette commande est annulée ou expirée. Veuillez recommencer.');
        setFailed(true);
      }
    };
    poll();
  }, [success, sessionId]);

  if (!success) {
    return (
      <>
        <Header title="Paiement" />
        <div data-testid="payment-cancel" className="px-4 pt-20 text-center cg-rise">
          <XCircle size={64} className="mx-auto text-[#8B1E2B]" />
          <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Paiement annulé')}</h2>
          <p className="text-sm text-[#6B6154] mt-2">{t("Aucun montant n'a été débité. Votre commande n'a pas été payée.")}</p>
          <Link to="/panier" data-testid="payment-cancel-back" className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#1F1A15] text-white font-bold text-sm leading-[3rem]">
            {t('Retour au panier')}
          </Link>
        </div>
      </>
    );
  }

  return (
    <div data-testid="payment-success">
      <Header title="Paiement" />
      <div className="px-4 pt-16 text-center cg-rise">
        {result ? (
          <>
            <CheckCircle2 size={64} className="mx-auto text-[#4A6741]" />
            <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Paiement confirmé!')}</h2>
            <p className="text-sm text-[#6B6154] mt-2">
              {t('Votre commande {number} est payée et confirmée.', { number: result.order_number })}
            </p>
            <p className="text-[11px] text-[#6B6154] mt-3">{t("Mode démo — aucune vraie transaction n'a eu lieu.")}</p>
            <Link to="/commandes" data-testid="payment-success-orders" className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#1F1A15] text-white font-bold text-sm leading-[3rem]">
              {t('Voir mes commandes')}
            </Link>
          </>
        ) : failed ? (
          <>
            <XCircle size={64} className="mx-auto text-[#8B1E2B]" />
            <h2 className="font-display text-2xl font-bold text-[#1F1A15] mt-4">{t('Confirmation impossible')}</h2>
            <p className="text-sm text-[#6B6154] mt-2">
              {t(expired ? 'Cette commande est annulée ou expirée. Veuillez recommencer.' : "Le statut du paiement n'a pas pu être vérifié. Réessayez dans un instant.")}
            </p>
            <Link to={expired ? '/menu' : '/'} data-testid="payment-failed-home" className="inline-block mt-6 min-h-12 px-8 rounded-full bg-[#1F1A15] text-white font-bold text-sm leading-[3rem]">
              {t(expired ? 'Retour au menu' : "Retour à l'accueil")}
            </Link>
          </>
        ) : (
          <>
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-[#EBE0C8] border-t-[#E8862D] animate-spin" />
            <p className="text-sm text-[#6B6154] mt-4" data-testid="payment-verifying">{t('Vérification du paiement…')}</p>
          </>
        )}
      </div>
    </div>
  );
}
