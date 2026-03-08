'use client';

import React, { useMemo, useRef, useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Bookmark } from 'lucide-react';
import SectionToolbar from './SectionToolbar';
import { BlockRenderer } from './blocks/BlockRenderer';
import { SelectionToolbar } from './toolbars/SelectionToolbar';
import type { Section, ContentBlock, StructuredReference } from '@/features/papers/shared/domain';
import type { RendererLanguage } from '@/features/papers/paper-detail/domain/inline-types';
import type { BlockTypeOption } from './toolbars/BlockActionBar';
import { useBlockTranslation } from '@/features/papers/paper-detail/application/hooks/useBlockTranslation';
import { toast } from 'sonner';

// 添加CSS样式来控制hover行为
const hoverStyles = `
  .section-group:hover .section-trigger {
    opacity: 1;
  }
  
  .block-group:hover .block-trigger {
    opacity: 1;
  }
  
  .section-group:hover {
    background-color: var(--content-bg-hover);
  }
  
  .block-group:hover {
    background-color: var(--content-bg-hover);
  }
`;

interface PaperContentProps {
  sections: Section[];
  lang: RendererLanguage | string;
  searchQuery?: string;
  searchResults?: Array<{ id: string; text: string; element: Element }>;
  currentSearchIndex?: number;
  references?: StructuredReference[];
  isEditable?: boolean;
  paperId?: string;
  paperType?: 'public' | 'user';
  onSectionEdit?: (sectionId: string, updates: Partial<Section>) => void;
  onSectionDelete?: (sectionId: string) => void;
  onSectionMoveUp?: (sectionIndex: number, allSections: Section[]) => void;
  onSectionMoveDown?: (sectionIndex: number, allSections: Section[]) => void;
  onSectionAddAbove?: (position: number, newSection: Section) => void;
  onSectionAddBelow?: (position: number, newSection: Section) => void;
  onBlockEdit?: (sectionId: string, blockId: string) => void;
  onBlockMove?: (options: { sectionId: string; blockId: string; direction: 'up' | 'down' }) => void;
  onBlockCopy?: (sectionId: string, blockId: string) => void;
  onBlockDelete?: (sectionId: string, blockId: string) => void;
  onBlockAddBelow?: (options: { sectionId: string; blockId: string; blockType: BlockTypeOption }) => void;
  onBlockClick?: (blockId: string) => void;
  selectedBlockId?: string | null;
  blockNotesMap?: Map<string, boolean>;
}

const normalizeLanguage = (lang: string): RendererLanguage => {
  if (lang === 'zh') return 'zh';
  if (lang === 'bilingual') return 'bilingual';
  return 'en';
};

const buildSectionTitle = (section: Section, lang: RendererLanguage, sectionIndex: number): React.ReactNode => {
  // 使用索引自动生成编号（从1开始）
  const number = `${sectionIndex + 1}. `;
  const title = section.title;
  const titleZh = section.title_zh;

  if (lang === 'zh') {
    return <>{number}{titleZh || <span className="text-sm text-muted-foreground">该章节未配置中文标题</span>}</>;
  }

  if (lang === 'en') {
    return <>{number}{title || <span className="text-sm text-muted-foreground">This section has no English title</span>}</>;
  }

  // 双语模式：英文主标题 + 中文副标题（小一点且灰色）
  if (lang === 'bilingual') {
    if (title && titleZh) {
      return (
        <>
          {number}{title}
          <span className="ml-2 text-muted-foreground" style={{ fontSize: '0.85em' }}>
            ({titleZh})
          </span>
        </>
      );
    }

    if (title && !titleZh) {
      return <>{number}{title}</>;
    }

    if (!title && titleZh) {
      return <>{number}{titleZh}</>;
    }
  }

  return <>{number}未命名章节</>;
};

const PAPER_EMPTY_STATE = (
  <Card className="w-full p-6">
    <div className="text-center text-muted-foreground">
      <Bookmark className="mx-auto mb-4 h-12 w-12 opacity-50" />
      <h3 className="mb-2 text-lg font-medium text-foreground">暂无内容</h3>
      <p className="text-sm">该论文还没有解析完成或内容为空。</p>
    </div>
  </Card>
);

const toReferenceMap = (references?: StructuredReference[]) => {
  if (!references || !references.length) return undefined;
  return new Map(references.map(ref => [ref.id, ref]));
};

