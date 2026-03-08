'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ContentBlock } from './PdfRenderer';
import type { Section } from '@/features/papers/shared/domain';
import { toast } from 'sonner';

interface SectionSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  sections: Section[];
  selectedBlock: ContentBlock | null;
  onAddToSection: (block: ContentBlock, sectionId: string) => Promise<void>;
  converting: boolean;
}

export default function SectionSelector({
  isOpen,
  onClose,
  sections,
  selectedBlock,
  onAddToSection,
  converting,
}: SectionSelectorProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');

  const handleAddToSection = async () => {
    if (!selectedSectionId) {
      toast.error('请选择一个章节');
      return;
    }

    if (!selectedBlock) {
      toast.error('未选择内容块');
      return;
    }

    // 添加调试日志

    try {
      await onAddToSection(selectedBlock, selectedSectionId);
      setSelectedSectionId('');
      onClose();
    } catch (error) {
      // 错误已在onAddToSection中处理
    }
  };

  const handleClose = () => {
    if (!converting) {
      setSelectedSectionId('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>添加到章节</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {selectedBlock && (
            <div className="space-y-2">
              <div className="text-sm font-medium">选中的内容：</div>
              <div className="p-3 bg-gray-50 rounded-md text-sm">
                <div className="font-medium mb-1">类型: {selectedBlock.type}</div>
                {selectedBlock.text && (
                  <div className="text-gray-700 line-clamp-3">
                    {selectedBlock.text.substring(0, 100)}
                    {selectedBlock.text.length > 100 && '...'}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-sm font-medium">选择目标章节：</div>
            <Select value={selectedSectionId} onValueChange={setSelectedSectionId} disabled={converting}>
              <SelectTrigger>
                <SelectValue placeholder="请选择章节" />
              </SelectTrigger>
              <SelectContent>
                {sections.map((section) => (
                  <SelectItem key={section.id} value={section.id}>
                    {section.number} - {section.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={converting}
          >
            取消
          </Button>
          <Button
            type="button"
            onClick={handleAddToSection}
            disabled={!selectedSectionId || converting}
          >
            {converting ? '添加中...' : '添加到章节'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}