import type { SimulatedEvent, SimulationAction, SimulationState } from './types';

const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1_000;

function attemptDelivery(state: SimulationState, event: SimulatedEvent): SimulatedEvent {
  const attempts = event.attempts + 1;

  if (state.receiverStatus === 'online') {
    return {
      ...event,
      attempts,
      status: 'delivered',
      nextAttemptAtMs: null,
    };
  }

  const retriesRemain = attempts <= MAX_RETRIES;

  return {
    ...event,
    attempts,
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
    case 'START':
      return state.isRunning ? state : { ...state, isRunning: true };
    case 'PAUSE':
      return state.isRunning ? { ...state, isRunning: false } : state;
    case 'SET_RECEIVER_STATUS':
      return state.receiverStatus === action.status
        ? state
        : { ...state, receiverStatus: action.status };
    case 'ATTEMPT_DELIVERY':
      return replaceEvent(state, action.eventId, (event) =>
        event.status === 'queued' ? attemptDelivery(state, event) : event,
      );
    case 'TICK': {
      if (!state.isRunning || action.dtMs <= 0) {
        return state;
      }

      const advancedState = { ...state, nowMs: state.nowMs + action.dtMs };
      const events = state.events.map((event) => {
        const isQueued = event.status === 'queued';
        const retryIsDue =
          event.status === 'retry_wait' &&
          event.nextAttemptAtMs !== null &&
          event.nextAttemptAtMs <= advancedState.nowMs;

        return isQueued || retryIsDue ? attemptDelivery(advancedState, event) : event;
      });

      return { ...advancedState, events };
    }
  }
}
