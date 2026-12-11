import { useEffect, useReducer } from 'react';
import { FlowCanvas } from './components/flow/FlowCanvas';
import { SimulationControls } from './components/ui/SimulationControls';
import { SimulationMetrics } from './components/ui/SimulationMetrics';
import { initialSimulationState } from './simulation/initialState';
import { stepSimulation } from './simulation/stepSimulation';
import styles from './App.module.css';

export default function App() {
  const [state, dispatch] = useReducer(stepSimulation, initialSimulationState);
  const queued = state.events.filter(({ status }) => status === 'queued').length;
  const delivered = state.events.filter(({ status }) => status === 'delivered').length;
  const retrying = state.events.filter(({ status }) => status === 'retry_wait').length;
  const deadLetter = state.events.filter(({ status }) => status === 'dead_letter').length;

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
            Take the receiver offline, watch events queue, and bring it back to see retries recover.
          </p>
        </section>

        <div className={styles.dashboard}>
          <SimulationControls
            isRunning={state.isRunning}
            receiverStatus={state.receiverStatus}
            onToggleRunning={() =>
              dispatch({ type: state.isRunning ? 'PAUSE' : 'START' })
            }
            onToggleReceiver={() =>
              dispatch({
                type: 'SET_RECEIVER_STATUS',
                status: state.receiverStatus === 'online' ? 'offline' : 'online',
              })
            }
          />
          <SimulationMetrics
            queued={queued}
            delivered={delivered}
            retrying={retrying}
            deadLetter={deadLetter}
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
              totalEvents={state.events.length}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
