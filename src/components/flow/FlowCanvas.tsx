import { useEffect, useRef } from 'react';
import { formatEventStatus, translations, type Language } from '../../i18n';
import type { ReceiverStatus, SimulatedEvent } from '../../simulation/types';
import { FlowNode, type FlowNodeData } from './FlowNode';
import { FlowNodeList } from './FlowNodeList';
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

const deliveryRoute = 'M 110 340 C 220 340 240 280 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160';
const deadLetterRoute = 'M 600 220 C 690 250 685 370 800 370';
const deliverySegment = 'M 600 220 C 710 220 740 160 850 160';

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
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncAnimationPlayback = () => {
      if (isRunning && !reducedMotion.matches) {
        svg.unpauseAnimations();
      } else {
        svg.pauseAnimations();
      }
    };

    syncAnimationPlayback();
    reducedMotion.addEventListener('change', syncAnimationPlayback);
    return () => reducedMotion.removeEventListener('change', syncAnimationPlayback);
  }, [isRunning]);

  const copy = translations[language].flow;
  const receiverLabel = receiverStatus === 'online' ? copy.receiverOnlineShort : copy.receiverOfflineShort;
  const description = language === 'en'
    ? `${totalEvents} events flow from the producer through a queue and workers to a ${receiverLabel} receiver. ${delivering} deliveries are in progress. ${delivered} delivered and ${deadLetter} ${copy.deadLetterCountLabel}. ${copy.markers}`
    : `${totalEvents} händelser går från producenten genom kön och arbetarna till en ${receiverLabel} mottagare. ${delivering} ${copy.delivering} ${delivered} ${copy.delivered} ${deadLetter} ${copy.deadLetterCountLabel}. ${copy.markers}`;
  const nodes: FlowNodeData[] = [
    { id: 'producer', index: '01', label: copy.producer, detail: `${totalEvents} ${copy.eventsReceived}`, status: 'normal', x: 110, y: 340, labelX: 24, labelY: 242 },
    { id: 'queue', index: '02', label: copy.queue, detail: `${queued} ${copy.queued}`, status: 'normal', x: 350, y: 280, labelX: 264, labelY: 182 },
    {
      id: 'workers', index: '03', label: copy.workers,
      detail: `${workerCapacityPerSecond}/s · ${retrying} ${copy.retryingShort}`,
      status: 'normal', x: 600, y: 220, labelX: 514, labelY: 122,
    },
    { id: 'receiver', index: '04', label: copy.receiver, detail: receiverLabel, status: receiverStatus, x: 850, y: 160, labelX: 764, labelY: 62 },
    {
      id: 'dead-letter', index: 'DLQ', label: copy.deadLetterQueue,
      detail: `${deadLetter} ${copy.deadLetterCountLabel}`,
      status: deadLetter > 0 ? 'active' : 'normal', x: 800, y: 370, labelX: 714, labelY: 272,
    },
  ];

  return (
    <>
      <svg
        ref={svgRef}
        className={styles.canvas}
        viewBox="0 0 1000 460"
        role="img"
        aria-labelledby="flow-title"
        aria-describedby="flow-description"
      >
        <title id="flow-title">{copy.accessibilityTitle}</title>
        <desc id="flow-description">{description}</desc>
        <defs>
          <linearGradient id="flow-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop className={styles.gradientStart} offset="0%" />
            <stop className={styles.gradientEnd} offset="100%" />
          </linearGradient>
        </defs>
        <path className={styles.routeGlow} d={deliveryRoute} aria-hidden="true" />
        <path className={styles.route} d={deliveryRoute} aria-hidden="true" />
        <path className={styles.motionTrack} d={deliveryRoute} aria-hidden="true" />
        <path className={styles.deadLetterRoute} d={deadLetterRoute} aria-hidden="true" />
        {nodes.map((node) => <FlowNode key={node.id} node={node} />)}
        {flowEvents.map((event) => {
          const isDelivering = event.status === 'delivering';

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
              <circle
                className={styles.token}
                cx={isDelivering ? 0 : 850}
                cy={isDelivering ? 0 : 160}
                r="7"
              >
                {isDelivering && (
                  <animateMotion
                    dur="1.2s"
                    path={deliverySegment}
                    repeatCount="indefinite"
                  />
                )}
              </circle>
            </g>
          );
        })}
      </svg>
      <FlowNodeList nodes={nodes} label={copy.accessibilityTitle} />
    </>
  );
}
