import { InlineNode, TextNode, TextStyle } from '@/features/papers/paper-detail/domain/inline-types';

/**
 * 应用样式到 InlineNode 数组中的指定文本范围
 */
export function applyStyleToInlineNodes(
  nodes: InlineNode[],
  startOffset: number,
  endOffset: number,
  styleType: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code',
  value: boolean = true
): InlineNode[] {
  let currentOffset = 0;
  const result: InlineNode[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      const textNode = node as TextNode;
      const nodeLength = textNode.content.length;
      const nodeEnd = currentOffset + nodeLength;

      // 节点完全在选区之前
      if (nodeEnd <= startOffset) {
        result.push(node);
        currentOffset = nodeEnd;
        continue;
      }

      // 节点完全在选区之后
      if (currentOffset >= endOffset) {
        result.push(node);
        currentOffset = nodeEnd;
        continue;
      }

      // 节点与选区有交集
      const overlapStart = Math.max(0, startOffset - currentOffset);
      const overlapEnd = Math.min(nodeLength, endOffset - currentOffset);

      // 前部分（不在选区内）
      if (overlapStart > 0) {
        result.push({
          type: 'text',
          content: textNode.content.substring(0, overlapStart),
          style: textNode.style
        });
      }

      // 中间部分（在选区内，应用样式）
      const newStyle: TextStyle = { ...textNode.style, [styleType]: value };
      result.push({
        type: 'text',
        content: textNode.content.substring(overlapStart, overlapEnd),
        style: newStyle
      });

      // 后部分（不在选区内）
      if (overlapEnd < nodeLength) {
        result.push({
          type: 'text',
          content: textNode.content.substring(overlapEnd),
          style: textNode.style
        });
      }

      currentOffset = nodeEnd;
    } else {
      result.push(node);
    }
  }

  return result;
}

/**
 * 应用颜色到 InlineNode 数组
 */
export function applyColorToInlineNodes(
  nodes: InlineNode[],
  startOffset: number,
  endOffset: number,
  colorType: 'color' | 'backgroundColor',
  color: string
): InlineNode[] {
  let currentOffset = 0;
  const result: InlineNode[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      const textNode = node as TextNode;
      const nodeLength = textNode.content.length;
      const nodeEnd = currentOffset + nodeLength;

      if (nodeEnd <= startOffset || currentOffset >= endOffset) {
        result.push(node);
        currentOffset = nodeEnd;
        continue;
      }

      const overlapStart = Math.max(0, startOffset - currentOffset);
      const overlapEnd = Math.min(nodeLength, endOffset - currentOffset);

      if (overlapStart > 0) {
        result.push({
          type: 'text',
          content: textNode.content.substring(0, overlapStart),
          style: textNode.style
        });
      }

      const newStyle: TextStyle = { ...textNode.style, [colorType]: color };
      result.push({
        type: 'text',
        content: textNode.content.substring(overlapStart, overlapEnd),
        style: newStyle
      });

      if (overlapEnd < nodeLength) {
        result.push({
          type: 'text',
          content: textNode.content.substring(overlapEnd),
          style: textNode.style
        });
      }

      currentOffset = nodeEnd;
    } else {
      result.push(node);
    }
  }

  return result;
}

/**
 * 清除样式
 */
export function clearStyleFromInlineNodes(
  nodes: InlineNode[],
  startOffset: number,
  endOffset: number
): InlineNode[] {
  let currentOffset = 0;
  const result: InlineNode[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      const textNode = node as TextNode;
      const nodeLength = textNode.content.length;
      const nodeEnd = currentOffset + nodeLength;

      if (nodeEnd <= startOffset || currentOffset >= endOffset) {
        result.push(node);
        currentOffset = nodeEnd;
        continue;
      }

      const overlapStart = Math.max(0, startOffset - currentOffset);
      const overlapEnd = Math.min(nodeLength, endOffset - currentOffset);

      if (overlapStart > 0) {
        result.push({
          type: 'text',
          content: textNode.content.substring(0, overlapStart),
          style: textNode.style
        });
      }

      result.push({
        type: 'text',
        content: textNode.content.substring(overlapStart, overlapEnd)
      });

      if (overlapEnd < nodeLength) {
        result.push({
          type: 'text',
          content: textNode.content.substring(overlapEnd),
          style: textNode.style
        });
      }

      currentOffset = nodeEnd;
    } else {
      result.push(node);
    }
  }

  return result;
}

