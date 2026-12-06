import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, ChevronRight, Cookie, Facebook, Heart, Instagram, Languages, LifeBuoy, LogOut, User,
  MapPin, Receipt, ShieldCheck, UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '../components/AppShell';
import { logout } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

function MoreLink({ to, icon: Icon, label, detail }) {
  const { t } = useLang();
  return (
    <Link
      to={to}
      className="flex min-h-14 items-center gap-3 border-b border-[#F1E9DD] py-3 last:border-b-0"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF3E3] text-[#E8862D]">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#1F1A15]">{t(label)}</span>
        {detail && <span className="mt-0.5 block text-xs text-[#6B6154]">{t(detail)}</span>}
      </span>
      <ChevronRight size={17} className="shrink-0 text-[#9A8D7D]" />
    </Link>
  );
}

function MoreSection({ title, children }) {
  const { t } = useLang();
  return (
    <section className="rounded-2xl border border-[#EBE0C8] bg-white px-4">
      <h2 className="pt-4 font-display text-base font-bold text-[#1F1A15]">{t(title)}</h2>
      {children}
    </section>
  );
}

export default function MorePage() {
  const { user, loading, signOut } = useAuth();
  const { lang, setLang, t } = useLang();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      signOut();
      toast.success(t('Déconnecté'));
    } catch {
      toast.error(t('Une erreur est survenue.'));
    } finally {
      setSigningOut(false);
    }
  };

  const facebookUrl = process.env.REACT_APP_FACEBOOK_URL || 'https://www.facebook.com/ClubCasaGrecque/';
  const instagramUrl = process.env.REACT_APP_INSTAGRAM_URL || 'https://www.instagram.com/casagrecqueofficiel/';

  return (
    <div data-testid="more-page">
      <Header
        title="more"
        right={
          !loading && !user ? (
            <Link
              to="/compte"
              data-testid="more-signin-button"
              className="flex min-h-10 items-center rounded-full border border-white/70 bg-white/15 px-1 text-[11px] font-bold text-white"
            >
              {t('Connexion')}
            </Link>
          ) : null
        }
      />

      <div className="space-y-4 px-4 pb-6 pt-4">
        {loading ? (
          <div className="h-20 animate-pulse rounded-2xl bg-[#F5EFE4]" data-testid="more-auth-loading" />
        ) : user ? (
          <section data-testid="more-profile" className="flex items-center gap-3 rounded-2xl border border-[#EBE0C8] bg-white p-4">
            {user.picture ? (
              <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-12 w-12 rounded-full bg-[#F5EFE4] object-cover" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF3E3] text-lg font-bold text-[#E8862D]">
                {(user.name || user.email || '?').charAt(0).toUpperCase()}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-[#1F1A15]">{user.name || t('welcomeBack')}</span>
              <span className="block truncate text-xs text-[#6B6154]">{user.email}</span>
            </span>
            <button
              type="button"
              data-testid="more-signout-button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label={t('signOut')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5EFE4] text-[#8B1E2B] disabled:opacity-50"
            >
              <LogOut size={17} />
            </button>
          </section>
        ) : null}

        <MoreSection title="yourAccount">
          <MoreLink to="/compte/details" icon={User} label="accountDetails" detail="accountDetailsDetail" />
          <MoreLink to="/commandes" icon={Receipt} label="orderHistory" detail="orderHistoryDetail" />
          <MoreLink to="/favoris" icon={Heart} label="favorites" />
        </MoreSection>

        <MoreSection title="yourCasa">
          <MoreLink to="/infos?section=locations" icon={MapPin} label="addresses" />
          <MoreLink to="/infos?section=about" icon={BookOpen} label="aboutCasa" />
          <MoreLink to="/infos?section=support" icon={LifeBuoy} label="support" />
        </MoreSection>

        <MoreSection title="information">
          <MoreLink to="/allergenes" icon={UtensilsCrossed} label="foodAllergens" />
          <MoreLink to="/legal?section=privacy" icon={ShieldCheck} label="privacyPolicy" />
          <MoreLink to="/legal?section=terms" icon={BookOpen} label="termsOfUse" />
          <MoreLink to="/legal?section=cookies" icon={Cookie} label="cookieAdPolicy" />
          <MoreLink to="/legal?section=settings" icon={Cookie} label="cookieSettings" />
        </MoreSection>

        <section className="rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <h2 className="font-display text-base font-bold text-[#1F1A15]">{t('socialMedia')}</h2>
          <div className="mt-3 flex gap-3">
            {[
              { label: 'Facebook', Icon: Facebook, url: facebookUrl },
              { label: 'Instagram', Icon: Instagram, url: instagramUrl },
            ].map(({ label, Icon, url }) => url ? (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDF3E3] text-[#1F1A15]"
              >
                <Icon size={19} />
              </a>
            ) : (
              <span key={label} aria-label={`${label} ${t('officialLinksPending')}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5EFE4] text-[#9A8D7D]">
                <Icon size={19} />
              </span>
            ))}
          </div>
          {!facebookUrl && !instagramUrl && <p className="mt-2 text-xs text-[#6B6154]">{t('officialLinksPending')}</p>}
        </section>

        <section className="rounded-2xl border border-[#EBE0C8] bg-white p-4 text-center">
          <p className="text-sm font-bold text-[#1F1A15]">{t('language')}</p>
          <p className="mt-1 text-xs text-[#6B6154]">{t('chooseLanguage')}</p>
          <button
            type="button"
            data-testid="lang-toggle"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#EBE0C8] bg-[#FBF7F0] px-5 text-sm font-bold text-[#1F1A15]"
            aria-label={t('Changer la langue')}
          >
            <Languages size={17} /> {lang === 'fr' ? 'English' : 'Français'}
          </button>
        </section>

        <footer className="pb-2 pt-1 text-center text-xs text-[#8A7E70]">
          <p>© {new Date().getFullYear()} Casa Grecque · {t('allRightsReserved')}</p>
          <p className="mt-1">{t('appVersion', { version: '0.1.0' })}</p>
        </footer>
      </div>
    </div>
  );
}
