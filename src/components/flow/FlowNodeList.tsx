import type { FlowNodeData } from './FlowNode';
import styles from './FlowCanvas.module.css';

export function FlowNodeList({ nodes, label }: { nodes: readonly FlowNodeData[]; label: string }) {
  return (
    <ol className={styles.mobileFlow} aria-label={label}>
      {nodes.map((node) => (
        <li className={styles.mobileNode} data-status={node.status} key={node.id}>
          <span className={styles.mobileNodeIndex}>{node.index}</span>
          <span className={styles.mobileNodeCopy}>
            <strong className={styles.mobileNodeLabel}>{node.label}</strong>
            <span className={styles.mobileNodeDetail}>{node.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
