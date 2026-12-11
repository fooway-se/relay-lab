import { useEffect, useRef, useState } from 'react';
import { formatCompactCount, formatEventStatus, translations, type Language } from '../../i18n';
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
const retryRoute = 'M 850 160 C 810 270 710 300 600 220';
const deadLetterRoute = 'M 850 160 C 900 220 870 330 800 370';
const replayRoute = 'M 800 370 C 660 410 430 400 350 280';

type FlowMotionRoute = 'delivery' | 'retry' | 'deadLetter' | 'replay';
type MotionProgress = { route: FlowMotionRoute; elapsedMs: number; lastFrameAt: number | null };

const motionRoutes: Record<FlowMotionRoute, string> = {
  delivery: deliveryRoute,
  retry: retryRoute,
  deadLetter: deadLetterRoute,
  replay: replayRoute,
};

const motionDurations: Record<FlowMotionRoute, number> = {
  delivery: 1_000,
  retry: 800,
  deadLetter: 1_000,
  replay: 900,
};

function getMotionRoute(event: SimulatedEvent): FlowMotionRoute | null {
  if (event.status === 'delivering') return 'delivery';
  if (event.status === 'retry_wait') return 'retry';
  if (event.status === 'dead_letter') return 'deadLetter';
  if (event.status === 'queued' && event.attempts > 0 && event.history.at(-1)?.outcome === 'pending') {
    return 'replay';
  }
  return null;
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
  const routeRefs = useRef<Record<FlowMotionRoute, SVGPathElement | null>>({
    delivery: null,
    retry: null,
    deadLetter: null,
    replay: null,
  });
  const tokenRefs = useRef(new Map<string, SVGGElement>());
  const progressByEvent = useRef(new Map<string, MotionProgress>());
  const flowEventsRef = useRef(flowEvents);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  flowEventsRef.current = flowEvents;
  const motionSignature = flowEvents
    .map((event) => `${event.id}:${getMotionRoute(event) ?? 'static'}`)
    .join('|');

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => setPrefersReducedMotion(reducedMotion.matches);

    syncMotionPreference();
    reducedMotion.addEventListener('change', syncMotionPreference);
    return () => reducedMotion.removeEventListener('change', syncMotionPreference);
  }, []);

  useEffect(() => {
    if (!isRunning || prefersReducedMotion) {
      for (const progress of progressByEvent.current.values()) progress.lastFrameAt = null;
      return undefined;
    }

    let frameId = 0;
    const animatePackets = (now: number) => {
      const activeIds = new Set<string>();
      const routeIndexes = new Map<FlowMotionRoute, number>();

      for (const event of flowEventsRef.current) {
        const routeName = getMotionRoute(event);
        const token = tokenRefs.current.get(event.id);
        const route = routeName ? routeRefs.current[routeName] : null;
        if (!routeName || !token || !route) continue;

        const routeIndex = routeIndexes.get(routeName) ?? 0;
        routeIndexes.set(routeName, routeIndex + 1);
        activeIds.add(event.id);
        let progress = progressByEvent.current.get(event.id);
        if (!progress || progress.route !== routeName) {
          progress = { route: routeName, elapsedMs: routeIndex * 190, lastFrameAt: now };
        } else if (progress.lastFrameAt !== null) {
          progress.elapsedMs += now - progress.lastFrameAt;
          progress.lastFrameAt = now;
        } else {
          progress.lastFrameAt = now;
        }
        progressByEvent.current.set(event.id, progress);

        const length = route.getTotalLength();
        const duration = motionDurations[routeName];
        const distance = length * Math.min(progress.elapsedMs / duration, 1);
        const point = route.getPointAtLength(distance);
        const nextPoint = route.getPointAtLength(Math.min(distance + 1, length));
        const angle = Math.atan2(nextPoint.y - point.y, nextPoint.x - point.x) * (180 / Math.PI);
        token.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
      }

      for (const eventId of progressByEvent.current.keys()) {
        if (!activeIds.has(eventId)) progressByEvent.current.delete(eventId);
      }
      frameId = window.requestAnimationFrame(animatePackets);
    };

    frameId = window.requestAnimationFrame(animatePackets);
    return () => {
      window.cancelAnimationFrame(frameId);
      for (const progress of progressByEvent.current.values()) progress.lastFrameAt = null;
    };
  }, [isRunning, motionSignature, prefersReducedMotion]);

  const copy = translations[language].flow;
  const receiverLabel = receiverStatus === 'online' ? copy.receiverOnlineShort : copy.receiverOfflineShort;
  const description = language === 'en'
    ? `${totalEvents} events flow from the producer through a queue and workers to a ${receiverLabel} receiver. ${delivering} deliveries are in progress; ${retrying} ${copy.retryingShort}. ${delivered} delivered and ${deadLetter} ${copy.deadLetterCountLabel}. ${copy.lifecycleDescription} ${copy.markers}`
    : `${totalEvents} händelser går från producenten genom kön och arbetarna till en ${receiverLabel} mottagare. ${delivering} ${copy.delivering} ${retrying} ${copy.retryingShort}. ${delivered} ${copy.delivered} ${deadLetter} ${copy.deadLetterCountLabel}. ${copy.lifecycleDescription} ${copy.markers}`;
  const nodes: FlowNodeData[] = [
    { id: 'producer', index: '01', label: copy.producer, detail: `${formatCompactCount(totalEvents, language)} ${copy.eventsReceived}`, status: 'normal', x: 110, y: 340, labelX: 24, labelY: 242 },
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
        <path ref={(element) => { routeRefs.current.delivery = element; }} className={styles.route} d={deliveryRoute} aria-hidden="true" />
        <path className={styles.motionTrack} d={deliveryRoute} aria-hidden="true" />
        <path ref={(element) => { routeRefs.current.retry = element; }} className={styles.retryRoute} d={retryRoute} aria-hidden="true" />
        <path ref={(element) => { routeRefs.current.deadLetter = element; }} className={styles.deadLetterRoute} d={deadLetterRoute} aria-hidden="true" />
        <path ref={(element) => { routeRefs.current.replay = element; }} className={styles.replayRoute} d={replayRoute} aria-hidden="true" />
        <text className={`${styles.routeLabel} ${styles.retryLabel}`} x="690" y="252">
          {copy.retryPathLabel}
        </text>
        <text className={`${styles.routeLabel} ${styles.replayLabel}`} x="510" y="414">
          {copy.replayPathLabel}
        </text>
        <text
          className={`${styles.routeLabel} ${styles.deadLetterLabel}`}
          x="820"
          y="430"
          textAnchor="middle"
        >
          {copy.deadLetterPathLabel}
        </text>
        {nodes.map((node) => <FlowNode key={node.id} node={node} />)}
        {flowEvents.map((event) => {
          const motionRoute = getMotionRoute(event);
          const motionPath = motionRoute ? motionRoutes[motionRoute] : undefined;

          return (
            <g
              ref={(element) => {
                if (element) tokenRefs.current.set(event.id, element);
                else tokenRefs.current.delete(event.id);
              }}
              className={styles.eventToken}
              data-event-id={event.id}
              data-status={event.status}
              data-running={isRunning}
              data-motion-path={motionPath}
              data-motion-duration={motionRoute ? motionDurations[motionRoute] : undefined}
              key={event.id}
              transform={event.status === 'delivered' ? 'translate(850 160)' : undefined}
              aria-hidden="true"
            >
              <title>{event.id}: {formatEventStatus(event.status, language)}</title>
              <rect className={styles.tokenHalo} x="-20" y="-15" width="40" height="30" rx="11" />
              <rect className={styles.tokenBody} data-packet-body x="-14" y="-10" width="28" height="20" rx="5" />
              <path className={styles.tokenGlyph} data-packet-glyph d="M -8 -3 H 3 M -8 3 H -1 M 4 -4 L 8 0 L 4 4" />
            </g>
          );
        })}
      </svg>
      <FlowNodeList nodes={nodes} label={copy.accessibilityTitle} />
    </>
  );
}
