'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, Plus } from 'lucide-react';
import { StructuredReference } from '@/features/papers/shared/domain';
import { toast } from 'sonner';

interface ReferencesEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  references: StructuredReference[];
  onSave: (references: StructuredReference[]) => Promise<void>;
}

export const ReferencesEditor: React.FC<ReferencesEditorProps> = ({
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
      year: undefined,
      doi: '',
      url: ''
    };
    setEditingRefs([...editingRefs, newRef]);
  };

  const handleDelete = (index: number) => {
    setEditingRefs(editingRefs.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: keyof StructuredReference, value: any) => {
    const updated = [...editingRefs];
    updated[index] = { ...updated[index], [field]: value };
    setEditingRefs(updated);
  };

  const handleSave = async () => {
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
      <DialogContent className="max-w-[98vw] w-[1400px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>编辑参考文献</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {editingRefs.map((ref, index) => (
            <div key={ref.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm text-muted-foreground">[{index + 1}]</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(index)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div>
                <label className="text-xs text-muted-foreground">完整引用文本 *</label>
                <Textarea
                  value={ref.content}
                  onChange={(e) => handleChange(index, 'content', e.target.value)}
                  placeholder="Smith, J., et al. (2020). Title..."
                  className="mt-1"
                  rows={2}
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground">作者列表（用逗号分隔，可选）</label>
                <Input
                  value={(ref.authors || []).join('; ')}
                  onChange={(e) => handleChange(index, 'authors', e.target.value ? e.target.value.split(';').map(a => a.trim()).filter(a => a) : undefined)}
                  placeholder="Smith, J.; Johnson, M.; Williams, K."
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">标题</label>
                  <Input
                    value={ref.title || ''}
                    onChange={(e) => handleChange(index, 'title', e.target.value)}
                    placeholder="论文标题"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">年份</label>
                  <Input
                    type="number"
                    value={ref.year || ''}
                    onChange={(e) => handleChange(index, 'year', e.target.value ? parseInt(e.target.value) : undefined)}
                    placeholder="2020"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">DOI</label>
                  <Input
                    value={ref.doi || ''}
                    onChange={(e) => handleChange(index, 'doi', e.target.value)}
                    placeholder="10.1000/xyz123"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">URL</label>
                  <Input
                    value={ref.url || ''}
                    onChange={(e) => handleChange(index, 'url', e.target.value)}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          ))}

          <Button onClick={handleAdd} variant="outline" className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            添加参考文献
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

