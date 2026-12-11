import { useEffect, useReducer, useState } from 'react';
import { FlowCanvas } from './components/flow/FlowCanvas';
import { EventExplorer } from './components/ui/EventExplorer';
import { SimulationControls } from './components/ui/SimulationControls';
import { SimulationMetrics } from './components/ui/SimulationMetrics';
import { formatDeliveryDelay, formatSimulationTime, translations, type Language } from './i18n';
import { initialSimulationState } from './simulation/initialState';
import { estimateDeliveryDelay } from './simulation/estimateDeliveryDelay';
import { stepSimulation } from './simulation/stepSimulation';
import styles from './App.module.css';

export default function App() {
  const [state, dispatch] = useReducer(stepSimulation, initialSimulationState);
  const [language, setLanguage] = useState<Language>('en');
  const copy = translations[language];
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialSimulationState.events[0]?.id ?? null,
  );
  const latestDeadLetterEvent = [...state.events]
    .reverse()
    .find(({ status }) => status === 'dead_letter') ?? null;
  const queued = state.events.filter(({ status }) => status === 'queued').length;
  const delivered =
    state.archivedDelivered +
    state.events.filter(({ status }) => status === 'delivered').length;
  const retrying = state.events.filter(({ status }) => status === 'retry_wait').length;
  const delivering = state.events.filter(({ status }) => status === 'delivering').length;
  const activeFlowEvents = state.events
    .filter(({ status }) => status === 'delivering' || status === 'retry_wait' || status === 'dead_letter')
    .slice(-3);
  const replayedFlowEvents = state.events
    .filter((event) =>
      event.status === 'queued' &&
      event.attempts > 0 &&
      event.history.at(-1)?.outcome === 'pending',
    )
    .slice(-1);
  const flowEvents = [
    ...activeFlowEvents,
    ...replayedFlowEvents,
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
  const formattedDeliveryDelay = formatDeliveryDelay(deliveryDelay, language);
  const outageRemainingSeconds =
    state.outageRecoveryAtMs === null
      ? null
      : Math.max(0, Math.ceil((state.outageRecoveryAtMs - state.nowMs) / 1_000));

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
    <main className={styles.app} data-theme="dark" lang={language === 'sv' ? 'sv' : 'en'}>
      <div className={styles.shell}>
        <section className={styles.hero} aria-labelledby="page-title">
          <div className={styles.heroTop}>
            <p className={styles.eyebrow}>{copy.eyebrow}</p>
            <div className={styles.languageSwitch} role="group" aria-label={copy.languageLabel}>
              <button
                className={styles.languageButton}
                type="button"
                aria-pressed={language === 'en'}
                onClick={() => setLanguage('en')}
              >
                English
              </button>
              <button
                className={styles.languageButton}
                type="button"
                aria-pressed={language === 'sv'}
                onClick={() => setLanguage('sv')}
              >
                Svenska
              </button>
            </div>
          </div>
          <h1 className={styles.title} id="page-title">
            RelayLab
          </h1>
          <p className={styles.tagline}>{copy.tagline}</p>
          <p className={styles.description}>{copy.description}</p>
        </section>

        <div className={styles.dashboard}>
          <aside className={styles.dashboardSidebar}>
            <SimulationControls
              language={language}
              isRunning={state.isRunning}
              receiverStatus={state.receiverStatus}
              outageRemainingSeconds={outageRemainingSeconds}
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
              onStartOutageScenario={() => dispatch({ type: 'START_OUTAGE_SCENARIO' })}
              onReset={() => dispatch({ type: 'RESET' })}
              onIncomingRateChange={(value) => dispatch({ type: 'SET_INCOMING_RATE', value })}
              onWorkerCapacityChange={(value) =>
                dispatch({ type: 'SET_WORKER_CAPACITY', value })
              }
            />
          </aside>
          <div className={styles.dashboardStage}>
            <section className={styles.flowPanel} aria-labelledby="flow-heading">
              <div className={styles.flowHeader}>
                <h2 className={styles.flowTitle} id="flow-heading">
                  {copy.flow.heading}
                </h2>
                <p className={styles.clock}>
                  {formatSimulationTime(state.nowMs / 1_000, language)}
                </p>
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
                language={language}
              />
              <section className={styles.flowGuide} aria-label={copy.flow.lifecycleTitle}>
                {[
                  { number: '01', title: copy.flow.queueLead, text: copy.flow.queueExplanation },
                  { number: '02', title: copy.flow.retryLead, text: copy.flow.retryExplanation },
                  { number: '03', title: copy.flow.deadLetterLead, text: copy.flow.deadLetterExplanation },
                ].map((step) => (
                  <article className={styles.flowStep} key={step.number}>
                    <h3 className={styles.flowStepTitle}>
                      <span className={styles.flowStepNumber} aria-hidden="true">{step.number}</span>
                      {step.title}
                    </h3>
                    <p className={styles.flowStepText}>{step.text}</p>
                  </article>
                ))}
              </section>
              {latestDeadLetterEvent && (
                <div className={styles.flowReplay}>
                  <p className={styles.flowReplayText}>{copy.flow.replayHelp}</p>
                  <button
                    className={styles.flowReplayButton}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(latestDeadLetterEvent.id);
                      dispatch({ type: 'REPLAY_DEAD_LETTER', eventId: latestDeadLetterEvent.id });
                    }}
                  >
                    {copy.flow.replayLatestAction(latestDeadLetterEvent.id)}
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
        <SimulationMetrics
          received={state.totalReceived}
          queued={queued}
          delivered={delivered}
          retrying={retrying}
          delivering={delivering}
          deadLetter={deadLetter}
          deliveryDelay={formattedDeliveryDelay}
          language={language}
        />
        <EventExplorer
          language={language}
          events={state.events}
          selectedEventId={selectedEventIdForDetails}
          totalEventsReceived={state.totalReceived}
          archivedEventCount={archivedEventCount}
          onSelectEvent={setSelectedEventId}
          onReplayEvent={(eventId) =>
            dispatch({ type: 'REPLAY_DEAD_LETTER', eventId })
          }
          onReplayEvents={(eventIds) =>
            dispatch({ type: 'REPLAY_DEAD_LETTER_BATCH', eventIds })
          }
        />
      </div>
    </main>
  );
}
