'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Image, 
  Table, 
  Code, 
  List, 
  Quote,
  Calculator,
  Bookmark,
  Plus,
  Edit,
  Trash2,
  Copy,
  Scissors,
  Move,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import type { 
  Section, 
  ContentBlock, 
  HeadingBlock, 
  ParagraphBlock, 
  FigureBlock, 
  TableBlock, 
  MathBlock, 
  CodeBlock, 
  OrderedListBlock, 
  UnorderedListBlock, 
  QuoteBlock,
  DividerBlock 
} from '@/features/papers/shared/domain';
import { usePaperContent } from '../../hooks/usePaperContent';

interface PaperContentEditorProps {
  paperId: string;
  sections: Section[];
  lang: string;
  canEdit?: boolean;
  onSectionsChange?: (sections: Section[]) => void;
  onOperation?: (operation: any) => void;
  searchQuery?: string;
  searchResults?: Array<{id: string, text: string, element: Element}>;
  currentSearchIndex?: number;
}

// 渲染内容块（简化版，直接显示JSON数据）
const renderContentBlockSimple = (
  block: ContentBlock, 
  lang: string,
  isEditing: boolean,
  onEdit: () => void,
  onCopy: () => void,
  onDelete: () => void,
  onMoveUp: () => void,
  onMoveDown: () => void,
  isFirst: boolean,
  isLast: boolean
) => {
  const blockClass = `
    ${isEditing ? 'ring-2 ring-blue-500' : ''}
    p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200
  `;

  // 高亮搜索关键词
  const highlightSearchText = (block: ContentBlock) => {
    if (!block) return null;
    
    return (
      <pre className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded overflow-x-auto">
        {JSON.stringify(block, null, 2)}
      </pre>
    );
  };

  return (
    <div className={`${blockClass} mb-4 group relative`}>
      {/* 块操作按钮 */}
      {isEditing && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onCopy}
            className="h-6 w-6 p-0"
            title="复制"
          >
            <Copy className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
            title="删除"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
          {!isFirst && (
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveUp}
              className="h-6 w-6 p-0"
              title="上移"
            >
              <ChevronUp className="h-3 w-3" />
            </Button>
          )}
          {!isLast && (
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveDown}
              className="h-6 w-6 p-0"
              title="下移"
            >
              <ChevronDown className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}

      {/* 块类型标签 */}
      <div className="flex items-center gap-2 mb-2">
        <Badge variant="outline" className="text-xs">
          {block.type}
        </Badge>
        <span className="text-xs text-gray-500">
          ID: {block.id}
        </span>
      </div>

      {/* 块内容 - 简化版，直接显示JSON */}
      <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
        <div className="text-xs font-mono text-gray-600 dark:text-gray-400 mb-2">
          {block.type} Block Data:
        </div>
        {highlightSearchText(block)}
      </div>
    </div>
  );
};

