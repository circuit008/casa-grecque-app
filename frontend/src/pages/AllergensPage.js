import { AlertTriangle, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from '../components/AppShell';
import { useLang } from '../context/LangContext';

const INGREDIENT_GROUPS = [
  ['seafood', 'seafoodExamples'],
  ['dairy', 'dairyExamples'],
  ['wheat', 'wheatExamples'],
];

export default function AllergensPage() {
  const { lang, t } = useLang();
  const officialGuide = lang === 'fr'
    ? 'https://casagrecque.ca/wp-content/uploads/2023/01/CG23_DIG_002_VALEURS_ALLERGENES_WEBSITE_JAN23_FR.pdf'
    : 'https://casagrecque.ca/wp-content/uploads/2023/03/CG23_DIG_002_VALEURS_ALLERGENES_WEBSITE_JAN23_EN.pdf';

  return (
    <div data-testid="allergens-page">
      <Header title="foodAllergens" back backTo="/plus" />
      <div className="space-y-4 px-4 pt-4">
        <section className="rounded-2xl border border-[#E8C9A6] bg-[#FFF6E9] p-4" data-testid="allergen-warning">
          <div className="flex items-start gap-3">
            <AlertTriangle size={21} className="mt-0.5 shrink-0 text-[#A85313]" />
            <div>
              <h2 className="font-bold text-[#1F1A15]">{t('allergenNoticeTitle')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6154]">{t('allergenNoticeBody')}</p>
            </div>
          </div>
        </section>

        <a
          href={officialGuide}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="official-allergen-guide"
          className="flex min-h-12 items-center justify-center rounded-full bg-[#1F1A15] px-4 text-sm font-bold text-white"
        >
          {t('officialAllergenGuide')}
        </a>

        <section className="rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <h2 className="font-display text-lg font-bold text-[#1F1A15]">{t('ingredientHighlights')}</h2>
          <p className="mt-1 text-sm text-[#6B6154]">{t('ingredientHighlightsDetail')}</p>
          <div className="mt-3 space-y-3">
            {INGREDIENT_GROUPS.map(([title, detail]) => (
              <div key={title} className="rounded-xl bg-[#FBF7F0] p-3">
                <h3 className="text-sm font-bold text-[#1F1A15]">{t(title)}</h3>
                <p className="mt-1 text-sm text-[#6B6154]">{t(detail)}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#6B6154]">{t('crossContactNotice')}</p>
        </section>

        <Link to="/infos?section=support" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1F1A15] px-4 text-sm font-bold text-white">
          <MapPin size={17} /> {t('contactRestaurant')}
        </Link>
      </div>
    </div>
  );
}
