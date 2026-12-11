import { describe, expect, it } from 'vitest';
import type { DeliveryAttempt, EventStatus, ReceiverStatus, SimulationState } from './types';
import { stepSimulation } from './stepSimulation';

interface StateOptions {
  receiverStatus?: ReceiverStatus;
  eventStatus?: EventStatus;
  nextAttemptAtMs?: number | null;
  isRunning?: boolean;
  incomingRatePerSecond?: number;
  workerCapacityPerSecond?: number;
  history?: readonly DeliveryAttempt[];
  retryCount?: number;
  deliveryCompletesAtMs?: number | null;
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
    outageRecoveryAtMs: null,
    incomingRatePerSecond: options.incomingRatePerSecond ?? 0,
    workerCapacityPerSecond: options.workerCapacityPerSecond ?? 1,
    producerRemainder: 0,
    workerRemainder: 0,
    nextEventId: 2,
    totalReceived: 1,
    archivedDelivered: 0,
    archivedDeadLetter: 0,
    events: [
      {
        id: 'evt-1',
        eventType: 'order.created',
        status: options.eventStatus ?? 'queued',
        attempts,
        retryCount: options.retryCount ?? attempts,
        createdAtMs: 1_000,
        nextAttemptAtMs: options.nextAttemptAtMs ?? null,
        deliveryCompletesAtMs: options.deliveryCompletesAtMs ?? null,
        history: options.history ?? [],
        payload: { orderId: 'order-1' },
      },
    ],
  };
}

