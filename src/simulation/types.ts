export type ReceiverStatus = 'online' | 'offline';

export type EventStatus =
  | 'queued'
  | 'delivering'
  | 'retry_wait'
  | 'delivered'
  | 'dead_letter';

export interface SimulatedEvent {
  readonly id: string;
  readonly eventType: string;
  readonly status: EventStatus;
  readonly attempts: number;
  readonly createdAtMs: number;
  readonly nextAttemptAtMs: number | null;
  readonly payload: Record<string, unknown>;
}

export interface SimulationState {
  readonly nowMs: number;
  readonly receiverStatus: ReceiverStatus;
  readonly events: readonly SimulatedEvent[];
}

export type SimulationAction = {
  readonly type: 'ATTEMPT_DELIVERY';
  readonly eventId: string;
};
