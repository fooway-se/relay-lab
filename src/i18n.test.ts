import { describe, expect, it } from 'vitest';
import { formatDeliveryDelay, formatEventStatus } from './i18n';

describe('Swedish UI copy', () => {
  it('formats simulation delivery states in Swedish', () => {
    expect(formatDeliveryDelay('~3.0s', 'sv')).toBe('~3,0 s');
    expect(formatDeliveryDelay('Receiver offline', 'sv')).toBe('Mottagaren offline');
    expect(formatDeliveryDelay('No capacity', 'sv')).toBe('Ingen kapacitet');
    expect(formatDeliveryDelay('Growing', 'sv')).toBe('Kön växer');
  });

  it('translates event statuses', () => {
    expect(formatEventStatus('queued', 'sv')).toBe('I kö');
    expect(formatEventStatus('retry_wait', 'sv')).toBe('Väntar på nytt försök');
  });
});
