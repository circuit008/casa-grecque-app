import { act } from 'react';
import { createRoot } from 'react-dom/client';
import MenuPage from './MenuPage';
import { fetchMenu } from '../api';
import { LangProvider } from '../context/LangContext';

jest.mock('../api', () => ({ fetchMenu: jest.fn() }));
jest.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }) => <a href={to} {...props}>{children}</a>,
  useSearchParams: () => {
    const [params, setParams] = require('react').useState(() => new URLSearchParams('cat=entrees'));
    return [params, (next) => setParams(new URLSearchParams(next))];
  },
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
  localStorage.setItem('cg_lang', lang);
  fetchMenu.mockResolvedValue({ categories });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(<LangProvider><MenuPage /></LangProvider>));
  const find = (id) => container.querySelector(`[data-testid="${id}"]`);
  const search = async (value) => act(async () => {
    const input = find('menu-search');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const cleanup = async () => {
    await act(async () => root.unmount());
    container.remove();
    localStorage.removeItem('cg_lang');
  };
  return { find, search, cleanup };
}

test('search finds dishes across categories and restores browsing when cleared', async () => {
  const { find, search, cleanup } = await renderMenu('fr');
  try {
    await search('  POULET  ');
    expect(find('menu-item-soupe')).not.toBeNull();
    expect(find('menu-item-brochette-poulet')).not.toBeNull();
    await act(async () => find('add-item-brochette-poulet').click());
    expect(mockAddItem).toHaveBeenCalledWith(categories[1].items[0], 1, { silent: true });

    await search('creme brulee');
    expect(find('menu-item-creme-brulee')).not.toBeNull();
    await search('not-a-dish');
    expect(find('menu-search-empty').textContent).toContain('Aucun plat');
    await act(async () => find('menu-search-clear').click());
    expect(find('menu-item-soupe')).not.toBeNull();
    expect(find('menu-item-brochette-poulet')).toBeNull();

    await search('poulet');
    await act(async () => find('menu-category-grillades').click());
    expect(find('menu-search').value).toBe('');
    expect(find('menu-item-brochette-poulet')).not.toBeNull();
    expect(find('menu-item-soupe')).toBeNull();
  } finally {
    await cleanup();
  }
});

test('search matches translated dish names in English', async () => {
  const { find, search, cleanup } = await renderMenu('en');
  try {
    await search('spinach');
    expect(find('menu-item-spanakopita').textContent).toContain('Spinach pie');
    await search('no-such-dish');
    expect(find('menu-search-empty').textContent).toContain('No dishes found');
  } finally {
    await cleanup();
  }
});
