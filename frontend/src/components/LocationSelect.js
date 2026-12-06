import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Phone } from 'lucide-react';
import { useLang } from '../context/LangContext';
import { ACTIVE_LOCATION, LOCATIONS, UNAVAILABLE_LOCATIONS } from '../lib/locations';

export default function LocationSelect({ value, onChange, testId }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const labelId = `${testId}-label`;
  const optionsId = `${testId}-options`;
  const selectedLocation = LOCATIONS.find((location) => location.available && location.city === value);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <section data-testid="location-selection" className="w-full min-w-0 space-y-3">
      <div className="w-full min-w-0">
        <span id={labelId} className="mb-1 block text-xs font-bold text-[#6B6154]">{t('chooseCasaFirst')}</span>
        <div ref={containerRef} className="w-full min-w-0">
          <button
            ref={triggerRef}
            data-testid={testId}
            type="button"
            role="combobox"
            aria-labelledby={labelId}
            aria-controls={optionsId}
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-required="true"
            onClick={() => setOpen((current) => !current)}
            className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[#EBE0C8] bg-white px-3 text-left text-sm"
          >
            <span className={`min-w-0 truncate ${selectedLocation ? 'text-[#1F1A15]' : 'text-[#6B6154]'}`}>
              {selectedLocation?.city || t('chooseRestaurantPlaceholder')}
            </span>
            <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-[#6B6154] transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div
              id={optionsId}
              role="listbox"
              aria-labelledby={labelId}
              className="mt-1 max-h-40 w-full min-w-0 touch-pan-y overflow-y-auto overscroll-contain rounded-xl border border-[#EBE0C8] bg-white py-1 shadow-sm"
            >
              {LOCATIONS.map((location) => {
                const isSelected = location.available && location.city === value;
                return (
                  <button
                    key={location.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={!location.available}
                    disabled={!location.available}
                    data-testid={`${testId}-option-${location.id}`}
                    onClick={() => {
                      onChange(location.city);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 px-3 py-2 text-left text-sm text-[#1F1A15] enabled:hover:bg-[#FBF7F0] disabled:cursor-not-allowed disabled:text-[#9B9184]"
                  >
                    <span className="min-w-0 break-words">{location.city}</span>
                    {!location.available && <span className="shrink-0 text-[10px]">{t('unavailableNow')}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-[#6B6154]">
        {t('otherLocationsUnavailable', {
          locations: UNAVAILABLE_LOCATIONS.map((location) => location.city).join(', '),
        })}
      </p>

      {value === ACTIVE_LOCATION.city && (
        <div data-testid="selected-location-details" className="rounded-xl bg-[#FBF7F0] p-3 text-xs text-[#6B6154]">
          <p className="flex items-start gap-2 font-semibold text-[#1F1A15]">
            <MapPin size={15} className="mt-0.5 shrink-0 text-[#E8862D]" />
            {ACTIVE_LOCATION.address}
          </p>
          <a href={`tel:${ACTIVE_LOCATION.phone.replace(/[^0-9+]/g, '')}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-[#1F1A15]">
            <Phone size={14} className="shrink-0 text-[#E8862D]" />{ACTIVE_LOCATION.phone}
          </a>
        </div>
      )}
    </section>
  );
}
