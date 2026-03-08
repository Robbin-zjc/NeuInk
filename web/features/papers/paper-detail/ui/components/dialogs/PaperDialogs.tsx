'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogBody // ✅ 中间内容滚动
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

/**
 * ✅ 只改 PaperDialogs：拟物化（skeuo）+ 三段式布局（Header/Body/Footer）
 * ✅ 本次修改：
 * 1) 底部按钮区域留白过大 → 缩小 Footer padding
 * 2) 主按钮不要蓝色 → 改成“木质”拟物化按钮
 * 3) 按钮更拟物化：木纹 + 高光 + 内阴影 + 轻微按压
 */
const SKEUO_CONTENT = [
  'relative',
  'rounded-[24px]',
  'border border-black/20 dark:border-white/10',
  'shadow-[0_26px_80px_-28px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(0,0,0,0.35)]',
  // “奶油纸/皮革”底色
  'bg-[radial-gradient(140%_120%_at_20%_0%,rgba(255,255,255,0.98),rgba(245,241,232,0.94),rgba(232,226,215,0.90))]',
  'dark:bg-[radial-gradient(140%_120%_at_20%_0%,rgba(38,38,44,0.98),rgba(18,18,22,0.96),rgba(10,10,12,0.95))]',
  // 顶部高光
  'before:pointer-events-none before:absolute before:inset-0 before:rounded-[24px]',
  'before:bg-[radial-gradient(120%_60%_at_30%_0%,rgba(255,255,255,0.55),transparent_60%)]',
  'dark:before:bg-[radial-gradient(120%_60%_at_30%_0%,rgba(255,255,255,0.12),transparent_60%)]'
].join(' ');

const SKEUO_HEADER = [
  'px-10 pt-10 pb-6',
  'border-b border-black/10 dark:border-white/10',
  'shadow-[inset_0_-1px_0_rgba(255,255,255,0.35)] dark:shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]'
].join(' ');

/** ✅ Footer 留白缩小：原来 py-8 → py-4；并让按钮贴合一点 */
const SKEUO_FOOTER = [
  'px-10 py-4',
  'border-t border-black/10 dark:border-white/10',
  'bg-[linear-gradient(180deg,rgba(255,255,255,0.35),rgba(255,255,255,0.12))]',
  'dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]'
].join(' ');

const SKEUO_BODY_WRAP = 'px-10 py-8';

/** ✅ 按钮拟物化（木质） */
const SKEUO_BTN_BASE =
  'rounded-xl border active:translate-y-[1px] transition-[transform,filter] shadow-[0_14px_26px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.6)]';

/** 次按钮（偏纸/浅皮革） */
const SKEUO_BTN_OUTLINE = [
  SKEUO_BTN_BASE,
  'border-black/15 dark:border-white/10',
  'bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(235,230,220,0.86))]',
  'dark:bg-[linear-gradient(180deg,rgba(60,60,70,0.9),rgba(25,25,30,0.9))]'
].join(' ');

/** 主按钮（木质，不要蓝色） */
const SKEUO_BTN_WOOD = [
  SKEUO_BTN_BASE,
  'text-[rgba(40,24,10,0.92)] dark:text-[rgba(255,240,220,0.92)]',
  'border-[rgba(60,34,12,0.35)] dark:border-white/10',
  // 木质渐变 + 木纹感（叠加两层）
  'bg-[linear-gradient(180deg,rgba(190,132,78,0.98),rgba(140,88,46,0.98))]',
  'dark:bg-[linear-gradient(180deg,rgba(155,103,60,0.95),rgba(105,66,35,0.95))]',
  // 木纹/高光层
  'relative overflow-hidden',
  'before:pointer-events-none before:absolute before:inset-0',
  'before:bg-[radial-gradient(120%_80%_at_30%_0%,rgba(255,255,255,0.28),transparent_55%),repeating-linear-gradient(135deg,rgba(255,255,255,0.10)_0px,rgba(255,255,255,0.10)_2px,rgba(0,0,0,0.06)_6px,rgba(0,0,0,0.06)_10px)]',
  'dark:before:bg-[radial-gradient(120%_80%_at_30%_0%,rgba(255,255,255,0.16),transparent_55%),repeating-linear-gradient(135deg,rgba(255,255,255,0.06)_0px,rgba(255,255,255,0.06)_2px,rgba(0,0,0,0.18)_6px,rgba(0,0,0,0.18)_10px)]',
  // 更厚重的拟物化阴影
  'shadow-[0_18px_34px_-22px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-10px_18px_rgba(0,0,0,0.22)]',
  'hover:brightness-[1.03] active:brightness-[0.98]'
].join(' ');

