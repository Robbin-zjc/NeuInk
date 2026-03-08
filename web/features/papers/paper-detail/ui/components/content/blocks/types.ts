import { ContentBlock, StructuredReference } from '@/features/papers/shared/domain';
import { RendererLanguage } from '@/features/papers/paper-detail/domain/inline-types';
import { BlockTypeOption } from '../toolbars/BlockActionBar';

export interface BaseBlockRendererProps {
  block: ContentBlock;
  lang: RendererLanguage;
  searchQuery?: string;
  isSearchHit?: boolean;
  isActiveSearchHit?: boolean;
  referenceMap?: Map<string, StructuredReference>;
  onEditBlock?: (blockId: string) => void;
  onMoveBlockUp?: (blockId: string) => void;
  onMoveBlockDown?: (blockId: string) => void;
  onCopyBlock?: (blockId: string) => void;
  onDeleteBlock?: (blockId: string) => void;
  onAddBlock?: (options: { blockId: string; blockType: BlockTypeOption }) => void;
  onTranslateBlock?: (blockId: string) => void;
  onEditComplete?: () => void;
  isActive?: boolean;
  // 新增：纸张上下文信息，用于块编辑操作
  paperId?: string;
  paperType?: 'public' | 'user';
  sectionId?: string;
  // 新增：全局序号（用于图片、表格、公式的自动编号）
  globalNumber?: number;
  // 新增：笔记相关
  onBlockClick?: (blockId: string) => void;
  isSelected?: boolean;
  hasNote?: boolean;
  // 新增：控制块是否可点击
  isClickable?: boolean;
  // 新增：翻译相关
  isTranslating?: boolean;
  translationResult?: {
    zh?: any;
  };
}