import { buildInvoice, renderInvoiceHtml } from './invoice.ts';

const inv = buildInvoice({
  number: '2026-12-001',
  issueDate: '2026-12-20',
  sellerName: 'Самозанятый Кошелев З.',
  buyerName: 'ООО Пример',
  vatRate: 0,
  items: [
    { title: 'Автоматизация Excel и очистка прайса', unit: 'усл.', qty: 1, unitPriceRub: 12000 },
    { title: 'Настройка Google Apps Script', unit: 'ч', qty: 3, unitPriceRub: 1500, discountPct: 10 },
  ],
});
console.log(JSON.stringify(inv, null, 2));
console.log('HTML length:', renderInvoiceHtml(inv).length);
