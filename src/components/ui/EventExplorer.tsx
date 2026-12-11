import { useEffect, useState } from 'react';
import {
  formatAttemptOutcome,
  formatAttemptTime,
  formatEventStatus,
  formatEventTotal,
  formatLatestAttempts,
  translations,
  type Language,
} from '../../i18n';
import type { SimulatedEvent } from '../../simulation/types';
import styles from './EventExplorer.module.css';

interface EventExplorerProps {
  readonly language: Language;
  readonly events: readonly SimulatedEvent[];
  readonly selectedEventId: string | null;
  readonly totalEventsReceived: number;
  readonly archivedEventCount: number;
  readonly onSelectEvent: (eventId: string) => void;
  readonly onReplayEvent: (eventId: string) => void;
  readonly onReplayEvents: (eventIds: readonly string[]) => void;
}


export function EventExplorer({
  language,
  events,
  selectedEventId,
  totalEventsReceived,
  archivedEventCount,
  onSelectEvent,
  onReplayEvent,
  onReplayEvents,
}: EventExplorerProps) {
  const copy = translations[language].events;
  const [selectedReplayIds, setSelectedReplayIds] = useState<Set<string>>(() => new Set());
  const recentEvents = [...events].reverse().slice(0, 8);
  const replayableEvents = recentEvents.filter(({ status }) => status === 'dead_letter');
  const selectedReplayEventIds = replayableEvents
    .filter(({ id }) => selectedReplayIds.has(id))
    .map(({ id }) => id);
  const selectedEvent = events.find(({ id }) => id === selectedEventId);

  useEffect(() => {
    const replayableIds = new Set(replayableEvents.map(({ id }) => id));
    setSelectedReplayIds((current) => {
      const next = new Set([...current].filter((id) => replayableIds.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [events]);

  function updateReplaySelection(eventId: string, isSelected: boolean) {
    setSelectedReplayIds((current) => {
      const next = new Set(current);
      if (isSelected) {
        next.add(eventId);
      } else {
        next.delete(eventId);
      }
      return next;
    });
  }

  function replaySelectedEvents() {
    if (selectedReplayEventIds.length === 0) {
      return;
    }

    onReplayEvents(selectedReplayEventIds);
    setSelectedReplayIds(new Set());
  }

  return (
    <div className={styles.explorer}>
      <section className={styles.panel} aria-labelledby="recent-events-heading">
        <header className={styles.panelHeader}>
          <h2 className={styles.heading} id="recent-events-heading">
            {copy.recent}
          </h2>
          <span className={styles.count}>{formatEventTotal(totalEventsReceived, language)}</span>
          {archivedEventCount > 0 && (
            <span className={styles.count}>{copy.archived(archivedEventCount)}</span>
          )}
        </header>
        {recentEvents.length > 0 ? (
          <ul className={styles.eventList}>
            {recentEvents.map((event) => (
              <li className={styles.eventRow} key={event.id}>
                <button
                  className={styles.eventButton}
                  type="button"
                  aria-pressed={event.id === selectedEventId}
                  aria-label={`${event.id}, ${event.eventType}, ${formatEventStatus(event.status, language)}`}
                  onClick={() => onSelectEvent(event.id)}
                >
                  <span className={styles.eventId}>{event.id}</span>
                  <span className={styles.eventType}>{event.eventType}</span>
                  <span className={styles.status} data-status={event.status}>
                    {formatEventStatus(event.status, language)}
                  </span>
                </button>
                {event.status === 'dead_letter' && (
                  <label className={styles.replaySelection}>
                    <input
                      className={styles.replayCheckbox}
                      type="checkbox"
                      aria-label={copy.selectForReplay(event.id)}
                      checked={selectedReplayIds.has(event.id)}
                      onChange={(change) => updateReplaySelection(event.id, change.currentTarget.checked)}
                    />
                    <span>{copy.replaySelection}</span>
                  </label>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{copy.noEvents}</p>
        )}
        {replayableEvents.length > 0 && (
          <button
            className={styles.replayButton}
            type="button"
            disabled={selectedReplayEventIds.length === 0}
            onClick={replaySelectedEvents}
          >
            {copy.replaySelected(selectedReplayEventIds.length)}
          </button>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="event-details-heading">
        <header className={styles.panelHeader}>
          <h2 className={styles.heading} id="event-details-heading">
            {copy.details}
          </h2>
          {selectedEvent && (
            <span className={styles.status} data-status={selectedEvent.status}>
              {formatEventStatus(selectedEvent.status, language)}
            </span>
          )}
        </header>
        {selectedEvent ? (
          <>
            <dl className={styles.metadata}>
              <div>
                <dt>{copy.eventId}</dt>
                <dd>{selectedEvent.id}</dd>
              </div>
              <div>
                <dt>{copy.eventType}</dt>
                <dd>{selectedEvent.eventType}</dd>
              </div>
              <div>
                <dt>{copy.attempts}</dt>
                <dd>{selectedEvent.attempts}</dd>
              </div>
            </dl>
            {selectedEvent.status === 'dead_letter' && (
              <button
                className={styles.replayButton}
                type="button"
                onClick={() => onReplayEvent(selectedEvent.id)}
              >
                {copy.replay}
              </button>
            )}

            <section className={styles.subsection} aria-labelledby="attempts-heading">
              <h3 className={styles.subheading} id="attempts-heading">
                {copy.deliveryAttempts}
              </h3>
              {selectedEvent.attempts > selectedEvent.history.length && (
                <p className={styles.historyNote}>
                  {formatLatestAttempts(selectedEvent.history.length, selectedEvent.attempts, language)}
                </p>
              )}
              {selectedEvent.history.length > 0 ? (
                <ol className={styles.attemptList}>
                  {selectedEvent.history.map(({ attempt, atMs, outcome }, index) => (
                    <li className={styles.attempt} key={`${attempt}-${atMs}-${index}`}>
                      <strong>{copy.attempt} {attempt}</strong>
                      <span>{formatAttemptOutcome(outcome, selectedEvent.status, language)}</span>
                      <time>{formatAttemptTime(atMs / 1_000, language)}</time>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={styles.empty}>{copy.noAttempts}</p>
              )}
            </section>

            <section className={styles.subsection} aria-labelledby="payload-heading">
              <h3 className={styles.subheading} id="payload-heading">
                {copy.payload}
              </h3>
              <pre className={styles.payload} aria-label={copy.payloadAccessible}>
                {JSON.stringify(selectedEvent.payload, null, 2)}
              </pre>
            </section>
          </>
        ) : (
          <p className={styles.empty}>{copy.selectEvent}</p>
        )}
      </section>
    </div>
  );
}