function createEmptyState(
  incomingRatePerSecond: number,
  workerCapacityPerSecond: number,
): SimulationState {
  return {
    nowMs: 0,
    isRunning: true,
    receiverStatus: 'online',
    outageRecoveryAtMs: null,
    incomingRatePerSecond,
    workerCapacityPerSecond,
    producerRemainder: 0,
    workerRemainder: 0,
    nextEventId: 1,
    totalReceived: 0,
    archivedDelivered: 0,
    archivedDeadLetter: 0,
    events: [],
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
      status: 'delivering',
      attempts: 2,
      nextAttemptAtMs: null,
      deliveryCompletesAtMs: 7_000,
    });

    const completed = stepSimulation(next, { type: 'TICK', dtMs: 1_000 });

    expect(completed.events[0]).toMatchObject({
      status: 'delivered',
      attempts: 2,
      nextAttemptAtMs: null,
      deliveryCompletesAtMs: null,
    });
  });

  it('reschedules a due retry with the next backoff delay while the receiver is offline', () => {
    const state = createState(6_000, 1, {
      eventStatus: 'retry_wait',
      nextAttemptAtMs: 6_000,
    });

    const started = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });
    const next = stepSimulation(started, { type: 'TICK', dtMs: 1_000 });

    expect(next.nowMs).toBe(8_000);
    expect(next.events[0]).toMatchObject({
      status: 'retry_wait',
      attempts: 2,
      nextAttemptAtMs: 10_000,
    });
  });

  it('generates events at the configured incoming rate and respects worker capacity', () => {
    const next = stepSimulation(createEmptyState(4, 2), {
      type: 'TICK',
      dtMs: 1_000,
    });

    expect(next.events).toHaveLength(4);
    expect(next.totalReceived).toBe(4);
    expect(next.events.filter(({ status }) => status === 'delivering')).toHaveLength(2);
    expect(next.events.filter(({ status }) => status === 'queued')).toHaveLength(2);
  });

  it('carries fractional producer output across shorter ticks', () => {
    const state = createEmptyState(1, 0);
    const first = stepSimulation(state, { type: 'TICK', dtMs: 500 });
    const second = stepSimulation(first, { type: 'TICK', dtMs: 500 });

    expect(first.events).toHaveLength(0);
    expect(second.events).toHaveLength(1);
    expect(second.events[0]).toMatchObject({ status: 'queued' });
  });

  it('updates the incoming rate', () => {
    const next = stepSimulation(createEmptyState(2, 3), {
      type: 'SET_INCOMING_RATE',
      value: 8,
    });

    expect(next.incomingRatePerSecond).toBe(8);
  });

  it('updates worker capacity', () => {
    const next = stepSimulation(createEmptyState(2, 3), {
      type: 'SET_WORKER_CAPACITY',
      value: 5,
    });

    expect(next.workerCapacityPerSecond).toBe(5);
  });

  it('starts a five-second receiver outage and starts the simulation', () => {
    const state = { ...createEmptyState(0, 0), nowMs: 2_500, isRunning: false };
    const next = stepSimulation(state, { type: 'START_OUTAGE_SCENARIO' });

    expect(next).toMatchObject({
      nowMs: 2_500,
      isRunning: true,
      receiverStatus: 'offline',
      outageRecoveryAtMs: 7_500,
    });
  });

  it('automatically restores the receiver at the five-second deadline', () => {
    const started = stepSimulation(createEmptyState(0, 0), {
      type: 'START_OUTAGE_SCENARIO',
    });
    const beforeRecovery = stepSimulation(started, { type: 'TICK', dtMs: 4_999 });

    expect(beforeRecovery).toMatchObject({
      nowMs: 4_999,
      receiverStatus: 'offline',
      outageRecoveryAtMs: 5_000,
    });

    const recovered = stepSimulation(beforeRecovery, { type: 'TICK', dtMs: 1 });

    expect(recovered).toMatchObject({
      nowMs: 5_000,
      receiverStatus: 'online',
      outageRecoveryAtMs: null,
    });
  });

  it('freezes outage recovery while the simulation is paused', () => {
    const started = stepSimulation(createEmptyState(0, 0), {
      type: 'START_OUTAGE_SCENARIO',
    });
    const paused = stepSimulation(started, { type: 'PAUSE' });
    const tickWhilePaused = stepSimulation(paused, { type: 'TICK', dtMs: 5_000 });

    expect(tickWhilePaused).toBe(paused);
    expect(tickWhilePaused).toMatchObject({
      receiverStatus: 'offline',
      outageRecoveryAtMs: 5_000,
    });
  });

  it('cancels automatic recovery when the receiver is changed manually', () => {
    const started = stepSimulation(createEmptyState(0, 0), {
      type: 'START_OUTAGE_SCENARIO',
    });
    const restoredManually = stepSimulation(started, {
      type: 'SET_RECEIVER_STATUS',
      status: 'online',
    });

    expect(restoredManually).toMatchObject({
      receiverStatus: 'online',
      outageRecoveryAtMs: null,
    });
  });

  it('clears the outage scenario on reset', () => {
    const started = stepSimulation(createEmptyState(0, 0), {
      type: 'START_OUTAGE_SCENARIO',
    });

    const reset = stepSimulation(started, { type: 'RESET' });

    expect(reset.outageRecoveryAtMs).toBeNull();
  });

  it('resets the clock, controls, receiver, counters, and event list to defaults', () => {
    const state = createState(9_000, 2, {
      receiverStatus: 'offline',
      isRunning: true,
      incomingRatePerSecond: 8,
      workerCapacityPerSecond: 1,
    });

    const next = stepSimulation(state, { type: 'RESET' });

    expect(next).toMatchObject({
      nowMs: 0,
      isRunning: false,
      receiverStatus: 'online',
      incomingRatePerSecond: 2,
      workerCapacityPerSecond: 3,
      producerRemainder: 0,
      workerRemainder: 0,
      nextEventId: 4,
      totalReceived: 3,
      archivedDelivered: 0,
      archivedDeadLetter: 0,
    });
    expect(next.events).toHaveLength(3);
    expect(next.events.every(({ status }) => status === 'queued')).toBe(true);
    expect(next.events).not.toBe(state.events);
  });


  it('records a failed delivery attempt with its simulation time', () => {
    const next = stepSimulation(createState(5_000, 0), {
      type: 'ATTEMPT_DELIVERY',
      eventId: 'evt-1',
    });

    expect(next.events[0].history).toEqual([
      { attempt: 1, atMs: 5_000, outcome: 'failed' },
    ]);
  });

  it('records a successful delivery attempt in the event timeline', () => {
    const next = stepSimulation(
      createState(6_000, 1, { receiverStatus: 'online' }),
      { type: 'ATTEMPT_DELIVERY', eventId: 'evt-1' },
    );

    expect(next.events[0].history).toEqual([
      { attempt: 2, atMs: 6_000, outcome: 'delivered' },
    ]);
  });


  it('replays a dead-letter event as a new pending delivery attempt', () => {
    const history: DeliveryAttempt[] = [
      { attempt: 1, atMs: 1_000, outcome: 'failed' },
      { attempt: 2, atMs: 2_000, outcome: 'failed' },
      { attempt: 3, atMs: 4_000, outcome: 'failed' },
      { attempt: 4, atMs: 8_000, outcome: 'failed' },
    ];
    const state = createState(9_000, 4, {
      eventStatus: 'dead_letter',
      history,
    });
    const next = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER',
      eventId: 'evt-1',
    });

    expect(next.events[0]).toMatchObject({
      status: 'queued',
      attempts: 5,
      nextAttemptAtMs: null,
      history: [...history, { attempt: 5, atMs: 9_000, outcome: 'pending' }],
    });
  });

  it('does not replay an event that is not in the dead-letter queue', () => {
    const state = createState(9_000, 2);
    const next = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER',
      eventId: 'evt-1',
    });

    expect(next).toBe(state);
  });


  it('starts a fresh retry cycle when replayed delivery fails', () => {
    const history: DeliveryAttempt[] = [
      { attempt: 1, atMs: 1_000, outcome: 'failed' },
      { attempt: 2, atMs: 2_000, outcome: 'failed' },
      { attempt: 3, atMs: 4_000, outcome: 'failed' },
      { attempt: 4, atMs: 8_000, outcome: 'failed' },
    ];
    const state = createState(9_000, 4, {
      eventStatus: 'dead_letter',
      history,
    });
    const replayed = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER',
      eventId: 'evt-1',
    });
    const started = stepSimulation(replayed, { type: 'TICK', dtMs: 1_000 });
    const next = stepSimulation(started, { type: 'TICK', dtMs: 1_000 });

    expect(next.events[0]).toMatchObject({
      status: 'retry_wait',
      attempts: 5,
      nextAttemptAtMs: 12_000,
      history: [...history, { attempt: 5, atMs: 11_000, outcome: 'failed' }],
    });
  });


  it('shows a real in-flight attempt before resolving the receiver outcome', () => {
    const state = createEmptyState(1, 1);
    const started = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });

    expect(started.events[0]).toMatchObject({
      status: 'delivering',
      attempts: 1,
      deliveryCompletesAtMs: 2_000,
      history: [{ attempt: 1, atMs: 1_000, outcome: 'pending' }],
    });

    const completed = stepSimulation(started, { type: 'TICK', dtMs: 1_000 });

    expect(completed.events[0]).toMatchObject({
      status: 'delivered',
      deliveryCompletesAtMs: null,
      history: [{ attempt: 1, atMs: 2_000, outcome: 'delivered' }],
    });
  });

  it('keeps in-flight attempts frozen while the simulation is paused', () => {
    const state = createState(5_000, 1, {
      isRunning: false,
      receiverStatus: 'online',
      eventStatus: 'delivering',
      history: [{ attempt: 2, atMs: 5_000, outcome: 'pending' }],
    });
    const inFlight = {
      ...state,
      events: [{ ...state.events[0], deliveryCompletesAtMs: 6_000 }],
    };

    expect(stepSimulation(inFlight, { type: 'TICK', dtMs: 1_000 })).toBe(inFlight);
  });


  it('retains the latest 100 completed events and archives older status totals', () => {
    const events = Array.from({ length: 102 }, (_, index) => {
      const status: EventStatus = index % 2 === 0 ? 'delivered' : 'dead_letter';

      return {
        id: `evt-${String(index + 1).padStart(3, '0')}`,
        eventType: 'order.created',
        status,
        attempts: 1,
        retryCount: 0,
        createdAtMs: index * 1_000,
        nextAttemptAtMs: null,
        deliveryCompletesAtMs: null,
        history: [{ attempt: 1, atMs: index * 1_000, outcome: status === 'delivered' ? 'delivered' as const : 'failed' as const }],
        payload: { sequence: index + 1 },
      };
    });
    const state: SimulationState = {
      ...createEmptyState(0, 0),
      totalReceived: events.length,
      nextEventId: events.length + 1,
      events,
    };
    const next = stepSimulation(state, { type: 'TICK', dtMs: 1_000 });

    expect(next.events).toHaveLength(100);
    expect(next.events[0].id).toBe('evt-003');
    expect(next.totalReceived).toBe(102);
    expect(next.archivedDelivered).toBe(1);
    expect(next.archivedDeadLetter).toBe(1);
  });

  it('keeps only the latest 50 attempts when replaying an event', () => {
    const history: DeliveryAttempt[] = Array.from({ length: 55 }, (_, index) => ({
      attempt: index + 1,
      atMs: index * 1_000,
      outcome: 'failed',
    }));
    const state = createState(60_000, 55, {
      eventStatus: 'dead_letter',
      history,
      retryCount: 4,
    });
    const next = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER',
      eventId: 'evt-1',
    });

    expect(next.events[0].attempts).toBe(56);
    expect(next.events[0].history).toHaveLength(50);
    expect(next.events[0].history[0]).toMatchObject({ attempt: 7, outcome: 'failed' });
    expect(next.events[0].history.at(-1)).toMatchObject({ attempt: 56, outcome: 'pending' });
  });


  it('replays selected dead-letter events together and ignores ineligible IDs', () => {
    const history: DeliveryAttempt[] = [
      { attempt: 1, atMs: 1_000, outcome: 'failed' },
      { attempt: 2, atMs: 2_000, outcome: 'failed' },
      { attempt: 3, atMs: 4_000, outcome: 'failed' },
      { attempt: 4, atMs: 8_000, outcome: 'failed' },
    ];
    const base = createState(12_000, 4, { eventStatus: 'dead_letter', history });
    const first = base.events[0];
    const second = { ...first, id: 'evt-2' };
    const unselectedDeadLetter = { ...first, id: 'evt-3' };
    const queuedEvent = {
      ...first,
      id: 'evt-4',
      status: 'queued' as const,
      attempts: 0,
      retryCount: 0,
      history: [],
    };
    const state = { ...base, events: [first, second, unselectedDeadLetter, queuedEvent] };

    const next = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER_BATCH',
      eventIds: ['evt-1', 'evt-2', 'evt-2', 'evt-4', 'missing'],
    });

    for (const event of next.events.slice(0, 2)) {
      expect(event).toMatchObject({ status: 'queued', attempts: 5, retryCount: 0 });
      expect(event.history.at(-1)).toEqual({ attempt: 5, atMs: 12_000, outcome: 'pending' });
    }
    expect(next.events[2]).toBe(unselectedDeadLetter);
    expect(next.events[3]).toBe(queuedEvent);
  });

  it('does not change simulation state when batch replay has no eligible events', () => {
    const state = createState(12_000, 0);

    const next = stepSimulation(state, {
      type: 'REPLAY_DEAD_LETTER_BATCH',
      eventIds: ['evt-1', 'missing'],
    });

    expect(next).toBe(state);
  });

});
