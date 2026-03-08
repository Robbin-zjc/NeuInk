'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Section } from '@/features/papers/shared/domain';
import { BlockActionBar, type BlockTypeOption } from './toolbars/BlockActionBar';

interface SectionToolbarProps {
  section: Section;
  sectionIndex: number;
  totalSections: number;
  allSections: Section[];
  onEdit: (sectionId: string, updates: Partial<Section>) => void;
  onDelete: (sectionId: string) => void;
  onMoveUp: (sectionIndex: number, allSections: Section[]) => void;
  onMoveDown: (sectionIndex: number, allSections: Section[]) => void;
  onAddAbove: (position: number, newSection: Section) => void;
  onAddBelow: (position: number, newSection: Section) => void;
  onAddBlock?: (payload: { sectionId: string; blockType: BlockTypeOption }) => void;
  isEditable?: boolean;
}

export default function SectionToolbar({
  section,
  sectionIndex,
  totalSections,
  allSections,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddAbove,
  onAddBelow,
  onAddBlock,
  isEditable = true
}: SectionToolbarProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [addPosition, setAddPosition] = useState<'above' | 'below'>('above');
  const [editForm, setEditForm] = useState({
    title: section.title,
    title_zh: section.title_zh || ''
  });
  const [addForm, setAddForm] = useState({
    title: '',
    title_zh: ''
  });

  const handleEdit = () => {
    onEdit(section.id, editForm);
    setIsEditDialogOpen(false);
  };

  const handleAdd = () => {
    // 使用UUID生成器创建唯一ID
    const newSectionId = `${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;

    const newSection: Section = {
      id: newSectionId,
      title: addForm.title,
      title_zh: addForm.title_zh || undefined,
      blocks: []
    };

    if (addPosition === 'above') {
      onAddAbove(sectionIndex, newSection);
    } else {
      onAddBelow(sectionIndex, newSection);
    }

    setIsAddDialogOpen(false);
    setAddForm({ title: '', title_zh: '' });
  };

  const openAddDialog = (position: 'above' | 'below') => {
    setAddPosition(position);
    setIsAddDialogOpen(true);
  };

  if (!isEditable) {
    return null;
  }

  return (
    <>
      <div className="absolute right-2 top-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="section-trigger h-6 w-6 p-0 flex items-center justify-center rounded hover:bg-muted opacity-0 transition-opacity duration-200"
              title="章节操作"
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
              <Edit className="h-4 w-4 mr-2" />
              编辑章节
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onMoveUp(sectionIndex, allSections)} disabled={sectionIndex === 0}>
              <ChevronUp className="h-4 w-4 mr-2" />
              向上移动
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onMoveDown(sectionIndex, allSections)} disabled={sectionIndex === totalSections - 1}>
              <ChevronDown className="h-4 w-4 mr-2" />
              向下移动
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openAddDialog('above')}>
              <Plus className="h-4 w-4 mr-2" />
              在上方添加章节
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openAddDialog('below')}>
              <Plus className="h-4 w-4 mr-2" />
              在下方添加章节
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {onAddBlock && (
              <>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Plus className="h-4 w-4 mr-2" />
                    在末尾添加块
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'heading' })}>
                      标题
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'paragraph' })}>
                      段落
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'math' })}>
                      数学公式
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'figure' })}>
                      图片
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'table' })}>
                      表格
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'quote' })}>
                      引用
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'ordered-list' })}>
                      有序列表
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'unordered-list' })}>
                      无序列表
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'code' })}>
                      代码块
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onAddBlock({ sectionId: section.id, blockType: 'divider' })}>
                      分割线
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem
              onClick={() => onDelete(section.id)}
              className="text-red-600 focus:text-red-600"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              删除章节
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 编辑章节对话框 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>编辑章节</DialogTitle>
            <DialogDescription>
              修改章节的标题
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="title" className="text-right">
                英文标题
              </Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="col-span-3"
                placeholder="例如: Introduction"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="title_zh" className="text-right">
                中文标题
              </Label>
              <Input
                id="title_zh"
                value={editForm.title_zh}
                onChange={(e) => setEditForm({ ...editForm, title_zh: e.target.value })}
                className="col-span-3"
                placeholder="例如: 介绍"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleEdit}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 添加章节对话框 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {addPosition === 'above' ? '在上方添加章节' : '在下方添加章节'}
            </DialogTitle>
            <DialogDescription>
              创建一个新的章节，它将被插入到当前章节的{addPosition === 'above' ? '上方' : '下方'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-title" className="text-right">
                英文标题
              </Label>
              <Input
                id="add-title"
                value={addForm.title}
                onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                className="col-span-3"
                placeholder="例如: Introduction"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="add-title_zh" className="text-right">
                中文标题
              </Label>
              <Input
                id="add-title_zh"
                value={addForm.title_zh}
                onChange={(e) => setAddForm({ ...addForm, title_zh: e.target.value })}
                className="col-span-3"
                placeholder="例如: 介绍"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAdd}>
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}