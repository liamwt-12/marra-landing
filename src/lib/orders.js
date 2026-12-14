// Reads a Shopify orders export in the browser; totals only (tests: tests/orders.test.mjs).

// Reads a Shopify orders export (CSV) entirely in the browser and returns
// totals only. Nothing is uploaded or stored. Email addresses are used in
// memory to count repeat customers, then dropped with everything else.
// Preview only (10 Dec 2026). Column names follow Shopify's orders export
// (Name, Email, Financial Status, Currency, Shipping, Taxes, Total, Discount
// Code, Discount Amount, Created at, Cancelled at, Refunded Amount); matching
// is case-insensitive and unknown columns are ignored.

// RFC 4180-style parser: quoted fields, doubled quotes, commas and newlines inside quotes.
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', q = false;
  const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const num = (v) => { const n = parseFloat(String(v || '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

function summariseRaw(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return { ok: false, error: 'The file looks empty.' };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const need = ['name', 'total'];
  const missing = need.filter((n) => col(n) < 0);
  if (missing.length) return { ok: false, error: "This doesn't look like a Shopify orders export (no " + missing.join(' or ') + ' column). In Shopify: Orders → Export → CSV for Excel or plain CSV.' };
  const C = Object.fromEntries(['name', 'email', 'financial status', 'currency', 'shipping', 'taxes', 'total', 'discount code', 'discount amount', 'created at', 'cancelled at', 'refunded amount'].map((n) => [n, col(n)]));
  const get = (r, n) => (C[n] >= 0 ? (r[C[n]] || '').trim() : '');

  // One order can span several rows (one per line item); order fields are on the first.
  const orders = new Map();
  for (const r of rows.slice(1)) {
    const id = get(r, 'name');
    if (!id) continue;
    const o = orders.get(id) || {};
    for (const n of Object.keys(C)) if (!o[n] && get(r, n)) o[n] = get(r, n);
    orders.set(id, o);
  }
  let skipped = 0;
  const kept = [];
  for (const o of orders.values()) {
    const fs = (o['financial status'] || '').toLowerCase();
    if (o['cancelled at'] || fs === 'voided' || fs === 'pending' || fs === 'expired' || !o.total) { skipped++; continue; }
    kept.push(o);
  }
  if (!kept.length) return { ok: false, error: 'No paid orders found in the file.' };

  const totals = kept.map((o) => num(o.total));
  const goods = kept.map((o) => num(o.total) - num(o.shipping));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const taxRates = kept.filter((o) => num(o.taxes) > 0 && num(o.total) - num(o.taxes) > 0).map((o) => num(o.taxes) / (num(o.total) - num(o.taxes)));
  const withCode = kept.filter((o) => o['discount code']);
  const byEmail = new Map();
  for (const o of kept) { const e = (o.email || '').toLowerCase(); if (e) byEmail.set(e, (byEmail.get(e) || 0) + 1); }
  const repeatCustomers = [...byEmail.values()].filter((n) => n > 1).length;
  const ordersFromRepeat = [...byEmail.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0);
  const dates = kept.map((o) => Date.parse((o['created at'] || '').replace(' ', 'T').replace(/ ([+-]\d{4})$/, '$1'))).filter(Number.isFinite).sort((a, b) => a - b);
  const curCount = {};
  kept.forEach((o) => { if (o.currency) curCount[o.currency] = (curCount[o.currency] || 0) + 1; });
  const currency = Object.entries(curCount).sort((a, b) => b[1] - a[1])[0];
  const vat = median(taxRates);
  byEmail.clear(); // emails are not kept

  return {
    ok: true,
    orders: kept.length,
    skipped,
    from: dates.length ? new Date(dates[0]) : null,
    to: dates.length ? new Date(dates[dates.length - 1]) : null,
    currency: currency ? currency[0] : null,
    // fills the calculator
    fill: {
      aov: +(sum(goods) / kept.length).toFixed(2),
      returnsPct: +((100 * sum(kept.map((o) => num(o['refunded amount'])))) / sum(totals)).toFixed(1),
      ...(vat !== null && taxRates.length >= kept.length * 0.5 ? { vatPct: Math.round(vat * 200) / 2 } : {}),
    },
    // shown, not filled
    info: {
      shippingCharged: +(sum(kept.map((o) => num(o.shipping))) / kept.length).toFixed(2),
      discountShare: +((100 * withCode.length) / kept.length).toFixed(1),
      avgDiscount: withCode.length ? +(sum(withCode.map((o) => num(o['discount amount']))) / withCode.length).toFixed(2) : 0,
      repeatCustomerShare: byEmail.size === 0 && repeatCustomers === 0 ? null : null, // replaced below
      taxedOrders: taxRates.length,
    },
    _repeat: { customers: repeatCustomers, ordersFromRepeat },
  };
}

export function summarise(text) {
  const r = summariseRaw(text);
  if (!r.ok) return r;
  const { customers, ordersFromRepeat } = r._repeat;
  delete r._repeat;
  r.info.repeatOrderShare = +((100 * ordersFromRepeat) / r.orders).toFixed(1);
  r.info.repeatCustomers = customers;
  delete r.info.repeatCustomerShare;
  return r;
}

// A made-up export for the "try a sample" button and the tests.
export function sampleCSV() {
  const head = 'Name,Email,Financial Status,Paid at,Fulfillment Status,Currency,Subtotal,Shipping,Taxes,Total,Discount Code,Discount Amount,Created at,Lineitem quantity,Lineitem name,Lineitem price,Refunded Amount,Cancelled at';
  const lines = [head];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const day0 = Date.UTC(2026, 9, 10);
  for (let i = 1; i <= 240; i++) {
    const cust = 'customer' + Math.floor(rnd() * 170) + '@example.com';
    const goods = Math.round((28 + rnd() * 46) * 100) / 100;
    const hasCode = rnd() < 0.17;
    const disc = hasCode ? 5 : 0;
    const ship = goods > 60 ? 0 : 3.95;
    const total = Math.round((goods - disc + ship) * 100) / 100;
    const tax = Math.round((total / 6) * 100) / 100;
    const refunded = rnd() < 0.05 ? total : 0;
    const cancelled = rnd() < 0.02 ? '2026-11-02 10:00:00 +0000' : '';
    const when = new Date(day0 + Math.floor(rnd() * 60) * 86400000).toISOString().slice(0, 19).replace('T', ' ') + ' +0000';
    lines.push(['#' + (1000 + i), cust, refunded ? 'refunded' : 'paid', when, 'fulfilled', 'GBP', goods - disc, ship, tax, total, hasCode ? 'WELCOME5' : '', disc, when, 1, '"Tea, loose leaf ""Breakfast"""', goods, refunded, cancelled].join(','));
    if (rnd() < 0.3) lines.push(['#' + (1000 + i), cust, '', '', '', '', '', '', '', '', '', '', '', 1, 'Mug', 12, '', ''].join(','));
  }
  return lines.join('\r\n');
}

