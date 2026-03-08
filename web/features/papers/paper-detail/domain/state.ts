import { ContentBlock } from '@/features/papers/shared/domain';

// 剪贴板内容
export interface ClipboardContent {
  block: ContentBlock;
  copiedAt: Date;
  sourceSectionId: string;
}

// 章节编辑状态
export interface SectionEditState {
  isEditing: boolean;
  editingSectionId?: string;
  editingBlockId?: string;
  clipboard?: ClipboardContent;
}

