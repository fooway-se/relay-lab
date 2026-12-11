import styles from './App.module.css';

const flowNodes = [
  { name: 'Producer', detail: 'Creates events' },
  { name: 'Queue', detail: 'Holds pending events' },
  { name: 'Workers', detail: 'Deliver and retry' },
  { name: 'Receiver', detail: 'Accepts webhooks' },
];

export default function App() {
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
          <p className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            Early preview
          </p>
        </header>

        <section className={styles.hero} aria-labelledby="page-title">
          <p className={styles.eyebrow}>Integration reliability, made visible</p>
          <h1 className={styles.title} id="page-title">
            RelayLab
          </h1>
          <p className={styles.tagline}>A visual webhook reliability sandbox</p>
          <p className={styles.description}>
            Trigger an outage, watch events queue, and see retries bring the system back.
          </p>
        </section>

        <section className={styles.preview} aria-labelledby="flow-title">
          <div className={styles.previewHeader}>
            <div className={styles.previewCopy}>
              <p className={styles.eyebrow}>The flow</p>
              <h2 className={styles.sectionTitle} id="flow-title">
                One clear path from event to recovery
              </h2>
            </div>
            <p className={styles.previewNote}>Interactive simulation in progress</p>
          </div>

          <ol className={styles.flow} aria-label="Webhook event flow">
            {flowNodes.map((node, index) => (
              <li className={styles.flowNode} key={node.name}>
                <span className={styles.nodeIndex} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <strong className={styles.nodeName}>{node.name}</strong>
                <span className={styles.nodeDetail}>{node.detail}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
