/**
 * 列表块编辑器（有序/无序）- 使用 InlineEditor 支持富文本
 */

"use client";

import React, { useState } from 'react';
import { OrderedListBlock, UnorderedListBlock } from '@/features/papers/shared/domain';
import { InlineNode, MultilingualInlineContent } from '@/features/papers/paper-detail/domain/inline-types';
import { EditorHeader } from './EditorHeader';
import { InlineEditor } from '../../inline/InlineEditor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, MoveUp, MoveDown } from 'lucide-react';

interface ListItemEditData {
  content: MultilingualInlineContent;
}

interface ListEditorProps {
  block: OrderedListBlock | UnorderedListBlock;
  ordered: boolean;
  onSave: (data: Partial<OrderedListBlock | UnorderedListBlock>) => void;
  onCancel: () => void;
}

// 规范化列表项内容，确保返回 MultilingualInlineContent 格式
const normalizeItemContent = (content: any): MultilingualInlineContent => {
  if (!content) return { en: [], zh: [] };

  // 如果已经是 MultilingualInlineContent 格式
  if (content.en !== undefined || content.zh !== undefined) {
    return content as MultilingualInlineContent;
  }

  // 如果是数组，作为英文内容
  if (Array.isArray(content)) {
    return { en: content, zh: [] };
  }

  // 如果是字符串，转换为 InlineNode
  if (typeof content === 'string') {
    return { en: [{ type: 'text', content }], zh: [] };
  }

  return { en: [], zh: [] };
};

export const ListEditor: React.FC<ListEditorProps> = ({
  block,
  ordered,
  onSave,
  onCancel,
}) => {
  const [items, setItems] = useState<ListItemEditData[]>(
    (block.items || []).map(item => ({
      content: normalizeItemContent(item.content)
    }))
  );
  const [start, setStart] = useState<number>((block as OrderedListBlock).start || 1);

  const handleSave = () => {
    // 检查是否有有效内容
    const hasContent = items.some(item => {
      const en = item.content.en || [];
      const zh = item.content.zh || [];
      const enHasText = en.some(n => n.type === 'text' && (n as any).content?.trim());
      const zhHasText = zh.some(n => n.type === 'text' && (n as any).content?.trim());
      return enHasText || zhHasText;
    });

    if (!hasContent) return;

    if (ordered) {
      const updatedBlock: Partial<OrderedListBlock> = {
        items: items.map(item => ({ content: item.content as any })),
        start,
      };
      onSave(updatedBlock);
    } else {
      const updatedBlock: Partial<UnorderedListBlock> = {
        items: items.map(item => ({ content: item.content as any })),
      };
      onSave(updatedBlock);
    }
  };

  const handleAddItem = () => {
    setItems([...items, { content: { en: [{ type: 'text', content: '' }], zh: [] } }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newItems = [...items];
    [newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]];
    setItems(newItems);
  };

  const handleMoveDown = (index: number) => {
    if (index === items.length - 1) return;
    const newItems = [...items];
    [newItems[index], newItems[index + 1]] = [newItems[index + 1], newItems[index]];
    setItems(newItems);
  };

  const handleItemChange = (index: number, lang: 'en' | 'zh', value: InlineNode[]) => {
    const newItems = [...items];
    const currentContent = newItems[index].content || { en: [], zh: [] };
    newItems[index] = {
      ...newItems[index],
      content: {
        ...currentContent,
        [lang]: value,
      },
    };
    setItems(newItems);
  };

  const isSaveDisabled = items.every(item => {
    const enEmpty = !item.content?.en || item.content.en.every(n => n.type === 'text' && !(n as any).content?.trim());
    const zhEmpty = !item.content?.zh || item.content.zh.every(n => n.type === 'text' && !(n as any).content?.trim());
    return enEmpty && zhEmpty;
  });

  return (
    <div className="space-y-4">
      <EditorHeader
        title={`编辑${ordered ? '有序' : '无序'}列表`}
        onSave={handleSave}
        onCancel={onCancel}
        saveDisabled={isSaveDisabled}
      />

      {ordered && (
        <div>
          <Label className="text-sm font-medium mb-2 block">起始编号</Label>
          <Input
            type="number"
            value={start}
            onChange={(e) => setStart(parseInt(e.target.value) || 1)}
            min={1}
            className="w-32"
          />
        </div>
      )}

      <div className="space-y-3">
        <Label className="text-sm font-medium">列表项（支持富文本）</Label>
        {items.map((item, index) => (
          <div key={index} className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                {ordered ? `${start + index}.` : '•'} 项目 {index + 1}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMoveUp(index)}
                  disabled={index === 0}
                  title="向上移动"
                >
                  <MoveUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMoveDown(index)}
                  disabled={index === items.length - 1}
                  title="向下移动"
                >
                  <MoveDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveItem(index)}
                  disabled={items.length <= 1}
                  title="删除"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <Tabs defaultValue="en" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="en">英文</TabsTrigger>
                <TabsTrigger value="zh">中文</TabsTrigger>
              </TabsList>
              <TabsContent value="en">
                <InlineEditor
                  value={item.content?.en || []}
                  onChange={(value) => handleItemChange(index, 'en', value)}
                  placeholder="输入英文列表项..."
                  maxHeight={200}
                  minHeight={60}
                />
              </TabsContent>
              <TabsContent value="zh">
                <InlineEditor
                  value={item.content?.zh || []}
                  onChange={(value) => handleItemChange(index, 'zh', value)}
                  placeholder="输入中文列表项..."
                  maxHeight={200}
                  minHeight={60}
                />
              </TabsContent>
            </Tabs>
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        onClick={handleAddItem}
        className="w-full"
      >
        <Plus className="h-4 w-4 mr-2" />
        添加列表项
      </Button>
    </div>
  );
};

