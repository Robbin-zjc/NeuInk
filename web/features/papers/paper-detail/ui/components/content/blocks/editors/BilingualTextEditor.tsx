/**
 * 双语文本编辑器组件
 * 
 * 用于编辑中英文文本内容
 */

"use client";

import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface BilingualTextEditorProps {
  enValue: string;
  zhValue: string;
  onEnChange: (value: string) => void;
  onZhChange: (value: string) => void;
  enLabel?: string;
  zhLabel?: string;
  enPlaceholder?: string;
  zhPlaceholder?: string;
  rows?: number;
  className?: string;
}

export const BilingualTextEditor: React.FC<BilingualTextEditorProps> = ({
  enValue,
  zhValue,
  onEnChange,
  onZhChange,
  enLabel = '英文内容',
  zhLabel = '中文内容',
  enPlaceholder = 'Enter English content...',
  zhPlaceholder = '输入中文内容...',
  rows = 3,
  className = '',
}) => {
  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <Label className="text-sm font-medium mb-2 block">{enLabel}</Label>
        <Textarea
          value={enValue}
          onChange={(e) => onEnChange(e.target.value)}
          placeholder={enPlaceholder}
          rows={rows}
          className="w-full"
        />
      </div>
      <div>
        <Label className="text-sm font-medium mb-2 block">{zhLabel}</Label>
        <Textarea
          value={zhValue}
          onChange={(e) => onZhChange(e.target.value)}
          placeholder={zhPlaceholder}
          rows={rows}
          className="w-full"
        />
      </div>
    </div>
  );
};

