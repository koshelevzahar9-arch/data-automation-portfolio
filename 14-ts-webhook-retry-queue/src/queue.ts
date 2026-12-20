export interface WebhookJob {
  id: string;
  idempotencyKey: string;
  url: string;
  payload: Record<string, unknown>;
  attempts: number;
  maxAttempts: number;
  status: 'pending' | 'delivered' | 'dlq';
  nextRetryDelayMs: number;
  lastError: string | null;
}

export interface DeliveryResponse {
  statusCode: number;
  error?: string;
}

export type SenderFn = (job: WebhookJob) => DeliveryResponse;

export function backoffDelayMs(attempt: number, baseMs = 500, capMs = 30000): number {
  const exp = Math.min(capMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
  return exp;
}

export class WebhookRetryQueue {
  private readonly jobs: WebhookJob[] = [];
  private readonly deliveredKeys = new Set<string>();
  public readonly deadLetterQueue: WebhookJob[] = [];

  enqueue(id: string, idempotencyKey: string, url: string, payload: Record<string, unknown>, maxAttempts = 3): boolean {
    if (this.deliveredKeys.has(idempotencyKey)) return false;
    if (this.jobs.some((j) => j.idempotencyKey === idempotencyKey)) return false;

    this.jobs.push({
      id,
      idempotencyKey,
      url,
      payload,
      attempts: 0,
      maxAttempts,
      status: 'pending',
      nextRetryDelayMs: 0,
      lastError: null,
    });
    return true;
  }

  processAll(sender: SenderFn): { delivered: number; retried: number; movedToDlq: number } {
    let delivered = 0;
    let retried = 0;
    let movedToDlq = 0;

    for (const job of this.jobs) {
      if (job.status !== 'pending') continue;
      job.attempts += 1;
      const res = sender(job);

      if (res.statusCode >= 200 && res.statusCode < 300) {
        job.status = 'delivered';
        job.lastError = null;
        this.deliveredKeys.add(job.idempotencyKey);
        delivered += 1;
      } else if (res.statusCode >= 400 && res.statusCode < 500 && res.statusCode !== 429) {
        // Permanent client error -> move straight to DLQ without wasting retries
        job.status = 'dlq';
        job.lastError = res.error ?? `HTTP ${res.statusCode}`;
        this.deadLetterQueue.push(job);
        movedToDlq += 1;
      } else if (job.attempts >= job.maxAttempts) {
        job.status = 'dlq';
        job.lastError = res.error ?? `HTTP ${res.statusCode} after ${job.attempts} attempts`;
        this.deadLetterQueue.push(job);
        movedToDlq += 1;
      } else {
        job.nextRetryDelayMs = backoffDelayMs(job.attempts);
        job.lastError = res.error ?? `HTTP ${res.statusCode}`;
        retried += 1;
      }
    }

    return { delivered, retried, movedToDlq };
  }
}
