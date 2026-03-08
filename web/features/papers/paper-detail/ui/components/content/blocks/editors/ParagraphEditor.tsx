/**
 * 段落块编辑器 - 使用 InlineEditor 支持中英文富文本
 */

"use client";

import React, { useState, useMemo } from 'react';
import { ParagraphBlock } from '@/features/papers/shared/domain';
import { InlineNode, MultilingualInlineContent } from '@/features/papers/paper-detail/domain/inline-types';
import { EditorHeader } from './EditorHeader';
import { InlineEditor } from '../../inline/InlineEditor';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ParagraphEditorProps {
  block: ParagraphBlock;
  onSave: (data: Partial<ParagraphBlock>) => void;
  onCancel: () => void;
  defaultTab?: 'en' | 'zh';
}

// 确保 content 是 MultilingualInlineContent 格式
const normalizeContent = (content: any): MultilingualInlineContent => {
  if (!content) return { en: [], zh: [] };
  if (content.en || content.zh) return { en: content.en || [], zh: content.zh || [] };
  if (Array.isArray(content)) return { en: content, zh: [] };
  if (typeof content === 'string') return { en: [{ type: 'text', content }], zh: [] };
  return { en: [], zh: [] };
};

export const ParagraphEditor: React.FC<ParagraphEditorProps> = ({
  block,
  onSave,
  onCancel,
  defaultTab = 'en',
}) => {
  const [content, setContent] = useState<MultilingualInlineContent>(normalizeContent(block.content));

  const handleContentChange = (lang: 'en' | 'zh', value: InlineNode[]) => {
    setContent(prev => ({ ...prev, [lang]: value }));
  };

  const isSaveDisabled = useMemo(() => {
    const enEmpty = !content.en || content.en.length === 0 || content.en.every(node => node.type === 'text' && !(node as any).content?.trim());
    const zhEmpty = !content.zh || content.zh.length === 0 || content.zh.every(node => node.type === 'text' && !(node as any).content?.trim());
    return enEmpty && zhEmpty;
  }, [content]);

  const handleSave = () => {
    if (isSaveDisabled) return;

    // 清理空内容：如果某个语言的内容为空或只有空白文本，则设置为 undefined 而不是空数组
    const cleanContent = (nodes: InlineNode[] | undefined | null): InlineNode[] | undefined => {
      if (!nodes || nodes.length === 0) return undefined;
      // 检查是否所有节点都是空白文本
      const hasContent = nodes.some(node => {
        if (node.type === 'text') {
          return (node as any).content?.trim();
        }
        return true; // 非文本节点视为有内容
      });
      return hasContent ? nodes : undefined;
    };

    const updatedBlock: Partial<ParagraphBlock> = {
      content: {
        en: cleanContent(content.en),
        zh: cleanContent(content.zh)
      } as any,
      align: 'left', // 默认左对齐，不需要修改
    };
    onSave(updatedBlock);
  };

  return (
    <div className="space-y-4">
      <EditorHeader title="编辑段落" onSave={handleSave} onCancel={onCancel} saveDisabled={isSaveDisabled} />

      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="en">英文内容</TabsTrigger>
          <TabsTrigger value="zh">中文内容</TabsTrigger>
        </TabsList>
        <TabsContent value="en">
          <InlineEditor
            value={content.en || []}
            onChange={(value) => handleContentChange('en', value)}
            placeholder="输入英文段落..."
            maxHeight={300}
            minHeight={120}
          />
        </TabsContent>
        <TabsContent value="zh">
          <InlineEditor
            value={content.zh || []}
            onChange={(value) => handleContentChange('zh', value)}
            placeholder="输入中文段落..."
            maxHeight={300}
            minHeight={120}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

