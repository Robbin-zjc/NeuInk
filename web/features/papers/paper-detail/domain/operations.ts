import { Section, ContentBlock, CreateSectionRequest, UpdateSectionRequest, CreateBlockRequest, UpdateBlockRequest } from '@/features/papers/shared/domain';

// 章节操作类型
export type SectionOperationType = 
  | 'create-section'
  | 'update-section'
  | 'move-section'
  | 'delete-section'
  | 'create-block'
  | 'update-block'
  | 'move-block'
  | 'delete-block'
  | 'copy-block'
  | 'paste-block';

// 章节操作基类
export interface SectionOperation {
  type: SectionOperationType;
  timestamp: Date;
  paperId: string;
  userId?: string;
}

// 创建章节操作
export interface CreateSectionOperation extends SectionOperation {
  type: 'create-section';
  payload: {
    section: CreateSectionRequest;
    targetSectionId?: string; // 在哪个章节前/后创建，不指定则创建在末尾
    position: 'before' | 'after' | 'end';
  };
}

// 更新章节操作
export interface UpdateSectionOperation extends SectionOperation {
  type: 'update-section';
  payload: {
    sectionId: string;
    updates: UpdateSectionRequest;
  };
}

// 移动章节操作
export interface MoveSectionOperation extends SectionOperation {
  type: 'move-section';
  payload: {
    sectionId: string;
    targetSectionId?: string; // 移动到哪个章节前/后，不指定则移动到末尾
    position: 'before' | 'after' | 'end';
  };
}

// 删除章节操作
export interface DeleteSectionOperation extends SectionOperation {
  type: 'delete-section';
  payload: {
    sectionId: string;
  };
}

// 创建内容块操作
export interface CreateBlockOperation extends SectionOperation {
  type: 'create-block';
  payload: {
    sectionId: string;
    block: CreateBlockRequest;
    targetBlockId?: string; // 在哪个块前/后创建，不指定则创建在末尾
    position: 'before' | 'after' | 'end';
  };
}

// 更新内容块操作
export interface UpdateBlockOperation extends SectionOperation {
  type: 'update-block';
  payload: {
    sectionId: string;
    blockId: string;
    updates: UpdateBlockRequest;
  };
}

// 移动内容块操作
export interface MoveBlockOperation extends SectionOperation {
  type: 'move-block';
  payload: {
    sectionId: string;
    blockId: string;
    targetBlockId?: string; // 移动到哪个块前/后，不指定则移动到末尾
    position: 'before' | 'after' | 'end';
  };
}

// 删除内容块操作
export interface DeleteBlockOperation extends SectionOperation {
  type: 'delete-block';
  payload: {
    sectionId: string;
    blockId: string;
  };
}

// 复制内容块操作
export interface CopyBlockOperation extends SectionOperation {
  type: 'copy-block';
  payload: {
    sectionId: string;
    blockId: string;
  };
}

// 粘贴内容块操作
export interface PasteBlockOperation extends SectionOperation {
  type: 'paste-block';
  payload: {
    sectionId: string;
    targetBlockId?: string; // 在哪个块后粘贴，不指定则粘贴在末尾
    position: 'after' | 'end';
    copiedBlock: ContentBlock;
  };
}

// 章节操作联合类型
export type SectionContentOperation = 
  | CreateSectionOperation
  | UpdateSectionOperation
  | MoveSectionOperation
  | DeleteSectionOperation
  | CreateBlockOperation
  | UpdateBlockOperation
  | MoveBlockOperation
  | DeleteBlockOperation
  | CopyBlockOperation
  | PasteBlockOperation;

