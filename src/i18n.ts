import type { DeliveryAttempt, EventStatus, ReceiverStatus } from './simulation/types';

export const translations = {
  en: {
    languageLabel: 'Language',
    eyebrow: 'Integration reliability, made visible',
    tagline: 'A visual webhook reliability sandbox',
    description: 'Adjust traffic and worker capacity, trigger an outage, and watch the queue recover.',
    controls: {
      heading: 'Simulation controls',
      trafficHeading: 'Traffic & capacity',
      failureHeading: 'Failure injection',
      receiverOnline: 'Receiver online',
      receiverOffline: 'Receiver offline',
      start: 'Start simulation',
      pause: 'Pause simulation',
      reset: 'Reset simulation',
      takeOffline: 'Take receiver offline',
      restore: 'Restore receiver',
      runOutageScenario: 'Run outage scenario',
      outageScenarioActive: (seconds: number) =>
        `Outage scenario active; recovery in ${seconds}s.`,
      incomingRate: 'Incoming rate',
      workerCapacity: 'Worker capacity',
      incomingRateValue: 'Incoming rate value',
      workerCapacityValue: 'Worker capacity value',
      eventsPerSecond: 'events/s',
    },
    metrics: {
      region: 'Simulation metrics',
      received: 'Received',
      receivedAccessible: 'Events received',
      queued: 'Queued',
      queuedAccessible: 'Queued events',
      delivered: 'Delivered',
      deliveredAccessible: 'Delivered events',
      retrying: 'Retrying',
      retryingAccessible: 'Retrying events',
      delivering: 'Delivering',
      deliveringAccessible: 'Delivering events',
      deadLetter: 'Dead-letter',
      deadLetterAccessible: 'Dead-letter events',
      delay: 'Est. delivery delay',
      delayAccessible: 'Estimated delivery delay',
      delayDescription: 'Based on queue depth and spare worker capacity.',
    },
    flow: {
      heading: 'Live traffic flow',
      simulationTime: 'Simulation time',
      seconds: 's',
      producer: 'Producer',
      queue: 'Queue',
      workers: 'Workers',
      receiver: 'Receiver',
      receiverOnlineShort: 'online',
      receiverOfflineShort: 'offline',
      capacity: 'capacity',
      retrying: 'retrying',
      retryingShort: 'retrying',
      eventsReceived: 'events received',
      queued: 'queued',
      descriptionStart: 'events flow from the producer through a queue and workers to a',
      receiverLabel: 'receiver',
      delivering: 'deliveries are in progress.',
      delivered: 'delivered and',
      deadLettered: 'dead-lettered.',
      deadLetterQueue: 'Dead-letter queue',
      deadLetterCountLabel: 'dead-lettered',
      retryPathLabel: 'Retry',
      replayPathLabel: 'Replay',
      lifecycleDescription: 'Retries loop back to workers. After 3 retries (4 failed delivery attempts), the event moves to the DLQ. Replay returns it to the queue.',
      markers: 'Markers show up to three in-flight events and the most recent delivery; their motion pauses with the simulation.',
      lifecycleTitle: 'Delivery lifecycle',
      queueLead: 'Queue',
      queueExplanation: 'Events wait here until a worker is available.',
      retryLead: 'Retry',
      retryExplanation: 'A failed delivery is tried again after its backoff.',
      deadLetterLead: 'Dead-letter queue (DLQ)',
      deadLetterExplanation: 'After 3 retries (4 failed delivery attempts), the event moves here.',
      deadLetterPathLabel: 'After 3 retries → DLQ',
      replayHelp: 'Replay the most recent event from the DLQ.',
      replayLatestAction: (eventId: string) => `Replay latest · ${eventId}`,
      accessibilityTitle: 'Webhook event flow',
      accessibilityDescription: 'Webhook event flow from producer to receiver.',
    },
    events: {
      recent: 'Recent events',
      total: 'total',
      archived: (count: number) => `${count} older events summarized`,
      details: 'Event details',
      eventId: 'Event ID',
      eventType: 'Event type',
      attempts: 'Attempts',
      attempt: 'Attempt',
      deliveryAttempts: 'Delivery attempts',
      failed: 'Failed',
      delivered: 'Delivered',
      inProgress: 'In progress',
      queued: 'Queued',
      payload: 'Payload',
      payloadAccessible: 'Event payload',
      noAttempts: 'No delivery attempts yet.',
      noEvents: 'No events yet.',
      selectEvent: 'Select an event to inspect its payload and history.',
      replay: 'Replay event',
      selectForReplay: (eventId: string) => `Select ${eventId} to replay`,
      replaySelection: 'Replay',
      replaySelected: (count: number) => `Replay selected (${count})`,
      latestAttempts: (shown: number, total: number) => `Showing the most recent ${shown} of ${total} attempts.`,
      at: 'at',
    },
    eventStatus: {
      queued: 'queued',
      delivering: 'delivering',
      retry_wait: 'retry wait',
      delivered: 'delivered',
      dead_letter: 'dead letter',
    },
  },
  sv: {
    languageLabel: 'Språk',
    eyebrow: 'Integrationsflöden, synliggjorda',
    tagline: 'En visuell sandlåda för webhooks',
    description: 'Justera trafik och kapacitet, simulera ett avbrott och se kön återhämta sig.',
    controls: {
      heading: 'Simuleringskontroller',
      trafficHeading: 'Trafik och kapacitet',
      failureHeading: 'Feltest',
      receiverOnline: 'Mottagare online',
      receiverOffline: 'Mottagare offline',
      start: 'Starta simulering',
      pause: 'Pausa simulering',
      reset: 'Återställ simulering',
      takeOffline: 'Stäng av mottagaren',
      restore: 'Återställ mottagaren',
      runOutageScenario: 'Kör avbrottsscenario',
      outageScenarioActive: (seconds: number) =>
        `Avbrottsscenariot pågår; återställning om ${seconds} s.`,
      incomingRate: 'Inkommande takt',
      workerCapacity: 'Bearbetningskapacitet',
      incomingRateValue: 'Värde för inkommande takt',
      workerCapacityValue: 'Värde för bearbetningskapacitet',
      eventsPerSecond: 'händelser/s',
    },
    metrics: {
      region: 'Simuleringsmått',
      received: 'Mottagna',
      receivedAccessible: 'Händelser mottagna',
      queued: 'I kö',
      queuedAccessible: 'Händelser i kö',
      delivered: 'Levererade',
      deliveredAccessible: 'Levererade händelser',
      retrying: 'Väntar på Retry',
      retryingAccessible: 'Händelser som väntar på Retry',
      delivering: 'Pågår',
      deliveringAccessible: 'Händelser som skickas',
      deadLetter: 'Dead letter',
      deadLetterAccessible: 'Händelser i dead letter-kön',
      delay: 'Uppskattad leveranstid',
      delayAccessible: 'Uppskattad leveranstid',
      delayDescription: 'Baserad på kölängd och ledig bearbetningskapacitet.',
    },
    flow: {
      heading: 'Trafikflöde',
      simulationTime: 'Simuleringstid',
      seconds: 's',
      producer: 'Producent',
      queue: 'Kö',
      workers: 'Arbetare',
      receiver: 'Mottagare',
      receiverOnlineShort: 'online',
      receiverOfflineShort: 'offline',
      capacity: 'kapacitet',
      retrying: 'väntar på Retry',
      retryingShort: 'Retry',
      eventsReceived: 'webhooks',
      queued: 'i kö',
      descriptionStart: 'händelser går från producenten genom kön och arbetarna till en',
      receiverLabel: 'mottagare',
      delivering: 'leveranser pågår.',
      delivered: 'levererade och',
      deadLettered: 'i dead letter-kön.',
      deadLetterQueue: 'Dead letter-kö',
      deadLetterCountLabel: 'i dead letter-kön',
      retryPathLabel: 'Retry',
      replayPathLabel: 'Replay',
      lifecycleDescription: 'Retry går tillbaka till arbetarna. Efter 3 retries (4 misslyckade leveransförsök) flyttas händelsen till DLQ. Replay skickar tillbaka den till kön.',
      markers: 'Markörer visar upp till tre pågående leveranser och den senaste leveransen. De pausas med simuleringen.',
      lifecycleTitle: 'Leveransflöde',
      queueLead: 'Kö',
      queueExplanation: 'Händelser väntar här tills en arbetare är tillgänglig.',
      retryLead: 'Retry',
      retryExplanation: 'Efter ett misslyckat försök görs en ny leverans efter väntetiden.',
      deadLetterLead: 'Dead letter-kön (DLQ)',
      deadLetterExplanation: 'Efter 3 retries (4 misslyckade leveransförsök) flyttas händelsen hit.',
      deadLetterPathLabel: 'När Retry tar slut → DLQ',
      replayHelp: 'Replay den senaste händelsen från DLQ.',
      replayLatestAction: (eventId: string) => `Replay senaste · ${eventId}`,
      accessibilityTitle: 'Flöde för webhooks',
      accessibilityDescription: 'Flöde för webhooks från producent till mottagare.',
    },
    events: {
      recent: 'Senaste händelser',
      total: 'totalt',
      archived: (count: number) => `${count} äldre händelser sammanfattade`,
      details: 'Händelsedetaljer',
      eventId: 'Händelse-ID',
      eventType: 'Händelsetyp',
      attempts: 'Försök',
      attempt: 'Försök',
      deliveryAttempts: 'Leveransförsök',
      failed: 'Misslyckades',
      delivered: 'Levererad',
      inProgress: 'Pågår',
      queued: 'I kö',
      payload: 'Innehåll',
      payloadAccessible: 'Händelsens innehåll',
      noAttempts: 'Inga leveransförsök ännu.',
      noEvents: 'Inga händelser ännu.',
      selectEvent: 'Välj en händelse för att granska innehåll och historik.',
      replay: 'Replay',
      selectForReplay: (eventId: string) => `Välj ${eventId} för Replay`,
      replaySelection: 'Välj',
      replaySelected: (count: number) => `Replay valda (${count})`,
      latestAttempts: (shown: number, total: number) => `Visar de ${shown} senaste av ${total} försök.`,
      at: 'kl.',
    },
    eventStatus: {
      queued: 'I kö',
      delivering: 'Skickas',
      retry_wait: 'Väntar på Retry',
      delivered: 'Levererad',
      dead_letter: 'Dead letter',
    },
  },
} as const;

