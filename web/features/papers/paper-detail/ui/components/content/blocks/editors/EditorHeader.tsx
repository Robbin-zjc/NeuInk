/**
 * 编辑器头部组件
 * 
 * 统一的编辑器标题和操作按钮
 */

"use client";

import React from 'react';
import { Button } from '@/components/ui/button';

interface EditorHeaderProps {
  title: string;
  onSave: () => void;
  onCancel: () => void;
  saveDisabled?: boolean;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  title,
  onSave,
  onCancel,
  saveDisabled = false,
}) => {
  return (
    <div className="flex items-center justify-between mb-4 pb-3 border-b">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
        >
          取消
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={saveDisabled}
        >
          保存
        </Button>
      </div>
    </div>
  );
};

