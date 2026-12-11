import type { ReceiverStatus } from '../../simulation/types';
import styles from './SimulationControls.module.css';

interface SimulationControlsProps {
  isRunning: boolean;
  receiverStatus: ReceiverStatus;
  onToggleRunning: () => void;
  onToggleReceiver: () => void;
}

export function SimulationControls({
  isRunning,
  receiverStatus,
  onToggleRunning,
  onToggleReceiver,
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
          aria-pressed={isReceiverOffline}
          onClick={onToggleReceiver}
        >
          {isReceiverOffline ? 'Restore receiver' : 'Take receiver offline'}
        </button>
      </div>
    </section>
  );
}
