import { translations, type Language } from '../../i18n';
import styles from './SimulationMetrics.module.css';

interface SimulationMetricsProps {
  received: number;
  queued: number;
  delivered: number;
  retrying: number;
  delivering: number;
  deadLetter: number;
  deliveryDelay: string;
  language: Language;
}

export function SimulationMetrics({
  received,
  queued,
  delivered,
  retrying,
  delivering,
  deadLetter,
  deliveryDelay,
  language,
}: SimulationMetricsProps) {
  const copy = translations[language].metrics;
  const metrics: {
    label: string;
    accessibleName: string;
    value: number | string;
    description?: string;
  }[] = [
    { label: copy.received, accessibleName: copy.receivedAccessible, value: received },
    { label: copy.queued, accessibleName: copy.queuedAccessible, value: queued },
    { label: copy.delivered, accessibleName: copy.deliveredAccessible, value: delivered },
    { label: copy.retrying, accessibleName: copy.retryingAccessible, value: retrying },
    { label: copy.delivering, accessibleName: copy.deliveringAccessible, value: delivering },
    { label: copy.deadLetter, accessibleName: copy.deadLetterAccessible, value: deadLetter },
    {
      label: copy.delay,
      accessibleName: copy.delayAccessible,
      value: deliveryDelay,
      description: copy.delayDescription,
    },
  ];

  return (
    <section className={styles.metrics} aria-label={copy.region}>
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
