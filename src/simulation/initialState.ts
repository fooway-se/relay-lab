import type { SimulationState } from './types';

export function createInitialSimulationState(): SimulationState {
  return {
    nowMs: 0,
    isRunning: false,
    receiverStatus: 'online',
    outageRecoveryAtMs: null,
    incomingRatePerSecond: 2,
    workerCapacityPerSecond: 3,
    producerRemainder: 0,
    workerRemainder: 0,
    nextEventId: 4,
    totalReceived: 3,
    archivedDelivered: 0,
    archivedDeadLetter: 0,
    events: [
      {
        id: 'evt-001',
        eventType: 'order.created',
        status: 'queued',
        attempts: 0,
        retryCount: 0,
        createdAtMs: 0,
        nextAttemptAtMs: null,
        deliveryCompletesAtMs: null,
        history: [],
        payload: { orderId: 'ord-2048' },
      },
      {
        id: 'evt-002',
        eventType: 'payment.received',
        status: 'queued',
        attempts: 0,
        retryCount: 0,
        createdAtMs: 0,
        nextAttemptAtMs: null,
        deliveryCompletesAtMs: null,
        history: [],
        payload: { paymentId: 'pay-731' },
      },
      {
        id: 'evt-003',
        eventType: 'inventory.updated',
        status: 'queued',
        attempts: 0,
        retryCount: 0,
        createdAtMs: 0,
        nextAttemptAtMs: null,
        deliveryCompletesAtMs: null,
        history: [],
        payload: { sku: 'sku-042' },
      },
    ],
  };
}

export const initialSimulationState = createInitialSimulationState();
