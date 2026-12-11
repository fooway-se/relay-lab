import { useEffect, useReducer, useState } from 'react';
import { FlowCanvas } from './components/flow/FlowCanvas';
import { EventExplorer } from './components/ui/EventExplorer';
import { SimulationControls } from './components/ui/SimulationControls';
import { SimulationMetrics } from './components/ui/SimulationMetrics';
import { initialSimulationState } from './simulation/initialState';
import { estimateDeliveryDelay } from './simulation/estimateDeliveryDelay';
import { stepSimulation } from './simulation/stepSimulation';
import styles from './App.module.css';

export default function App() {
  const [state, dispatch] = useReducer(stepSimulation, initialSimulationState);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialSimulationState.events[0]?.id ?? null,
  );
  const queued = state.events.filter(({ status }) => status === 'queued').length;
  const delivered =
    state.archivedDelivered +
    state.events.filter(({ status }) => status === 'delivered').length;
  const retrying = state.events.filter(({ status }) => status === 'retry_wait').length;
  const delivering = state.events.filter(({ status }) => status === 'delivering').length;
  const flowEvents = [
    ...state.events.filter(({ status }) => status === 'delivering').slice(-3),
    ...state.events.filter(({ status }) => status === 'delivered').slice(-1),
  ];
  const deadLetter =
    state.archivedDeadLetter +
    state.events.filter(({ status }) => status === 'dead_letter').length;
  const archivedEventCount = state.archivedDelivered + state.archivedDeadLetter;
  const selectedEventIdForDetails = state.events.some(({ id }) => id === selectedEventId)
    ? selectedEventId
    : state.events.at(-1)?.id ?? null;
  const deliveryDelay = estimateDeliveryDelay({
    queued,
    incomingRatePerSecond: state.incomingRatePerSecond,
    workerCapacityPerSecond: state.workerCapacityPerSecond,
    receiverStatus: state.receiverStatus,
  });

  useEffect(() => {
    if (!state.isRunning) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      dispatch({ type: 'TICK', dtMs: 1_000 });
    }, 1_000);

    return () => window.clearInterval(intervalId);
  }, [state.isRunning]);

  return (
    <main className={styles.app}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a className={styles.brand} href="/" aria-label="RelayLab home">
            <span className={styles.mark} aria-hidden="true">
              R
            </span>
            <span className={styles.brandName}>RelayLab</span>
          </a>
          <p className={styles.headerNote}>Interactive webhook reliability sandbox</p>
        </header>

        <section className={styles.hero} aria-labelledby="page-title">
          <p className={styles.eyebrow}>Integration reliability, made visible</p>
          <h1 className={styles.title} id="page-title">
            RelayLab
          </h1>
          <p className={styles.tagline}>A visual webhook reliability sandbox</p>
          <p className={styles.description}>
            Adjust traffic and worker capacity, trigger an outage, and watch the queue recover.
          </p>
          <p className={styles.simulationNotice} role="note">
            <strong>Simulation only.</strong> Events run in this browser; no real webhook requests
            are sent.
          </p>
        </section>

        <div className={styles.dashboard}>
          <SimulationControls
            isRunning={state.isRunning}
            receiverStatus={state.receiverStatus}
            incomingRatePerSecond={state.incomingRatePerSecond}
            workerCapacityPerSecond={state.workerCapacityPerSecond}
            onToggleRunning={() =>
              dispatch({ type: state.isRunning ? 'PAUSE' : 'START' })
            }
            onToggleReceiver={() =>
              dispatch({
                type: 'SET_RECEIVER_STATUS',
                status: state.receiverStatus === 'online' ? 'offline' : 'online',
              })
            }
            onReset={() => dispatch({ type: 'RESET' })}
            onIncomingRateChange={(value) => dispatch({ type: 'SET_INCOMING_RATE', value })}
            onWorkerCapacityChange={(value) =>
              dispatch({ type: 'SET_WORKER_CAPACITY', value })
            }
          />
          <SimulationMetrics
            received={state.totalReceived}
            queued={queued}
            delivered={delivered}
            retrying={retrying}
            delivering={delivering}
            deadLetter={deadLetter}
            deliveryDelay={deliveryDelay}
          />
          <section className={styles.flowPanel} aria-labelledby="flow-heading">
            <div className={styles.flowHeader}>
              <h2 className={styles.flowTitle} id="flow-heading">
                Live traffic flow
              </h2>
              <p className={styles.clock}>Simulation time: {state.nowMs / 1_000}s</p>
            </div>
            <FlowCanvas
              queued={queued}
              retrying={retrying}
              delivered={delivered}
              deadLetter={deadLetter}
              receiverStatus={state.receiverStatus}
              totalEvents={state.totalReceived}
              workerCapacityPerSecond={state.workerCapacityPerSecond}
              delivering={delivering}
              flowEvents={flowEvents}
              isRunning={state.isRunning}
            />
            <p className={styles.flowExplanation}>
              A <strong>queue</strong> holds events while they wait for workers. <strong>Retries</strong>{' '}
              make another delivery attempt after a failure. The <strong>dead-letter queue (DLQ)</strong>{' '}
              holds events after they exhaust retries.
            </p>
          </section>
          <EventExplorer
            events={state.events}
            selectedEventId={selectedEventIdForDetails}
            totalEventsReceived={state.totalReceived}
            archivedEventCount={archivedEventCount}
            onSelectEvent={setSelectedEventId}
            onReplayEvent={(eventId) =>
              dispatch({ type: 'REPLAY_DEAD_LETTER', eventId })
            }
          />
        </div>
      </div>
    </main>
  );
}
