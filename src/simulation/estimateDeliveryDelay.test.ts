import { describe, expect, it } from 'vitest';
import { estimateDeliveryDelay } from './estimateDeliveryDelay';

describe('estimateDeliveryDelay', () => {
  it('estimates queue drain time using spare worker capacity', () => {
    expect(
      estimateDeliveryDelay({
        queued: 3,
        incomingRatePerSecond: 2,
        workerCapacityPerSecond: 3,
        receiverStatus: 'online',
      }),
    ).toBe('~3.0s');
  });

  it('reports zero when no events are waiting', () => {
    expect(
      estimateDeliveryDelay({
        queued: 0,
        incomingRatePerSecond: 4,
        workerCapacityPerSecond: 0,
        receiverStatus: 'offline',
      }),
    ).toBe('0s');
  });

  it('reports an outage while queued events cannot be delivered', () => {
    expect(
      estimateDeliveryDelay({
        queued: 2,
        incomingRatePerSecond: 1,
        workerCapacityPerSecond: 3,
        receiverStatus: 'offline',
      }),
    ).toBe('Receiver offline');
  });

  it('reports when workers have no capacity', () => {
    expect(
      estimateDeliveryDelay({
        queued: 2,
        incomingRatePerSecond: 0,
        workerCapacityPerSecond: 0,
        receiverStatus: 'online',
      }),
    ).toBe('No capacity');
  });

  it('reports a growing queue when arrivals meet or exceed capacity', () => {
    expect(
      estimateDeliveryDelay({
        queued: 2,
        incomingRatePerSecond: 3,
        workerCapacityPerSecond: 3,
        receiverStatus: 'online',
      }),
    ).toBe('Growing');
  });
});