interface PaperDialogsProps {
  canEditContent: boolean;
  editingReferenceId: string | null;
  referenceDraft: any;
  referenceEditorMode: 'create' | 'edit';
  handleReferenceDraftChange: (reference: any) => void;
  handleReferenceEditorSubmit: () => void;
  handleReferenceEditorCancel: () => void;
  isMetadataEditorOpen: boolean;
  setIsMetadataEditorOpen: (open: boolean) => void;
  metadataEditorInitial: any;
  setMetadataEditorInitial: (initial: any) => void;
  metadataEditorError: string | null;
  setMetadataEditorError: (error: string | null) => void;
  isMetadataSubmitting: boolean;
  setIsMetadataSubmitting: (submitting: boolean) => void;
  handleMetadataOverlaySubmit: (next: any, abstract?: any, keywords?: any) => Promise<void>;
  handleMetadataOverlayCancel: () => void;
  isAbstractKeywordsEditorOpen: boolean;
  setIsAbstractKeywordsEditorOpen: (open: boolean) => void;
  abstractKeywordsEditorInitial: any;
  setAbstractKeywordsEditorInitial: (initial: any) => void;
  abstractKeywordsEditorError: string | null;
  setAbstractKeywordsEditorError: (error: string | null) => void;
  isAbstractKeywordsSubmitting: boolean;
  setIsAbstractKeywordsSubmitting: (submitting: boolean) => void;
  handleAbstractKeywordsOverlaySubmit: (
    setIsAbstractKeywordsEditorOpen: (open: boolean) => void,
    setAbstractKeywordsEditorInitial: (initial: any) => void,
    setAbstractKeywordsEditorError: (error: string | null) => void,
    setIsAbstractKeywordsSubmitting: (submitting: boolean) => void,
    abstract?: any,
    keywords?: any
  ) => Promise<void>;
  handleAbstractKeywordsOverlayCancel: () => void;
  isOtherInfoEditorOpen: boolean;
  setIsOtherInfoEditorOpen: (open: boolean) => void;
  otherInfoEditorInitial: any;
  setOtherInfoEditorInitial: (initial: any) => void;
  otherInfoEditorError: string | null;
  setOtherInfoEditorError: (error: string | null) => void;
  isOtherInfoSubmitting: boolean;
  setIsOtherInfoSubmitting: (submitting: boolean) => void;
  handleOtherInfoOverlaySubmit: (next: any) => Promise<void>;
  handleOtherInfoOverlayCancel: () => void;
  isParseReferencesOpen: boolean;
  paperId: string;
  resolvedUserPaperId: string | null;
  isPersonalOwner: boolean;
  handleReferencesAdded: (references: any[]) => void;
  closeParseDialog: () => void;
}

