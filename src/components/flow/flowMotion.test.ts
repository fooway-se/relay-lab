import { describe, expect, it } from 'vitest';
import type { SimulatedEvent } from '../../simulation/types';
import {
  advanceMotionProgress,
  createMotionProgress,
  getEventMotionRoute,
  queueMotionRoute,
} from './flowMotion';

function event(overrides: Partial<SimulatedEvent>): SimulatedEvent {
  return {
    id: 'evt-001',
    eventType: 'order.created',
    status: 'queued',
    attempts: 0,
    retryCount: 0,
    createdAtMs: 0,
    nextAttemptAtMs: null,
    deliveryCompletesAtMs: null,
    history: [],
    payload: {},
    ...overrides,
  };
}

describe('flow packet lifecycle', () => {
  it('uses the worker-to-receiver route for retry deliveries', () => {
    expect(getEventMotionRoute(event({ status: 'delivering', attempts: 2, retryCount: 1 }))).toBe('retryDelivery');
  });

  it('rejoins the queue-to-receiver route after replay', () => {
    expect(getEventMotionRoute(event({ status: 'delivering', attempts: 5, retryCount: 0 }))).toBe('replayDelivery');
  });

  it('finishes the DLQ and replay paths before the next delivery route', () => {
    let progress = createMotionProgress('deadLetter', 400);
    progress = queueMotionRoute(progress, 'replay');
    progress = queueMotionRoute(progress, 'replayDelivery');

    expect(progress.route).toBe('deadLetter');
    expect(progress.elapsedMs).toBe(400);
    expect(progress.queuedRoutes).toEqual(['replay', 'replayDelivery']);

    const deadLetterArrival = advanceMotionProgress(progress, 600);
    expect(deadLetterArrival.progress).toMatchObject({ route: 'replay', elapsedMs: 0 });
    const replay = advanceMotionProgress(deadLetterArrival.progress!, 900);
    expect(replay.progress).toMatchObject({ route: 'replayDelivery', elapsedMs: 0 });

    const delivery = advanceMotionProgress(replay.progress!, 1_000);
    expect(delivery.progress).toMatchObject({ route: 'replayDelivery', elapsedMs: 1_000 });
  });
});
