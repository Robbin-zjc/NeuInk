/**
 * 代码块编辑器
 */

"use client";

import React, { useState } from 'react';
import { CodeBlock } from '@/features/papers/shared/domain';
import { CodeEditData } from '@/features/papers/shared/domain/edit-types';
import { codeToEditData, createMultilingualText } from '../editUtils';
import { EditorHeader } from './EditorHeader';
import { BilingualTextEditor } from './BilingualTextEditor';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

interface CodeEditorProps {
  block: CodeBlock;
  onSave: (data: Partial<CodeBlock>) => void;
  onCancel: () => void;
}

const LANGUAGES = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Bash' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
];

export const CodeEditor: React.FC<CodeEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const initialData = codeToEditData(block);
  const [editData, setEditData] = useState<CodeEditData>(initialData);

  const handleSave = () => {
    const updatedBlock: Partial<CodeBlock> = {
      code: editData.code,
      language: editData.language,
      caption: createMultilingualText(editData.caption_en || '', editData.caption_zh || ''),
      show_line_numbers: editData.show_line_numbers,
    };
    onSave(updatedBlock);
  };

  const isSaveDisabled = !editData.code.trim();

  return (
    <div className="space-y-4">
      <EditorHeader
        title="编辑代码块"
        onSave={handleSave}
        onCancel={onCancel}
        saveDisabled={isSaveDisabled}
      />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium mb-2 block">编程语言</Label>
          <Select
            value={editData.language}
            onValueChange={(value) => setEditData({ ...editData, language: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((lang) => (
                <SelectItem key={lang.value} value={lang.value}>
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          <label className="flex items-center space-x-2 cursor-pointer">
            <Checkbox
              checked={editData.show_line_numbers}
              onCheckedChange={(checked) =>
                setEditData({ ...editData, show_line_numbers: checked as boolean })
              }
            />
            <span className="text-sm font-medium">显示行号</span>
          </label>
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium mb-2 block">代码内容</Label>
        <Textarea
          value={editData.code}
          onChange={(e) => setEditData({ ...editData, code: e.target.value })}
          placeholder="输入代码..."
          rows={12}
          className="font-mono text-sm"
        />
      </div>

      <BilingualTextEditor
        enValue={editData.caption_en || ''}
        zhValue={editData.caption_zh || ''}
        onEnChange={(value) => setEditData({ ...editData, caption_en: value })}
        onZhChange={(value) => setEditData({ ...editData, caption_zh: value })}
        enLabel="代码说明（英文，可选）"
        zhLabel="代码说明（中文，可选）"
        enPlaceholder="Enter code caption..."
        zhPlaceholder="输入代码说明..."
        rows={2}
      />
    </div>
  );
};

