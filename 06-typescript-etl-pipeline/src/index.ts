import { runEtlPipeline } from './pipeline.ts';
import type { RawEvent } from './types.ts';

const events: RawEvent[] = [
  { eventId: 'E-1', channel: 'WB', sku: '  mug 450 ', amount: '1 290,50 ₽', currency: 'RUB', occurredAt: '2026-12-18' },
  { eventId: 'E-1', channel: 'wb', sku: 'MUG-450', amount: 1290.5, currency: 'RUB', occurredAt: '2026-12-18' },
  { eventId: 'E-2', channel: 'ozon', sku: 'lamp-led', amount: 25, currency: 'USD', occurredAt: '2026-12-19' },
  { eventId: 'E-3', channel: 'direct', sku: 'bot-setup', amount: 150, currency: 'EUR', occurredAt: '2026-12-20' },
  { eventId: 'E-BAD', channel: 'tiktok', sku: '', amount: -10, currency: 'XYZ', occurredAt: 'bad-date' },
];

const report = runEtlPipeline(events);
console.log(JSON.stringify(report, null, 2));
