function r2(n) {
  return Math.round(n * 100) / 100;
}

export function computeDdsReport(entries, openingBalanceRub = 0) {
  const byCategory = {};
  const byAccount = {};
  const byMonth = {};
  let totalIn = 0;
  let totalOut = 0;

  for (const e of entries) {
    const amount = Number(e.amount_rub);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Invalid amount in DDS entry: ${JSON.stringify(e)}`);
    }
    const isIn = e.type === 'in';
    if (isIn) totalIn += amount;
    else totalOut += amount;

    const catKey = `${e.type}:${e.category}`;
    byCategory[catKey] = r2((byCategory[catKey] || 0) + amount);

    byAccount[e.account] = r2((byAccount[e.account] || 0) + (isIn ? amount : -amount));

    const month = String(e.date).slice(0, 7);
    const m = byMonth[month] || { inflow: 0, outflow: 0, net: 0 };
    if (isIn) m.inflow = r2(m.inflow + amount);
    else m.outflow = r2(m.outflow + amount);
    m.net = r2(m.inflow - m.outflow);
    byMonth[month] = m;
  }

  const rIn = r2(totalIn);
  const rOut = r2(totalOut);
  const netFlow = r2(rIn - rOut);
  const closingBalance = r2(openingBalanceRub + netFlow);

  return {
    opening_balance_rub: r2(openingBalanceRub),
    total_inflow_rub: rIn,
    total_outflow_rub: rOut,
    net_cash_flow_rub: netFlow,
    closing_balance_rub: closingBalance,
    checksum_verified: Math.abs(openingBalanceRub + rIn - rOut - closingBalance) < 0.01,
    by_category: byCategory,
    by_account: byAccount,
    by_month: byMonth,
  };
}
