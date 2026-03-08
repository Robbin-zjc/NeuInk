/**
 * 数学公式块编辑器 - 修复预览，删除标签编辑
 */

"use client";

import React, { useState, useMemo } from 'react';
import { MathBlock } from '@/features/papers/shared/domain';
import { EditorHeader } from './EditorHeader';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { InlineRenderer } from '../../inline/InlineRenderer';

interface MathEditorProps {
  block: MathBlock;
  onSave: (data: Partial<MathBlock>) => void;
  onCancel: () => void;
}

export const MathEditor: React.FC<MathEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const [latex, setLatex] = useState<string>(block.latex || '');
  const isSaveDisabled = useMemo(() => !latex.trim(), [latex]);

  const handleSave = () => {
    if (isSaveDisabled) return;

    const updatedBlock: Partial<MathBlock> = {
      latex,
      // 标签在后端自动处理，不在编辑器中修改
    };
    onSave(updatedBlock);
  };

  return (
    <div className="space-y-4">
      <EditorHeader
        title="编辑数学公式"
        onSave={handleSave}
        onCancel={onCancel}
        saveDisabled={isSaveDisabled}
      />

      <div>
        <Label className="text-sm font-medium mb-2 block">LaTeX 公式</Label>
        <Textarea
          value={latex}
          onChange={(e) => setLatex(e.target.value)}
          placeholder="输入 LaTeX 公式，如: E = mc^2"
          rows={4}
          className="font-mono"
        />
        <p className="text-xs text-muted-foreground mt-1">
          输入 LaTeX 格式的数学公式，不需要包含 $ 符号
        </p>
      </div>

      {latex && (
        <div className="p-4 bg-muted rounded-lg border border-muted-foreground/20">
          <Label className="text-sm font-medium mb-3 block">公式预览</Label>
          <div className="flex justify-center">
            <InlineRenderer
              content={[{ type: 'inline-math', latex }]}
              lang="en"
            />
          </div>
        </div>
      )}
    </div>
  );
};

