import { describe, expect, it } from 'vitest';
import type { EventStatus, ReceiverStatus, SimulationState } from './types';
import { stepSimulation } from './stepSimulation';

interface StateOptions {
  receiverStatus?: ReceiverStatus;
  eventStatus?: EventStatus;
  nextAttemptAtMs?: number | null;
  isRunning?: boolean;
}

function createState(
  nowMs: number,
  attempts: number,
  options: StateOptions = {},
): SimulationState {
  return {
    nowMs,
    isRunning: options.isRunning ?? true,
    receiverStatus: options.receiverStatus ?? 'offline',
    events: [
      {
        id: 'evt-1',
        eventType: 'order.created',
        status: options.eventStatus ?? 'queued',
        attempts,
        createdAtMs: 1_000,
        nextAttemptAtMs: options.nextAttemptAtMs ?? null,
        payload: { orderId: 'order-1' },
      },
    ],
  } as SimulationState;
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

  it('starts a paused simulation', () => {
    const next = stepSimulation(createState(0, 0, { isRunning: false }), {
      type: 'START',
    });

    expect(next.isRunning).toBe(true);
  });

  it('pauses a running simulation', () => {
    const next = stepSimulation(createState(0, 0), { type: 'PAUSE' });

    expect(next.isRunning).toBe(false);
  });

  it('updates the receiver status', () => {
    const next = stepSimulation(createState(0, 0), {
      type: 'SET_RECEIVER_STATUS',
      status: 'online',
    });

    expect(next.receiverStatus).toBe('online');
  });

  it('leaves a retry waiting before its scheduled time', () => {
    const state = createState(5_000, 1, {
      receiverStatus: 'online',
      eventStatus: 'retry_wait',
      nextAttemptAtMs: 6_000,
    });

    const next = stepSimulation(state, { type: 'TICK', dtMs: 500 });

    expect(next.nowMs).toBe(5_500);
    expect(next.events[0]).toMatchObject({
      status: 'retry_wait',
      attempts: 1,
      nextAttemptAtMs: 6_000,
    });
  });

  it('does not advance the clock while paused', () => {
    const state = createState(5_000, 1, {
      isRunning: false,
      receiverStatus: 'online',
      eventStatus: 'retry_wait',
      nextAttemptAtMs: 6_000,
    });

    const next = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });

    expect(next).toBe(state);
  });

  it('delivers a retry when its delay expires and the receiver is online', () => {
    const state = createState(5_000, 1, {
      receiverStatus: 'online',
      eventStatus: 'retry_wait',
      nextAttemptAtMs: 6_000,
    });

    const next = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });

    expect(next.nowMs).toBe(6_000);
    expect(next.events[0]).toMatchObject({
      status: 'delivered',
      attempts: 2,
      nextAttemptAtMs: null,
    });
  });

  it('reschedules a due retry with the next backoff delay while the receiver is offline', () => {
    const state = createState(6_000, 1, {
      eventStatus: 'retry_wait',
      nextAttemptAtMs: 6_000,
    });

    const next = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });

    expect(next.nowMs).toBe(7_000);
    expect(next.events[0]).toMatchObject({
      status: 'retry_wait',
      attempts: 2,
      nextAttemptAtMs: 9_000,
    });
  });
});
