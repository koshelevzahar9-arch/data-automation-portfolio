export type Channel = 'wb' | 'ozon' | 'ym' | 'direct';

export interface RawEvent {
  eventId?: unknown;
  channel?: unknown;
  sku?: unknown;
  amount?: unknown;
  currency?: unknown;
  occurredAt?: unknown;
}

export interface NormalizedSale {
  dedupKey: string;
  eventId: string;
  channel: Channel;
  sku: string;
  amountRub: number;
  occurredAt: string;
}

export interface ValidationIssue {
  index: number;
  eventId: string | null;
  codes: string[];
}

export interface ChannelSummary {
  orders: number;
  revenueRub: number;
}

export interface EtlReport {
  received: number;
  accepted: number;
  duplicatesSkipped: number;
  rejected: number;
  totalRevenueRub: number;
  byChannel: Record<string, ChannelSummary>;
  issues: ValidationIssue[];
  rows: NormalizedSale[];
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; codes: string[] };
