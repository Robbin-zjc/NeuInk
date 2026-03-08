"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Copy,
  EllipsisVertical,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus
} from 'lucide-react';

const BLOCK_TYPES = [
  { value: 'heading', label: '标题' },
  { value: 'paragraph', label: '段落' },
  { value: 'math', label: '数学公式' },
  { value: 'figure', label: '图片' },
  { value: 'table', label: '表格' },
  { value: 'quote', label: '引用' },
  { value: 'ordered-list', label: '有序列表' },
  { value: 'unordered-list', label: '无序列表' },
  { value: 'code', label: '代码块' },
  { value: 'divider', label: '分割线' }
] as const;

export type BlockTypeOption = (typeof BLOCK_TYPES)[number]['value'];

interface BlockActionBarProps {
  blockId: string;
  onEdit?: (blockId: string) => void;
  onMoveUp?: (blockId: string) => void;
  onMoveDown?: (blockId: string) => void;
  onCopy?: (blockId: string) => void;
  onDelete?: (blockId: string) => void;
  onAddBlock?: (options: { blockId: string; blockType: BlockTypeOption }) => void;
  className?: string;
}

export const BlockActionBar: React.FC<BlockActionBarProps> = ({
  blockId,
  onEdit,
  onMoveUp,
  onMoveDown,
  onCopy,
  onDelete,
  onAddBlock,
  className
}) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={className}
          aria-label="打开内容块操作"
        >
          <EllipsisVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>块操作</DropdownMenuLabel>
        {onEdit && (
          <DropdownMenuItem onClick={() => onEdit(blockId)}>
            <Pencil className="size-4" /> 编辑（即将上线）
          </DropdownMenuItem>
        )}
        {onMoveUp && (
          <DropdownMenuItem onClick={() => onMoveUp(blockId)}>
            <ArrowUp className="size-4" /> 向上移动
          </DropdownMenuItem>
        )}
        {onMoveDown && (
          <DropdownMenuItem onClick={() => onMoveDown(blockId)}>
            <ArrowDown className="size-4" /> 向下移动
          </DropdownMenuItem>
        )}
        {onCopy && (
          <DropdownMenuItem onClick={() => onCopy(blockId)}>
            <Copy className="size-4" /> 复制
          </DropdownMenuItem>
        )}
        {onAddBlock && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Plus className="size-4" /> 在下方添加
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {BLOCK_TYPES.map(option => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => onAddBlock({ blockId, blockType: option.value })}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </>
        )}
        {onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(blockId)}
              variant="destructive"
            >
              <Trash2 className="size-4" /> 删除
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
