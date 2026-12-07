const normalize = (value) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

function distance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

function matchScore(query, name) {
  const normalizedName = normalize(name);
  if (normalizedName === query) return 0;
  if (normalizedName.startsWith(query)) return 1;
  if (normalizedName.includes(query)) return 2;
  const words = normalizedName.split(' ');
  let score = 0;
  for (const term of query.split(' ')) {
    let best = Infinity;
    for (const word of words) {
      if (word.startsWith(term)) {
        best = 2;
      } else if (term.length >= 4 && term.length <= word.length + 2) {
        const tolerance = term.length >= 8 ? 2 : 1;
        const candidate = word.slice(0, Math.min(word.length, term.length + tolerance));
        const edits = Math.min(distance(term, word), distance(term, candidate), distance(term, word.slice(0, term.length)));
        if (edits <= tolerance) best = Math.min(best, 10 + edits);
      }
    }
    if (!Number.isFinite(best)) return Infinity;
    score += best;
  }
  return score;
}

export function searchMenu(categories, value, content) {
  const query = normalize(value);
  if (!query) return [];
  return categories.flatMap((category) => category.items.map((item) => ({
    item,
    category,
    score: Math.min(
      matchScore(query, item.name),
      matchScore(query, content('menuItem', item.id, item.name)),
    ),
  }))).filter((result) => Number.isFinite(result.score))
    .sort((a, b) => a.score - b.score);
}
