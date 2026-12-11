import { createInitialSimulationState } from './initialState';
import type { SimulatedEvent, SimulationAction, SimulationState } from './types';

const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1_000;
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
    createdAtMs,
    nextAttemptAtMs: null,
    history: [],
    payload: { sequence: id, source: 'RelayLab simulation' },
  };
}

function attemptDelivery(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  const attempts = event.attempts + 1;

  const history = [
    ...event.history,
    {
      attempt: attempts,
      atMs: state.nowMs,
      outcome: state.receiverStatus === 'online' ? ('delivered' as const) : ('failed' as const),
    },
  ];

  if (state.receiverStatus === 'online') {
    return {
      ...event,
      attempts,
      history,
      status: 'delivered',
      nextAttemptAtMs: null,
    };
  }

  const retriesRemain = attempts <= MAX_RETRIES;

  return {
    ...event,
    attempts,
    history,
    status: retriesRemain ? 'retry_wait' : 'dead_letter',
    nextAttemptAtMs: retriesRemain
      ? state.nowMs + BASE_RETRY_DELAY_MS * 2 ** (attempts - 1)
      : null,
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

  return {
    ...state,
    events: state.events.map((currentEvent) =>
      currentEvent.id === eventId ? update(event) : currentEvent,
    ),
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
    case 'SET_RECEIVER_STATUS':
      return state.receiverStatus === action.status
        ? state
        : { ...state, receiverStatus: action.status };
    case 'SET_INCOMING_RATE':
      return { ...state, incomingRatePerSecond: clampRate(action.value) };
    case 'SET_WORKER_CAPACITY':
      return { ...state, workerCapacityPerSecond: clampRate(action.value) };
    case 'ATTEMPT_DELIVERY':
      return replaceEvent(state, action.eventId, (event) =>
        event.status === 'queued' ? attemptDelivery(state, event) : event,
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
      const advancedState: SimulationState = {
        ...state,
        nowMs,
        producerRemainder: producerCredit - generatedCount,
        workerRemainder: workerCredit - Math.floor(workerCredit),
        nextEventId,
        events: [...state.events, ...newEvents],
      };
      const events = advancedState.events.map((event) => {
        const isQueued = event.status === 'queued';
        const retryIsDue =
          event.status === 'retry_wait' &&
          event.nextAttemptAtMs !== null &&
          event.nextAttemptAtMs <= nowMs;

        if ((!isQueued && !retryIsDue) || workerBudget === 0) {
          return event;
        }

        workerBudget -= 1;
        return attemptDelivery(advancedState, event);
      });

      return { ...advancedState, events };
    }
  }
}