// 其他信息编辑对话框
const OtherInfoEditorDialog = ({
  open,
  onOpenChange,
  metadata,
  onSubmit,
  isSubmitting,
  externalError
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  metadata: any;
  onSubmit: (next: any) => Promise<void>;
  isSubmitting: boolean;
  externalError: string | null;
}) => {
  const [editMetadata, setEditMetadata] = React.useState<any>(metadata || {});

  React.useEffect(() => {
    if (open && metadata) {
      setEditMetadata(metadata);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = async () => {
    try {
      await onSubmit(editMetadata);
      onOpenChange(false);
    } catch (error) {}
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-w-4xl ${SKEUO_CONTENT}`}>
        <DialogHeader className={SKEUO_HEADER}>
          <DialogTitle>编辑其他信息</DialogTitle>
          <DialogDescription>编辑论文的学术指标和标识信息。</DialogDescription>
        </DialogHeader>

        <DialogBody className={SKEUO_BODY_WRAP}>
          {externalError && (
            <div className="mb-6 p-4 border rounded-2xl border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
              <p className="text-sm text-red-600 dark:text-red-400">{externalError}</p>
            </div>
          )}

          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="sci_quartile">SCI分区</Label>
                <Input
                  id="sci_quartile"
                  value={editMetadata.sci_quartile || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, sci_quartile: e.target.value })}
                  placeholder="如：Q1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cas_quartile">CAS分区</Label>
                <Input
                  id="cas_quartile"
                  value={editMetadata.cas_quartile || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, cas_quartile: e.target.value })}
                  placeholder="如：1区"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="ccf_rank">CCF等级</Label>
                <Input
                  id="ccf_rank"
                  value={editMetadata.ccf_rank || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, ccf_rank: e.target.value })}
                  placeholder="如：A"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="impact_factor">影响因子</Label>
                <Input
                  id="impact_factor"
                  type="number"
                  step="0.1"
                  value={editMetadata.impact_factor?.toString() || ''}
                  onChange={(e) =>
                    setEditMetadata({
                      ...editMetadata,
                      impact_factor: e.target.value ? parseFloat(e.target.value) : undefined
                    })
                  }
                  placeholder="如：25.8"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="arxiv_id">arXiv ID</Label>
                <Input
                  id="arxiv_id"
                  value={editMetadata.arxiv_id || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, arxiv_id: e.target.value })}
                  placeholder="如：2306.12345"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="issn_isbn">ISSN/ISBN</Label>
                <Input
                  id="issn_isbn"
                  value={editMetadata.issn_isbn || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, issn_isbn: e.target.value })}
                  placeholder="如：2522-5839"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="categories">分类标签</Label>
              <Input
                id="categories"
                value={editMetadata.categories ? editMetadata.categories.join(', ') : ''}
                onChange={(e) => {
                  const categories = e.target.value
                    .split(',')
                    .map((cat) => cat.trim())
                    .filter((cat) => cat);
                  setEditMetadata({ ...editMetadata, categories });
                }}
                placeholder="请输入分类标签，多个标签用逗号分隔"
              />
            </div>
          </div>
        </DialogBody>

        <DialogFooter className={SKEUO_FOOTER}>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={SKEUO_BTN_OUTLINE}
          >
            取消
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting} className={SKEUO_BTN_WOOD}>
            {isSubmitting ? '保存中...' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// 临时的占位对话框组件：✅ 改成三段式（中间滚 + 底部固定）
const ReferenceEditorDialog = ({
  open,
  onOpenChange,
  mode,
  reference,
  onChange,
  onSave
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  reference: any;
  onChange: (reference: any) => void;
  onSave: () => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={`max-w-[98vw] w-[1200px] ${SKEUO_CONTENT}`}>
      <DialogHeader className={SKEUO_HEADER}>
        <DialogTitle>{mode === 'create' ? '添加参考文献' : '编辑参考文献'}</DialogTitle>
      </DialogHeader>

      <DialogBody className={`${SKEUO_BODY_WRAP} py-10`}>
        <div className="text-center text-gray-600 dark:text-gray-300">参考文献编辑器 - 占位组件</div>
      </DialogBody>

      <DialogFooter className={SKEUO_FOOTER}>
        <Button variant="outline" onClick={() => onOpenChange(false)} className={SKEUO_BTN_OUTLINE}>
          取消
        </Button>
        <Button onClick={onSave} className={SKEUO_BTN_WOOD}>
          保存
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const MetadataEditorDialog = ({
  open,
  onOpenChange,
  metadata,
  abstract,
  keywords,
  onSubmit,
  isSubmitting,
  externalError
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  metadata: any;
  abstract?: any;
  keywords?: any;
  onSubmit: (next: any, abstract?: any, keywords?: any) => Promise<void>;
  isSubmitting: boolean;
  externalError: string | null;
}) => {
  const [editMetadata, setEditMetadata] = React.useState<any>(metadata || {});

  React.useEffect(() => {
    if (open && metadata) {
      setEditMetadata(metadata);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = async () => {
    try {
      await onSubmit(editMetadata, abstract, keywords);
      onOpenChange(false);
    } catch (error) {}
  };

  const formatAuthors = (authors: any[]) => {
    return authors.map((author) => (typeof author === 'string' ? author : author.name)).join(', ');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-w-4xl ${SKEUO_CONTENT}`}>
        <DialogHeader className={SKEUO_HEADER}>
          <DialogTitle>编辑元数据</DialogTitle>
          <DialogDescription>编辑论文的基本信息，包括标题、作者、发表信息等。</DialogDescription>
        </DialogHeader>

        <DialogBody className={SKEUO_BODY_WRAP}>
          {externalError && (
            <div className="mb-6 p-4 border rounded-2xl border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
              <p className="text-sm text-red-600 dark:text-red-400">{externalError}</p>
            </div>
          )}

          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="title">标题</Label>
                <Input
                  id="title"
                  value={editMetadata.title || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, title: e.target.value })}
                  placeholder="请输入论文标题"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="title_zh">中文标题</Label>
                <Input
                  id="title_zh"
                  value={editMetadata.title_zh || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, title_zh: e.target.value })}
                  placeholder="请输入中文标题"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="authors">作者</Label>
              <Textarea
                id="authors"
                value={formatAuthors(editMetadata.authors || [])}
                onChange={(e) => {
                  const authors = e.target.value.split(',').map((name) => ({ name: name.trim() }));
                  setEditMetadata({ ...editMetadata, authors });
                }}
                placeholder="请输入作者，多个作者用逗号分隔"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="publication">发表期刊</Label>
                <Input
                  id="publication"
                  value={editMetadata.publication || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, publication: e.target.value })}
                  placeholder="请输入发表期刊"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="year">发表年份</Label>
                <Input
                  id="year"
                  type="number"
                  value={editMetadata.year?.toString() || ''}
                  onChange={(e) =>
                    setEditMetadata({
                      ...editMetadata,
                      year: e.target.value ? parseInt(e.target.value) : undefined
                    })
                  }
                  placeholder="请输入发表年份"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="doi">DOI</Label>
                <Input
                  id="doi"
                  value={editMetadata.doi || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, doi: e.target.value })}
                  placeholder="请输入DOI"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="article_type">文章类型</Label>
                <Input
                  id="article_type"
                  value={editMetadata.article_type || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, article_type: e.target.value })}
                  placeholder="请输入文章类型"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="sci_quartile">SCI分区</Label>
                <Input
                  id="sci_quartile"
                  value={editMetadata.sci_quartile || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, sci_quartile: e.target.value })}
                  placeholder="如：Q1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cas_quartile">CAS分区</Label>
                <Input
                  id="cas_quartile"
                  value={editMetadata.cas_quartile || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, cas_quartile: e.target.value })}
                  placeholder="如：1区"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="ccf_rank">CCF等级</Label>
                <Input
                  id="ccf_rank"
                  value={editMetadata.ccf_rank || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, ccf_rank: e.target.value })}
                  placeholder="如：A"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="impact_factor">影响因子</Label>
                <Input
                  id="impact_factor"
                  type="number"
                  step="0.1"
                  value={editMetadata.impact_factor?.toString() || ''}
                  onChange={(e) =>
                    setEditMetadata({
                      ...editMetadata,
                      impact_factor: e.target.value ? parseFloat(e.target.value) : undefined
                    })
                  }
                  placeholder="如：25.8"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="arxiv_id">arXiv ID</Label>
                <Input
                  id="arxiv_id"
                  value={editMetadata.arxiv_id || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, arxiv_id: e.target.value })}
                  placeholder="如：2306.12345"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="issn_isbn">ISSN/ISBN</Label>
                <Input
                  id="issn_isbn"
                  value={editMetadata.issn_isbn || ''}
                  onChange={(e) => setEditMetadata({ ...editMetadata, issn_isbn: e.target.value })}
                  placeholder="如：2522-5839"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="categories">分类标签</Label>
              <Input
                id="categories"
                value={editMetadata.categories ? editMetadata.categories.join(', ') : ''}
                onChange={(e) => {
                  const categories = e.target.value
                    .split(',')
                    .map((cat) => cat.trim())
                    .filter((cat) => cat);
                  setEditMetadata({ ...editMetadata, categories });
                }}
                placeholder="请输入分类标签，多个标签用逗号分隔"
              />
            </div>
          </div>
        </DialogBody>

        <DialogFooter className={SKEUO_FOOTER}>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={SKEUO_BTN_OUTLINE}
          >
            取消
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting} className={SKEUO_BTN_WOOD}>
            {isSubmitting ? '保存中...' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const AbstractAndKeywordsEditorDialog = ({
  open,
  onOpenChange,
  abstract,
  keywords,
  onSubmit,
  isSubmitting,
  externalError
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  abstract?: any;
  keywords?: any;
  onSubmit: (abstract?: any, keywords?: any) => Promise<void>;
  isSubmitting: boolean;
  externalError: string | null;
}) => {
  const [editAbstract, setEditAbstract] = React.useState<any>(abstract || {});
  const [editKeywords, setEditKeywords] = React.useState<string[]>(keywords || []);

  React.useEffect(() => {
    if (open) {
      if (abstract) setEditAbstract(abstract);
      if (keywords) setEditKeywords(keywords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = async () => {
    try {
      await onSubmit(editAbstract, editKeywords);
      onOpenChange(false);
    } catch (error) {}
  };

  const handleAddTag = () => {
    if (editKeywords.length < 10) {
      setEditKeywords([...editKeywords, '']);
    }
  };

  const handleRemoveTag = (index: number) => {
    const newTags = editKeywords.filter((_, i) => i !== index);
    setEditKeywords(newTags);
  };

  const handleTagChange = (index: number, value: string) => {
    const newTags = [...editKeywords];
    newTags[index] = value;
    setEditKeywords(newTags);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-w-3xl ${SKEUO_CONTENT}`}>
        <DialogHeader className={SKEUO_HEADER}>
          <DialogTitle>编辑摘要和关键词</DialogTitle>
          <DialogDescription>编辑论文的摘要内容和关键词标签。</DialogDescription>
        </DialogHeader>

        <DialogBody className={SKEUO_BODY_WRAP}>
          {externalError && (
            <div className="mb-6 p-4 border rounded-2xl border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
              <p className="text-sm text-red-600 dark:text-red-400">{externalError}</p>
            </div>
          )}

          <div className="space-y-8">
            <div className="space-y-2">
              <Label htmlFor="abstract_en">英文摘要</Label>
              <Textarea
                id="abstract_en"
                value={editAbstract.en || ''}
                onChange={(e) => setEditAbstract({ ...editAbstract, en: e.target.value })}
                placeholder="请输入英文摘要..."
                rows={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="abstract_zh">中文摘要</Label>
              <Textarea
                id="abstract_zh"
                value={editAbstract.zh || ''}
                onChange={(e) => setEditAbstract({ ...editAbstract, zh: e.target.value })}
                placeholder="请输入中文摘要..."
                rows={6}
              />
            </div>

            <div className="space-y-2">
              <Label>关键词</Label>
              <div className="flex flex-wrap gap-3 mb-3">
                {editKeywords.map((keyword, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={keyword}
                      onChange={(e) => handleTagChange(index, e.target.value)}
                      placeholder="输入关键词"
                      className="w-36"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveTag(index)}
                      className={`h-9 w-9 p-0 text-red-500 hover:text-red-700 ${SKEUO_BTN_OUTLINE}`}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleAddTag}
                disabled={editKeywords.length >= 10}
                className={SKEUO_BTN_OUTLINE}
              >
                + 添加关键词
              </Button>
            </div>
          </div>
        </DialogBody>

        <DialogFooter className={SKEUO_FOOTER}>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={SKEUO_BTN_OUTLINE}
          >
            取消
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? '保存中...' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ParseReferencesDialog = ({
  open,
  onOpenChange,
  paperId,
  userPaperId,
  isPersonalOwner,
  onReferencesAdded
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paperId: string;
  userPaperId: string | null;
  isPersonalOwner: boolean;
  onReferencesAdded: (references: any[]) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={`max-w-[98vw] w-[1400px] ${SKEUO_CONTENT}`}>
      <DialogHeader className={SKEUO_HEADER}>
        <DialogTitle>解析参考文献</DialogTitle>
      </DialogHeader>

      <DialogBody className={`${SKEUO_BODY_WRAP} py-10`}>
        <div className="text-center text-gray-600 dark:text-gray-300">参考文献解析器 - 占位组件</div>

        <div
          className="mt-8 p-6 rounded-2xl border border-black/10 dark:border-white/10
            bg-[linear-gradient(180deg,rgba(255,255,255,0.70),rgba(255,255,255,0.35))]
            dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))]
            shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">论文ID: {paperId}</p>
          {userPaperId && (
            <p className="text-sm text-gray-700 dark:text-gray-300">用户论文ID: {userPaperId}</p>
          )}
          <p className="text-sm text-gray-700 dark:text-gray-300">
            权限: {isPersonalOwner ? '个人所有者' : '只读'}
          </p>
        </div>
      </DialogBody>

      <DialogFooter className={SKEUO_FOOTER}>
        <Button variant="outline" onClick={() => onOpenChange(false)} className={SKEUO_BTN_OUTLINE}>
          取消
        </Button>
        <Button onClick={() => onReferencesAdded([])} className={SKEUO_BTN_WOOD}>
          开始解析
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export function PaperDialogs({
  canEditContent,
  editingReferenceId,
  referenceDraft,
  referenceEditorMode,
  handleReferenceDraftChange,
  handleReferenceEditorSubmit,
  handleReferenceEditorCancel,
  isMetadataEditorOpen,
  setIsMetadataEditorOpen,
  metadataEditorInitial,
  metadataEditorError,
  isMetadataSubmitting,
  handleMetadataOverlaySubmit,
  isAbstractKeywordsEditorOpen,
  setIsAbstractKeywordsEditorOpen,
  abstractKeywordsEditorInitial,
  setAbstractKeywordsEditorInitial,
  abstractKeywordsEditorError,
  setAbstractKeywordsEditorError,
  isAbstractKeywordsSubmitting,
  setIsAbstractKeywordsSubmitting,
  handleAbstractKeywordsOverlaySubmit,
  isOtherInfoEditorOpen,
  setIsOtherInfoEditorOpen,
  otherInfoEditorInitial,
  otherInfoEditorError,
  isOtherInfoSubmitting,
  handleOtherInfoOverlaySubmit,
  isParseReferencesOpen,
  paperId,
  resolvedUserPaperId,
  isPersonalOwner,
  handleReferencesAdded,
  closeParseDialog
}: PaperDialogsProps) {
  return (
    <>
      {/* 参考文献编辑对话框 */}
      {canEditContent && editingReferenceId && referenceDraft && (
        <ReferenceEditorDialog
          open={Boolean(editingReferenceId && referenceDraft)}
          onOpenChange={(open) => {
            if (!open) handleReferenceEditorCancel();
          }}
          mode={referenceEditorMode}
          reference={referenceDraft}
          onChange={handleReferenceDraftChange}
          onSave={handleReferenceEditorSubmit}
        />
      )}

      {/* 元数据编辑对话框 */}
      {canEditContent && (
        <MetadataEditorDialog
          open={isMetadataEditorOpen}
          onOpenChange={setIsMetadataEditorOpen}
          metadata={metadataEditorInitial}
          abstract={metadataEditorInitial?.abstract}
          keywords={metadataEditorInitial?.keywords}
          onSubmit={handleMetadataOverlaySubmit}
          isSubmitting={isMetadataSubmitting}
          externalError={metadataEditorError}
        />
      )}

      {/* 摘要和关键词编辑对话框 */}
      {canEditContent && (
        <AbstractAndKeywordsEditorDialog
          open={isAbstractKeywordsEditorOpen}
          onOpenChange={setIsAbstractKeywordsEditorOpen}
          abstract={abstractKeywordsEditorInitial?.abstract}
          keywords={abstractKeywordsEditorInitial?.keywords}
          onSubmit={async (abstract?: any, keywords?: any) => {
            await handleAbstractKeywordsOverlaySubmit(
              setIsAbstractKeywordsEditorOpen,
              setAbstractKeywordsEditorInitial,
              setAbstractKeywordsEditorError,
              setIsAbstractKeywordsSubmitting,
              abstract,
              keywords
            );
          }}
          isSubmitting={isAbstractKeywordsSubmitting}
          externalError={abstractKeywordsEditorError}
        />
      )}

      {/* 其他信息编辑对话框 */}
      {canEditContent && (
        <OtherInfoEditorDialog
          open={isOtherInfoEditorOpen}
          onOpenChange={setIsOtherInfoEditorOpen}
          metadata={otherInfoEditorInitial}
          onSubmit={handleOtherInfoOverlaySubmit}
          isSubmitting={isOtherInfoSubmitting}
          externalError={otherInfoEditorError}
        />
      )}

      {/* 参考文献解析对话框 */}
      {canEditContent && (
        <ParseReferencesDialog
          open={isParseReferencesOpen}
          onOpenChange={(open) => {
            if (!open) closeParseDialog();
          }}
          paperId={paperId}
          userPaperId={resolvedUserPaperId}
          isPersonalOwner={isPersonalOwner}
          onReferencesAdded={handleReferencesAdded}
        />
      )}
    </>
  );
}

export default PaperDialogs;
