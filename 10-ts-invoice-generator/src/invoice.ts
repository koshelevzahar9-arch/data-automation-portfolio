export type VatRate = 0 | 5 | 7 | 20;

export interface InvoiceItem {
  title: string;
  unit: string;
  qty: number;
  unitPriceRub: number;
  discountPct?: number;
}

export interface InvoiceInput {
  number: string;
  issueDate: string;
  sellerName: string;
  buyerName: string;
  vatRate: VatRate;
  items: InvoiceItem[];
}

export interface ComputedLine {
  title: string;
  unit: string;
  qty: number;
  unitPriceRub: number;
  discountPct: number;
  lineSubtotalRub: number;
  vatRub: number;
  lineTotalRub: number;
}

export interface ComputedInvoice {
  number: string;
  issueDate: string;
  sellerName: string;
  buyerName: string;
  vatRate: VatRate;
  lines: ComputedLine[];
  subtotalRub: number;
  totalVatRub: number;
  grandTotalRub: number;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildInvoice(input: InvoiceInput): ComputedInvoice {
  if (!input.number.trim()) throw new Error('Invoice number is required');
  if (input.items.length === 0) throw new Error('Invoice must contain at least one item');

  const lines: ComputedLine[] = input.items.map((item) => {
    const discountPct = item.discountPct ?? 0;
    if (item.qty <= 0 || item.unitPriceRub <= 0) {
      throw new Error(`Invalid qty/price for "${item.title}"`);
    }
    if (discountPct < 0 || discountPct >= 100) {
      throw new Error(`Invalid discount for "${item.title}"`);
    }
    const lineSubtotal = r2(item.qty * item.unitPriceRub * (1 - discountPct / 100));
    const vat = r2(lineSubtotal * (input.vatRate / 100));
    return {
      title: item.title.trim(),
      unit: item.unit.trim() || 'шт.',
      qty: item.qty,
      unitPriceRub: r2(item.unitPriceRub),
      discountPct,
      lineSubtotalRub: lineSubtotal,
      vatRub: vat,
      lineTotalRub: r2(lineSubtotal + vat),
    };
  });

  const subtotal = r2(lines.reduce((s, l) => s + l.lineSubtotalRub, 0));
  const totalVat = r2(lines.reduce((s, l) => s + l.vatRub, 0));
  return {
    number: input.number.trim(),
    issueDate: input.issueDate,
    sellerName: input.sellerName,
    buyerName: input.buyerName,
    vatRate: input.vatRate,
    lines,
    subtotalRub: subtotal,
    totalVatRub: totalVat,
    grandTotalRub: r2(subtotal + totalVat),
  };
}

export function renderInvoiceHtml(inv: ComputedInvoice): string {
  const rows = inv.lines
    .map(
      (l, i) => `<tr><td>${i + 1}</td><td>${esc(l.title)}</td><td>${l.qty} ${esc(l.unit)}</td><td>${l.unitPriceRub.toFixed(2)} ₽</td><td>${l.discountPct}%</td><td>${l.vatRub.toFixed(2)} ₽</td><td><strong>${l.lineTotalRub.toFixed(2)} ₽</strong></td></tr>`
    )
    .join('\n');
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Счёт №${esc(inv.number)}</title></head><body><h1>Счёт на оплату № ${esc(inv.number)} от ${esc(inv.issueDate)}</h1><p><strong>Поставщик:</strong> ${esc(inv.sellerName)}<br><strong>Покупатель:</strong> ${esc(inv.buyerName)}</p><table border="1" cellspacing="0" cellpadding="6"><thead><tr><th>#</th><th>Услуга / товар</th><th>Кол-во</th><th>Цена</th><th>Скидка</th><th>НДС (${inv.vatRate}%)</th><th>Итого</th></tr></thead><tbody>${rows}</tbody></table><h3>Итого без НДС: ${inv.subtotalRub.toFixed(2)} ₽ | НДС: ${inv.totalVatRub.toFixed(2)} ₽ | К оплате: ${inv.grandTotalRub.toFixed(2)} ₽</h3></body></html>`;
}
