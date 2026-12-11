import styles from './SimulationMetrics.module.css';

interface SimulationMetricsProps {
  received: number;
  queued: number;
  delivered: number;
  retrying: number;
  delivering: number;
  deadLetter: number;
  deliveryDelay: string;
}

export function SimulationMetrics({
  received,
  queued,
  delivered,
  retrying,
  delivering,
  deadLetter,
  deliveryDelay,
}: SimulationMetricsProps) {
  const metrics: {
    label: string;
    accessibleName: string;
    value: number | string;
    description?: string;
  }[] = [
    { label: 'Received', accessibleName: 'Events received', value: received },
    { label: 'Queued', accessibleName: 'Queued events', value: queued },
    { label: 'Delivered', accessibleName: 'Delivered events', value: delivered },
    { label: 'Retrying', accessibleName: 'Retrying events', value: retrying },
    { label: 'Delivering', accessibleName: 'Delivering events', value: delivering },
    { label: 'Dead-letter', accessibleName: 'Dead-letter events', value: deadLetter },
    {
      label: 'Est. delivery delay',
      accessibleName: 'Estimated delivery delay',
      value: deliveryDelay,
      description: 'Based on queue depth and spare worker capacity.',
    },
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
            {metric.description && <p className={styles.description}>{metric.description}</p>}
          </div>
        ))}
      </dl>
    </section>
  );
}
