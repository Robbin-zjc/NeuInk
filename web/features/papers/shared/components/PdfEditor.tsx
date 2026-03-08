'use client';

import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import PdfRenderer, { ContentBlock } from './PdfRenderer';
import { useEditMode } from '@/features/papers/shared/hooks/useEditMode';
import { useSelectionMode } from '@/features/papers/shared/hooks/useSelectionMode';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import pdfEditorApi, { ImageToUpload } from '@/features/papers/shared/services/pdfEditorApi';
import PdfEditorHeader, { EditorMode } from './PdfEditorHeader';

interface PdfEditorProps {
  pdfUrl: string;
  contentListUrl: string;
  paperId: string;
  paperType: 'user' | 'public';
  initialMode?: EditorMode;
  onComplete?: () => void;
  onBack?: () => void;
}


const PdfEditor: React.FC<PdfEditorProps> = ({
  pdfUrl,
  contentListUrl,
  paperId,
  paperType,
  initialMode = 'edit',
  onComplete,
  onBack,
}) => {
  const [contentList, setContentList] = useState<ContentBlock[]>([]);
  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(true);
  // 确保初始模式是有效的
  const getValidInitialMode = (): EditorMode => {
    const validModes: EditorMode[] = ['edit', 'select-section', 'select-reference'];
    if (validModes.includes(initialMode as EditorMode)) {
      return initialMode as EditorMode;
    }
    return 'edit';
  };
  
  const [currentMode, setCurrentMode] = useState<EditorMode>(getValidInitialMode());
  const [saving, setSaving] = useState(false);
  
  
  // 图片块相关状态
  const [showImageCaptionDialog, setShowImageCaptionDialog] = useState(false);
  const [imageCaption, setImageCaption] = useState('');
  const [imagesToUpload, setImagesToUpload] = useState<ImageToUpload[]>([]);
  const [originalContentList, setOriginalContentList] = useState<ContentBlock[]>([]);
  const [tempDrawingData, setTempDrawingData] = useState<{ box: { x0: number; y0: number; x1: number; y1: number }; page: number } | null>(null);

  // 加载 content_list.json
  useEffect(() => {
    fetch(contentListUrl)
      .then((res) => res.json())
      .then((data) => {
        setContentList(data);
        setOriginalContentList(data); // 保存原始内容用于比较
        toast.success(`加载成功：${data.length} 个块`);
      })
      .catch(() => toast.error('加载 Content List 失败'))
      .finally(() => setLoading(false));
  }, [contentListUrl]);

  // 编辑模式Hook
  const editMode = useEditMode({
    contentList,
    onContentListChange: setContentList,
    onAddImageBlock: (drawingBox, page) => {
      setTempDrawingData({ box: drawingBox, page });
      setShowImageCaptionDialog(true);
    },
  });

  // 选择模式Hook
  const selectionMode = useSelectionMode({
    contentList,
    onSelectionChange: (selectedSections, selectedReferences) => {
      // 可以在这里处理选择变化
    },
    currentStep: currentMode === 'select-section' ? 'section' :
                currentMode === 'select-reference' ? 'reference' : undefined,
  });

  // 根据当前模式选择对应的Hook
  const currentHook = currentMode === 'edit' ? editMode : selectionMode;

  // 处理添加图片块
  const handleAddImageBlock = async () => {
    if (!tempDrawingData) {
      toast.error('绘制数据丢失，请重新绘制');
      return;
    }

    const [x0, y0, x1, y1] = [tempDrawingData.box.x0, tempDrawingData.box.y0, tempDrawingData.box.x1, tempDrawingData.box.y1];

    // 这里需要实现截图逻辑，暂时简化处理
    const imagePath = `images/block_${Date.now()}.jpg`;

    const newBlock: ContentBlock = {
      type: 'image',
      page_idx: tempDrawingData.page,
      bbox: [x0, y0, x1, y1],
      img_path: imagePath,
      image_caption: imageCaption ? [imageCaption] : [],
      image_footnote: [],
    };

    setContentList([...contentList, newBlock]);
    setImagesToUpload([...imagesToUpload, { file: new File([], 'placeholder.jpg'), path: imagePath }]);

    // 重置状态
    setTempDrawingData(null);
    setImageCaption('');
    setShowImageCaptionDialog(false);

    toast.success('图片块已添加');
  };

  // 处理保存
  const handleSave = async () => {
    setSaving(true);
    try {
      // 使用优化的API服务
      const result = await pdfEditorApi.smartSave({
        paperId,
        paperType,
        contentList,
        imagesToUpload,
        skipIfUnchanged: true, // 启用智能跳过
      });

      // 如果是编辑模式，保存后切换到选择模式
      if (currentMode === 'edit') {
        setCurrentMode('select-section');
      }
      
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // 处理完成
  const handleComplete = async () => {
    if (!selectionMode.canProceed()) {
      toast.error('请完成当前步骤的选择');
      return;
    }

    setSaving(true);
    try {
      // 使用优化的API服务完成解析
      await pdfEditorApi.completeParse({
        paperId,
        paperType,
        contentList,
        sectionIndices: selectionMode.selectedSections,
        referenceIndices: selectionMode.selectedReferences,
      });
      
      toast.success('解析完成！');
      onComplete?.();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // 处理返回
  const handleBack = () => {
    if (currentMode === 'select-reference') {
      setCurrentMode('select-section');
    } else if (currentMode === 'select-section') {
      setCurrentMode('edit');
    } else {
      onBack?.();
    }
  };

  // 处理下一步
  const handleNext = () => {
    if (currentMode === 'edit') {
      handleSave();
    } else if (currentMode === 'select-section') {
      if (selectionMode.handleNext()) {
        setCurrentMode('select-reference');
      } else {
        toast.error('请至少选择一个 Section');
      }
    }
  };

  // 监听缩放事件
  useEffect(() => {
    const handleZoomOut = () => setScale((s) => Math.max(0.5, s - 0.2));
    const handleZoomIn = () => setScale((s) => Math.min(2, s + 0.2));
    const handleToggleDrawingMode = () => {
      if (currentMode === 'edit') {
        const editHook = editMode as any;
        if (editHook.toggleDrawingMode) {
          editHook.toggleDrawingMode();
        }
      }
    };
    const handleSaveAndNext = () => handleSave();

    window.addEventListener('zoomOut', handleZoomOut);
    window.addEventListener('zoomIn', handleZoomIn);
    window.addEventListener('toggleDrawingMode', handleToggleDrawingMode);
    window.addEventListener('saveAndNext', handleSaveAndNext);

    return () => {
      window.removeEventListener('zoomOut', handleZoomOut);
      window.removeEventListener('zoomIn', handleZoomIn);
      window.removeEventListener('toggleDrawingMode', handleToggleDrawingMode);
      window.removeEventListener('saveAndNext', handleSaveAndNext);
    };
  }, [currentMode, editMode]);

  if (loading) {
    return <div className="flex items-center justify-center h-full">加载中...</div>;
  }

  return (
    <div className="h-full min-h-0 flex flex-col">

      {/* 统一的Header组件 */}
      <PdfEditorHeader
        currentMode={currentMode}
        scale={scale}
        saving={saving}
        canProceed={selectionMode.canProceed()}
        onBack={handleBack}
        onNext={handleNext}
        onComplete={handleComplete}
        onZoomIn={() => {
          const event = new CustomEvent('zoomIn');
          window.dispatchEvent(event);
        }}
        onZoomOut={() => {
          const event = new CustomEvent('zoomOut');
          window.dispatchEvent(event);
        }}
        onToggleDrawingMode={() => {
          const event = new CustomEvent('toggleDrawingMode');
          window.dispatchEvent(event);
        }}
        onSaveAndNext={() => {
          const event = new CustomEvent('saveAndNext');
          window.dispatchEvent(event);
        }}
        paperType={paperType}
      />

      {/* PDF 渲染区域 */}
      <div className="flex-1 min-h-0 overflow-hidden">

        <PdfRenderer
          pdfUrl={pdfUrl}
          contentList={contentList}
          scale={scale}
          onScaleChange={setScale}
          interactionHook={currentHook!}
        />
      </div>

      {/* 图片说明对话框 */}
      <Dialog
        open={showImageCaptionDialog}
        onOpenChange={(open) => {
          if (!open) {
            setTempDrawingData(null);
            setImageCaption('');
          }
          setShowImageCaptionDialog(open);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>添加图片说明</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="image-caption">图片说明</Label>
              <Input
                id="image-caption"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="输入图片说明（如：图1 系统架构图）"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowImageCaptionDialog(false);
                  setTempDrawingData(null);
                  setImageCaption('');
                }}
              >
                取消
              </Button>
              <Button
                type="button"
                onClick={handleAddImageBlock}
                disabled={imageCaption === ''}
              >
                添加
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PdfEditor;