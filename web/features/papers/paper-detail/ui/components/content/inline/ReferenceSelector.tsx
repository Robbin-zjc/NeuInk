"use client";

import React, { useState, useMemo, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
// import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StructuredReference } from '@/features/papers/shared/domain';
import { ContentBlock } from '@/features/papers/shared/domain';

export type ReferenceType = 'citation' | 'figure' | 'table' | 'equation' | 'section';

interface BaseReferenceSelectorProps {
  type: ReferenceType;
  onSelect: (ids: string[]) => void;
  trigger?: React.ReactNode;
  disabled?: boolean;
}

interface CitationSelectorProps extends BaseReferenceSelectorProps {
  type: 'citation';
  references: StructuredReference[];
}

interface ContentReferenceSelectorProps extends BaseReferenceSelectorProps {
  type: 'figure' | 'table' | 'equation' | 'section';
  blocks: ContentBlock[];
}

export const ReferenceSelector: React.FC<CitationSelectorProps | ContentReferenceSelectorProps> = ({
  type,
  onSelect,
  trigger,
  disabled = false,
  ...props
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 过滤引用
  const filteredItems = useMemo(() => {
    if (!searchQuery) return type === 'citation' ? (props as CitationSelectorProps).references : (props as ContentReferenceSelectorProps).blocks;

    const query = searchQuery.toLowerCase();
    
    if (type === 'citation') {
      return (props as CitationSelectorProps).references.filter(ref =>
        ref.title.toLowerCase().includes(query) ||
        ref.authors.some(author => author.toLowerCase().includes(query)) ||
        ref.id.toLowerCase().includes(query) ||
        ref.year.toString().includes(query)
      );
    }

    return (props as ContentReferenceSelectorProps).blocks.filter(block => {
      if (type === 'figure') {
        const fig = block as any;
        return fig.caption?.en?.some((item: any) => item.content.toLowerCase().includes(query)) ||
               fig.number?.toString().includes(query);
      }
      if (type === 'table') {
        const table = block as any;
        return table.caption?.en?.some((item: any) => item.content.toLowerCase().includes(query)) ||
               table.number?.toString().includes(query);
      }
      if (type === 'equation') {
        const equation = block as any;
        return equation.latex?.toLowerCase().includes(query) ||
               equation.number?.toString().includes(query);
      }
      if (type === 'section') {
        const section = block as any;
        return section.title?.toLowerCase().includes(query) ||
               section.number?.toLowerCase().includes(query);
      }
      return false;
    });
  }, [searchQuery, type, props]);

  // 处理选择
  const handleToggle = useCallback((id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(selectedId => selectedId !== id)
        : [...prev, id]
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    let allIds: string[] = [];
    if (type === 'citation') {
      allIds = (filteredItems as StructuredReference[]).map(ref => ref.id);
    } else {
      allIds = (filteredItems as ContentBlock[]).map(block => block.id);
    }
    setSelectedIds(allIds);
  }, [filteredItems, type]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleConfirm = useCallback(() => {
    onSelect(selectedIds);
    setOpen(false);
    setSelectedIds([]);
    setSearchQuery('');
  }, [selectedIds, onSelect]);

  const getTypeLabel = () => {
    switch (type) {
      case 'citation': return '文献引用';
      case 'figure': return '图片引用';
      case 'table': return '表格引用';
      case 'equation': return '公式引用';
      case 'section': return '章节引用';
      default: return '引用';
    }
  };

  const renderCitationItem = (reference: StructuredReference) => (
    <Card key={reference.id} className="mb-3">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <CardTitle className="text-sm">{reference.title}</CardTitle>
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={selectedIds.includes(reference.id)}
              onChange={() => handleToggle(reference.id)}
              className="rounded border-gray-300"
            />
          </div>
        </div>
        <CardDescription className="text-xs">
          {reference.authors.join(', ')} • {reference.year}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-xs text-muted-foreground space-y-1">
          {reference.doi && (
            <div>DOI: {reference.doi}</div>
          )}
          <div>ID: {reference.id}</div>
        </div>
      </CardContent>
    </Card>
  );

  const renderContentItem = (block: ContentBlock) => {
    switch (block.type) {
      case 'figure':
        const figure = block as any;
        return (
          <Card key={block.id} className="mb-3">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary">Figure {figure.number}</Badge>
                    <span className="text-sm font-medium">图片引用</span>
                  </div>
                  {figure.src && (
                    <div className="w-16 h-16 bg-muted rounded mb-2 flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">图片</span>
                    </div>
                  )}
                  {figure.caption?.en?.slice(0, 1).map((item: any, index: number) => (
                    <p key={index} className="text-sm text-muted-foreground line-clamp-2">
                      {item.content}
                    </p>
                  ))}
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(block.id)}
                    onChange={() => handleToggle(block.id)}
                    className="rounded border-gray-300"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'table':
        const table = block as any;
        return (
          <Card key={block.id} className="mb-3">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary">Table {table.number}</Badge>
                    <span className="text-sm font-medium">表格引用</span>
                  </div>
                  <div className="w-16 h-16 bg-muted rounded mb-2 flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">表格</span>
                  </div>
                  {table.caption?.en?.slice(0, 1).map((item: any, index: number) => (
                    <p key={index} className="text-sm text-muted-foreground line-clamp-2">
                      {item.content}
                    </p>
                  ))}
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(block.id)}
                    onChange={() => handleToggle(block.id)}
                    className="rounded border-gray-300"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'math':
        const math = block as any;
        return (
          <Card key={block.id} className="mb-3">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary">Equation {math.number}</Badge>
                    <span className="text-sm font-medium">公式引用</span>
                  </div>
                  <div className="bg-muted rounded p-2 mb-2">
                    <code className="text-xs">{math.latex}</code>
                  </div>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(block.id)}
                    onChange={() => handleToggle(block.id)}
                    className="rounded border-gray-300"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 'heading':
        const heading = block as any;
        return (
          <Card key={block.id} className="mb-3">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary">Section {heading.number}</Badge>
                    <span className="text-sm font-medium">章节引用</span>
                  </div>
                  <h4 className="text-sm font-medium">{heading.content?.en?.[0]?.content || heading.content?.zh?.[0]?.content}</h4>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(block.id)}
                    onChange={() => handleToggle(block.id)}
                    className="rounded border-gray-300"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" disabled={disabled}>
            选择{getTypeLabel()}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            {getTypeLabel()}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={`搜索${getTypeLabel()}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* 操作按钮 */}
          {type === 'citation' && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                已选择 {selectedIds.length} 篇文献
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleClearSelection}>
                  清空选择
                </Button>
                <Button variant="outline" size="sm" onClick={handleSelectAll}>
                  全选
                </Button>
              </div>
            </div>
          )}

          {/* 内容列表 */}
          <ScrollArea className="h-96">
            <div className="space-y-2">
              {filteredItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  未找到匹配的{getTypeLabel()}
                </div>
              ) : (
                filteredItems.map(item => 
                  type === 'citation' 
                    ? renderCitationItem(item as StructuredReference)
                    : renderContentItem(item as ContentBlock)
                )
              )}
            </div>
          </ScrollArea>

          {/* 底部按钮 */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={selectedIds.length === 0}
              className="min-w-24"
            >
              插入引用
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};