export type Language = keyof typeof translations;

export function formatEventStatus(status: EventStatus, language: Language): string {
  return translations[language].eventStatus[status];
}

export function formatAttemptOutcome(
  outcome: DeliveryAttempt['outcome'],
  eventStatus: EventStatus,
  language: Language,
): string {
  const copy = translations[language].events;

  if (outcome === 'failed') {
    return copy.failed;
  }

  if (outcome === 'delivered') {
    return copy.delivered;
  }

  return eventStatus === 'delivering' ? copy.inProgress : copy.queued;
}

export function formatDeliveryDelay(value: string, language: Language): string {
  if (language === 'en') {
    return value;
  }

  const swedishStates: Record<string, string> = {
    'Receiver offline': 'Mottagaren offline',
    'No capacity': 'Ingen kapacitet',
    Growing: 'Kön växer',
    '0s': '0 s',
  };
  const stateLabel = swedishStates[value];

  if (stateLabel) {
    return stateLabel;
  }

  return value.replace(/^~(\d+)\.(\d+)s$/, '~$1,$2 s');
}

export function formatEventsPerSecond(value: number, language: Language): string {
  return `${value} ${translations[language].controls.eventsPerSecond}`;
}

export function formatSimulationTime(seconds: number, language: Language): string {
  const copy = translations[language].flow;
  const formattedSeconds = language === 'sv' ? String(seconds).replace('.', ',') : String(seconds);
  const space = language === 'sv' ? ' ' : '';
  return `${copy.simulationTime}: ${formattedSeconds}${space}${copy.seconds}`;
}

export function formatCompactCount(count: number, language: Language): string {
  const locale = language === 'sv' ? 'sv-SE' : 'en-US';
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(count);
}

export function formatEventTotal(count: number, language: Language): string {
  return `${count} ${translations[language].events.total}`;
}

export function formatAttemptTime(seconds: number, language: Language): string {
  const space = language === 'sv' ? ' ' : '';
  return `${translations[language].events.at} ${seconds}${space}${translations[language].flow.seconds}`;
}

export function formatLatestAttempts(shown: number, total: number, language: Language): string {
  return translations[language].events.latestAttempts(shown, total);
}

export function formatReceiverStatus(status: ReceiverStatus, language: Language): string {
  const copy = translations[language].controls;
  return status === 'online' ? copy.receiverOnline : copy.receiverOffline;
}
