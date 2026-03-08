/**
 * 图片块编辑器 - 支持双语富文本标题和描述
 */

"use client";

import React, { useState, useRef, useMemo } from 'react';
import { EditorHeader } from './EditorHeader';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Upload, X } from 'lucide-react';
import { FigureBlock } from '@/features/papers/shared/domain';
import { MultilingualInlineContent } from '@/features/papers/paper-detail/domain/inline-types';
import { InlineEditor } from '../../inline/InlineEditor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface FigureEditorProps {
  block: FigureBlock;
  onSave: (data: Partial<FigureBlock>) => void;
  onCancel: () => void;
}

const normalizeContent = (content: any): MultilingualInlineContent => {
  if (!content) return { en: [], zh: [] };
  if (content.en || content.zh) return { en: content.en || [], zh: content.zh || [] };
  if (Array.isArray(content)) return { en: content, zh: [] };
  if (typeof content === 'string') return { en: [{ type: 'text', content }], zh: [] };
  return { en: [], zh: [] };
};

export const FigureEditor: React.FC<FigureEditorProps> = ({
  block,
  onSave,
  onCancel,
}) => {
  const [src, setSrc] = useState<string>(block.src || '');
  const [file, setFile] = useState<File | null>(null); // 跟踪原始文件对象
  const [alt, setAlt] = useState<string>(block.alt || '');
  const [width, setWidth] = useState<string>(block.width || '960');
  const [height, setHeight] = useState<string>(block.height || '540');
  const [caption, setCaption] = useState<MultilingualInlineContent>(normalizeContent(block.caption));
  const [description, setDescription] = useState<MultilingualInlineContent>(normalizeContent(block.description));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isSaveDisabled = useMemo(() => {
    const captionEmpty = (!caption.en || caption.en.length === 0) && (!caption.zh || caption.zh.length === 0);
    return !src.trim() && captionEmpty;
  }, [src, caption]);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile); // 保存原始文件对象
    const reader = new FileReader();
    reader.onload = (e) => setSrc(e.target?.result as string);
    reader.readAsDataURL(selectedFile);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const file = e.clipboardData?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileSelect(file);
    }
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleSave = () => {
    if (isSaveDisabled) return;
    onSave({
      src,
      alt,
      width,
      height,
      caption: caption as any,
      description: description as any,
      number: block.number,
      file: file as any, // 传递文件对象给父组件
    });
  };

  // 计算预览图片的实际尺寸
  const previewWidth = width ? parseInt(width, 10) : 960;
  const previewHeight = height ? parseInt(height, 10) : 540;

  return (
    <div className="space-y-6">
      <EditorHeader title="编辑图片" onSave={handleSave} onCancel={onCancel} saveDisabled={isSaveDisabled} />

      {/* 上传和预览 */}
      <div onPaste={handlePaste}>
        <Label className="text-sm font-medium">图片文件</Label>
        {!src ? (
          <div className="mt-2 border-2 border-dashed border-muted-foreground/30 rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors">
            <p className="text-sm text-muted-foreground mb-3">粘贴图片或点击选择文件</p>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleLocalFileChange} className="hidden" />
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4 mr-2" />选择本地文件
            </Button>
          </div>
        ) : (
          <div className="mt-2 space-y-3">
            <div className="relative w-full overflow-hidden rounded border bg-muted/20 flex items-center justify-center min-h-40">
              <div style={{ width: `${Math.min(previewWidth, 100)}%`, maxWidth: `${previewWidth}px` }}>
                <img src={src} alt={alt || '预览'} className="w-full h-auto object-contain" />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => {
                setSrc('');
                setFile(null); // 同时清除文件对象
              }} className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="text-xs text-muted-foreground text-center">
              预览尺寸：{previewWidth}px × {previewHeight}px
            </div>
          </div>
        )}
      </div>

      {/* 标题和描述 */}
      <Tabs defaultValue="caption" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="caption">图片标题</TabsTrigger>
          <TabsTrigger value="description">图片描述</TabsTrigger>
        </TabsList>
        <TabsContent value="caption">
          <Tabs defaultValue="en" className="w-full border rounded-md p-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="en">英文</TabsTrigger>
              <TabsTrigger value="zh">中文</TabsTrigger>
            </TabsList>
            <TabsContent value="en" className="mt-2">
              <InlineEditor value={caption.en || []} onChange={(val) => setCaption(p => ({ ...p, en: val }))} placeholder="输入英文标题..." minHeight={60} />
            </TabsContent>
            <TabsContent value="zh" className="mt-2">
              <InlineEditor value={caption.zh || []} onChange={(val) => setCaption(p => ({ ...p, zh: val }))} placeholder="输入中文标题..." minHeight={60} />
            </TabsContent>
          </Tabs>
        </TabsContent>
        <TabsContent value="description">
          <Tabs defaultValue="en" className="w-full border rounded-md p-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="en">英文</TabsTrigger>
              <TabsTrigger value="zh">中文</TabsTrigger>
            </TabsList>
            <TabsContent value="en" className="mt-2">
              <InlineEditor value={description.en || []} onChange={(val) => setDescription(p => ({ ...p, en: val }))} placeholder="输入英文描述..." minHeight={100} />
            </TabsContent>
            <TabsContent value="zh" className="mt-2">
              <InlineEditor value={description.zh || []} onChange={(val) => setDescription(p => ({ ...p, zh: val }))} placeholder="输入中文描述..." minHeight={100} />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>

      {/* 其他属性 */}
      <div className="space-y-4">
        <div>
          <Label className="text-sm font-medium mb-2 block">替代文本 (Alt Text)</Label>
          <Input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="图片无法显示时的替代文本" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm font-medium mb-2 block">宽度 (px)</Label>
            <Input
              type="number"
              value={width}
              onChange={(e) => {
                const newValue = e.target.value;
                setWidth(newValue);
              }}
              min="100"
              placeholder="960"
            />
          </div>
          <div>
            <Label className="text-sm font-medium mb-2 block">高度 (px)</Label>
            <Input
              type="number"
              value={height}
              onChange={(e) => {
                const newValue = e.target.value;
                setHeight(newValue);
              }}
              min="100"
              placeholder="540"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

