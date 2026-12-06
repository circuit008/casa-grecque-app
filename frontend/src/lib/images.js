// ---------------------------------------------------------------------------------------------
// REMOTE IMAGES — page artwork and menu photography managed in Supabase Storage (public bucket "images").
//
//  * Dish, category and promo pictures come from the API (paths in backend/seed_data.py).
//  * Remote banners, page logos and kids-menu artwork are listed below.
//  * To swap a picture: Supabase dashboard -> Storage -> images -> upload a new file with the SAME
//    name (e.g. banners/home-gift-cards-mobile.webp). No code change needed.
//  * To move to another bucket/project, change IMAGES_BASE only.
//  (Header wordmark and app icons stay in frontend/public on the app's own domain.)
// ---------------------------------------------------------------------------------------------
export const IMAGES_BASE = 'https://cmanrpiobflbkwiqjanr.supabase.co/storage/v1/object/public/images';

/** Public URL of a file in the bucket, e.g. img('brand/casa-grecque-logo-white.png'). */
export const img = (path) => `${IMAGES_BASE}/${path}`;

// Brand
export const LOGO_WHITE = img('brand/casa-grecque-logo-white.png'); // white wordmark for page content
export const LOGO_BLACK = img('brand/casa-grecque-logo-black.png'); // shown on dishes without a photo
// Square logo tile the database uses for dishes without a photo (see LOGO_TILE in seed_data.py)
export const LOGO_TILE_FILE = 'brand/logo-tile-no-photo.png';

// Home page rotating banners: tall artwork for phones, wide artwork for desktop (>= 768 px)
export const BANNERS = {
  giftCards: { mobile: img('banners/home-gift-cards-mobile.webp'), desktop: img('banners/home-gift-cards-desktop.webp') },
  familyBundles: { mobile: img('banners/home-family-bundles-mobile.webp'), desktop: img('banners/home-family-bundles-desktop.webp') },
  groupEvents: { mobile: img('banners/home-group-events-mobile.webp'), desktop: img('banners/home-group-events-desktop.webp') },
  catering: { mobile: img('banners/home-catering-mobile.webp'), desktop: img('banners/home-catering-desktop.webp') },
};

// Kids menu page
export const KIDS_HERO = img('banners/kids-menu-hero.webp');
export const KIDS_LINKS = {
  menu: img('kids/link-full-menu.webp'),
  drinks: img('menu/categories/boissons.webp'),
  desserts: img('menu/categories/desserts.webp'),
};