const PaperContent: React.FC<PaperContentProps> = ({
  sections,
  lang,
  searchQuery,
  searchResults = [],
  currentSearchIndex = -1,
  references,
  isEditable = false,
  paperId,
  paperType,
  onSectionEdit,
  onSectionDelete,
  onSectionMoveDown,
  onSectionMoveUp,
  onSectionAddAbove,
  onSectionAddBelow,
  onBlockCopy,
  onBlockDelete,
  onBlockEdit,
  onBlockMove,
  onBlockAddBelow,
  onBlockClick,
  selectedBlockId,
  blockNotesMap
}) => {
  const normalizedLang = normalizeLanguage(lang);
  const containerRef = useRef<HTMLDivElement>(null);
  const referenceMap = useMemo(() => toReferenceMap(references), [references]);

  // 翻译功能
  const translateMutation = useBlockTranslation();

  // 计算全局的图片、表格、公式序号映射
  const blockNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    let figureCount = 0;
    let tableCount = 0;
    let mathCount = 0;

    sections.forEach(section => {
      section.blocks?.forEach(block => {
        if (block.type === 'figure') {
          figureCount++;
          map.set(block.id, figureCount);
        } else if (block.type === 'table') {
          tableCount++;
          map.set(block.id, tableCount);
        } else if (block.type === 'math') {
          mathCount++;
          map.set(block.id, mathCount);
        }
      });
    });

    return map;
  }, [sections]);

  // 获取当前激活的搜索结果的 block ID
  const activeSearchBlockId = useMemo(() => {
    if (currentSearchIndex < 0 || !searchResults[currentSearchIndex]) return null;
    const element = searchResults[currentSearchIndex].element;
    // 向上查找最近的 block 元素
    let current = element as HTMLElement;
    while (current && current !== containerRef.current) {
      if (current.classList?.contains('block-group')) {
        return current.id;
      }
      current = current.parentElement as HTMLElement;
    }
    return null;
  }, [searchResults, currentSearchIndex]);

  // 获取所有包含搜索结果的 block IDs
  const searchHitBlockIds = useMemo(() => {
    const ids = new Set<string>();
    searchResults.forEach(result => {
      let current = result.element as HTMLElement;
      while (current && current !== containerRef.current) {
        if (current.classList?.contains('block-group')) {
          ids.add(current.id);
          break;
        }
        current = current.parentElement as HTMLElement;
      }
    });
    return ids;
  }, [searchResults]);
  
  // 使用简化的编辑状态管理，只管理编辑状态，不管理数据
  const [editState, setEditState] = useState<{
    isEditing: boolean;
    editingSectionId?: string;
    editingBlockId?: string | null;
  }>({
    isEditing: false,
    editingBlockId: null
  });

  // 翻译状态：跟踪正在翻译的块和翻译结果
  const [translatingBlockId, setTranslatingBlockId] = useState<string | null>(null);
  const [translationResult, setTranslationResult] = useState<{
    blockId: string;
    sectionId: string;
    translatedContent: any;
  } | null>(null);

  const startEditingBlock = useCallback((sectionId: string, blockId: string) => {
    setEditState({
      isEditing: true,
      editingSectionId: sectionId,
      editingBlockId: blockId
    });
  }, []);

  const finishEditingBlock = useCallback(() => {
    setEditState({
      isEditing: false,
      editingBlockId: null
    });
    // 清除翻译结果
    setTranslationResult(null);
  }, []);

  const handleBlockTranslate = useCallback((blockId: string) => {
    if (!paperId || !paperType) {
      toast.error('缺少必要参数');
      return;
    }

    // 找到块所在的 section
    let sectionId: string | undefined;
    for (const section of sections) {
      if (section.blocks?.some(b => b.id === blockId)) {
        sectionId = section.id;
        break;
      }
    }

    if (!sectionId) {
      toast.error('找不到块所在的章节');
      return;
    }

    // 设置翻译状态
    setTranslatingBlockId(blockId);

    // 立即进入编辑状态
    startEditingBlock(sectionId, blockId);

    translateMutation.mutate({
      blockId,
      paperId,
      paperType
    }, {
      onSuccess: (data) => {
        // 保存翻译结果
        setTranslationResult({
          blockId,
          sectionId,
          translatedContent: data.translated_content
        });
        setTranslatingBlockId(null);
        toast.success('翻译成功！请检查并保存');
      },
      onError: (error) => {
        setTranslatingBlockId(null);
        // 翻译失败时退出编辑状态
        finishEditingBlock();
      }
    });
  }, [paperId, paperType, sections, translateMutation, startEditingBlock, finishEditingBlock]);

  if (!sections || sections.length === 0) {
    return PAPER_EMPTY_STATE;
  }

  // 检查所有章节是否有内容块
  const hasAnyBlocks = sections.some(section =>
    section.blocks && section.blocks.length > 0
  );

  if (!hasAnyBlocks) {
    return (
      <Card className="w-full p-6">
        <div className="text-center text-muted-foreground">
          <Bookmark className="mx-auto mb-4 h-12 w-12 opacity-50" />
          <h3 className="mb-2 text-lg font-medium text-foreground">暂无内容</h3>
          <p className="text-sm">该论文还没有解析完成或内容为空。</p>
        </div>
      </Card>
    );
  }

  const handleBlockAdd = (sectionId: string) => (payload: { blockId?: string; blockType: BlockTypeOption }) => {
    if (onBlockAddBelow) {
      onBlockAddBelow({ sectionId, blockId: payload.blockId || '', blockType: payload.blockType });
      return;
    }
  };

  const handleSectionAddBlock = (payload: { sectionId: string; blockType: BlockTypeOption }) => {
    if (onBlockAddBelow) {
      // 为了在末尾添加，使用空字符串作为 blockId，后端应该理解这是在末尾添加
      onBlockAddBelow({ sectionId: payload.sectionId, blockId: '', blockType: payload.blockType });
      return;
    }
  };

  const handleBlockEdit = (sectionId: string, blockId: string) => {
    // 使用全局编辑状态管理
    startEditingBlock(sectionId, blockId);
    
    if (onBlockEdit) {
      onBlockEdit(sectionId, blockId);
    } else {
    }
  };

  const handleBlockMove = (sectionId: string, blockId: string, direction: 'up' | 'down') => {
    if (onBlockMove) {
      onBlockMove({ sectionId, blockId, direction });
    } else {
    }
  };

  const handleBlockCopy = (sectionId: string, blockId: string) => {
    if (onBlockCopy) {
      onBlockCopy(sectionId, blockId);
    } else {
    }
  };

  const handleBlockDelete = (sectionId: string, blockId: string) => {
    if (onBlockDelete) {
      onBlockDelete(sectionId, blockId);
    } else {
    }
  };

  return (
    <>
      <style jsx>{hoverStyles}</style>
      <div className="relative space-y-6" ref={containerRef}>
        <SelectionToolbar
          containerRef={containerRef}
          visible={isEditable && !editState.editingBlockId}
          paperId={paperId}
          paperType={paperType}
        />
      {sections.map((section, index) => (
        <div key={section.id} id={section.id} className="section-group relative space-y-6 p-6 rounded-md transition-all duration-200">
          {isEditable && (
            <SectionToolbar
              section={section}
              sectionIndex={index}
              totalSections={sections.length}
              allSections={sections}
              onEdit={onSectionEdit || (() => {})}
              onDelete={onSectionDelete || (() => {})}
              onMoveUp={onSectionMoveUp || (() => {})}
              onMoveDown={onSectionMoveDown || (() => {})}
              onAddAbove={onSectionAddAbove || (() => {})}
              onAddBelow={onSectionAddBelow || (() => {})}
              onAddBlock={handleSectionAddBlock}
              isEditable={isEditable}
            />
          )}

          <header className="border-b border-border/70 pb-4">
            <h2 className="flex items-center gap-2 text-2xl font-semibold text-foreground">
              <Bookmark className="h-5 w-5 text-muted-foreground" />
              {buildSectionTitle(section, normalizedLang, index)}
            </h2>
          </header>

          <div className="space-y-4">
            {section.blocks && section.blocks.length > 0 ? (
              section.blocks.map((block: ContentBlock) => (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  lang={normalizedLang}
                  searchQuery={searchQuery}
                  isSearchHit={searchHitBlockIds.has(block.id)}
                  isActiveSearchHit={block.id === activeSearchBlockId}
                  referenceMap={referenceMap}
                  paperId={paperId}
                  paperType={paperType}
                  sectionId={section.id}
                  globalNumber={blockNumberMap.get(block.id)}
                  onEditBlock={isEditable ? (blockId) => handleBlockEdit(section.id, blockId) : undefined}
                  onMoveBlockUp={isEditable ? (blockId) => handleBlockMove(section.id, blockId, 'up') : undefined}
                  onMoveBlockDown={isEditable ? (blockId) => handleBlockMove(section.id, blockId, 'down') : undefined}
                  onCopyBlock={isEditable ? (blockId) => handleBlockCopy(section.id, blockId) : undefined}
                  onDeleteBlock={isEditable ? (blockId) => handleBlockDelete(section.id, blockId) : undefined}
                  onAddBlock={isEditable ? (payload) => handleBlockAdd(section.id)(payload) : undefined}
                  onTranslateBlock={isEditable ? handleBlockTranslate : undefined}
                  isActive={editState.editingBlockId === block.id}
                  onEditComplete={() => finishEditingBlock()}
                  onBlockClick={onBlockClick}
                  isSelected={selectedBlockId === block.id}
                  hasNote={blockNotesMap?.get(block.id) || false}
                  isClickable={isEditable && paperType !== 'public'} // 只有用户论文且可编辑时才可点击，公共论文不可点击
                  isTranslating={translatingBlockId === block.id}
                  translationResult={translationResult?.blockId === block.id ? translationResult.translatedContent : undefined}
                />
              ))
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground">
                该章节暂无内容
              </div>
            )}
          </div>
        </div>
      ))}
      </div>
    </>
  );
};

export default PaperContent;
