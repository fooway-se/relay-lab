import { createInitialSimulationState } from './initialState';
import type { DeliveryAttempt, SimulatedEvent, SimulationAction, SimulationState } from './types';

const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1_000;
const DELIVERY_DURATION_MS = 1_000;
const MAX_ATTEMPT_HISTORY = 50;
const MAX_RETAINED_COMPLETED_EVENTS = 100;
const MAX_RATE_PER_SECOND = 8;
const RATE_PER_SECOND = 1_000;
const EVENT_TYPES = ['order.created', 'payment.received', 'inventory.updated'] as const;

function clampRate(value: number): number {
  return Math.max(0, Math.min(MAX_RATE_PER_SECOND, Math.round(value)));
}

function createEvent(id: number, createdAtMs: number): SimulatedEvent {
  return {
    id: `evt-${String(id).padStart(3, '0')}`,
    eventType: EVENT_TYPES[(id - 1) % EVENT_TYPES.length],
    status: 'queued',
    attempts: 0,
    retryCount: 0,
    createdAtMs,
    nextAttemptAtMs: null,
    deliveryCompletesAtMs: null,
    history: [],
    payload: { sequence: id, source: 'RelayLab simulation' },
  };
}

function startDelivery(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  const lastAttempt = event.history.at(-1);
  const hasPendingAttempt =
    lastAttempt?.outcome === 'pending' && lastAttempt.attempt === event.attempts;
  const attempts = hasPendingAttempt ? event.attempts : event.attempts + 1;
  const history = hasPendingAttempt
    ? event.history
    : [...event.history, { attempt: attempts, atMs: state.nowMs, outcome: 'pending' as const }];

  return {
    ...event,
    attempts,
    history,
    status: 'delivering',
    nextAttemptAtMs: null,
    deliveryCompletesAtMs: state.nowMs + DELIVERY_DURATION_MS,
  };
}

function completeDelivery(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  const outcome: DeliveryAttempt['outcome'] =
    state.receiverStatus === 'online' ? 'delivered' : 'failed';
  const history = event.history.map((attempt, index) =>
    index === event.history.length - 1
      ? { ...attempt, atMs: state.nowMs, outcome }
      : attempt,
  );

  if (state.receiverStatus === 'online') {
    return {
      ...event,
      retryCount: 0,
      history,
      status: 'delivered',
      nextAttemptAtMs: null,
      deliveryCompletesAtMs: null,
    };
  }

  const retryCount = event.retryCount + 1;
  const retriesRemain = retryCount <= MAX_RETRIES;

  return {
    ...event,
    retryCount,
    history,
    status: retriesRemain ? 'retry_wait' : 'dead_letter',
    nextAttemptAtMs: retriesRemain
      ? state.nowMs + BASE_RETRY_DELAY_MS * 2 ** (retryCount - 1)
      : null,
    deliveryCompletesAtMs: null,
  };
}

function attemptDelivery(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  return completeDelivery(state, startDelivery(state, event));
}

function archiveOldCompletedEvents(state: SimulationState): SimulationState {
  const completedEvents = state.events.filter(
    ({ status }) => status === 'delivered' || status === 'dead_letter',
  );
  const archiveCount = completedEvents.length - MAX_RETAINED_COMPLETED_EVENTS;

  if (archiveCount <= 0) {
    return state;
  }

  const archivedEvents = completedEvents.slice(0, archiveCount);
  const archivedIds = new Set(archivedEvents.map(({ id }) => id));

  return {
    ...state,
    events: state.events.filter(({ id }) => !archivedIds.has(id)),
    archivedDelivered:
      state.archivedDelivered +
      archivedEvents.filter(({ status }) => status === 'delivered').length,
    archivedDeadLetter:
      state.archivedDeadLetter +
      archivedEvents.filter(({ status }) => status === 'dead_letter').length,
  };
}

function replaceEvent(
  state: SimulationState,
  eventId: string,
  update: (event: SimulatedEvent) => SimulatedEvent,
): SimulationState {
  const event = state.events.find(({ id }) => id === eventId);

  if (!event) {
    return state;
  }

  const updatedEvent = update(event);

  if (updatedEvent === event) {
    return state;
  }

  return {
    ...state,
    events: state.events.map((currentEvent) =>
      currentEvent.id === eventId ? updatedEvent : currentEvent,
    ),
  };
}

