import { act } from 'react';
import { createRoot } from 'react-dom/client';
import MenuPage from './MenuPage';
import { fetchMenu } from '../api';
import { LangProvider } from '../context/LangContext';

let mockHistory;
let mockSetRoute;
let mockLocation;
const mockNavigate = (delta) => {
  if (delta === -1 && mockHistory.length > 1) {
    mockHistory.pop();
    mockSetRoute(mockHistory[mockHistory.length - 1]);
  }
};
jest.mock('../api', () => ({ fetchMenu: jest.fn() }));
jest.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
  useSearchParams: () => {
    const [route, setRoute] = require('react').useState(() => mockHistory[0]);
    mockSetRoute = setRoute;
    mockLocation = { state: route.state };
    return [route.params, (next, options = {}) => {
      const newRoute = { params: new URLSearchParams(next), state: options.state };
      if (options.replace) mockHistory[mockHistory.length - 1] = newRoute;
      else mockHistory.push(newRoute);
      setRoute(newRoute);
    }];
  },
  useLocation: () => mockLocation,
  useNavigate: () => mockNavigate,
}));
const mockAddItem = jest.fn();
jest.mock('../context/CartContext', () => ({ useCart: () => ({ addItem: mockAddItem }) }));
jest.mock('../context/FavoritesContext', () => ({ useFavorites: () => ({ favoriteIds: [], toggleFavorite: jest.fn() }) }));
jest.mock('../components/AppShell', () => ({ Header: () => null }));
jest.mock('../components/Media', () => ({ DishImage: () => null }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const categories = [
  { id: 'entrees', name: 'Entrées', description: 'Entrées', items: [
    { id: 'soupe', name: 'Soupe au poulet', description: '', price: 5 },
    { id: 'spanakopita', name: 'Spanakopita', description: '', price: 8 },
  ] },
  { id: 'grillades', name: 'Grillades', description: 'Grillades', items: [
    { id: 'brochette-poulet', name: 'Brochette de poulet', description: '', price: 15 },
  ] },
  { id: 'desserts', name: 'Desserts', description: 'Desserts', items: [
    { id: 'creme-brulee', name: 'Crème brûlée', description: '', price: 7 },
  ] },
];

async function renderMenu(lang) {
  mockHistory = [{ params: new URLSearchParams('cat=entrees'), state: null }];
  localStorage.setItem('cg_lang', lang);
  fetchMenu.mockResolvedValue({ categories });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(<LangProvider><MenuPage /></LangProvider>));
  const find = (id) => container.querySelector(`[data-testid="${id}"]`);
  const click = async (id) => act(async () => find(id).click());
  const search = async (value) => act(async () => {
    const input = find('menu-search');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const submit = async () => act(async () => find('menu-search').closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  const cleanup = async () => {
    await act(async () => root.unmount());
    container.remove();
    localStorage.removeItem('cg_lang');
  };
  return { find, click, search, submit, cleanup };
}

test('search offers partial, accent-insensitive and typo-tolerant suggestions across categories', async () => {
  const { find, click, search, cleanup } = await renderMenu('fr');
  try {
    await click('menu-search-open');
    expect(document.activeElement).toBe(find('menu-search'));
    await search('poul');
    expect(find('menu-suggestion-soupe')).not.toBeNull();
    expect(find('menu-suggestion-brochette-poulet')).not.toBeNull();
    await search('creme brulee');
    expect(find('menu-suggestion-creme-brulee')).not.toBeNull();
    await search('pouelt');
    expect(find('menu-suggestion-brochette-poulet')).not.toBeNull();
    await search('xyzqwerty');
    expect(find('menu-suggestion-soupe')).toBeNull();
    expect(find('menu-search-empty').textContent).toContain('Aucun plat');
  } finally {
    await cleanup();
  }
});

test('search result opens the existing item sheet and can be added to cart', async () => {
  const { find, click, search, cleanup } = await renderMenu('en');
  try {
    await click('menu-search-open');
    await search('spinach');
    expect(find('menu-suggestion-spanakopita').textContent).toContain('Spinach pie');
    await click('menu-suggestion-spanakopita');
    expect(document.activeElement).not.toBe(find('menu-search'));
    expect(find('item-sheet-price')).not.toBeNull();
    await click('add-to-cart-button');
    expect(mockAddItem).toHaveBeenCalledWith(categories[0].items[1], 1);
    expect(find('item-sheet-price')).toBeNull();
  } finally {
    await cleanup();
  }
});

test('submit hides the keyboard and returns to the selected category when no results exist', async () => {
  const { find, click, search, submit, cleanup } = await renderMenu('en');
  try {
    await click('menu-category-grillades');
    await click('menu-search-open');
    await search('xyzqwerty');
    expect(find('menu-search-empty').textContent).toContain('No dishes found');
    expect(find('menu-search-return')).toBeNull();
    await submit();
    expect(document.activeElement).not.toBe(find('menu-search'));
    await click('menu-search-return');
    expect(find('menu-search-screen')).toBeNull();
    expect(find('menu-item-brochette-poulet')).not.toBeNull();
    expect(find('menu-item-soupe')).toBeNull();
    expect(mockHistory).toHaveLength(2);
  } finally {
    await cleanup();
  }
});

test('browser back closes search without changing category', async () => {
  const { find, click, cleanup } = await renderMenu('fr');
  try {
    await click('menu-category-grillades');
    await click('menu-search-open');
    await act(async () => mockNavigate(-1));
    expect(find('menu-search-screen')).toBeNull();
    expect(find('menu-item-brochette-poulet')).not.toBeNull();
  } finally {
    await cleanup();
  }
});

test('search background stays full-screen during keyboard viewport resizing', async () => {
  const originalViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport');
  const viewport = new EventTarget();
  viewport.height = 800;
  viewport.offsetTop = 0;
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  const { find, click, cleanup } = await renderMenu('fr');
  try {
    await click('menu-search-open');
    viewport.height = 232;
    await act(async () => viewport.dispatchEvent(new Event('resize')));
    const screen = find('menu-search-screen');
    expect(screen.classList.contains('inset-0')).toBe(true);
    expect(screen.style.height).toBe('');
    expect(screen.firstElementChild.style.height).toBe('232px');
  } finally {
    await cleanup();
    if (originalViewport) Object.defineProperty(window, 'visualViewport', originalViewport);
    else delete window.visualViewport;
  }
});
