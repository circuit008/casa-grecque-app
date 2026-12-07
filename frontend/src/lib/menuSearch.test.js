import { searchMenu } from './menuSearch';

const categories = [{ id: 'food', items: [
  { id: 'skewer', name: 'Brochette de poulet' },
  { id: 'chicken', name: 'Poulet' },
  { id: 'cream', name: 'Crème brûlée' },
  { id: 'pie', name: 'Spanakopita' },
] }];
const content = (type, id, fallback) => ({ pie: 'Spinach pie', skewer: 'Chicken skewer' }[id] || fallback);
const ids = (query) => searchMenu(categories, query, content).map(({ item }) => item.id);

test('ranks exact and partial names above plausible spelling mistakes', () => {
  expect(ids('poulet')[0]).toBe('chicken');
  expect(ids('poul')).toEqual(expect.arrayContaining(['chicken', 'skewer']));
  expect(ids('pouelt')).toEqual(expect.arrayContaining(['chicken', 'skewer']));
  expect(ids('chiken skewr')).toContain('skewer');
  expect(ids('creme brulee')).toContain('cream');
  expect(ids('spinach')).toContain('pie');
});

test('rejects unrelated and excessive spelling errors', () => {
  expect(ids('xyzqwerty')).toEqual([]);
  expect(ids('pzt')).toEqual([]);
  expect(ids('cxxxken')).not.toContain('skewer');
});
