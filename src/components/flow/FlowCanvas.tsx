import { formatEventStatus, translations, type Language } from '../../i18n';
import type { ReceiverStatus, SimulatedEvent } from '../../simulation/types';
import styles from './FlowCanvas.module.css';

interface FlowCanvasProps {
  queued: number;
  retrying: number;
  delivered: number;
  deadLetter: number;
  receiverStatus: ReceiverStatus;
  totalEvents: number;
  workerCapacityPerSecond: number;
  delivering: number;
  flowEvents: readonly SimulatedEvent[];
  isRunning: boolean;
  language: Language;
}

export function FlowCanvas({
  queued,
  retrying,
  delivered,
  deadLetter,
  receiverStatus,
  totalEvents,
  workerCapacityPerSecond,
  delivering,
  flowEvents,
  isRunning,
  language,
}: FlowCanvasProps) {
  const copy = translations[language].flow;
  const receiverLabel = receiverStatus === 'online' ? copy.receiverOnlineShort : copy.receiverOfflineShort;
  const description = language === 'en'
    ? `${totalEvents} events flow from the producer through a queue and workers to a ${receiverLabel} receiver. ${delivering} deliveries are in progress. ${delivered} delivered and ${deadLetter} dead-lettered. ${copy.markers}`
    : `${totalEvents} händelser går från producenten genom kön och arbetarna till en ${receiverLabel} mottagare. ${delivering} ${copy.delivering} ${delivered} ${copy.delivered} ${deadLetter} ${copy.deadLettered} ${copy.markers}`;
  const nodes = [
    { label: copy.producer, detail: `${totalEvents} ${copy.eventsReceived}`, status: 'normal' },
    { label: copy.queue, detail: `${queued} ${copy.queued}`, status: 'normal' },
    {
      label: copy.workers,
      detail: `${workerCapacityPerSecond}/s ${copy.capacity} · ${retrying} ${copy.retrying}`,
      status: 'normal',
    },
    { label: copy.receiver, detail: receiverLabel, status: receiverStatus },
  ];

  return (
    <>
      <svg
      className={styles.canvas}
      viewBox="0 0 920 150"
      role="img"
      aria-labelledby="flow-title"
      aria-describedby="flow-description"
    >
      <title id="flow-title">{copy.accessibilityTitle}</title>
      <desc id="flow-description">{description}</desc>
      <defs>
        <marker
          id="flow-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path className={styles.arrow} d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>
      <line className={styles.motionTrack} x1="115" y1="16" x2="805" y2="16" />
      {[0, 1, 2].map((index) => (
        <line
          className={styles.edge}
          key={index}
          x1={210 + index * 230}
          y1="75"
          x2={250 + index * 230}
          y2="75"
          markerEnd="url(#flow-arrow)"
        />
      ))}
      {nodes.map((node, index) => {
        const x = 20 + index * 230;

        return (
          <g className={styles.node} data-status={node.status} key={node.label}>
            <rect className={styles.nodeRect} x={x} y="28" width="190" height="94" rx="14" />
            <text className={styles.nodeIndex} x={x + 16} y="52">
              {String(index + 1).padStart(2, '0')}
            </text>
            <text className={styles.nodeLabel} x={x + 16} y="78">
              {node.label}
            </text>
            <text className={styles.nodeDetail} x={x + 16} y="101">
              {node.detail}
            </text>
          </g>
        );
      })}
      {flowEvents.map((event, index) => {
        const isDelivering = event.status === 'delivering';
        const x = isDelivering ? 115 - index * 24 : 805;
        const y = 16;

        return (
          <g
            className={styles.eventToken}
            data-event-id={event.id}
            data-status={event.status}
            data-running={isRunning}
            key={event.id}
            aria-hidden="true"
          >
            <title>{event.id}: {formatEventStatus(event.status, language)}</title>
            <circle className={styles.token} cx={x} cy={y} r="7" />
          </g>
        );
      })}
      </svg>
      <ol className={styles.mobileFlow} aria-label={copy.accessibilityTitle}>
        {nodes.map((node, index) => (
          <li className={styles.mobileNode} data-status={node.status} key={node.label}>
            <span className={styles.mobileNodeIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span className={styles.mobileNodeCopy}>
              <strong className={styles.mobileNodeLabel}>{node.label}</strong>
              <span className={styles.mobileNodeDetail}>{node.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
