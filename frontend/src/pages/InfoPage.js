import { useState } from 'react';
import { MapPin, Phone, Wine, ExternalLink } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import BusinessHoursCard from '../components/BusinessHoursCard';
import { ACTIVE_LOCATION, LOCATIONS } from '../lib/locations';

export default function InfoPage() {
  const { t } = useLang();
  const [postalCode, setPostalCode] = useState('');
  const [origin, setOrigin] = useState('');
  const [searchMode, setSearchMode] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);
  const [params] = useSearchParams();
  const requestedSection = params.get('section');
  const section = ['about', 'support', 'locations'].includes(requestedSection) ? requestedSection : 'locations';

  const sectionTitle = section === 'about'
    ? 'aboutCasa'
    : section === 'support'
      ? 'support'
      : 'Nos restaurants';

  const findByPostalCode = (event) => {
    event.preventDefault();
    const normalized = postalCode.toUpperCase().replace(/\s/g, '');
    if (!/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(normalized)) {
      setLocationError(t('invalidPostalCode'));
      return;
    }
    setLocationError('');
    setOrigin(`${normalized.slice(0, 3)} ${normalized.slice(3)}`);
    setSearchMode('postal');
  };

  const findByCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError(t('locationPermissionError'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin(`${coords.latitude},${coords.longitude}`);
        setSearchMode('location');
        setLocating(false);
      },
      () => {
        setLocationError(t('locationPermissionError'));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ACTIVE_LOCATION.address)}${origin ? `&origin=${encodeURIComponent(origin)}` : ''}`;

  return (
    <div data-testid="info-page">
      <Header title={sectionTitle} subtitle="Casa Grecque" back backTo={requestedSection ? '/plus' : undefined} />

      <div className="px-4 mt-4 space-y-4">
        {section === 'about' && (
        <section data-testid="info-about" className="rounded-2xl bg-white border border-[#EBE0C8] p-5">
          <p className="text-[#E8862D] text-xs uppercase tracking-[0.25em] font-bold">{t('Depuis 1980')}</p>
          <h2 className="font-display text-xl font-bold text-[#1F1A15] mt-1">{t("L'authenticité du fait maison")}</h2>
          <p className="text-sm text-[#6B6154] mt-2 leading-relaxed">
            {t('Nous servons de la nourriture grecque authentique fraîchement préparée depuis 1980. À la Casa, nous vous invitons à apporter vos rires, vos histoires et les vins qui vous font vibrer — nous vous offrons le reste : des plats généreux de grillades et fruits de mer inspirés des traditions grecques et méditerranéennes.')}
          </p>
          <div className="mt-4 rounded-xl bg-[#FDF3E3] border border-[#EBE0C8] p-3.5 flex items-center gap-3">
            <Wine size={20} className="text-[#8B1E2B] shrink-0" />
            <p className="text-xs text-[#6B6154]">
              <span className="font-bold text-[#1F1A15]">{t('Apportez votre vin ou bière')}</span>{t(" — et profitez d'un merveilleux repas avec les amis et la famille!")}
            </p>
          </div>
        </section>
        )}

        {section === 'support' && <section data-testid="info-support" className="rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <h2 className="font-display text-lg font-bold text-[#1F1A15]">{t('support')}</h2>
          <p className="mt-1 text-sm text-[#6B6154]">{t('supportIntro')}</p>
          <div className="mt-3 space-y-2">
            <a
              href={`tel:${ACTIVE_LOCATION.phone.replace(/[^0-9]/g, '')}`}
              className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[#FBF7F0] px-3 text-sm"
            >
              <span className="font-semibold text-[#1F1A15]">{ACTIVE_LOCATION.city}</span>
              <span className="text-[#6B6154]">{ACTIVE_LOCATION.phone}</span>
            </a>
          </div>
        </section>
        }

        {section === 'locations' && <section data-testid="info-locations">
          <div className="rounded-2xl border border-[#EBE0C8] bg-white p-4" data-testid="location-finder">
            <h2 className="font-display text-lg font-bold text-[#1F1A15]">{t('locationFinderTitle')}</h2>
            <p className="mt-1 text-sm text-[#6B6154]">{t('locationFinderIntro')}</p>
            <button
              type="button"
              data-testid="use-current-location"
              onClick={findByCurrentLocation}
              disabled={locating}
              className="mt-3 w-full min-h-11 rounded-full bg-[#1F1A15] px-4 text-sm font-bold text-white disabled:opacity-60"
            >
              {locating ? t('findingLocation') : t('useMyLocation')}
            </button>
            <form onSubmit={findByPostalCode} className="mt-3 flex gap-2">
              <input
                data-testid="location-postal-code"
                value={postalCode}
                onChange={(event) => setPostalCode(event.target.value)}
                autoComplete="postal-code"
                maxLength={7}
                placeholder={t('postalCodePlaceholder')}
                aria-label={t('postalCode')}
                className="min-w-0 flex-1 min-h-11 rounded-xl border border-[#EBE0C8] px-3 text-sm uppercase"
              />
              <button
                type="submit"
                data-testid="find-by-postal-code"
                className="min-h-11 rounded-xl bg-[#E8862D] px-4 text-sm font-bold text-[#1F1A15]"
              >
                {t('findLocation')}
              </button>
            </form>
            {locationError && <p role="alert" className="mt-2 text-sm text-[#8B1E2B]">{locationError}</p>}
            {searchMode && (
              <div data-testid="nearest-location-result" className="mt-4 rounded-xl bg-[#FDF3E3] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#6B6154]">{t('closestAvailableLocation')}</p>
                <p className="mt-1 font-bold text-[#1F1A15]">{ACTIVE_LOCATION.city}</p>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="location-directions"
                  className="mt-2 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[#1F1A15]"
                >
                  <MapPin size={16} />{t('getDirections')}
                </a>
              </div>
            )}
          </div>

          <h2 className="mt-5 font-display text-xl font-bold text-[#1F1A15]">{t('Nos restaurants')}</h2>
          <div className="mt-3 space-y-3">
            {LOCATIONS.map((loc) => (
              <div
                key={loc.id}
                data-testid={`info-location-${loc.id}`}
                className={`rounded-2xl border p-4 ${loc.available ? 'border-[#EBE0C8] bg-white' : 'border-[#EBE0C8] bg-[#F5EFE4]'}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-[#1F1A15]">{loc.city}</p>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${loc.available ? 'bg-[#4A6741]/15 text-[#4A6741]' : 'bg-[#EBE0C8] text-[#6B6154]'}`}>
                    {t(loc.available ? 'availableNow' : 'unavailableNow')}
                  </span>
                </div>
                {loc.available ? (
                  <div className="mt-2 space-y-1.5 text-sm text-[#6B6154]">
                    <p className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-[#E8862D]" />{loc.address}</p>
                    <BusinessHoursCard compact showCutoff={false} testId={`info-location-hours-${loc.id}`} />
                    <a href={`tel:${loc.phone.replace(/[^0-9]/g, '')}`} data-testid={`info-call-${loc.id}`} className="flex items-center gap-2 font-semibold text-[#1F1A15]">
                      <Phone size={15} className="shrink-0 text-[#E8862D]" />{loc.phone}
                    </a>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#6B6154]">{t('temporarilyUnavailable')}</p>
                )}
              </div>
            ))}
          </div>
        </section>
        }

        {section === 'about' && <section className="rounded-2xl bg-[#E8862D] p-5 text-white">
          <p className="font-display font-bold text-lg">{t('Opportunité de franchise')}</p>
          <p className="text-white/85 text-sm mt-1">{t('Rejoignez la famille CASA.')}</p>
          <a
            href="https://mtyfranchising.com/fr/brands/casa-grecque-franchise/"
            target="_blank"
            rel="noopener"
            data-testid="franchise-link"
            className="inline-flex items-center gap-1.5 mt-3 text-[#1F1A15] font-bold text-sm"
          >
            {t('En savoir plus')} <ExternalLink size={14} />
          </a>
        </section>
        }

        {section === 'locations' && <section className="pb-2">
          <Link
            to="/admin"
            data-testid="admin-link"
            className="flex items-center justify-center gap-2 w-full min-h-12 rounded-2xl border border-[#EBE0C8] bg-white text-sm font-bold text-[#1F1A15] active:scale-[0.98] transition-transform"
          >
            {t('Accès restaurant (admin)')}
          </Link>
        </section>
        }
      </div>
    </div>
  );
}
