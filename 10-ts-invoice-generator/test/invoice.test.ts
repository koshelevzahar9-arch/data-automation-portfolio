import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildInvoice, renderInvoiceHtml } from '../src/invoice.ts';

describe('TypeScript Invoice Generator', () => {
  it('computes discounts, VAT 20%, and printable HTML safely', () => {
    const inv = buildInvoice({
      number: 'INV-42',
      issueDate: '2026-12-20',
      sellerName: 'Seller <A>',
      buyerName: 'Buyer B',
      vatRate: 20,
      items: [
        { title: 'Bot dev', unit: 'усл.', qty: 1, unitPriceRub: 10000, discountPct: 10 },
        { title: 'Support', unit: 'ч', qty: 2, unitPriceRub: 1000 },
      ],
    });
    assert.equal(inv.subtotalRub, 11000);
    assert.equal(inv.totalVatRub, 2200);
    assert.equal(inv.grandTotalRub, 13200);
    const html = renderInvoiceHtml(inv);
    assert.ok(html.includes('Seller &lt;A&gt;'));
    assert.ok(html.includes('13200.00 ₽'));
  });

  it('rejects empty items or invalid price', () => {
    assert.throws(() =>
      buildInvoice({ number: '1', issueDate: '2026-12-20', sellerName: 'S', buyerName: 'B', vatRate: 0, items: [] })
    );
  });
});
