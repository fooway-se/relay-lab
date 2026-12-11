import styles from './SimulationMetrics.module.css';

interface SimulationMetricsProps {
  received: number;
  queued: number;
  delivered: number;
  retrying: number;
  delivering: number;
  deadLetter: number;
}

export function SimulationMetrics({
  received,
  queued,
  delivered,
  retrying,
  delivering,
  deadLetter,
}: SimulationMetricsProps) {
  const metrics = [
    { label: 'Received', accessibleName: 'Events received', value: received },
    { label: 'Queued', accessibleName: 'Queued events', value: queued },
    { label: 'Delivered', accessibleName: 'Delivered events', value: delivered },
    { label: 'Retrying', accessibleName: 'Retrying events', value: retrying },
    { label: 'Delivering', accessibleName: 'Delivering events', value: delivering },
    { label: 'Dead-letter', accessibleName: 'Dead-letter events', value: deadLetter },
  ];

  return (
    <section className={styles.metrics} aria-label="Simulation metrics">
      <dl className={styles.grid}>
        {metrics.map((metric) => (
          <div className={styles.item} key={metric.label}>
            <dt className={styles.label}>{metric.label}</dt>
            <dd className={styles.value}>
              <output aria-label={metric.accessibleName}>{metric.value}</output>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
