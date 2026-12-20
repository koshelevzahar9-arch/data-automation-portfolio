function round2(n) {
  return Math.round(n * 100) / 100;
}

export function calculateUnitEconomics(input) {
  const retailPrice = Number(input.retail_price_rub);
  const discountPct = Number(input.discount_pct || 0);
  const purchaseCost = Number(input.purchase_cost_rub);
  const packaging = Number(input.packaging_rub || 0);
  const commissionPct = Number(input.commission_pct);
  const logForward = Number(input.logistics_forward_rub);
  const logReturn = Number(input.logistics_return_rub || 0);
  const buyoutPct = Number(input.buyout_pct);
  const storage = Number(input.storage_rub || 0);
  const drrPct = Number(input.drr_pct || 0);
  const taxPct = Number(input.tax_pct || 6);
  const monthlyOrders = Number(input.monthly_orders || 0);

  if (buyoutPct <= 0 || buyoutPct > 100) {
    throw new Error(`Invalid buyout_pct for ${input.sku}: ${buyoutPct}`);
  }
  if (retailPrice <= 0 || discountPct < 0 || discountPct >= 100) {
    throw new Error(`Invalid price/discount for ${input.sku}`);
  }

  const effectivePrice = round2(retailPrice * (1 - discountPct / 100));
  const buyoutRate = buyoutPct / 100;

  // Expected logistics cost per *sold* (bought-out) unit:
  // Every delivered order pays forward logistics; (1 - buyoutRate) also pays return logistics.
  const logisticsPerSold = round2((logForward + (1 - buyoutRate) * logReturn) / buyoutRate);

  const commissionRub = round2(effectivePrice * (commissionPct / 100));
  const adCostRub = round2(effectivePrice * (drrPct / 100));
  const taxRub = round2(effectivePrice * (taxPct / 100));

  const fixedCostsPerUnit = round2(purchaseCost + packaging + logisticsPerSold + storage);
  const variablePct = (commissionPct + drrPct + taxPct) / 100;
  const totalCostsRub = round2(fixedCostsPerUnit + commissionRub + adCostRub + taxRub);
  const netProfitRub = round2(effectivePrice - totalCostsRub);

  const marginPct = effectivePrice > 0 ? round2((netProfitRub / effectivePrice) * 100) : 0;
  const roiPct = purchaseCost > 0 ? round2((netProfitRub / purchaseCost) * 100) : 0;

  const breakEvenPriceRub =
    variablePct < 1 ? round2(fixedCostsPerUnit / (1 - variablePct)) : null;

  // Max ad DRR before net profit drops to 0
  const maxDrrPct =
    effectivePrice > 0
      ? round2(((effectivePrice - (fixedCostsPerUnit + commissionRub + taxRub)) / effectivePrice) * 100)
      : 0;

  const monthlySalesUnits = Math.round(monthlyOrders * buyoutRate);
  const monthlyRevenueRub = round2(monthlySalesUnits * effectivePrice);
  const monthlyProfitRub = round2(monthlySalesUnits * netProfitRub);

  let status = 'LOSS';
  if (marginPct >= 15) status = 'PROFIT';
  else if (marginPct >= 0) status = 'WARNING';

  return {
    sku: String(input.sku).trim().toUpperCase(),
    marketplace: String(input.marketplace).trim(),
    product_name: String(input.product_name).trim(),
    effective_price_rub: effectivePrice,
    purchase_cost_rub: purchaseCost,
    packaging_rub: packaging,
    logistics_per_sold_rub: logisticsPerSold,
    storage_rub: storage,
    commission_rub: commissionRub,
    ad_cost_rub: adCostRub,
    tax_rub: taxRub,
    total_costs_rub: totalCostsRub,
    net_profit_rub: netProfitRub,
    margin_pct: marginPct,
    roi_pct: roiPct,
    break_even_price_rub: breakEvenPriceRub,
    max_drr_pct: maxDrrPct,
    monthly_orders: monthlyOrders,
    monthly_sales_units: monthlySalesUnits,
    monthly_revenue_rub: monthlyRevenueRub,
    monthly_profit_rub: monthlyProfitRub,
    status,
    // Raw parameters embedded for live browser simulation
    _params: {
      retail_price_rub: retailPrice,
      discount_pct: discountPct,
      commission_pct: commissionPct,
      drr_pct: drrPct,
      tax_pct: taxPct,
      buyout_pct: buyoutPct,
      fixed_costs_rub: fixedCostsPerUnit,
    },
  };
}

export function summarizePortfolio(results) {
  let revenue = 0;
  let profit = 0;
  let salesUnits = 0;
  const statusCounts = { PROFIT: 0, WARNING: 0, LOSS: 0 };

  for (const r of results) {
    revenue += r.monthly_revenue_rub;
    profit += r.monthly_profit_rub;
    salesUnits += r.monthly_sales_units;
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
  }

  return {
    sku_count: results.length,
    total_monthly_sales_units: salesUnits,
    total_monthly_revenue_rub: round2(revenue),
    total_monthly_profit_rub: round2(profit),
    blended_margin_pct: revenue > 0 ? round2((profit / revenue) * 100) : 0,
    status_counts: statusCounts,
  };
}
