import { describe, expect, it } from 'vitest';
import type { SimulationState } from './types';
import { stepSimulation } from './stepSimulation';

function createState(nowMs: number, attempts: number): SimulationState {
  return {
    nowMs,
    receiverStatus: 'offline',
    events: [
      {
        id: 'evt-1',
        eventType: 'order.created',
        status: 'queued',
        attempts,
        createdAtMs: 1_000,
        nextAttemptAtMs: null,
        payload: { orderId: 'order-1' },
      },
    ],
  };
}

describe('stepSimulation', () => {
  it.each([
    { label: 'first retry', nowMs: 5_000, attempts: 0, expectedRetryAtMs: 6_000 },
    { label: 'second retry', nowMs: 6_000, attempts: 1, expectedRetryAtMs: 8_000 },
    { label: 'third retry', nowMs: 8_000, attempts: 2, expectedRetryAtMs: 12_000 },
  ])('schedules the $label with exponential backoff', ({ nowMs, attempts, expectedRetryAtMs }) => {
    const next = stepSimulation(createState(nowMs, attempts), {
      type: 'ATTEMPT_DELIVERY',
      eventId: 'evt-1',
    });

    expect(next.events[0]).toMatchObject({
      status: 'retry_wait',
      attempts: attempts + 1,
      nextAttemptAtMs: expectedRetryAtMs,
    });
  });

  it('moves an event to the dead-letter queue after three retries are exhausted', () => {
    const next = stepSimulation(createState(12_000, 3), {
      type: 'ATTEMPT_DELIVERY',
      eventId: 'evt-1',
    });

    expect(next.events[0]).toMatchObject({
      status: 'dead_letter',
      attempts: 4,
      nextAttemptAtMs: null,
    });
  });
});
