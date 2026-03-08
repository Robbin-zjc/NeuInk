'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PublicPaper, PaperMetadata, Author } from '@/features/papers/shared/domain';
import {
  useUpdatePublicPaperMetadataMutation,
  useUpdatePublicPaperAbstractAndKeywordsMutation
} from '../../application';

export interface EditPublicPaperMetadataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paper: PublicPaper | null;
}

export const EditPublicPaperMetadataDialog: React.FC<EditPublicPaperMetadataDialogProps> = ({ 
  open, 
  onOpenChange, 
  paper 
}) => {
  const [metadata, setMetadata] = useState<Partial<PaperMetadata>>({});
  const [visibility, setVisibility] = useState<string>('');

  const updateMetadataMutation = useUpdatePublicPaperMetadataMutation();
  const updateAbstractKeywordsMutation = useUpdatePublicPaperAbstractAndKeywordsMutation();

  // 当论文数据变化时，初始化表单
  useEffect(() => {
    if (paper) {
      setMetadata({
        title: paper.metadata.title,
        title_zh: paper.metadata.title_zh,
        authors: paper.metadata.authors,
        publication: paper.metadata.publication,
        year: paper.metadata.year,
        doi: paper.metadata.doi,
        article_type: paper.metadata.article_type,
        sci_quartile: paper.metadata.sci_quartile,
        cas_quartile: paper.metadata.cas_quartile,
        ccf_rank: paper.metadata.ccf_rank,
        impact_factor: paper.metadata.impact_factor,
        language: paper.metadata.language,
        page_count: paper.metadata.page_count,
        arxiv_id: paper.metadata.arxiv_id,
        issn_isbn: paper.metadata.issn_isbn,
        categories: paper.metadata.categories,
        source_url: paper.metadata.source_url,
        tags: paper.metadata.tags
      });
      setVisibility(paper.visibility);
    }
  }, [paper]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!paper) return;
    
    // 确保至少有标题
    if (!metadata.title?.trim()) {
      alert('请输入论文标题');
      return;
    }
    
    // 更新元数据
    updateMetadataMutation.mutate(
      { 
        paperId: paper.id, 
        metadata: metadata as Partial<PaperMetadata>
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        }
      }
    );
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const addAuthor = () => {
    setMetadata(prev => ({
      ...prev,
      authors: [...(prev.authors || []), { name: '', affiliation: '', email: '' }]
    }));
  };

  const updateAuthor = (index: number, field: keyof Author, value: string) => {
    setMetadata(prev => ({
      ...prev,
      authors: (prev.authors || []).map((author, i) =>
        i === index ? { ...author, [field]: value } : author
      )
    }));
  };

  const removeAuthor = (index: number) => {
    setMetadata(prev => ({
      ...prev,
      authors: (prev.authors || []).filter((_, i) => i !== index)
    }));
  };

  const addTag = () => {
    const input = document.getElementById('tag-input') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !metadata.tags?.includes(value)) {
      setMetadata(prev => ({
        ...prev,
        tags: [...(prev.tags || []), value]
      }));
      input.value = '';
    }
  };

  const removeTag = (index: number) => {
    setMetadata(prev => ({
      ...prev,
      tags: (prev.tags || []).filter((_, i) => i !== index)
    }));
  };

  const addCategory = () => {
    const input = document.getElementById('category-input') as HTMLInputElement;
    const value = input?.value.trim();
    if (value && !metadata.categories?.includes(value)) {
      setMetadata(prev => ({
        ...prev,
        categories: [...(prev.categories || []), value]
      }));
      input.value = '';
    }
  };

  const removeCategory = (index: number) => {
    setMetadata(prev => ({
      ...prev,
      categories: (prev.categories || []).filter((_, i) => i !== index)
    }));
  };

  if (!paper) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>编辑论文元数据</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title">标题 *</Label>
              <Input
                id="title"
                value={metadata.title || ''}
                onChange={(e) => setMetadata(prev => ({ ...prev, title: e.target.value }))}
                placeholder="请输入论文标题"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="title_zh">中文标题</Label>
              <Input
                id="title_zh"
                value={metadata.title_zh || ''}
                onChange={(e) => setMetadata(prev => ({ ...prev, title_zh: e.target.value }))}
                placeholder="请输入中文标题"
              />
            </div>
          </div>

          <div>
            <Label>作者</Label>
            <div className="space-y-2">
              {(metadata.authors || []).map((author, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <Input
                    value={author.name}
                    onChange={(e) => updateAuthor(index, 'name', e.target.value)}
                    placeholder="作者姓名"
                  />
                  <Input
                    value={author.affiliation || ''}
                    onChange={(e) => updateAuthor(index, 'affiliation', e.target.value)}
                    placeholder="机构"
                  />
                  <Input
                    value={author.email || ''}
                    onChange={(e) => updateAuthor(index, 'email', e.target.value)}
                    placeholder="邮箱"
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
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="year">发表年份</Label>
              <Input
                id="year"
                type="number"
                value={metadata.year || ''}
                onChange={(e) => setMetadata(prev => ({ 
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
                value={metadata.publication || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  publication: e.target.value 
                }))}
                placeholder="期刊名称、会议名称等"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="doi">DOI</Label>
              <Input
                id="doi"
                value={metadata.doi || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  doi: e.target.value 
                }))}
                placeholder="10.1000/182"
              />
            </div>
            
            <div>
              <Label htmlFor="article_type">文章类型</Label>
              <Select 
                value={metadata.article_type || ''} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, article_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择文章类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="journal">期刊文章</SelectItem>
                  <SelectItem value="conference">会议文章</SelectItem>
                  <SelectItem value="preprint">预印本</SelectItem>
                  <SelectItem value="book">书籍</SelectItem>
                  <SelectItem value="thesis">学位论文</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="sci_quartile">SCI分区</Label>
              <Select 
                value={metadata.sci_quartile || ''} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, sci_quartile: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择SCI分区" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Q1">Q1</SelectItem>
                  <SelectItem value="Q2">Q2</SelectItem>
                  <SelectItem value="Q3">Q3</SelectItem>
                  <SelectItem value="Q4">Q4</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="cas_quartile">CAS分区</Label>
              <Select 
                value={metadata.cas_quartile || ''} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, cas_quartile: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择CAS分区" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1区">1区</SelectItem>
                  <SelectItem value="2区">2区</SelectItem>
                  <SelectItem value="3区">3区</SelectItem>
                  <SelectItem value="4区">4区</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="ccf_rank">CCF评级</Label>
              <Select 
                value={metadata.ccf_rank || ''} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, ccf_rank: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择CCF评级" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">A类</SelectItem>
                  <SelectItem value="B">B类</SelectItem>
                  <SelectItem value="C">C类</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="impact_factor">影响因子</Label>
              <Input
                id="impact_factor"
                type="number"
                step="0.1"
                value={metadata.impact_factor || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  impact_factor: e.target.value ? parseFloat(e.target.value) : undefined 
                }))}
                placeholder="如：5.2"
              />
            </div>
            
            <div>
              <Label htmlFor="language">语言</Label>
              <Select 
                value={metadata.language || ''} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, language: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择语言" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">英文</SelectItem>
                  <SelectItem value="zh">中文</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="page_count">页数</Label>
              <Input
                id="page_count"
                type="number"
                value={metadata.page_count || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  page_count: e.target.value ? parseInt(e.target.value) : undefined 
                }))}
                placeholder="如：10"
              />
            </div>
            
            <div>
              <Label htmlFor="arxiv_id">arXiv ID</Label>
              <Input
                id="arxiv_id"
                value={metadata.arxiv_id || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  arxiv_id: e.target.value 
                }))}
                placeholder="如：2301.00001"
              />
            </div>
            
            <div>
              <Label htmlFor="issn_isbn">ISSN/ISBN</Label>
              <Input
                id="issn_isbn"
                value={metadata.issn_isbn || ''}
                onChange={(e) => setMetadata(prev => ({ 
                  ...prev, 
                  issn_isbn: e.target.value 
                }))}
                placeholder="ISSN或ISBN"
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="source_url">来源URL</Label>
            <Input
              id="source_url"
              value={metadata.source_url || ''}
              onChange={(e) => setMetadata(prev => ({ 
                ...prev, 
                source_url: e.target.value 
              }))}
              placeholder="论文来源链接"
            />
          </div>
          
          <div>
            <Label>标签</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  id="tag-input"
                  placeholder="输入标签后按回车添加"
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
                {(metadata.tags || []).map((tag, index) => (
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
          
          <div>
            <Label>类别</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  id="category-input"
                  placeholder="输入类别后按回车添加"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCategory();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCategory}
                >
                  添加
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(metadata.categories || []).map((category, index) => (
                  <div key={index} className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                    <span className="text-sm">{category}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCategory(index)}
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
            <Button type="submit" disabled={updateMetadataMutation.isPending}>
              {updateMetadataMutation.isPending ? '保存中...' : '保存元数据'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
