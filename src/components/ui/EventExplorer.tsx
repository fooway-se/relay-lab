import type { DeliveryAttempt, EventStatus, SimulatedEvent } from '../../simulation/types';
import styles from './EventExplorer.module.css';

interface EventExplorerProps {
  readonly events: readonly SimulatedEvent[];
  readonly selectedEventId: string | null;
  readonly totalEventsReceived: number;
  readonly archivedEventCount: number;
  readonly onSelectEvent: (eventId: string) => void;
  readonly onReplayEvent: (eventId: string) => void;
}

function formatStatus(status: EventStatus): string {
  return status.replace('_', ' ');
}

function formatOutcome(
  outcome: DeliveryAttempt['outcome'],
  eventStatus: EventStatus,
): string {
  if (outcome === 'failed') {
    return 'Failed';
  }

  if (outcome === 'delivered') {
    return 'Delivered';
  }

  return eventStatus === 'delivering' ? 'In progress' : 'Queued';
}

export function EventExplorer({
  events,
  selectedEventId,
  totalEventsReceived,
  archivedEventCount,
  onSelectEvent,
  onReplayEvent,
}: EventExplorerProps) {
  const recentEvents = [...events].reverse().slice(0, 8);
  const selectedEvent = events.find(({ id }) => id === selectedEventId);

  return (
    <div className={styles.explorer}>
      <section className={styles.panel} aria-labelledby="recent-events-heading">
        <header className={styles.panelHeader}>
          <h2 className={styles.heading} id="recent-events-heading">
            Recent events
          </h2>
          <span className={styles.count}>{totalEventsReceived} total</span>
          {archivedEventCount > 0 && (
            <span className={styles.count}>{archivedEventCount} older events summarized</span>
          )}
        </header>
        {recentEvents.length > 0 ? (
          <ul className={styles.eventList}>
            {recentEvents.map((event) => (
              <li key={event.id}>
                <button
                  className={styles.eventButton}
                  type="button"
                  aria-pressed={event.id === selectedEventId}
                  aria-label={`${event.id}, ${event.eventType}, ${formatStatus(event.status)}`}
                  onClick={() => onSelectEvent(event.id)}
                >
                  <span className={styles.eventId}>{event.id}</span>
                  <span className={styles.eventType}>{event.eventType}</span>
                  <span className={styles.status} data-status={event.status}>
                    {formatStatus(event.status)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No events yet.</p>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="event-details-heading">
        <header className={styles.panelHeader}>
          <h2 className={styles.heading} id="event-details-heading">
            Event details
          </h2>
          {selectedEvent && (
            <span className={styles.status} data-status={selectedEvent.status}>
              {formatStatus(selectedEvent.status)}
            </span>
          )}
        </header>
        {selectedEvent ? (
          <>
            <dl className={styles.metadata}>
              <div>
                <dt>Event ID</dt>
                <dd>{selectedEvent.id}</dd>
              </div>
              <div>
                <dt>Event type</dt>
                <dd>{selectedEvent.eventType}</dd>
              </div>
              <div>
                <dt>Attempts</dt>
                <dd>{selectedEvent.attempts}</dd>
              </div>
            </dl>
            {selectedEvent.status === 'dead_letter' && (
              <button
                className={styles.replayButton}
                type="button"
                onClick={() => onReplayEvent(selectedEvent.id)}
              >
                Replay event
              </button>
            )}

            <section className={styles.subsection} aria-labelledby="attempts-heading">
              <h3 className={styles.subheading} id="attempts-heading">
                Delivery attempts
              </h3>
              {selectedEvent.attempts > selectedEvent.history.length && (
                <p className={styles.historyNote}>
                  Showing the most recent {selectedEvent.history.length} of {selectedEvent.attempts}{' '}
                  attempts.
                </p>
              )}
              {selectedEvent.history.length > 0 ? (
                <ol className={styles.attemptList}>
                  {selectedEvent.history.map(({ attempt, atMs, outcome }, index) => (
                    <li className={styles.attempt} key={`${attempt}-${atMs}-${index}`}>
                      <strong>Attempt {attempt}</strong>
                      <span>{formatOutcome(outcome, selectedEvent.status)}</span>
                      <time>at {atMs / 1_000}s</time>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={styles.empty}>No delivery attempts yet.</p>
              )}
            </section>

            <section className={styles.subsection} aria-labelledby="payload-heading">
              <h3 className={styles.subheading} id="payload-heading">
                Payload
              </h3>
              <pre className={styles.payload} aria-label="Event payload">
                {JSON.stringify(selectedEvent.payload, null, 2)}
              </pre>
            </section>
          </>
        ) : (
          <p className={styles.empty}>Select an event to inspect its payload and history.</p>
        )}
      </section>
    </div>
  );
}
