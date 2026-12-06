import { useSearchParams } from 'react-router-dom';
import { Cookie, ShieldCheck, BookOpen } from 'lucide-react';
import { Header } from '../components/AppShell';
import { useLang } from '../context/LangContext';

const SECTIONS = {
  privacy: { title: 'privacyPolicy', icon: ShieldCheck, body: 'privacyTextPending' },
  terms: { title: 'termsOfUse', icon: BookOpen, body: 'termsTextPending' },
  cookies: { title: 'cookieAdPolicy', icon: Cookie, body: 'cookiePolicyTextPending' },
  settings: { title: 'cookieSettings', icon: Cookie, body: 'cookieSettingsText' },
};

export default function LegalPage() {
  const [params] = useSearchParams();
  const { t } = useLang();
  const requestedSection = params.get('section');
  const sectionKey = SECTIONS[requestedSection] ? requestedSection : 'privacy';
  const section = SECTIONS[sectionKey];
  const Icon = section.icon;

  return (
    <div data-testid="legal-page">
      <Header title={section.title} back backTo="/plus" />
      <div className="px-4 pt-4">
        <section className="rounded-2xl border border-[#EBE0C8] bg-white p-5" data-testid={`legal-section-${sectionKey}`}>
          <div className="flex items-center gap-2 text-[#E8862D]">
            <Icon size={20} />
            <h2 className="font-display text-lg font-bold text-[#1F1A15]">{t(section.title)}</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#6B6154]">{t(section.body)}</p>
          {sectionKey === 'settings' && (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-[#FBF7F0] p-3">
                <p className="text-sm font-bold text-[#1F1A15]">{t('requiredCookies')}</p>
                <p className="mt-1 text-xs text-[#6B6154]">{t('requiredCookiesDetail')}</p>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] p-3">
                <p className="text-sm font-bold text-[#1F1A15]">{t('optionalCookies')}</p>
                <p className="mt-1 text-xs text-[#6B6154]">{t('optionalCookiesDetail')}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
