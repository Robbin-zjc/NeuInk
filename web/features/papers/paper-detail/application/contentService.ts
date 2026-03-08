import {
  Section,
  ContentBlock,
  CreateSectionRequest,
  UpdateSectionRequest,
  CreateBlockRequest,
  UpdateBlockRequest
} from '@/features/papers/shared/domain';
import {
  SectionContentOperation,
  CreateSectionOperation,
  UpdateSectionOperation,
  MoveSectionOperation,
  DeleteSectionOperation,
  CreateBlockOperation,
  UpdateBlockOperation,
  MoveBlockOperation,
  DeleteBlockOperation,
  CopyBlockOperation,
  PasteBlockOperation
} from '@/features/papers/paper-detail/domain/operations';
import {
  SectionEditState,
  ClipboardContent
} from '@/features/papers/paper-detail/domain/state';

/**
 * 论文内容编辑服务
 * 负责处理章节和内容块的CRUD操作
 */
export class PaperContentService {
  /**
   * 创建新章节
   */
  static createSection(
    sections: Section[],
    request: CreateSectionRequest,
    targetSectionId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ): { sections: Section[]; operation: CreateSectionOperation } {
    const newSection: Section = {
      id: request.id,
      number: request.number,
      title: request.title,
      title_zh: request.title_zh,
      blocks: []
    };

    let newSections = [...sections];
    
    if (position === 'end' || !targetSectionId) {
      // 添加到末尾
      newSections.push(newSection);
    } else {
      // 插入到指定位置
      const targetIndex = newSections.findIndex(s => s.id === targetSectionId);
      if (targetIndex !== -1) {
        const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
        newSections.splice(insertIndex, 0, newSection);
      } else {
        // 如果找不到目标章节，添加到末尾
        newSections.push(newSection);
      }
    }

    const operation: CreateSectionOperation = {
      type: 'create-section',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        section: request,
        targetSectionId,
        position
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 更新章节
   */
  static updateSection(
    sections: Section[],
    sectionId: string,
    updates: UpdateSectionRequest
  ): { sections: Section[]; operation: UpdateSectionOperation } {
    const newSections = sections.map(section => {
      if (section.id === sectionId) {
        return {
          ...section,
          ...updates
        };
      }
      return section;
    });

    const operation: UpdateSectionOperation = {
      type: 'update-section',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        updates
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 移动章节
   */
  static moveSection(
    sections: Section[],
    sectionId: string,
    targetSectionId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ): { sections: Section[]; operation: MoveSectionOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const [movedSection] = sections.splice(sectionIndex, 1);
    let newSections = [...sections];

    if (position === 'end' || !targetSectionId) {
      // 移动到末尾
      newSections.push(movedSection);
    } else {
      // 插入到指定位置
      const targetIndex = newSections.findIndex(s => s.id === targetSectionId);
      if (targetIndex !== -1) {
        const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
        newSections.splice(insertIndex, 0, movedSection);
      } else {
        // 如果找不到目标章节，移动到末尾
        newSections.push(movedSection);
      }
    }

    const operation: MoveSectionOperation = {
      type: 'move-section',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        targetSectionId,
        position
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 删除章节
   */
  static deleteSection(
    sections: Section[],
    sectionId: string
  ): { sections: Section[]; operation: DeleteSectionOperation } {
    const newSections = sections.filter(section => section.id !== sectionId);

    const operation: DeleteSectionOperation = {
      type: 'delete-section',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 在章节中创建内容块
   */
  static createBlock(
    sections: Section[],
    sectionId: string,
    request: CreateBlockRequest,
    targetBlockId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ): { sections: Section[]; operation: CreateBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const section = sections[sectionIndex];
    const newBlock: ContentBlock = {
      id: request.id,
      type: request.type,
      ...request.content
    } as ContentBlock;

    let newBlocks = [...section.blocks];
    
    if (position === 'end' || !targetBlockId) {
      // 添加到末尾
      newBlocks.push(newBlock);
    } else {
      // 插入到指定位置
      const targetIndex = newBlocks.findIndex(b => b.id === targetBlockId);
      if (targetIndex !== -1) {
        const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
        newBlocks.splice(insertIndex, 0, newBlock);
      } else {
        // 如果找不到目标块，添加到末尾
        newBlocks.push(newBlock);
      }
    }

    const newSections = [...sections];
    newSections[sectionIndex] = {
      ...section,
      blocks: newBlocks
    };

    const operation: CreateBlockOperation = {
      type: 'create-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        block: request,
        targetBlockId,
        position
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 更新内容块
   */
  static updateBlock(
    sections: Section[],
    sectionId: string,
    blockId: string,
    updates: UpdateBlockRequest
  ): { sections: Section[]; operation: UpdateBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const section = sections[sectionIndex];
    const newBlocks = section.blocks.map(block => {
      if (block.id === blockId) {
        return {
          ...block,
          ...updates
        };
      }
      return block;
    });

    const newSections = [...sections];
    newSections[sectionIndex] = {
      ...section,
      blocks: newBlocks
    };

    const operation: UpdateBlockOperation = {
      type: 'update-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        blockId,
        updates
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 移动内容块
   */
  static moveBlock(
    sections: Section[],
    sectionId: string,
    blockId: string,
    targetBlockId?: string,
    position: 'before' | 'after' | 'end' = 'end'
  ): { sections: Section[]; operation: MoveBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const section = sections[sectionIndex];
    const blockIndex = section.blocks.findIndex(b => b.id === blockId);
    if (blockIndex === -1) {
      throw new Error(`Block ${blockId} not found`);
    }

    const [movedBlock] = section.blocks.splice(blockIndex, 1);
    let newBlocks = [...section.blocks];
    
    if (position === 'end' || !targetBlockId) {
      // 移动到末尾
      newBlocks.push(movedBlock);
    } else {
      // 插入到指定位置
      const targetIndex = newBlocks.findIndex(b => b.id === targetBlockId);
      if (targetIndex !== -1) {
        const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
        newBlocks.splice(insertIndex, 0, movedBlock);
      } else {
        // 如果找不到目标块，移动到末尾
        newBlocks.push(movedBlock);
      }
    }

    const newSections = [...sections];
    newSections[sectionIndex] = {
      ...section,
      blocks: newBlocks
    };

    const operation: MoveBlockOperation = {
      type: 'move-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        blockId,
        targetBlockId,
        position
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 删除内容块
   */
  static deleteBlock(
    sections: Section[],
    sectionId: string,
    blockId: string
  ): { sections: Section[]; operation: DeleteBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const section = sections[sectionIndex];
    const newBlocks = section.blocks.filter(block => block.id !== blockId);

    const newSections = [...sections];
    newSections[sectionIndex] = {
      ...section,
      blocks: newBlocks
    };

    const operation: DeleteBlockOperation = {
      type: 'delete-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        blockId
      }
    };

    return { sections: newSections, operation };
  }

  /**
   * 复制内容块到剪贴板
   */
  static copyBlock(
    sections: Section[],
    sectionId: string,
    blockId: string
  ): { clipboard: ClipboardContent; operation: CopyBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    const section = sections[sectionIndex];
    const block = section.blocks.find(b => b.id === blockId);
    if (!block) {
      throw new Error(`Block ${blockId} not found`);
    }

    const clipboard: ClipboardContent = {
      block,
      copiedAt: new Date(),
      sourceSectionId: sectionId
    };

    const operation: CopyBlockOperation = {
      type: 'copy-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        blockId
      }
    };

    return { clipboard, operation };
  }

  /**
   * 从剪贴板粘贴内容块
   */
  static pasteBlock(
    sections: Section[],
    sectionId: string,
    clipboard: ClipboardContent,
    targetBlockId?: string,
    position: 'after' | 'end' = 'end'
  ): { sections: Section[]; operation: PasteBlockOperation } {
    const sectionIndex = sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) {
      throw new Error(`Section ${sectionId} not found`);
    }

    // 创建新的块，使用新的ID
    const newBlock: ContentBlock = {
      ...clipboard.block,
      id: `block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    const section = sections[sectionIndex];
    let newBlocks = [...section.blocks];
    
    if (position === 'end' || !targetBlockId) {
      // 添加到末尾
      newBlocks.push(newBlock);
    } else {
      // 插入到指定位置
      const targetIndex = newBlocks.findIndex(b => b.id === targetBlockId);
      if (targetIndex !== -1) {
        const insertIndex = position === 'after' ? targetIndex + 1 : targetIndex;
        newBlocks.splice(insertIndex, 0, newBlock);
      } else {
        // 如果找不到目标块，添加到末尾
        newBlocks.push(newBlock);
      }
    }

    const newSections = [...sections];
    newSections[sectionIndex] = {
      ...section,
      blocks: newBlocks
    };

    const operation: PasteBlockOperation = {
      type: 'paste-block',
      timestamp: new Date(),
      paperId: '', // 需要从外部传入
      payload: {
        sectionId,
        targetBlockId,
        position,
        copiedBlock: clipboard.block
      }
    };

    return { sections: newSections, operation };
  }
}