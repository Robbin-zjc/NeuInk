import { useState, useCallback } from 'react';
import { InlineNode } from '@/features/papers/paper-detail/domain/inline-types';
import { applyStyleToInlineNodes, applyColorToInlineNodes, clearStyleFromInlineNodes } from './textStyleUtils';

export interface TextSelectionInfo {
  blockId: string;
  sectionId: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  contentNodes: InlineNode[];
}

/**
 * 从 DOM 元素中提取文本偏移量
 */
function getTextOffset(container: Node, targetNode: Node, targetOffset: number): number {
  let offset = 0;
  
  function traverse(node: Node): boolean {
    if (node === targetNode) {
      offset += targetOffset;
      return true;
    }
    
    if (node.nodeType === Node.TEXT_NODE) {
      offset += node.textContent?.length || 0;
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      for (const child of Array.from(node.childNodes)) {
        if (traverse(child)) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  traverse(container);
  return offset;
}

/**
 * 获取选中文本的信息
 */
export function getSelectionInfo(selection: Selection): TextSelectionInfo | null {
  if (!selection.rangeCount || selection.isCollapsed) {
    return null;
  }

  const range = selection.getRangeAt(0);
  const selectedText = range.toString().trim();
  
  if (!selectedText) {
    return null;
  }

  // 查找包含选区的块元素
  let blockElement = range.commonAncestorContainer as HTMLElement;
  if (blockElement.nodeType === Node.TEXT_NODE) {
    blockElement = blockElement.parentElement!;
  }
  
  // 向上查找直到找到有 id 的块元素
  while (blockElement && !blockElement.id) {
    blockElement = blockElement.parentElement!;
  }
  
  if (!blockElement || !blockElement.id) {
    return null;
  }

  const blockId = blockElement.id;
  
  // 查找 section 元素
  let sectionElement = blockElement.parentElement;
  while (sectionElement && !sectionElement.classList.contains('section-group')) {
    sectionElement = sectionElement.parentElement;
  }
  
  const sectionId = sectionElement?.id || '';

  // 查找内容容器（包含实际文本的元素）
  const contentContainer = blockElement.querySelector('[class*="text-"]') || blockElement;

  // 计算选区在内容中的偏移量
  const startOffset = getTextOffset(contentContainer, range.startContainer, range.startOffset);
  const endOffset = getTextOffset(contentContainer, range.endContainer, range.endOffset);

  return {
    blockId,
    sectionId,
    startOffset,
    endOffset,
    selectedText,
    contentNodes: [] // 将在应用样式时填充
  };
}

/**
 * 应用样式的 hook
 */
export function useTextStyleApplication() {
  const [isApplying, setIsApplying] = useState(false);

  const applyStyle = useCallback((
    nodes: InlineNode[],
    startOffset: number,
    endOffset: number,
    styleType: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code' | 'color' | 'backgroundColor' | 'clear',
    value?: string | boolean
  ): InlineNode[] => {
    if (styleType === 'clear') {
      return clearStyleFromInlineNodes(nodes, startOffset, endOffset);
    }
    
    if (styleType === 'color' || styleType === 'backgroundColor') {
      return applyColorToInlineNodes(nodes, startOffset, endOffset, styleType, value as string);
    }
    
    return applyStyleToInlineNodes(nodes, startOffset, endOffset, styleType, value !== false);
  }, []);

  return {
    isApplying,
    setIsApplying,
    applyStyle
  };
}

