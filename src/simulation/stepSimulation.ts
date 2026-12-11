import type { SimulationAction, SimulationState } from './types';

const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1_000;

export function stepSimulation(
  state: SimulationState,
  action: SimulationAction,
): SimulationState {
  if (state.receiverStatus !== 'offline') {
    return state;
  }

  const event = state.events.find(({ id }) => id === action.eventId);

  if (!event || event.status !== 'queued') {
    return state;
  }

  const attempts = event.attempts + 1;
  const retriesRemain = attempts <= MAX_RETRIES;
  const updatedEvent = {
    ...event,
    attempts,
    status: retriesRemain ? ('retry_wait' as const) : ('dead_letter' as const),
    nextAttemptAtMs: retriesRemain
      ? state.nowMs + BASE_RETRY_DELAY_MS * 2 ** (attempts - 1)
      : null,
  };

  return {
    ...state,
    events: state.events.map((currentEvent) =>
      currentEvent.id === event.id ? updatedEvent : currentEvent,
    ),
  };
}
