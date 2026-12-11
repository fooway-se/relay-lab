import type { ReceiverStatus } from '../../simulation/types';
import styles from './FlowCanvas.module.css';

interface FlowCanvasProps {
  queued: number;
  retrying: number;
  delivered: number;
  deadLetter: number;
  receiverStatus: ReceiverStatus;
  totalEvents: number;
  workerCapacityPerSecond: number;
}

export function FlowCanvas({
  queued,
  retrying,
  delivered,
  deadLetter,
  receiverStatus,
  totalEvents,
  workerCapacityPerSecond,
}: FlowCanvasProps) {
  const nodes = [
    { label: 'Producer', detail: `${totalEvents} events received`, status: 'normal' },
    { label: 'Queue', detail: `${queued} queued`, status: 'normal' },
    {
      label: 'Workers',
      detail: `${workerCapacityPerSecond}/s capacity · ${retrying} retrying`,
      status: 'normal',
    },
    { label: 'Receiver', detail: receiverStatus, status: receiverStatus },
  ];

  return (
    <svg
      className={styles.canvas}
      viewBox="0 0 920 150"
      role="img"
      aria-labelledby="flow-title flow-description"
    >
      <title id="flow-title">Webhook event flow</title>
      <desc id="flow-description">
        {totalEvents} events flow from the producer through a queue and workers to a{' '}
        {receiverStatus} receiver. {delivered} delivered and {deadLetter} dead-lettered.
      </desc>
      <defs>
        <marker
          id="flow-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path className={styles.arrow} d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>
      {[0, 1, 2].map((index) => (
        <line
          className={styles.edge}
          key={index}
          x1={210 + index * 230}
          y1="75"
          x2={250 + index * 230}
          y2="75"
          markerEnd="url(#flow-arrow)"
        />
      ))}
      {nodes.map((node, index) => {
        const x = 20 + index * 230;

        return (
          <g className={styles.node} data-status={node.status} key={node.label}>
            <rect className={styles.nodeRect} x={x} y="28" width="190" height="94" rx="14" />
            <text className={styles.nodeIndex} x={x + 16} y="52">
              {String(index + 1).padStart(2, '0')}
            </text>
            <text className={styles.nodeLabel} x={x + 16} y="78">
              {node.label}
            </text>
            <text className={styles.nodeDetail} x={x + 16} y="101">
              {node.detail}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
