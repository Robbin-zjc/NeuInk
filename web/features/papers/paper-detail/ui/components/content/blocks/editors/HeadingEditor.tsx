/**
 * 标题块编辑器 - 简化为纯文本，自动转换为 InlineNode
 */

"use client";

import React, { useState, useMemo } from 'react';
import { HeadingBlock } from '@/features/papers/shared/domain';
import { InlineNode } from '@/features/papers/paper-detail/domain/inline-types';
import { EditorHeader } from './EditorHeader';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface HeadingEditorProps {
  block: HeadingBlock;
  onSave: (data: Partial<HeadingBlock>) => void;
  onCancel: () => void;
}

// 将文本转换为基础 InlineNode，如果文本为空则返回 undefined
const textToInlineNodes = (text: string): InlineNode[] | undefined => {
  if (!text?.trim()) {
    return undefined;
  }
  return [{ type: 'text', content: text }];
};

// 从 InlineNode[] 提取文本
const inlineNodesToText = (nodes: any): string => {
  // 处理 null/undefined
  if (!nodes) return '';

  // 如果是 MultilingualText 格式，提取英文或中文
  if (nodes.en !== undefined || nodes.zh !== undefined) {
    nodes = nodes.en || nodes.zh;
  }

  // 如果已经是字符串，直接返回
  if (typeof nodes === 'string') return nodes;

  // 如果不是数组，返回空字符串
  if (!Array.isArray(nodes)) {
    return '';
  }

  // 处理数组
  if (nodes.length === 0) return '';

  return nodes
    .map((node: any) => {
      if (!node) return '';
      if (typeof node === 'string') return node;
      if (node.type === 'text' && node.content) {
        return node.content;
      }
      return '';
    })
    .join('');
};

export const HeadingEditor: React.FC<HeadingEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const [level, setLevel] = useState<1 | 2 | 3 | 4 | 5 | 6>((block.level as any) || 1);
  const [textEn, setTextEn] = useState<string>(inlineNodesToText(block.content?.en || []));
  const [textZh, setTextZh] = useState<string>(inlineNodesToText(block.content?.zh || []));

  const isSaveDisabled = useMemo(() => !textEn.trim() && !textZh.trim(), [textEn, textZh]);

  const handleSave = () => {
    if (isSaveDisabled) return;

    const updatedBlock: Partial<HeadingBlock> = {
      level,
      content: { en: textToInlineNodes(textEn), zh: textToInlineNodes(textZh) } as any,
      number: block.number,
    };
    onSave(updatedBlock);
  };

  return (
    <div className="space-y-4">
      <EditorHeader
        title="编辑标题"
        onSave={handleSave}
        onCancel={onCancel}
        saveDisabled={isSaveDisabled}
      />

      <div>
        <Label className="text-sm font-medium mb-2 block">标题级别</Label>
        <Select
          value={level.toString()}
          onValueChange={(value) => setLevel(Math.min(6, Math.max(1, parseInt(value, 10))) as 1 | 2 | 3 | 4 | 5 | 6)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">H1 - 一级标题</SelectItem>
            <SelectItem value="2">H2 - 二级标题</SelectItem>
            <SelectItem value="3">H3 - 三级标题</SelectItem>
            <SelectItem value="4">H4 - 四级标题</SelectItem>
            <SelectItem value="5">H5 - 五级标题</SelectItem>
            <SelectItem value="6">H6 - 六级标题</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="en" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="en">英文标题</TabsTrigger>
          <TabsTrigger value="zh">中文标题</TabsTrigger>
        </TabsList>
        <TabsContent value="en">
          <Label className="text-sm font-medium mb-2 block sr-only">英文标题</Label>
          <Input
            value={textEn}
            onChange={(e) => setTextEn(e.target.value)}
            placeholder="输入英文标题..."
            className="text-base"
          />
        </TabsContent>
        <TabsContent value="zh">
          <Label className="text-sm font-medium mb-2 block sr-only">中文标题</Label>
          <Input
            value={textZh}
            onChange={(e) => setTextZh(e.target.value)}
            placeholder="输入中文标题..."
            className="text-base"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

