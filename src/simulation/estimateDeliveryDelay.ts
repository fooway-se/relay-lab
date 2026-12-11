import type { ReceiverStatus } from './types';

interface DeliveryDelayOptions {
  readonly queued: number;
  readonly incomingRatePerSecond: number;
  readonly workerCapacityPerSecond: number;
  readonly receiverStatus: ReceiverStatus;
}

export function estimateDeliveryDelay({
  queued,
  incomingRatePerSecond,
  workerCapacityPerSecond,
  receiverStatus,
}: DeliveryDelayOptions): string {
  if (queued === 0) {
    return '0s';
  }

  if (receiverStatus === 'offline') {
    return 'Receiver offline';
  }

  if (workerCapacityPerSecond === 0) {
    return 'No capacity';
  }

  const spareCapacity = workerCapacityPerSecond - incomingRatePerSecond;

  if (spareCapacity <= 0) {
    return 'Growing';
  }

  return `~${(queued / spareCapacity).toFixed(1)}s`;
}
