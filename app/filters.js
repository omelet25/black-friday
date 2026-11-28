// Search, filter and sort logic for the deal list. Pure functions over the
// data in data.js — no DOM access here, so the rules are easy to follow:
// a deal is shown when it matches the shopper's text, category, store and
// minimum discount all at once.

export function discountPct(deal) {
  if (!deal.usual || deal.usual <= 0) return 0;
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function saving(deal) {
  return Math.max(0, deal.usual - deal.sale);
}

export function categoriesOf(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function matchesText(deal, text) {
  if (!text) return true;
  const haystack = `${deal.name} ${deal.model} ${deal.store} ${deal.category}`.toLowerCase();
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function applyFilters(deals, criteria) {
  const { text = '', category = '', store = '', minDiscount = 0 } = criteria || {};
  return deals.filter(
    (deal) =>
      matchesText(deal, text) &&
      (category === '' || deal.category === category) &&
      (store === '' || deal.store === store) &&
      discountPct(deal) >= minDiscount,
  );
}

const SORTERS = {
  discount: (a, b) => discountPct(b) - discountPct(a) || saving(b) - saving(a),
  saving: (a, b) => saving(b) - saving(a) || discountPct(b) - discountPct(a),
  priceAsc: (a, b) => a.sale - b.sale,
  priceDesc: (a, b) => b.sale - a.sale,
};

export function sortDeals(deals, key) {
  const sorter = SORTERS[key] || SORTERS.discount;
  return [...deals].sort(sorter);
}

export function filterAndSort(deals, criteria, sortKey) {
  return sortDeals(applyFilters(deals, criteria), sortKey);
}

// Other listings of the same product at other stores, when the data has
// them (deals sharing a `group` tag), cheapest first.
export function sameProductElsewhere(deals, deal) {
  if (!deal.group) return [];
  return deals
    .filter((d) => d.group === deal.group && d.id !== deal.id)
    .sort((a, b) => a.sale - b.sale);
}
