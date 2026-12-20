import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { backoffDelayMs, WebhookRetryQueue } from '../src/queue.ts';

describe('TypeScript Webhook Retry Queue', () => {
  it('computes exponential backoff capped at max delay', () => {
    assert.equal(backoffDelayMs(1, 500, 10000), 500);
    assert.equal(backoffDelayMs(2, 500, 10000), 1000);
    assert.equal(backoffDelayMs(3, 500, 10000), 2000);
    assert.equal(backoffDelayMs(10, 500, 10000), 10000);
  });

  it('retries transient 500s, delivers on recovery, blocks duplicates, and sends permanent 400s to DLQ', () => {
    const q = new WebhookRetryQueue();
    assert.equal(q.enqueue('j1', 'order:1', 'https://api.example/hook', { total: 1000 }, 3), true);
    assert.equal(q.enqueue('j1-dup', 'order:1', 'https://api.example/hook', { total: 1000 }, 3), false);
    assert.equal(q.enqueue('j2', 'order:2', 'https://api.example/hook', { bad: true }, 3), true);

    let callsJ1 = 0;
    const round1 = q.processAll((job) => {
      if (job.id === 'j1') {
        callsJ1 += 1;
        return { statusCode: 503, error: 'Upstream busy' };
      }
      return { statusCode: 400, error: 'Bad schema' };
    });
    assert.deepEqual(round1, { delivered: 0, retried: 1, movedToDlq: 1 });

    const round2 = q.processAll(() => ({ statusCode: 200 }));
    assert.deepEqual(round2, { delivered: 1, retried: 0, movedToDlq: 0 });
    assert.equal(callsJ1, 1);
    assert.equal(q.deadLetterQueue.length, 1);
    assert.equal(q.deadLetterQueue[0].id, 'j2');
    assert.equal(q.enqueue('j1-after', 'order:1', 'https://api.example/hook', {}, 3), false);
  });
});