function replayDeadLetterEvent(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  if (event.status !== 'dead_letter') {
    return event;
  }

  return {
    ...event,
    status: 'queued',
    attempts: event.attempts + 1,
    retryCount: 0,
    nextAttemptAtMs: null,
    deliveryCompletesAtMs: null,
    history: [
      ...event.history,
      { attempt: event.attempts + 1, atMs: state.nowMs, outcome: 'pending' as const },
    ].slice(-MAX_ATTEMPT_HISTORY),
  };
}

export function stepSimulation(
  state: SimulationState,
  action: SimulationAction,
): SimulationState {
  switch (action.type) {
    case 'RESET':
      return createInitialSimulationState();
    case 'START':
      return state.isRunning ? state : { ...state, isRunning: true };
    case 'PAUSE':
      return state.isRunning ? { ...state, isRunning: false } : state;
    case 'START_OUTAGE_SCENARIO':
      return {
        ...state,
        isRunning: true,
        receiverStatus: 'offline',
        outageRecoveryAtMs: state.nowMs + 5_000,
      };
    case 'SET_RECEIVER_STATUS':
      return state.receiverStatus === action.status && state.outageRecoveryAtMs === null
        ? state
        : { ...state, receiverStatus: action.status, outageRecoveryAtMs: null };
    case 'SET_INCOMING_RATE':
      return { ...state, incomingRatePerSecond: clampRate(action.value) };
    case 'SET_WORKER_CAPACITY':
      return { ...state, workerCapacityPerSecond: clampRate(action.value) };
    case 'REPLAY_DEAD_LETTER':
      return replaceEvent(state, action.eventId, (event) => replayDeadLetterEvent(state, event));
    case 'REPLAY_DEAD_LETTER_BATCH': {
      const selectedIds = new Set(action.eventIds);
      let changed = false;
      const events = state.events.map((event) => {
        if (!selectedIds.has(event.id)) {
          return event;
        }

        const replayedEvent = replayDeadLetterEvent(state, event);
        changed ||= replayedEvent !== event;
        return replayedEvent;
      });

      return changed ? { ...state, events } : state;
    }
    case 'ATTEMPT_DELIVERY':
      return archiveOldCompletedEvents(
        replaceEvent(state, action.eventId, (event) =>
          event.status === 'queued' ? attemptDelivery(state, event) : event,
        ),
      );
    case 'TICK': {
      if (!state.isRunning || action.dtMs <= 0) {
        return state;
      }

      const nowMs = state.nowMs + action.dtMs;
      const producerCredit =
        state.producerRemainder +
        (state.incomingRatePerSecond * action.dtMs) / RATE_PER_SECOND;
      const generatedCount = Math.floor(producerCredit);
      const workerCredit =
        state.workerRemainder +
        (state.workerCapacityPerSecond * action.dtMs) / RATE_PER_SECOND;
      let workerBudget = Math.floor(workerCredit);
      let nextEventId = state.nextEventId;
      const newEvents = Array.from({ length: generatedCount }, () =>
        createEvent(nextEventId++, nowMs),
      );
      const outageRecoveryIsDue =
        state.outageRecoveryAtMs !== null && state.outageRecoveryAtMs <= nowMs;
      const advancedState: SimulationState = {
        ...state,
        nowMs,
        receiverStatus: outageRecoveryIsDue ? 'online' : state.receiverStatus,
        outageRecoveryAtMs: outageRecoveryIsDue ? null : state.outageRecoveryAtMs,
        producerRemainder: producerCredit - generatedCount,
        workerRemainder: workerCredit - Math.floor(workerCredit),
        nextEventId,
        totalReceived: state.totalReceived + generatedCount,
        events: [...state.events, ...newEvents],
      };
      const completedEvents = advancedState.events.map((event) => {
        const deliveryIsDue =
          event.status === 'delivering' &&
          event.deliveryCompletesAtMs !== null &&
          event.deliveryCompletesAtMs <= nowMs;

        return deliveryIsDue ? completeDelivery(advancedState, event) : event;
      });
      const events = completedEvents.map((event) => {
        const isQueued = event.status === 'queued';
        const retryIsDue =
          event.status === 'retry_wait' &&
          event.nextAttemptAtMs !== null &&
          event.nextAttemptAtMs <= nowMs;

        if ((!isQueued && !retryIsDue) || workerBudget === 0) {
          return event;
        }

        workerBudget -= 1;
        return startDelivery(advancedState, event);
      });

      return archiveOldCompletedEvents({ ...advancedState, events });
    }
  }
}
