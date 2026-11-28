// Rendering for TagCheck: turns deal records into the card grid, the
// toolbar's option lists and the single-deal detail view. Everything a
// shopper sees — prices, discount, verdict, source and check time — comes
// from the record itself; nothing is fetched.

import { CHECKED_AT } from './data.js';
import { discountPct, saving, sameProductElsewhere } from './filters.js';

export const VERDICTS = {
  strong: { label: 'True low', hint: 'Matches or beats the best price we have seen for it' },
  fair: { label: 'Real saving, with a catch', hint: 'The discount is honest, but read the note first' },
  weak: { label: 'Barely a deal', hint: 'Judge it on the raw price, not the percentage' },
};

export function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function checkedLabel(iso) {
  const d = new Date(iso);
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${month} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verdictBadge(deal) {
  const v = VERDICTS[deal.verdict];
  return `<span class="badge badge-${deal.verdict}" title="${escapeHtml(v.hint)}">${escapeHtml(v.label)}</span>`;
}

export function cardHtml(deal) {
  const pct = discountPct(deal);
  return `
  <article class="card" data-deal-id="${escapeHtml(deal.id)}" tabindex="0" role="button" aria-label="See details for ${escapeHtml(deal.name)}">
    <div class="card-top">
      <span class="store">${escapeHtml(deal.store)}</span>
      <span class="pct">−${pct}%</span>
    </div>
    <h3 class="card-name">${escapeHtml(deal.name)}</h3>
    <p class="card-model">${escapeHtml(deal.model)} · ${escapeHtml(deal.category)}</p>
    <p class="card-prices">
      <span class="sale">${money(deal.sale)}</span>
      <span class="usual">${money(deal.usual)}</span>
      <span class="save">Save ${money(saving(deal))}</span>
    </p>
    <div class="card-foot">
      ${verdictBadge(deal)}
      <span class="checked">Checked ${checkedLabel(CHECKED_AT)}</span>
    </div>
  </article>`;
}

export function gridHtml(deals) {
  if (deals.length === 0) {
    return `<p class="empty">No deals match those filters yet. Loosen a filter — lower the minimum discount or clear the search — and the full list comes back.</p>`;
  }
  return `<div class="grid">${deals.map(cardHtml).join('')}</div>`;
}

export function countLabel(shown, total) {
  return shown === total
    ? `Showing all ${total} checked deals`
    : `Showing ${shown} of ${total} checked deals`;
}

export function detailHtml(deal, allDeals) {
  const pct = discountPct(deal);
  const v = VERDICTS[deal.verdict];
  const others = sameProductElsewhere(allDeals, deal);
  const compare = others.length
    ? `<section class="compare">
         <h3>Same product, other stores</h3>
         <ul>${others
           .map(
             (o) =>
               `<li><button type="button" class="compare-link" data-deal-id="${escapeHtml(o.id)}">${escapeHtml(o.store)} — ${money(o.sale)}</button> <span class="usual">${money(o.usual)}</span></li>`,
           )
           .join('')}</ul>
       </section>`
    : '';
  return `
  <article class="detail">
    <button type="button" class="back" id="back-button">← Back to all deals</button>
    <p class="detail-store">${escapeHtml(deal.store)} · ${escapeHtml(deal.category)}</p>
    <h2 class="detail-name">${escapeHtml(deal.name)}</h2>
    <p class="detail-model">Model: ${escapeHtml(deal.model)}</p>
    <p class="detail-prices">
      <span class="sale big">${money(deal.sale)}</span>
      <span class="usual">${money(deal.usual)}</span>
      <span class="pct big">−${pct}%</span>
      <span class="save">You save ${money(saving(deal))}</span>
    </p>
    <section class="verdict verdict-${deal.verdict}">
      <h3>Is it really a deal? ${escapeHtml(v.label)}</h3>
      <p>${escapeHtml(deal.note)}</p>
    </section>
    <dl class="facts">
      <div><dt>Price checked</dt><dd>${checkedLabel(CHECKED_AT)}</dd></div>
      <div><dt>Price read at</dt><dd>${escapeHtml(deal.source)}</dd></div>
      <div><dt>Store</dt><dd>${escapeHtml(deal.store)}</dd></div>
    </dl>
    ${compare}
    <p class="buy"><a class="buy-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">See it at ${escapeHtml(deal.store)} →</a></p>
    <p class="fineprint">Prices were read at the source named above at the time shown. Stores change prices during the sale; the price on the store's page is the final word.</p>
  </article>`;
}