export default function PaperContentEditor({
  paperId,
  sections,
  lang,
  canEdit = false,
  onSectionsChange,
  onOperation,
  searchQuery,
  searchResults = [],
  currentSearchIndex = -1
}: PaperContentEditorProps) {
  const {
    sections: managedSections,
    editState,
    clipboard,
    createSection,
    updateSection,
    moveSection,
    deleteSection,
    createBlock,
    updateBlock,
    moveBlock,
    deleteBlock,
    copyBlock,
    pasteBlock,
    startEditingSection,
    finishEditingSection,
    startEditingBlock,
    finishEditingBlock
  } = usePaperContent({
    paperId,
    initialSections: sections,
    onSectionsChange,
    onOperation
  });

  // 创建新章节
  const handleCreateSection = (position: 'before' | 'after' | 'end', targetSectionId?: string) => {
    const title = prompt('请输入章节标题:');
    if (title) {
      createSection(title, undefined, targetSectionId, position);
    }
  };

  // 更新章节标题
  const handleUpdateSection = (sectionId: string) => {
    const section = managedSections.find(s => s.id === sectionId);
    if (section) {
      const newTitle = prompt('请输入新的章节标题:', section.title);
      if (newTitle && newTitle !== section.title) {
        updateSection(sectionId, { title: newTitle });
      }
    }
  };

  // 删除章节
  const handleDeleteSection = (sectionId: string) => {
    const section = managedSections.find(s => s.id === sectionId);
    if (section && confirm(`确定要删除章节"${section.title}"吗？`)) {
      deleteSection(sectionId);
    }
  };

  // 创建新内容块
  const handleCreateBlock = (sectionId: string, position: 'before' | 'after' | 'end', targetBlockId?: string) => {
    const blockType = prompt('请输入块类型 (heading/paragraph/figure/table/math/code/list/quote/divider):', 'paragraph');
    if (blockType) {
      const content = {
        en: [{ type: 'text', content: 'New block content' }]
      };
      createBlock(sectionId, blockType as any, content, targetBlockId, position);
    }
  };

  // 移动章节
  const handleMoveSection = (sectionId: string, direction: 'up' | 'down') => {
    const currentIndex = managedSections.findIndex(s => s.id === sectionId);
    if (currentIndex === -1) return;

    let targetSectionId: string | undefined;
    let position: 'before' | 'after' | 'end' = 'end'; // 初始化默认值

    if (direction === 'up' && currentIndex > 0) {
      targetSectionId = managedSections[currentIndex - 1].id;
      position = 'before';
    } else if (direction === 'down' && currentIndex < managedSections.length - 1) {
      targetSectionId = managedSections[currentIndex + 1].id;
      position = 'after';
    }

    if (targetSectionId) {
      moveSection(sectionId, targetSectionId, position);
    }
  };

  // 移动内容块
  const handleMoveBlock = (sectionId: string, blockId: string, direction: 'up' | 'down') => {
    const section = managedSections.find(s => s.id === sectionId);
    if (!section) return;

    const currentIndex = section.blocks.findIndex(b => b.id === blockId);
    if (currentIndex === -1) return;

    let targetBlockId: string | undefined;
    let position: 'before' | 'after' | 'end' = 'end'; // 初始化默认值

    if (direction === 'up' && currentIndex > 0) {
      targetBlockId = section.blocks[currentIndex - 1].id;
      position = 'before';
    } else if (direction === 'down' && currentIndex < section.blocks.length - 1) {
      targetBlockId = section.blocks[currentIndex + 1].id;
      position = 'after';
    }

    if (targetBlockId) {
      moveBlock(sectionId, blockId, targetBlockId, position);
    }
  };

  if (!managedSections || managedSections.length === 0) {
    return (
      <Card className="w-full p-6">
        <div className="text-center text-gray-500 dark:text-gray-400">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium mb-2">暂无内容</h3>
          <p className="text-sm">
            该论文还没有解析完成或内容为空。
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* 章节操作按钮 */}
      {canEdit && (
        <div className="flex justify-end mb-4">
          <Button
            onClick={() => handleCreateSection('end')}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            新建章节
          </Button>
        </div>
      )}

      {/* 渲染章节 */}
      {managedSections.map((section, sectionIndex) => (
        <Card key={section.id} className="p-6">
          {/* 章节标题 */}
          <div className="mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Bookmark className="h-6 w-6" />
                {section.number && <span className="text-gray-500">{section.number}</span>}
                <span>{lang === 'zh' && section.title_zh ? section.title_zh : section.title}</span>
              </h2>
              
              {/* 章节操作按钮 */}
              {canEdit && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpdateSection(section.id)}
                    className="flex items-center gap-1"
                  >
                    <Edit className="h-3 w-3" />
                    编辑
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMoveSection(section.id, 'up')}
                    disabled={sectionIndex === 0}
                    className="flex items-center gap-1"
                  >
                    <ChevronUp className="h-3 w-3" />
                    上移
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMoveSection(section.id, 'down')}
                    disabled={sectionIndex === managedSections.length - 1}
                    className="flex items-center gap-1"
                  >
                    <ChevronDown className="h-3 w-3" />
                    下移
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteSection(section.id)}
                    className="flex items-center gap-1 text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    删除
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* 章节内容 */}
          <div className="space-y-4">
            {section.blocks && section.blocks.length > 0 ? (
              section.blocks.map((block, blockIndex) => (
                <div key={block.id}>
                  {renderContentBlockSimple(
                    block,
                    lang,
                    editState.editingBlockId === block.id,
                    () => startEditingBlock(section.id, block.id),
                    () => copyBlock(section.id, block.id),
                    () => deleteBlock(section.id, block.id),
                    () => handleMoveBlock(section.id, block.id, 'up'),
                    () => handleMoveBlock(section.id, block.id, 'down'),
                    blockIndex === 0,
                    blockIndex === section.blocks.length - 1
                  )}
                  
                  {/* 在块后添加新块的按钮 */}
                  {canEdit && (
                    <div className="flex justify-center mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCreateBlock(section.id, 'after', block.id)}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        在此处添加块
                      </Button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                该章节暂无内容
              </div>
            )}
          </div>

          {/* 在章节末尾添加新块的按钮 */}
          {canEdit && section.blocks && section.blocks.length > 0 && (
            <div className="flex justify-center mt-4">
              <Button
                variant="outline"
                onClick={() => handleCreateBlock(section.id, 'end')}
                className="flex items-center gap-1"
              >
                <Plus className="h-4 w-4" />
                在章节末尾添加块
              </Button>
            </div>
          )}

          {/* 在章节间添加新章节的按钮 */}
          {canEdit && sectionIndex < managedSections.length - 1 && (
            <div className="flex justify-center mt-6">
              <Button
                variant="outline"
                onClick={() => handleCreateSection('after', section.id)}
                className="flex items-center gap-1"
              >
                <Plus className="h-4 w-4" />
                在此处添加章节
              </Button>
            </div>
          )}
        </Card>
      ))}

      {/* 剪贴板状态 */}
      {clipboard && canEdit && (
        <div className="fixed bottom-4 right-4 bg-blue-500 text-white px-3 py-2 rounded-lg shadow-lg">
          <div className="flex items-center gap-2">
            <Copy className="h-4 w-4" />
            <span className="text-sm">已复制块</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => pasteBlock(managedSections[0]?.id || '', 'end')}
              className="h-6 w-6 p-0"
            >
              粘贴
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}