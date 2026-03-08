'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
// import { Textarea } from '@/components/ui/textarea'; // 暂时注释，组件不存在
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PaperVisibility } from '@/features/papers/shared/domain';
import { CreatePublicPaperRequest } from '@/features/papers/shared/infrastructure/apiTypes';
import { useCreatePublicPaperMutation } from '@/features/papers/public-papers/application/hooks';

export interface CreatePublicPaperDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreatePublicPaperDialog: React.FC<CreatePublicPaperDialogProps> = ({ open, onOpenChange }) => {
  const [formData, setFormData] = useState<CreatePublicPaperRequest>({
    title: '',
    visibility: PaperVisibility.DRAFT,
    tags: [],
    abstract: { en: '', zh: '' },
    keywords: []
  });

  const createPaperMutation = useCreatePublicPaperMutation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // 确保至少有标题
    if (!formData.title.trim()) {
      alert('请输入论文标题');
      return;
    }
    
    // 调用创建论文mutation
    createPaperMutation.mutate(formData, {
      onSuccess: () => {
        onOpenChange(false);
        // 重置表单
        setFormData({
          title: '',
          visibility: PaperVisibility.DRAFT,
          tags: [],
          abstract: { en: '', zh: '' },
          keywords: []
        });
      }
    });
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const addAuthor = () => {
    setFormData(prev => ({
      ...prev,
      authors: [...(prev.authors || []), { name: '' }]
    }));
  };

  const updateAuthor = (index: number, name: string) => {
    setFormData(prev => ({
      ...prev,
      authors: (prev.authors || []).map((author, i) =>
        i === index ? { ...author, name } : author
      )
    }));
  };

  const removeAuthor = (index: number) => {
    setFormData(prev => ({
      ...prev,
      authors: (prev.authors || []).filter((_, i) => i !== index)
    }));
  };

  const addTag = () => {
    const input = document.getElementById('tag-input') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !formData.tags?.includes(value)) {
      setFormData(prev => ({
        ...prev,
        tags: [...(prev.tags || []), value]
      }));
      input.value = '';
    }
  };

  const removeTag = (index: number) => {
    setFormData(prev => ({
      ...prev,
      tags: (prev.tags || []).filter((_, i) => i !== index)
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>创建论文</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="title">标题 *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="请输入论文标题"
                required
              />
            </div>
            
            <div>
              <Label>作者（可选）</Label>
              <div className="space-y-2">
                {(formData.authors || []).map((author, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={author.name}
                      onChange={(e) => updateAuthor(index, e.target.value)}
                      placeholder="作者姓名"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeAuthor(index)}
                    >
                      删除
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAuthor}
                >
                  添加作者
                </Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="year">发表年份</Label>
              <Input
                id="year"
                type="number"
                value={formData.year || ''}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  year: e.target.value ? parseInt(e.target.value) : undefined 
                }))}
                placeholder="如：2023"
              />
            </div>
            
            <div>
              <Label htmlFor="publication">发表刊物</Label>
              <Input
                id="publication"
                value={formData.publication || ''}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  publication: e.target.value 
                }))}
                placeholder="期刊名称、会议名称等"
              />
            </div>
            
            <div>
              <Label htmlFor="visibility">可见性</Label>
              <Select 
                value={formData.visibility} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, visibility: value as PaperVisibility }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={PaperVisibility.DRAFT}>草稿</SelectItem>
                  <SelectItem value={PaperVisibility.PUBLISHED}>已发布</SelectItem>
                  <SelectItem value={PaperVisibility.HIDDEN}>隐藏</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <Label htmlFor="abstract-en">英文摘要</Label>
            <Input
              id="abstract-en"
              value={formData.abstract?.en || ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                abstract: { ...prev.abstract, en: e.target.value }
              }))}
              placeholder="请输入英文摘要"
            />
          </div>
          
          <div>
            <Label htmlFor="abstract-zh">中文摘要</Label>
            <Input
              id="abstract-zh"
              value={formData.abstract?.zh || ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                abstract: { ...prev.abstract, zh: e.target.value }
              }))}
              placeholder="请输入中文摘要"
            />
          </div>
          
          <div>
            <Label>关键词</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  id="tag-input"
                  placeholder="输入关键词后按回车添加"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTag}
                >
                  添加
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(formData.tags || []).map((tag, index) => (
                  <div key={index} className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                    <span className="text-sm">{tag}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTag(index)}
                      className="h-4 w-4 p-0"
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              取消
            </Button>
            <Button type="submit" disabled={createPaperMutation.isPending}>
              {createPaperMutation.isPending ? '创建中...' : '创建论文'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
