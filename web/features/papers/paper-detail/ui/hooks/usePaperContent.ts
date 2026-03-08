import { useState, useCallback, useRef } from 'react';
import { Section, ContentBlock } from '@/features/papers/shared/domain';
import { SectionContentOperation } from '@/features/papers/paper-detail/domain/operations';
import { SectionEditState, ClipboardContent } from '@/features/papers/paper-detail/domain/state';
import { SectionEditEvent } from '@/features/papers/paper-detail/domain/events';
import { PaperContentService } from '@/features/papers/paper-detail/application/contentService';

interface UsePaperContentOptions {
  paperId: string;
  initialSections: Section[];
  onSectionsChange?: (sections: Section[]) => void;
  onOperation?: (operation: SectionContentOperation) => void;
  onEvent?: (event: SectionEditEvent) => void;
}

export function usePaperContent({
  paperId,
  initialSections,
  onSectionsChange,
  onOperation,
  onEvent
}: UsePaperContentOptions) {
  // 章节列表状态
  const [sections, setSections] = useState<Section[]>(initialSections);
  
  // 编辑状态
  const [editState, setEditState] = useState<SectionEditState>({
    isEditing: false
  });
  
  // 剪贴板状态
  const [clipboard, setClipboard] = useState<ClipboardContent | undefined>();
  
  // 用于生成唯一ID的计数器
  const idCounterRef = useRef(0);

  // 生成唯一ID
  const generateId = useCallback((prefix: string) => {
    return `${prefix}-${Date.now()}-${++idCounterRef.current}`;
  }, []);

  // 触发操作回调
  const triggerOperation = useCallback((operation: SectionContentOperation) => {
    // 为操作添加paperId
    const operationWithPaperId = {
      ...operation,
      paperId
    };
    
    onOperation?.(operationWithPaperId);
  }, [paperId, onOperation]);

  // 触发事件回调
  const triggerEvent = useCallback((event: SectionEditEvent) => {
    onEvent?.(event);
  }, [onEvent]);

  // 更新章节列表
  const updateSections = useCallback((newSections: Section[]) => {
    setSections(newSections);
    onSectionsChange?.(newSections);
  }, [onSectionsChange]);

  // 创建章节
  const createSection = useCallback((
    title: string,
    titleZh?: string,
    targetSectionId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ) => {
    const request = {
      id: generateId('section'),
      title,
      title_zh: titleZh,
      position: 0
    };

    const { sections: newSections, operation } = PaperContentService.createSection(
      sections,
      request,
      targetSectionId,
      position
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, generateId, updateSections, triggerOperation]);

  // 更新章节
  const updateSection = useCallback((
    sectionId: string,
    updates: { title?: string; title_zh?: string; number?: string }
  ) => {
    const { sections: newSections, operation } = PaperContentService.updateSection(
      sections,
      sectionId,
      updates
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 移动章节
  const moveSection = useCallback((
    sectionId: string,
    targetSectionId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ) => {
    const { sections: newSections, operation } = PaperContentService.moveSection(
      sections,
      sectionId,
      targetSectionId,
      position
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 删除章节
  const deleteSection = useCallback((sectionId: string) => {
    const { sections: newSections, operation } = PaperContentService.deleteSection(
      sections,
      sectionId
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 创建内容块
  const createBlock = useCallback((
    sectionId: string,
    type: ContentBlock['type'],
    content: any,
    targetBlockId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ) => {
    const request = {
      id: generateId('block'),
      type,
      position: 0,
      content
    };

    const { sections: newSections, operation } = PaperContentService.createBlock(
      sections,
      sectionId,
      request,
      targetBlockId,
      position
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, generateId, updateSections, triggerOperation]);

  // 更新内容块
  const updateBlock = useCallback((
    sectionId: string,
    blockId: string,
    updates: any
  ) => {
    const { sections: newSections, operation } = PaperContentService.updateBlock(
      sections,
      sectionId,
      blockId,
      updates
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 移动内容块
  const moveBlock = useCallback((
    sectionId: string,
    blockId: string,
    targetBlockId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ) => {
    const { sections: newSections, operation } = PaperContentService.moveBlock(
      sections,
      sectionId,
      blockId,
      targetBlockId,
      position
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 删除内容块
  const deleteBlock = useCallback((
    sectionId: string,
    blockId: string
  ) => {
    const { sections: newSections, operation } = PaperContentService.deleteBlock(
      sections,
      sectionId,
      blockId
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, updateSections, triggerOperation]);

  // 复制内容块
  const copyBlock = useCallback((
    sectionId: string,
    blockId: string
  ) => {
    const { clipboard: newClipboard, operation } = PaperContentService.copyBlock(
      sections,
      sectionId,
      blockId
    );

    setClipboard(newClipboard);
    triggerOperation(operation);
    
    triggerEvent({
      type: 'block-selected',
      payload: { sectionId, blockId }
    });
  }, [sections, triggerOperation, triggerEvent]);

  // 粘贴内容块
  const pasteBlock = useCallback((
    sectionId: string,
    targetBlockId?: string,
    position: 'after' | 'end' = 'end'
  ) => {
    if (!clipboard) return;

    const { sections: newSections, operation } = PaperContentService.pasteBlock(
      sections,
      sectionId,
      clipboard,
      targetBlockId,
      position
    );

    updateSections(newSections);
    triggerOperation(operation);
  }, [sections, clipboard, updateSections, triggerOperation]);

  // 开始编辑章节
  const startEditingSection = useCallback((sectionId: string) => {
    setEditState({
      isEditing: true,
      editingSectionId: sectionId
    });

    triggerEvent({
      type: 'section-edit-start',
      payload: { sectionId }
    });
  }, [triggerEvent]);

  // 结束编辑章节
  const finishEditingSection = useCallback(() => {
    setEditState({
      isEditing: false
    });

    triggerEvent({
      type: 'section-edit-end',
      payload: {}
    });
  }, [triggerEvent]);

  // 开始编辑内容块
  const startEditingBlock = useCallback((sectionId: string, blockId: string) => {
    setEditState({
      isEditing: true,
      editingSectionId: sectionId,
      editingBlockId: blockId
    });

    triggerEvent({
      type: 'block-edit-start',
      payload: { sectionId, blockId }
    });
  }, [triggerEvent]);

  // 结束编辑内容块
  const finishEditingBlock = useCallback(() => {
    setEditState({
      isEditing: false
    });

    triggerEvent({
      type: 'block-edit-end',
      payload: {}
    });
  }, [triggerEvent]);

  return {
    // 状态
    sections,
    editState,
    clipboard,
    
    // 章节操作
    createSection,
    updateSection,
    moveSection,
    deleteSection,
    
    // 内容块操作
    createBlock,
    updateBlock,
    moveBlock,
    deleteBlock,
    copyBlock,
    pasteBlock,
    
    // 编辑状态管理
    startEditingSection,
    finishEditingSection,
    startEditingBlock,
    finishEditingBlock,
    
    // 工具方法
    generateId
  };
}