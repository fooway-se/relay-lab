import type { ReceiverStatus } from '../../simulation/types';
import styles from './SimulationControls.module.css';

interface SimulationControlsProps {
  isRunning: boolean;
  receiverStatus: ReceiverStatus;
  incomingRatePerSecond: number;
  workerCapacityPerSecond: number;
  onToggleRunning: () => void;
  onToggleReceiver: () => void;
  onReset: () => void;
  onIncomingRateChange: (value: number) => void;
  onWorkerCapacityChange: (value: number) => void;
}

export function SimulationControls({
  isRunning,
  receiverStatus,
  incomingRatePerSecond,
  workerCapacityPerSecond,
  onToggleRunning,
  onToggleReceiver,
  onReset,
  onIncomingRateChange,
  onWorkerCapacityChange,
}: SimulationControlsProps) {
  const isReceiverOffline = receiverStatus === 'offline';

  return (
    <section className={styles.controls} aria-labelledby="controls-title">
      <div className={styles.controlsHeader}>
        <h2 className={styles.heading} id="controls-title">
          Simulation controls
        </h2>
        <p className={styles.receiverStatus} role="status" aria-live="polite">
          <span
            className={styles.receiverDot}
            data-status={receiverStatus}
            aria-hidden="true"
          />
          Receiver {receiverStatus}
        </p>
      </div>
      <div className={styles.actions}>
        <button
          className={`${styles.button} ${styles.primary}`}
          type="button"
          aria-pressed={isRunning}
          onClick={onToggleRunning}
        >
          {isRunning ? 'Pause simulation' : 'Start simulation'}
        </button>
        <button
          className={`${styles.button} ${styles.secondary}`}
          type="button"
          onClick={onReset}
        >
          Reset simulation
        </button>
        <button
          className={`${styles.button} ${styles.secondary}`}
          type="button"
          aria-pressed={isReceiverOffline}
          onClick={onToggleReceiver}
        >
          {isReceiverOffline ? 'Restore receiver' : 'Take receiver offline'}
        </button>
      </div>
      <div className={styles.rangeControls}>
        <label className={styles.range}>
          <span className={styles.rangeHeading}>
            <span>Incoming rate</span>
            <output aria-label="Incoming rate value">{incomingRatePerSecond} events/s</output>
          </span>
          <input
            aria-label="Incoming rate"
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
            <span>Worker capacity</span>
            <output aria-label="Worker capacity value">{workerCapacityPerSecond} events/s</output>
          </span>
          <input
            aria-label="Worker capacity"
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
  );
}
