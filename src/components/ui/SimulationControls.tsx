import { formatEventsPerSecond, formatReceiverStatus, translations, type Language } from '../../i18n';
import type { ReceiverStatus } from '../../simulation/types';
import styles from './SimulationControls.module.css';

interface SimulationControlsProps {
  language: Language;
  isRunning: boolean;
  receiverStatus: ReceiverStatus;
  outageRemainingSeconds: number | null;
  incomingRatePerSecond: number;
  workerCapacityPerSecond: number;
  onToggleRunning: () => void;
  onToggleReceiver: () => void;
  onStartOutageScenario: () => void;
  onReset: () => void;
  onIncomingRateChange: (value: number) => void;
  onWorkerCapacityChange: (value: number) => void;
}

export function SimulationControls({
  language,
  isRunning,
  receiverStatus,
  outageRemainingSeconds,
  incomingRatePerSecond,
  workerCapacityPerSecond,
  onToggleRunning,
  onToggleReceiver,
  onStartOutageScenario,
  onReset,
  onIncomingRateChange,
  onWorkerCapacityChange,
}: SimulationControlsProps) {
  const copy = translations[language].controls;
  const isReceiverOffline = receiverStatus === 'offline';

  return (
    <section className={styles.controls} aria-labelledby="controls-title">
      <header className={styles.controlsHeader}>
        <h2 className={styles.heading} id="controls-title">
          {copy.heading}
        </h2>
      </header>
      <div className={styles.simulationActions}>
        <button
          className={`${styles.button} ${styles.primary}`}
          type="button"
          aria-pressed={isRunning}
          onClick={onToggleRunning}
        >
          {isRunning ? copy.pause : copy.start}
        </button>
        <button className={`${styles.button} ${styles.secondary}`} type="button" onClick={onReset}>
          {copy.reset}
        </button>
      </div>
      <section className={styles.failureGroup} aria-labelledby="failure-injection-heading">
        <div className={styles.failureHeader}>
          <h3 className={styles.groupTitle} id="failure-injection-heading">
            {copy.failureHeading}
          </h3>
          <p className={styles.receiverStatus} role="status" aria-live="polite">
            <span
              className={styles.receiverDot}
              data-status={receiverStatus}
              aria-hidden="true"
            />
            {formatReceiverStatus(receiverStatus, language)}
          </p>
        </div>
        <div className={styles.actions}>
          <button
            className={`${styles.button} ${styles.secondary}`}
            type="button"
            aria-pressed={isReceiverOffline}
            onClick={onToggleReceiver}
          >
            {isReceiverOffline ? copy.restore : copy.takeOffline}
          </button>
          <button
            className={`${styles.button} ${styles.secondary} ${styles.injectButton}`}
            type="button"
            disabled={outageRemainingSeconds !== null}
            onClick={onStartOutageScenario}
          >
            {copy.runOutageScenario}
          </button>
        </div>
        {outageRemainingSeconds !== null && (
          <p className={styles.outageStatus} role="status" aria-live="polite">
            {copy.outageScenarioActive(outageRemainingSeconds)}
          </p>
        )}
      </section>
      <section className={styles.trafficGroup} aria-labelledby="traffic-heading">
        <h3 className={styles.groupTitle} id="traffic-heading">
          {copy.trafficHeading}
        </h3>
        <div className={styles.rangeControls}>
          <label className={styles.range}>
            <span className={styles.rangeHeading}>
              <span>{copy.incomingRate}</span>
              <output aria-label={copy.incomingRateValue}>
                {formatEventsPerSecond(incomingRatePerSecond, language)}
              </output>
            </span>
            <input
              aria-label={copy.incomingRate}
              className={styles.rangeInput}
              type="range"
              min="0"
              max="8"
              step="1"
              value={incomingRatePerSecond}
              onChange={(event) => onIncomingRateChange(Number(event.currentTarget.value))}
            />
            <span className={styles.rangeBounds} aria-hidden="true">
              <span>0/s</span>
              <span>8/s</span>
            </span>
          </label>
          <label className={styles.range}>
            <span className={styles.rangeHeading}>
              <span>{copy.workerCapacity}</span>
              <output aria-label={copy.workerCapacityValue}>
                {formatEventsPerSecond(workerCapacityPerSecond, language)}
              </output>
            </span>
            <input
              aria-label={copy.workerCapacity}
              className={styles.rangeInput}
              type="range"
              min="0"
              max="8"
              step="1"
              value={workerCapacityPerSecond}
              onChange={(event) => onWorkerCapacityChange(Number(event.currentTarget.value))}
            />
            <span className={styles.rangeBounds} aria-hidden="true">
              <span>0/s</span>
              <span>8/s</span>
            </span>
          </label>
        </div>
      </section>
    </section>
  );
}
