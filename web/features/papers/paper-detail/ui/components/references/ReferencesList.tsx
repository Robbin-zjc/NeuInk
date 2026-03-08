'use client';

import React, { useState } from 'react';
import { StructuredReference } from '@/features/papers/shared/domain';
import { Button } from '@/components/ui/button';
import { Edit, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { ReferencesEditor } from './ReferencesEditor';

interface ReferencesListProps {
  references: StructuredReference[];
  isEditable?: boolean;
  onUpdate?: (references: StructuredReference[]) => Promise<void>;
}

export const ReferencesList: React.FC<ReferencesListProps> = ({
  references,
  isEditable = false,
  onUpdate
}) => {
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success('已复制到剪贴板');
    } catch (error) {
      toast.error('复制失败');
    }
  };

  const handleSave = async (updatedRefs: StructuredReference[]) => {
    if (onUpdate) {
      await onUpdate(updatedRefs);
    }
  };

  if (!references || references.length === 0) {
    return (
      <div id="references" className="p-4 mt-8">
        <div className="flex items-center justify-between mb-4 border-b pb-2">
          <h2 className="text-2xl font-bold">References</h2>
          {isEditable && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditorOpen(true)}
            >
              <Edit className="w-4 h-4 mr-2" />
              编辑参考文献
            </Button>
          )}
        </div>
        <div className="text-center py-8 text-muted-foreground">
          <p>暂无参考文献</p>
          {isEditable && (
            <Button
              variant="link"
              onClick={() => setIsEditorOpen(true)}
              className="mt-2"
            >
              点击添加参考文献
            </Button>
          )}
        </div>

        {isEditable && onUpdate && (
          <ReferencesEditor
            open={isEditorOpen}
            onOpenChange={setIsEditorOpen}
            references={references}
            onSave={handleSave}
          />
        )}
      </div>
    );
  }

  return (
    <div id="references" className="p-4 mt-8">
      <div className="flex items-center justify-between mb-4 border-b pb-2">
        <h2 className="text-2xl font-bold">References</h2>
        {isEditable && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditorOpen(true)}
          >
            <Edit className="w-4 h-4 mr-2" />
            编辑参考文献
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {references.map((reference, index) => (
          <div
            key={reference.id}
            className="flex gap-3 text-sm group hover:bg-accent/50 p-2 rounded-lg transition-colors cursor-pointer relative"
            onClick={() => handleCopy(reference.content)}
          >
            <span className="font-medium text-muted-foreground min-w-8 shrink-0">
              [{index + 1}]
            </span>
            <span className="flex-1 text-foreground">
              {reference.content}
            </span>
            <Copy className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </div>
        ))}
      </div>

      {isEditable && onUpdate && (
        <ReferencesEditor
          open={isEditorOpen}
          onOpenChange={setIsEditorOpen}
          references={references}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

