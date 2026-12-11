import type { ReceiverStatus } from '../../simulation/types';
import styles from './FlowCanvas.module.css';

export interface FlowNodeData {
  id: string;
  index: string;
  label: string;
  detail: string;
  status: 'normal' | 'active' | ReceiverStatus;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
}

export function FlowNode({ node }: { node: FlowNodeData }) {
  return (
    <g className={styles.node} data-node-id={node.id} data-status={node.status}>
      <ellipse className={styles.platformGlow} cx={node.x} cy={node.y + 22} rx="56" ry="15" />
      <ellipse className={styles.platform} cx={node.x} cy={node.y + 22} rx="49" ry="10" />
      <circle className={styles.nodeHalo} cx={node.x} cy={node.y} r="34" />
      <circle className={styles.nodeCore} cx={node.x} cy={node.y} r="25" />
      <text className={styles.nodeIndex} x={node.x} y={node.y + 5} textAnchor="middle">
        {node.index}
      </text>
      <rect className={styles.nodeLabelBox} x={node.labelX} y={node.labelY} width="172" height="54" rx="10" data-node-label-box />
      <text className={styles.nodeLabel} x={node.labelX + 14} y={node.labelY + 21}>
        {node.label}
      </text>
      <circle className={styles.nodeStatusDot} cx={node.labelX + 15} cy={node.labelY + 39} r="4" />
      <text className={styles.nodeDetail} data-node-detail x={node.labelX + 27} y={node.labelY + 43}>
        {node.detail}
      </text>
    </g>
  );
}
