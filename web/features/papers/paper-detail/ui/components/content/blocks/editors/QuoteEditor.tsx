/**
 * 引用块编辑器 - 支持中英文富文本
 */

"use client";

import React, { useState, useMemo } from 'react';
import { QuoteBlock } from '@/features/papers/shared/domain';
import { InlineNode, MultilingualInlineContent } from '@/features/papers/paper-detail/domain/inline-types';
import { EditorHeader } from './EditorHeader';
import { InlineEditor } from '../../inline/InlineEditor';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface QuoteEditorProps {
  block: QuoteBlock;
  onSave: (data: Partial<QuoteBlock>) => void;
  onCancel: () => void;
}

const normalizeContent = (content: any): MultilingualInlineContent => {
  if (!content) return { en: [], zh: [] };
  if (content.en || content.zh) return { en: content.en || [], zh: content.zh || [] };
  if (Array.isArray(content)) return { en: content, zh: [] };
  if (typeof content === 'string') return { en: [{ type: 'text', content }], zh: [] };
  return { en: [], zh: [] };
};

export const QuoteEditor: React.FC<QuoteEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const [content, setContent] = useState<MultilingualInlineContent>(normalizeContent(block.content));
  const [author, setAuthor] = useState<string>(block.author || '');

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

    const updatedBlock: Partial<QuoteBlock> = {
      content: {
        en: cleanContent(content.en),
        zh: cleanContent(content.zh)
      } as any,
      author: author,
    };
    onSave(updatedBlock);
  };

  return (
    <div className="space-y-4">
      <EditorHeader title="编辑引用" onSave={handleSave} onCancel={onCancel} saveDisabled={isSaveDisabled} />

      <Tabs defaultValue="en" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="en">英文引用</TabsTrigger>
          <TabsTrigger value="zh">中文引用</TabsTrigger>
        </TabsList>
        <TabsContent value="en">
          <InlineEditor
            value={content.en || []}
            onChange={(value) => handleContentChange('en', value)}
            placeholder="输入英文引用内容..."
            minHeight={80}
          />
        </TabsContent>
        <TabsContent value="zh">
          <InlineEditor
            value={content.zh || []}
            onChange={(value) => handleContentChange('zh', value)}
            placeholder="输入中文引用内容..."
            minHeight={80}
          />
        </TabsContent>
      </Tabs>

      <div>
        <Label className="text-sm font-medium mb-2 block">作者（可选）</Label>
        <Input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="引用来源或作者"
        />
      </div>
    </div>
  );
};

