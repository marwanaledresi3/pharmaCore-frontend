function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .toLocaleLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي');
}

export function matchesSearchQuery(query: string, searchText: string): boolean {
  const terms = normalizeSearchText(query)
    .split(/[\s+]+/)
    .filter(Boolean);
  if (terms.length === 0) return true;

  const normalizedText = normalizeSearchText(searchText);
  return terms.every((term) => normalizedText.includes(term));
}
