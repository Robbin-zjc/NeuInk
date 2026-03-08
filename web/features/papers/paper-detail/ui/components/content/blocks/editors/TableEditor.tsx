/**
 * 表格块编辑器 - 支持中英文标题和描述
 */

"use client";

import React, { useState, useMemo } from 'react';
import { TableBlock } from '@/features/papers/shared/domain';
import { InlineNode, MultilingualInlineContent } from '@/features/papers/paper-detail/domain/inline-types';
import { EditorHeader } from './EditorHeader';
import { InlineEditor } from '../../inline/InlineEditor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface TableEditorProps {
  block: TableBlock;
  onSave: (data: Partial<TableBlock>) => void;
  onCancel: () => void;
}

// 确保 content 是 MultilingualInlineContent 格式
const normalizeContent = (content: any): MultilingualInlineContent => {
  if (!content) return { en: [], zh: [] };
  if (content.en || content.zh) return { en: content.en || [], zh: content.zh || [] };
  if (Array.isArray(content)) return { en: content, zh: [] };
  if (typeof content === 'string') return { en: [{ type: 'text', content }], zh: [] };
  return { en: [], zh: [] };
};

export const TableEditor: React.FC<TableEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const [caption, setCaption] = useState<MultilingualInlineContent>(normalizeContent(block.caption));
  const [description, setDescription] = useState<MultilingualInlineContent>(normalizeContent(block.description));
  const [htmlContent, setHtmlContent] = useState<string>(block.content || '');

  const handleCaptionChange = (lang: 'en' | 'zh', value: InlineNode[]) => {
    setCaption(prev => ({ ...prev, [lang]: value }));
  };

  const handleDescriptionChange = (lang: 'en' | 'zh', value: InlineNode[]) => {
    setDescription(prev => ({ ...prev, [lang]: value }));
  };

  const isSaveDisabled = useMemo(() => {
    const captionEnEmpty = !caption.en || caption.en.length === 0 || caption.en.every(node => node.type === 'text' && !(node as any).content?.trim());
    const captionZhEmpty = !caption.zh || caption.zh.length === 0 || caption.zh.every(node => node.type === 'text' && !(node as any).content?.trim());
    const htmlEmpty = !htmlContent.trim();
    return (captionEnEmpty && captionZhEmpty) || htmlEmpty;
  }, [caption, htmlContent]);

  const handleSave = () => {
    if (isSaveDisabled) return;
    const updatedBlock: Partial<TableBlock> = {
      caption: caption as any,
      description: description as any,
      content: htmlContent,
    };
    onSave(updatedBlock);
  };

  return (
    <div className="space-y-4">
      <EditorHeader title="编辑表格" onSave={handleSave} onCancel={onCancel} saveDisabled={isSaveDisabled} />

      <div className="space-y-4">
        {/* 表格标题 */}
        <div>
          <Label className="text-sm font-medium mb-2 block">表格标题</Label>
          <Tabs defaultValue="en" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="en">英文标题</TabsTrigger>
              <TabsTrigger value="zh">中文标题</TabsTrigger>
            </TabsList>
            <TabsContent value="en">
              <InlineEditor
                value={caption.en || []}
                onChange={(value) => handleCaptionChange('en', value)}
                placeholder="输入英文标题..."
                maxHeight={150}
                minHeight={60}
              />
            </TabsContent>
            <TabsContent value="zh">
              <InlineEditor
                value={caption.zh || []}
                onChange={(value) => handleCaptionChange('zh', value)}
                placeholder="输入中文标题..."
                maxHeight={150}
                minHeight={60}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* 表格描述 */}
        <div>
          <Label className="text-sm font-medium mb-2 block">表格描述</Label>
          <Tabs defaultValue="en" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="en">英文描述</TabsTrigger>
              <TabsTrigger value="zh">中文描述</TabsTrigger>
            </TabsList>
            <TabsContent value="en">
              <InlineEditor
                value={description.en || []}
                onChange={(value) => handleDescriptionChange('en', value)}
                placeholder="输入英文描述..."
                maxHeight={150}
                minHeight={60}
              />
            </TabsContent>
            <TabsContent value="zh">
              <InlineEditor
                value={description.zh || []}
                onChange={(value) => handleDescriptionChange('zh', value)}
                placeholder="输入中文描述..."
                maxHeight={150}
                minHeight={60}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* 表格 HTML */}
        <div>
          <Label className="text-sm font-medium mb-2 block">表格 HTML</Label>
          <Textarea
            value={htmlContent}
            onChange={(e) => setHtmlContent(e.target.value)}
            placeholder="输入表格 HTML..."
            className="font-mono text-sm min-h-[200px]"
          />
        </div>
      </div>
    </div>
  );
};

