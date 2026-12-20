import type {
  Channel,
  ChannelSummary,
  EtlReport,
  NormalizedSale,
  ParseResult,
  RawEvent,
  ValidationIssue,
} from './types.ts';

const VALID_CHANNELS = new Set<Channel>(['wb', 'ozon', 'ym', 'direct']);

const DEFAULT_FX_TO_RUB: Record<string, number> = {
  RUB: 1,
  USD: 95,
  EUR: 103,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function parseAmount(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? round2(raw) : null;
  }
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[\u00A0\s]/g, '').replace(',', '.').replace(/₽/g, '');
    if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) && n > 0 ? round2(n) : null;
  }
  return null;
}

export function normalizeEvent(
  raw: RawEvent,
  fxRates: Record<string, number> = DEFAULT_FX_TO_RUB
): ParseResult<NormalizedSale> {
  const codes: string[] = [];

  const eventId = typeof raw.eventId === 'string' ? raw.eventId.trim() : '';
  if (!eventId) codes.push('MISSING_EVENT_ID');

  const rawChannel = typeof raw.channel === 'string' ? raw.channel.trim().toLowerCase() : '';
  if (!VALID_CHANNELS.has(rawChannel as Channel)) codes.push('INVALID_CHANNEL');

  const sku =
    typeof raw.sku === 'string' ? raw.sku.trim().replace(/\s+/g, '-').toUpperCase() : '';
  if (!sku) codes.push('MISSING_SKU');

  const amount = parseAmount(raw.amount);
  if (amount === null) codes.push('INVALID_AMOUNT');

  const currency =
    typeof raw.currency === 'string' && raw.currency.trim()
      ? raw.currency.trim().toUpperCase()
      : 'RUB';
  const rate = fxRates[currency];
  if (rate === undefined || rate <= 0) codes.push('UNSUPPORTED_CURRENCY');

  const occurredAt = typeof raw.occurredAt === 'string' ? raw.occurredAt.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredAt)) codes.push('INVALID_DATE');

  if (codes.length > 0 || amount === null || rate === undefined) {
    return { ok: false, codes };
  }

  const channel = rawChannel as Channel;
  return {
    ok: true,
    value: {
      dedupKey: `${channel}:${eventId}`,
      eventId,
      channel,
      sku,
      amountRub: round2(amount * rate),
      occurredAt,
    },
  };
}

export function runEtlPipeline(
  events: RawEvent[],
  fxRates: Record<string, number> = DEFAULT_FX_TO_RUB
): EtlReport {
  const seen = new Map<string, NormalizedSale>();
  const issues: ValidationIssue[] = [];
  let duplicatesSkipped = 0;

  events.forEach((ev, index) => {
    const parsed = normalizeEvent(ev, fxRates);
    if (!parsed.ok) {
      issues.push({
        index,
        eventId: typeof ev?.eventId === 'string' ? ev.eventId.trim() || null : null,
        codes: parsed.codes,
      });
      return;
    }

    if (seen.has(parsed.value.dedupKey)) {
      duplicatesSkipped += 1;
      return;
    }
    seen.set(parsed.value.dedupKey, parsed.value);
  });

  const rows = Array.from(seen.values()).sort((a, b) => a.dedupKey.localeCompare(b.dedupKey));
  const byChannel: Record<string, ChannelSummary> = {};
  let totalRevenue = 0;

  for (const row of rows) {
    totalRevenue += row.amountRub;
    const bucket = byChannel[row.channel] ?? { orders: 0, revenueRub: 0 };
    bucket.orders += 1;
    bucket.revenueRub = round2(bucket.revenueRub + row.amountRub);
    byChannel[row.channel] = bucket;
  }

  return {
    received: events.length,
    accepted: rows.length,
    duplicatesSkipped,
    rejected: issues.length,
    totalRevenueRub: round2(totalRevenue),
    byChannel,
    issues,
    rows,
  };
}
