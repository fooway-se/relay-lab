import type { SimulatedEvent } from '../../simulation/types';

export const flowMotionPaths = {
  delivery: 'M 110 340 C 220 340 240 280 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160',
  retry: 'M 850 160 C 810 270 710 300 600 220',
  retryDelivery: 'M 600 220 C 710 220 740 160 850 160',
  deadLetter: 'M 850 160 C 900 220 870 330 800 370',
  replay: 'M 800 370 C 660 410 430 400 350 280',
  replayDelivery: 'M 350 280 C 460 280 490 220 600 220 C 710 220 740 160 850 160',
} as const;

export type FlowMotionRoute = keyof typeof flowMotionPaths;

export const flowMotionDurations: Record<FlowMotionRoute, number> = {
  delivery: 1_000,
  retry: 800,
  retryDelivery: 800,
  deadLetter: 1_000,
  replay: 900,
  replayDelivery: 1_000,
};

export interface MotionProgress {
  route: FlowMotionRoute;
  elapsedMs: number;
  queuedRoutes: FlowMotionRoute[];
  finishAfterQueue: boolean;
}

export function getEventMotionRoute(event: SimulatedEvent): FlowMotionRoute | null {
  if (event.status === 'delivering') {
    if (event.retryCount > 0) return 'retryDelivery';
    if (event.attempts > 4 || event.history.at(-1)?.attempt === 5) return 'replayDelivery';
    return 'delivery';
  }
  if (event.status === 'retry_wait') return 'retry';
  if (event.status === 'dead_letter') return 'deadLetter';
  if (event.status === 'queued' && event.attempts > 0 && event.history.at(-1)?.outcome === 'pending') {
    return 'replay';
  }
  return null;
}

export function createMotionProgress(route: FlowMotionRoute, elapsedMs = 0): MotionProgress {
  return { route, elapsedMs, queuedRoutes: [], finishAfterQueue: false };
}

export function queueMotionRoute(
  progress: MotionProgress,
  route: FlowMotionRoute | null,
): MotionProgress {
  if (route === null) {
    return { ...progress, finishAfterQueue: true };
  }

  const lastQueuedRoute = progress.queuedRoutes.at(-1);
  if (progress.route === route || lastQueuedRoute === route) {
    return { ...progress, finishAfterQueue: false };
  }

  if (
    progress.queuedRoutes.length === 0 &&
    progress.elapsedMs >= flowMotionDurations[progress.route]
  ) {
    return createMotionProgress(route);
  }

  return {
    ...progress,
    queuedRoutes: [...progress.queuedRoutes, route],
    finishAfterQueue: false,
  };
}

export function advanceMotionProgress(
  progress: MotionProgress,
  deltaMs: number,
): { progress: MotionProgress | null; completedRoute: FlowMotionRoute | null } {
  let remainingMs = Math.max(0, deltaMs);
  let current = progress;
  let completedRoute: FlowMotionRoute | null = null;

  while (true) {
    const duration = flowMotionDurations[current.route];
    const timeToCompletion = Math.max(0, duration - current.elapsedMs);
    if (remainingMs < timeToCompletion) {
      return {
        progress: { ...current, elapsedMs: current.elapsedMs + remainingMs },
        completedRoute,
      };
    }

    remainingMs -= timeToCompletion;
    completedRoute = current.route;
    const [nextRoute, ...queuedRoutes] = current.queuedRoutes;
    if (nextRoute) {
      current = {
        route: nextRoute,
        elapsedMs: 0,
        queuedRoutes,
        finishAfterQueue: current.finishAfterQueue,
      };
      if (remainingMs === 0) return { progress: current, completedRoute };
      continue;
    }

    if (current.finishAfterQueue) return { progress: null, completedRoute };
    return {
      progress: { ...current, elapsedMs: duration },
      completedRoute,
    };
  }
}
