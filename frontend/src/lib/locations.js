export const ACTIVE_LOCATION = {
  id: 'montreal-sherbrooke',
  city: 'Montréal (Sherbrooke Est)',
  address: '5787 Rue Sherbrooke E, Montréal, QC, H1N 3R5',
  phone: '(514) 899-5373',
  hours: 'restaurantHours',
  available: true,
};

export const UNAVAILABLE_LOCATIONS = [
  { id: 'montreal-plateau', city: 'Montréal (Plateau)', available: false },
  { id: 'laval', city: 'Laval', available: false },
  { id: 'quebec', city: 'Québec', available: false },
  { id: 'longueuil', city: 'Longueuil', available: false },
];

export const LOCATIONS = [ACTIVE_LOCATION, ...UNAVAILABLE_LOCATIONS];
