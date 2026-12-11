import { describe, expect, it } from 'vitest';
import { formatCompactCount, formatDeliveryDelay, formatEventStatus } from './i18n';

describe('Swedish UI copy', () => {
  it('keeps large producer counts compact', () => {
    expect(formatCompactCount(999, 'sv')).toBe('999');
    expect(formatCompactCount(987_654_321, 'sv').length).toBeLessThanOrEqual(8);
    expect(formatCompactCount(987_654_321, 'en').length).toBeLessThanOrEqual(7);
  });

  it('formats simulation delivery states in Swedish', () => {
    expect(formatDeliveryDelay('~3.0s', 'sv')).toBe('~3,0 s');
    expect(formatDeliveryDelay('Receiver offline', 'sv')).toBe('Mottagaren offline');
    expect(formatDeliveryDelay('No capacity', 'sv')).toBe('Ingen kapacitet');
    expect(formatDeliveryDelay('Growing', 'sv')).toBe('Kön växer');
  });

  it('translates event statuses', () => {
    expect(formatEventStatus('queued', 'sv')).toBe('I kö');
    expect(formatEventStatus('retry_wait', 'sv')).toBe('Väntar på Retry');
  });
});
