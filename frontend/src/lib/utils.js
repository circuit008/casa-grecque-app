import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Turns an API error into a safe, readable message (422 validation details are arrays).
const FIELD_LABELS = { email: 'courriel', phone: 'téléphone', name: 'nom', location: 'restaurant', date: 'date', time: 'heure', pickup_time: 'heure de cueillette', event_date: "date de l'événement", guests: 'nombre de personnes', notes: 'notes', password: 'mot de passe' };
export function apiErrorMessage(err, fallback) {
  const status = err?.response?.status;
  const d = err?.response?.data?.detail;
  if (status === 429) return 'Trop de requêtes. Réessayez dans quelques instants.';
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d.length) {
    const field = d[0]?.loc?.[d[0].loc.length - 1];
    return `Champ invalide : ${FIELD_LABELS[field] || field || 'formulaire'}.`;
  }
  return fallback;
}
