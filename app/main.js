// TagCheck's wiring: reads the toolbar, keeps the current filter state,
// and renders either the deal grid or one deal's detail view. The starting
// state can come from the page address (for example ?category=TVs&min=40
// or ?deal=beats-studio-pro-walmart), so a filtered view or a single deal
// can be linked to directly. Everything runs from this folder's own files.

import { DEALS } from './data.js';
import { categoriesOf, storesOf, filterAndSort } from './filters.js';
import { gridHtml, detailHtml, countLabel, escapeHtml } from './views.js';

const els = {
  search: document.getElementById('search'),
  category: document.getElementById('category'),
  store: document.getElementById('store'),
  min: document.getElementById('min-discount'),
  sort: document.getElementById('sort'),
  count: document.getElementById('count'),
  listView: document.getElementById('list-view'),
  detailView: document.getElementById('detail-view'),
  toolbar: document.getElementById('toolbar'),
};

function fillSelect(select, values, allLabel) {
  const options = [`<option value="">${escapeHtml(allLabel)}</option>`];
  for (const value of values) {
    options.push(`<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`);
  }
  select.innerHTML = options.join('');
}

const state = {
  text: '',
  category: '',
  store: '',
  minDiscount: 0,
  sort: 'discount',
  dealId: null,
};

function readAddress() {
  const params = new URLSearchParams(window.location.search);
  state.text = params.get('q') || '';
  state.category = params.get('category') || '';
  state.store = params.get('store') || '';
  state.minDiscount = Number(params.get('min') || 0) || 0;
  state.sort = params.get('sort') || 'discount';
  state.dealId = params.get('deal') || null;
}

function currentDeal() {
  return DEALS.find((d) => d.id === state.dealId) || null;
}

function render() {
  const deal = currentDeal();
  if (deal) {
    els.toolbar.hidden = true;
    els.count.hidden = true;
    els.listView.hidden = true;
    els.detailView.hidden = false;
    els.detailView.innerHTML = detailHtml(deal, DEALS);
    document.title = `${deal.name} — TagCheck`;
    const back = document.getElementById('back-button');
    if (back) back.addEventListener('click', () => openDeal(null));
    els.detailView.querySelectorAll('.compare-link').forEach((link) => {
      link.addEventListener('click', () => openDeal(link.dataset.dealId));
    });
    window.scrollTo(0, 0);
    return;
  }
  els.toolbar.hidden = false;
  els.count.hidden = false;
  els.listView.hidden = false;
  els.detailView.hidden = true;
  document.title = 'TagCheck — Real Black Friday deals, checked by hand';
  const shown = filterAndSort(
    DEALS,
    { text: state.text, category: state.category, store: state.store, minDiscount: state.minDiscount },
    state.sort,
  );
  els.count.textContent = countLabel(shown.length, DEALS.length);
  els.listView.innerHTML = gridHtml(shown);
  els.listView.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('click', () => openDeal(card.dataset.dealId));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openDeal(card.dataset.dealId);
      }
    });
  });
}

function openDeal(id) {
  state.dealId = id;
  render();
}

function syncControlsFromState() {
  els.search.value = state.text;
  els.category.value = state.category;
  els.store.value = state.store;
  els.min.value = String(state.minDiscount);
  els.sort.value = state.sort;
}

function onControlsChanged() {
  state.text = els.search.value.trim();
  state.category = els.category.value;
  state.store = els.store.value;
  state.minDiscount = Number(els.min.value) || 0;
  state.sort = els.sort.value;
  state.dealId = null;
  render();
}

fillSelect(els.category, categoriesOf(DEALS), 'All categories');
fillSelect(els.store, storesOf(DEALS), 'All stores');
readAddress();
syncControlsFromState();
for (const control of [els.search, els.category, els.store, els.min, els.sort]) {
  control.addEventListener('input', onControlsChanged);
  control.addEventListener('change', onControlsChanged);
}
render();
