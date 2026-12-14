// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, summarise, sampleCSV } from '../src/lib/orders.js';

test('parser handles quotes, doubled quotes, commas and newlines inside fields, BOM and CRLF', () => {
  const rows = parseCSV('﻿a,b,c\r\n"x, y","say ""hi""","line1\nline2"\r\n1,2,3');
  assert.deepEqual(rows, [['a', 'b', 'c'], ['x, y', 'say "hi"', 'line1\nline2'], ['1', '2', '3']]);
});

const CSV = [
  'Name,Email,Financial Status,Currency,Shipping,Taxes,Total,Discount Code,Discount Amount,Created at,Refunded Amount,Cancelled at,Lineitem name',
  '#1001,a@example.com,paid,GBP,0,10,60,,0,2026-10-01 10:00:00 +0100,0,,Tea',
  '#1001,,,,,,,,,,,,Mug',
  '#1002,A@example.com,paid,GBP,4,6.67,40,WELCOME5,5,2026-10-05 10:00:00 +0100,0,,Tea',
  '#1003,b@example.com,refunded,GBP,4,6.67,40,,0,2026-10-09 10:00:00 +0100,40,,Tea',
  '#1004,c@example.com,paid,GBP,0,5,30,,0,2026-10-10 10:00:00 +0100,0,2026-10-11 09:00:00 +0100,Tea',
  '#1005,d@example.com,voided,GBP,0,5,30,,0,2026-10-12 10:00:00 +0100,0,,Tea',
].join('\n');

test('totals from a small export: line items merged, cancelled and voided left out', () => {
  const r = summarise(CSV);
  assert.equal(r.ok, true);
  assert.equal(r.orders, 3);
  assert.equal(r.skipped, 2);
  assert.equal(r.currency, 'GBP');
  assert.equal(r.fill.aov, ((60 - 0) + (40 - 4) + (40 - 4)) / 3); // goods, excluding shipping charged
  assert.equal(r.fill.returnsPct, +((100 * 40) / 140).toFixed(1));
  assert.equal(r.fill.vatPct, 20); // taxes are 1/6 of the total, i.e. 20% on top
  assert.equal(r.info.discountShare, 33.3);
  assert.equal(r.info.avgDiscount, 5);
  assert.equal(r.info.repeatCustomers, 1, 'email matching ignores case');
  assert.equal(r.info.repeatOrderShare, 66.7);
});

test('returns totals only: no emails or order names in the result', () => {
  const r = summarise(CSV);
  assert.doesNotMatch(JSON.stringify(r), /@example\.com|#100/);
});

test('a file that is not an orders export is rejected plainly', () => {
  const r = summarise('Handle,Title,Price\nmug,Mug,12');
  assert.equal(r.ok, false);
  assert.match(r.error, /Shopify orders export/);
});

test('the built-in sample works end to end', () => {
  const r = summarise(sampleCSV());
  assert.equal(r.ok, true);
  assert.ok(r.orders > 200 && r.orders <= 240);
  assert.ok(r.fill.aov > 20 && r.fill.aov < 80);
  assert.equal(r.fill.vatPct, 20);
});
