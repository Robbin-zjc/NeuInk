'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, Plus, ChevronUp, ChevronDown } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StructuredReference } from '@/features/papers/shared/domain';
import { toast } from 'sonner';

interface ReferencesDataTableEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  references: StructuredReference[];
  onSave: (references: StructuredReference[]) => Promise<void>;
}

export const ReferencesDataTableEditor: React.FC<ReferencesDataTableEditorProps> = ({
  open,
  onOpenChange,
  references,
  onSave
}) => {
  const [editingRefs, setEditingRefs] = useState<StructuredReference[]>(references);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (open) {
      setEditingRefs(references);
    }
  }, [open, references]);

  const handleAdd = () => {
    const newRef: StructuredReference = {
      id: `ref_${Date.now()}`,
      content: '',
      title: '',
      authors: [],
      year: undefined,
      doi: '',
      url: ''
    };
    setEditingRefs([...editingRefs, newRef]);
  };

  const handleDelete = (index: number) => {
    setEditingRefs(editingRefs.filter((_, i) => i !== index));
  };

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      const updated = [...editingRefs];
      [updated[index], updated[index - 1]] = [updated[index - 1], updated[index]];
      setEditingRefs(updated);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index < editingRefs.length - 1) {
      const updated = [...editingRefs];
      [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
      setEditingRefs(updated);
    }
  };

  const handleChange = (index: number, field: keyof StructuredReference, value: any) => {
    const updated = [...editingRefs];
    updated[index] = { ...updated[index], [field]: value };
    setEditingRefs(updated);
  };

  const handleSave = async () => {
    // 验证必填字段
    for (const ref of editingRefs) {
      if (!ref.content || !ref.content.trim()) {
        toast.error('参考文献内容不能为空');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(editingRefs);
      onOpenChange(false);
      toast.success('参考文献已保存');
    } catch (error) {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[98vw] w-[1600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>编辑参考文献</DialogTitle>
        </DialogHeader>

        {/* 表格容器 */}
        <div className="flex-1 overflow-auto border rounded-md">
          <Table>
            <TableHeader className="sticky top-0 bg-muted/50 z-10">
              <TableRow>
                <TableHead className="w-16 text-center">序号</TableHead>
                <TableHead className="min-w-[400px]">参考文献内容 *</TableHead>
                <TableHead className="min-w-[250px]">作者</TableHead>
                <TableHead className="min-w-[250px]">标题</TableHead>
                <TableHead className="min-w-[100px]">年份</TableHead>
                <TableHead className="min-w-[150px]">DOI</TableHead>
                <TableHead className="min-w-[200px]">URL</TableHead>
                <TableHead className="w-32 text-center">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {editingRefs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    暂无参考文献
                  </TableCell>
                </TableRow>
              ) : (
                editingRefs.map((ref, index) => (
                  <TableRow key={ref.id} className="hover:bg-muted/30">
                    {/* 序号 */}
                    <TableCell className="text-center font-medium text-muted-foreground">
                      {index + 1}
                    </TableCell>

                    {/* 参考文献内容 */}
                    <TableCell>
                      <Textarea
                        value={ref.content}
                        onChange={(e) => handleChange(index, 'content', e.target.value)}
                        placeholder="完整参考文献内容"
                        rows={2}
                        className="resize-none text-xs"
                      />
                    </TableCell>

                    {/* 作者 */}
                    <TableCell>
                      <Input
                        value={(ref.authors || []).join('; ')}
                        onChange={(e) => handleChange(index, 'authors', e.target.value ? e.target.value.split(';').map(a => a.trim()).filter(a => a) : undefined)}
                        placeholder="Author1; Author2"
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* 标题 */}
                    <TableCell>
                      <Input
                        value={ref.title || ''}
                        onChange={(e) => handleChange(index, 'title', e.target.value)}
                        placeholder="论文标题"
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* 年份 */}
                    <TableCell>
                      <Input
                        type="number"
                        value={ref.year || ''}
                        onChange={(e) => handleChange(index, 'year', e.target.value ? parseInt(e.target.value) : undefined)}
                        placeholder="2020"
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* DOI */}
                    <TableCell>
                      <Input
                        value={ref.doi || ''}
                        onChange={(e) => handleChange(index, 'doi', e.target.value)}
                        placeholder="10.1000"
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* URL */}
                    <TableCell>
                      <Input
                        value={ref.url || ''}
                        onChange={(e) => handleChange(index, 'url', e.target.value)}
                        placeholder="https://..."
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* 操作 */}
                    <TableCell className="text-center space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="h-8 w-8 p-0"
                        title="上移"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMoveDown(index)}
                        disabled={index === editingRefs.length - 1}
                        className="h-8 w-8 p-0"
                        title="下移"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(index)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* 添加按钮和底部操作 */}
        <div className="border-t pt-4 space-y-3">
          <Button onClick={handleAdd} variant="outline" className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            添加参考文献
          </Button>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};

