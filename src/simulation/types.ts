export type ReceiverStatus = 'online' | 'offline';

export type EventStatus =
  | 'queued'
  | 'delivering'
  | 'retry_wait'
  | 'delivered'
  | 'dead_letter';

export interface DeliveryAttempt {
  readonly attempt: number;
  readonly atMs: number;
  readonly outcome: 'pending' | 'failed' | 'delivered';
}

export interface SimulatedEvent {
  readonly id: string;
  readonly eventType: string;
  readonly status: EventStatus;
  readonly attempts: number;
  readonly retryCount: number;
  readonly createdAtMs: number;
  readonly nextAttemptAtMs: number | null;
  readonly deliveryCompletesAtMs: number | null;
  readonly history: readonly DeliveryAttempt[];
  readonly payload: Record<string, unknown>;
}

export interface SimulationState {
  readonly nowMs: number;
  readonly isRunning: boolean;
  readonly receiverStatus: ReceiverStatus;
  readonly outageRecoveryAtMs: number | null;
  readonly incomingRatePerSecond: number;
  readonly workerCapacityPerSecond: number;
  readonly producerRemainder: number;
  readonly workerRemainder: number;
  readonly nextEventId: number;
  readonly totalReceived: number;
  readonly archivedDelivered: number;
  readonly archivedDeadLetter: number;
  readonly events: readonly SimulatedEvent[];
}

export type SimulationAction =
  | { readonly type: 'RESET' }
  | { readonly type: 'START' }
  | { readonly type: 'PAUSE' }
  | { readonly type: 'START_OUTAGE_SCENARIO' }
  | { readonly type: 'SET_RECEIVER_STATUS'; readonly status: ReceiverStatus }
  | { readonly type: 'SET_INCOMING_RATE'; readonly value: number }
  | { readonly type: 'SET_WORKER_CAPACITY'; readonly value: number }
  | { readonly type: 'REPLAY_DEAD_LETTER'; readonly eventId: string }
  | { readonly type: 'REPLAY_DEAD_LETTER_BATCH'; readonly eventIds: readonly string[] }
  | { readonly type: 'ATTEMPT_DELIVERY'; readonly eventId: string }
  | { readonly type: 'TICK'; readonly dtMs: number };
