/**
 * 笔记面板组件（更拟物：真实便签纸 + 纸纹理/撕边/折角/胶带 + hover 物理交互）
 *
 * 特性：
 * - 便签纸材质：微黄/淡绿、纸张纹理、顶部压痕、折角
 * - 撕边（右下角轻微缺口感）
 * - 胶带（随 hover 轻微“被带动”）
 * - hover：抬起、阴影加深（✅ 不再倾斜）
 * - active：按压回弹
 * - 长内容：默认折叠预览，支持展开/收起
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  ChevronDown,
  ChevronRight,
  StickyNote,
  FileText,
  Sparkles
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import {
  useGlobalNotes,
  useBlockNote,
  useCreateGlobalNote,
  useCreateBlockNote,
  useUpdateNote,
  useDeleteNote,
  useGeneratePaperSummary,
  type Note,
  type SummaryType
} from '../application/hooks';
import { InlineNode } from '@/features/papers/paper-detail/domain/inline-types';
import { InlineEditor } from '@/features/papers/paper-detail/ui/components/content/inline/InlineEditor';
import { InlineRenderer } from '@/features/papers/paper-detail/ui/components/content/inline/InlineRenderer';
import { PaperAttachments } from '@/features/papers/shared/domain';

interface NotesPanelProps {
  paperId: string;
  isOpen: boolean;
  selectedBlockId?: string | null;
  onClose: () => void;
  attachments?: PaperAttachments;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  paperId,
  isOpen,
  selectedBlockId,
  onClose,
  attachments
}) => {
  const [isGlobalNotesCollapsed, setIsGlobalNotesCollapsed] = useState(!!selectedBlockId);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState<InlineNode[]>([]);
  const [editTitle, setEditTitle] = useState('');
  const [isAddingGlobalNote, setIsAddingGlobalNote] = useState(false);
  const [isAddingBlockNote, setIsAddingBlockNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState<InlineNode[]>([]);
  const [newNoteTitle, setNewNoteTitle] = useState('');

  // ✅ 长内容：展开/收起
  const [expandedNoteIds, setExpandedNoteIds] = useState<Set<string>>(() => new Set());

  // 获取笔记数据
  const { data: globalNotes = [] } = useGlobalNotes(paperId);
  const { data: blockNote } = useBlockNote(paperId, selectedBlockId || '');

  // 笔记操作 hooks
  const createGlobalNote = useCreateGlobalNote();
  const createBlockNote = useCreateBlockNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const generateSummary = useGeneratePaperSummary();

  // 检查是否有markdown附件
  const hasMarkdown = !!attachments?.markdown;

  // 当选中的块改变时，折叠全局笔记
  useEffect(() => {
    if (selectedBlockId) setIsGlobalNotesCollapsed(true);
  }, [selectedBlockId]);

  // 检查 InlineNode 数组是否为空
  const isContentEmpty = (content: InlineNode[]): boolean => {
    if (!content || content.length === 0) return true;
    return content.every(node => {
      if (node.type === 'text') {
        return !(node as any).content?.trim();
      }
      return false;
    });
  };

  // --- ✅ 长内容判定：InlineNode -> plain text（启发式，稳定不依赖 DOM） ---
  const inlineNodesToPlainText = (nodes: InlineNode[] | undefined | null): string => {
    if (!nodes || nodes.length === 0) return '';
    const walk = (n: any): string => {
      if (!n) return '';
      if (Array.isArray(n)) return n.map(walk).join('');
      if (typeof n === 'string') return n;
      if (n.type === 'text') return (n.content ?? '') + '';
      // 常见结构：children / content / value
      if (Array.isArray(n.children)) return n.children.map(walk).join('');
      if (Array.isArray(n.content)) return n.content.map(walk).join('');
      if (typeof n.content === 'string') return n.content;
      if (typeof n.value === 'string') return n.value;
      return '';
    };

    const text = walk(nodes)
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return text;
  };

  // ✅ 预览折叠配置（你可以按喜好调整）
  const PREVIEW_MAX_LINES = 8;            // 折叠时最多显示 8 行
  const LONG_TEXT_CHAR_THRESHOLD = 260;   // 文本超过 260 字符判定为“长”

  const isLongNote = (note: Note) => {
    const plain = inlineNodesToPlainText(note.content as any as InlineNode[]);
    if (!plain) return false;
    const lines = plain.split('\n').filter(Boolean);
    return plain.length >= LONG_TEXT_CHAR_THRESHOLD || lines.length > PREVIEW_MAX_LINES;
  };

  const isExpanded = (noteId: string) => expandedNoteIds.has(noteId);

  const toggleExpanded = (noteId: string) => {
    setExpandedNoteIds(prev => {
      const next = new Set(prev);
      if (next.has(noteId)) next.delete(noteId);
      else next.add(noteId);
      return next;
    });
  };

  // --- 拟物化样式工具 ---
  const hashToNumber = (str: string) => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  };

  const getRotationClass = (id: string) => {
    // 轻微不规整：- / 0 / +
    const r = hashToNumber(id) % 4;
    if (r === 0) return '-rotate-[0.8deg]';
    if (r === 1) return 'rotate-[0.4deg]';
    if (r === 2) return '-rotate-[0.2deg]';
    return 'rotate-[0.15deg]';
  };

  const getPaperVariant = (note: Note) => {
    // 全局便签：米黄；块级便签：淡绿
    if (note.block_id) {
      return {
        bg: 'bg-[#f3fff0]',
        border: 'border-[#cfe7c8]',
        topEdge: 'before:via-[#dbf3d2]',
        fold: 'after:bg-[#e7f7df]',
        ink: 'text-[#2f3a2c]',
        titleInk: 'text-[#3c4a39]',
        metaInk: 'text-[#6a7a66]',
        tape: 'bg-[#e9f2de] border-[#d2e2c6]',
        headerBg: 'bg-gradient-to-b from-[#f7fff3] to-[#eaf8e3]',
        headerBorder: 'border-[#cfe7c8]',
        headerText: 'text-[#3c4a39]',
        icon: 'text-[#5a8f50]'
      };
    }
    return {
      bg: 'bg-[#fff7dc]',
      border: 'border-[#e6d8a8]',
      topEdge: 'before:via-[#f5e7b2]',
      fold: 'after:bg-[#f0e2b6]',
      ink: 'text-[#3b3a36]',
      titleInk: 'text-[#5b4b2a]',
      metaInk: 'text-[#7b6b47]',
      tape: 'bg-[#f3ead0] border-[#e6d8a8]',
      headerBg: 'bg-gradient-to-b from-[#fffaf0] to-[#f6efdd]',
      headerBorder: 'border-[#eadfbf]',
      headerText: 'text-[#6b5e3c]',
      icon: 'text-[#b59b4c]'
    };
  };

  // 纸张纹理
  const paperTexture =
    'bg-[linear-gradient(transparent_95%,rgba(0,0,0,0.03)_96%),linear-gradient(90deg,transparent_95%,rgba(0,0,0,0.02)_96%)] ' +
    'bg-[length:100%_6px,6px_100%]';

  // 撕边
  const tornEdge =
    'mask-image:[radial-gradient(circle_at_bottom_right,transparent_0,transparent_7px,black_8px)]';

  // ✅ hover 物理反馈：只抬起 + 阴影（不旋转）
  const paperHover =
    'transition-[transform,box-shadow,filter] duration-300 ease-out ' +
    'hover:-translate-y-[4px] hover:shadow-[0_22px_38px_rgba(0,0,0,0.26)] hover:brightness-[1.01] ' +
    'active:-translate-y-[2px] active:shadow-[0_18px_30px_rgba(0,0,0,0.22)]';

  const skeuoPanelShell =
    'w-full h-full flex flex-col bg-[#fbf7ed] dark:bg-neutral-900 ' +
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]';

  const skeuoHeader =
    'flex items-center justify-between p-4 border-b border-[#e8dcc0] dark:border-neutral-800 shrink-0 ' +
    'bg-gradient-to-b from-[#fffaf0] to-[#f6efdd] dark:from-neutral-900 dark:to-neutral-900';

  const skeuoSectionTitle =
    'font-medium flex items-center gap-2';

  const skeuoNoteCardBase =
    [
      'group relative overflow-hidden p-4 mb-5 border rounded-sm',
      'ring-1 ring-[rgba(0,0,0,0.04)]',
      'shadow-[0_8px_18px_rgba(0,0,0,0.12)]',

      'bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.65),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(0,0,0,0.08),transparent_55%)]',

      "before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-[6px]",
      'before:bg-gradient-to-r before:from-transparent before:to-transparent',

      "after:content-[''] after:absolute after:top-0 after:right-0 after:w-4 after:h-4",
      'after:clip-path-[polygon(0_0,100%_0,0_100%)]',

      paperTexture,
      tornEdge,
      paperHover,
    ].join(' ');

  // 胶带
  const skeuoTape =
    [
      "absolute -top-2 left-1/2 -translate-x-1/2 w-24 h-6",
      "rotate-[1deg] opacity-80 rounded-sm border",
      "shadow-[0_2px_6px_rgba(0,0,0,0.10)]",
      "transition-transform duration-300 ease-out",
      "group-hover:rotate-[2deg] group-hover:-translate-y-[1px]",
      "before:content-[''] before:absolute before:inset-0",
      "before:bg-[linear-gradient(90deg,rgba(255,255,255,0.35),rgba(255,255,255,0),rgba(255,255,255,0.25))]"
    ].join(' ');

  const skeuoInput =
    'bg-[#fffdf5] dark:bg-neutral-950 border border-dashed border-[#d8cfa8] dark:border-neutral-800 ' +
    'shadow-inner placeholder:text-[#9b8c63] dark:placeholder:text-neutral-500 rounded-sm';

  const skeuoEditorShell =
    'bg-[#fffdf5] dark:bg-neutral-950 border border-dashed border-[#d8cfa8] dark:border-neutral-800 ' +
    'shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] rounded-sm p-2';

  // 处理创建全局笔记
  const handleCreateGlobalNote = async () => {
    if (isContentEmpty(newNoteContent)) {
      toast.error('笔记内容不能为空');
      return;
    }

    try {
      await createGlobalNote.mutateAsync({
        paperId,
        content: newNoteContent,
        title: newNoteTitle.trim() || undefined
      });
      setNewNoteContent([]);
      setNewNoteTitle('');
      setIsAddingGlobalNote(false);
      toast.success('全局便签创建成功');
    } catch (error) {
      toast.error('创建笔记失败');
    }
  };

  // 处理创建块级笔记
  const handleCreateBlockNote = async () => {
    if (!selectedBlockId) return;
    if (isContentEmpty(newNoteContent)) {
      toast.error('笔记内容不能为空');
      return;
    }

    try {
      await createBlockNote.mutateAsync({
        paperId,
        blockId: selectedBlockId,
        content: newNoteContent
      });
      setNewNoteContent([]);
      setIsAddingBlockNote(false);
      toast.success('块级便签创建成功');
    } catch (error) {
      toast.error('创建笔记失败');
    }
  };

  // 处理更新笔记
  const handleUpdateNote = async (note: Note) => {
    if (isContentEmpty(editContent)) {
      toast.error('笔记内容不能为空');
      return;
    }

    try {
      await updateNote.mutateAsync({
        noteId: note.id,
        content: editContent,
        title: note.block_id ? undefined : (editTitle.trim() || undefined)
      });
      setEditingNoteId(null);
      setEditContent([]);
      setEditTitle('');
      toast.success('便签更新成功');
    } catch (error) {
      toast.error('更新笔记失败');
    }
  };

  // 处理删除笔记
  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('确定要删除这条便签吗？')) return;

    try {
      await deleteNote.mutateAsync(noteId);
      toast.success('便签删除成功');
    } catch (error) {
      toast.error('删除便签失败');
    }
  };

  // 开始编辑笔记
  const startEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setEditContent(note.content as any as InlineNode[]);
    setEditTitle(note.title || '');
  };

  // 取消编辑
  const cancelEdit = () => {
    setEditingNoteId(null);
    setEditContent([]);
    setEditTitle('');
  };

  // 处理生成论文总结
  const handleGenerateSummary = async (summaryType: SummaryType, title: string) => {
    if (!hasMarkdown) {
      toast.error('该论文没有markdown附件，无法生成总结');
      return;
    }

    const toastId = toast.loading('正在生成总结...');

    try {
      const result = await generateSummary.mutateAsync({
        paperId,
        summaryType
      });

      const { markdownToInlineNodes } = await import('../utils/markdownToInline');
      const content = markdownToInlineNodes(result.content);

      await createGlobalNote.mutateAsync({
        paperId,
        content,
        title
      });

      toast.success('总结已保存为便签', { id: toastId });
    } catch (error: any) {
      toast.error(error?.message || '生成总结失败', { id: toastId });
    }
  };

  // 渲染便签项（拟物便签）
  const renderNoteItem = (note: Note) => {
    const isEditing = editingNoteId === note.id;
    const v = getPaperVariant(note);
    const rotateClass = getRotationClass(note.id);

    const long = isLongNote(note);
    const expanded = isExpanded(note.id);

    return (
      <Card
        key={note.id}
        className={[
          skeuoNoteCardBase,
          rotateClass, // ✅ 仅保留静态轻微歪斜
          v.bg,
          v.border,
          v.topEdge,
          v.fold,
          'before:from-transparent before:to-transparent',
        ].join(' ')}
      >
        {/* 胶带 */}
        <div className={[skeuoTape, v.tape].join(' ')} />

        {isEditing ? (
          <div className="space-y-3 pt-2">
            {!note.block_id && (
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="便签标题（可选）"
                className={[skeuoInput, 'font-medium text-[#5b4b2a]'].join(' ')}
              />
            )}

            <div className={skeuoEditorShell}>
              <InlineEditor
                value={editContent}
                onChange={setEditContent}
                placeholder="写点什么…"
                minHeight={100}
                maxHeight={300}
              />
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handleUpdateNote(note)}
                disabled={updateNote.isPending}
                className="shadow-[0_2px_0_rgba(0,0,0,0.15)]"
              >
                <Save className="h-4 w-4 mr-1" />
                保存
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={cancelEdit}
                className="shadow-[0_2px_0_rgba(0,0,0,0.10)]"
              >
                <X className="h-4 w-4 mr-1" />
                取消
              </Button>
            </div>
          </div>
        ) : (
          <div className="pt-2">
            {note.title && (
              <h4
                className={[
                  'text-sm mb-2 font-semibold tracking-wide',
                  'truncate', // ✅ 标题过长：单行截断
                  v.titleInk,
                ].join(' ')}
                title={note.title}
              >
                ✎ {note.title}
              </h4>
            )}

            {/* ✅ 长内容：折叠预览 + 渐隐遮罩 */}
            <div className="relative">
              <div
                className={[
                  'text-sm leading-relaxed mb-3',
                  v.ink,
                  // 折叠时限制行数（基于 maxHeight + overflow）
                  long && !expanded ? 'overflow-hidden' : '',
                ].join(' ')}
                style={
                  long && !expanded
                    ? {
                        // 8 行预览：line-height ~ 1.625rem（tailwind leading-relaxed 约 1.625）
                        maxHeight: `calc(${PREVIEW_MAX_LINES} * 1.625rem)`,
                      }
                    : undefined
                }
              >
                <InlineRenderer
                  content={note.content as any as InlineNode[]}
                  lang="en"
                />
              </div>

              {/* 渐隐遮罩（仅折叠时显示） */}
              {long && !expanded && (
                <div
                  className="pointer-events-none absolute left-0 right-0 bottom-0 h-10"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0), rgba(0,0,0,0.06))',
                    mixBlendMode: 'multiply',
                  }}
                />
              )}
            </div>

            {/* 展开/收起按钮（仅长内容显示） */}
            {long && (
              <div className="mb-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleExpanded(note.id)}
                  className="px-2 h-7 hover:bg-[rgba(0,0,0,0.04)]"
                >
                  {expanded ? '收起' : '展开'}
                </Button>
              </div>
            )}

            <div className={['flex items-center gap-2 text-xs', v.metaInk].join(' ')}>
              <span className="opacity-80">
                {new Date(note.created_at).toLocaleString('zh-CN')}
              </span>
              <div className="flex-1" />

              <Button
                size="sm"
                variant="ghost"
                onClick={() => startEditNote(note)}
                className="hover:bg-[rgba(0,0,0,0.04)]"
              >
                <Edit2 className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDeleteNote(note.id)}
                disabled={deleteNote.isPending}
                className="hover:bg-[rgba(0,0,0,0.04)]"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    );
  };

  const globalVariant = getPaperVariant({ block_id: null } as any as Note);
  const blockVariant = getPaperVariant({ block_id: 'x' } as any as Note);

  return (
    <div className={skeuoPanelShell}>
      {/* 头部 */}
      <div className={skeuoHeader}>
        <h3 className="font-semibold flex items-center gap-2 text-[#4c3f25] dark:text-neutral-100">
          <StickyNote className="h-5 w-5 text-[#b59b4c]" />
          便签笔记
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="hover:bg-[rgba(0,0,0,0.04)]"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* 全局便签区域 */}
        <div className="mb-6">
          <div
            className={[
              'flex items-center justify-between mb-3 cursor-pointer',
              'px-2 py-2 rounded-md border shadow-[0_2px_0_rgba(0,0,0,0.06)]',
              globalVariant.headerBg,
              globalVariant.headerBorder
            ].join(' ')}
            onClick={() => setIsGlobalNotesCollapsed(!isGlobalNotesCollapsed)}
          >
            <h4 className={[skeuoSectionTitle, globalVariant.headerText].join(' ')}>
              {isGlobalNotesCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <FileText className={['h-4 w-4', globalVariant.icon].join(' ')} />
              全局便签 ({globalNotes.length})
            </h4>

            {!isGlobalNotesCollapsed && (
              <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsAddingGlobalNote(true)}
                  className="hover:bg-[rgba(0,0,0,0.04)]"
                  title="新建一张便签"
                >
                  <Plus className="h-4 w-4" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!hasMarkdown || generateSummary.isPending}
                      className="hover:bg-[rgba(0,0,0,0.04)]"
                      title={hasMarkdown ? '自动生成一张总结便签' : '没有 markdown 附件'}
                    >
                      <Sparkles className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleGenerateSummary('overview', '论文速读总览')}>
                      论文速读总览
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleGenerateSummary('problem', '问题描述与动机')}>
                      问题描述与动机
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleGenerateSummary('method', '方法拆解')}>
                      方法拆解
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleGenerateSummary('comparison', '横向对比与定位')}>
                      横向对比与定位
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleGenerateSummary('experiment', '实验与证据链')}>
                      实验与证据链
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>

          {!isGlobalNotesCollapsed && (
            <div className="space-y-2">
              {/* 添加全局便签表单 */}
              {isAddingGlobalNote && (
                <Card
                  className={[
                    skeuoNoteCardBase,
                    'bg-[#fff7dc] border-[#e6d8a8]',
                    'before:via-[#f5e7b2] after:bg-[#f0e2b6]',
                    '-rotate-[0.4deg]'
                  ].join(' ')}
                >
                  <div className={[skeuoTape, 'bg-[#f3ead0] border-[#e6d8a8]'].join(' ')} />

                  <div className="space-y-3 pt-2">
                    <Input
                      value={newNoteTitle}
                      onChange={(e) => setNewNoteTitle(e.target.value)}
                      placeholder="便签标题（可选）"
                      className={skeuoInput}
                    />

                    <div className={skeuoEditorShell}>
                      <InlineEditor
                        value={newNoteContent}
                        onChange={setNewNoteContent}
                        placeholder="写点什么…"
                        minHeight={100}
                        maxHeight={300}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleCreateGlobalNote}
                        disabled={createGlobalNote.isPending}
                        className="shadow-[0_2px_0_rgba(0,0,0,0.15)]"
                      >
                        <Save className="h-4 w-4 mr-1" />
                        保存
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setIsAddingGlobalNote(false);
                          setNewNoteContent([]);
                          setNewNoteTitle('');
                        }}
                        className="shadow-[0_2px_0_rgba(0,0,0,0.10)]"
                      >
                        <X className="h-4 w-4 mr-1" />
                        取消
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* 全局便签列表 */}
              {globalNotes.length === 0 ? (
                <p className="text-sm text-[#8b7a55] text-center py-4">
                  还没有全局便签
                </p>
              ) : (
                globalNotes.map(renderNoteItem)
              )}
            </div>
          )}
        </div>

        {/* 块级便签区域 */}
        {selectedBlockId && (
          <div>
            <div
              className={[
                'flex items-center justify-between mb-3',
                'px-2 py-2 rounded-md border shadow-[0_2px_0_rgba(0,0,0,0.05)]',
                blockVariant.headerBg,
                blockVariant.headerBorder
              ].join(' ')}
            >
              <h4 className={['font-medium flex items-center gap-2', blockVariant.headerText].join(' ')}>
                <StickyNote className={['h-4 w-4', blockVariant.icon].join(' ')} />
                块级便签
              </h4>

              {!blockNote && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsAddingBlockNote(true)}
                  className="hover:bg-[rgba(0,0,0,0.04)]"
                  title="给这一段贴一张便签"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* 添加块级便签表单 */}
            {isAddingBlockNote && !blockNote && (
              <Card
                className={[
                  skeuoNoteCardBase,
                  'bg-[#f3fff0] border-[#cfe7c8]',
                  'before:via-[#dbf3d2] after:bg-[#e7f7df]',
                  'rotate-[0.3deg]'
                ].join(' ')}
              >
                <div className={[skeuoTape, 'bg-[#e9f2de] border-[#d2e2c6] rotate-[-1deg]'].join(' ')} />

                <div className="space-y-3 pt-2">
                  <div className={skeuoEditorShell}>
                    <InlineEditor
                      value={newNoteContent}
                      onChange={setNewNoteContent}
                      placeholder="写下对这一段的注释…"
                      minHeight={100}
                      maxHeight={300}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleCreateBlockNote}
                      disabled={createBlockNote.isPending}
                      className="shadow-[0_2px_0_rgba(0,0,0,0.15)]"
                    >
                      <Save className="h-4 w-4 mr-1" />
                      保存
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsAddingBlockNote(false);
                        setNewNoteContent([]);
                      }}
                      className="shadow-[0_2px_0_rgba(0,0,0,0.10)]"
                    >
                      <X className="h-4 w-4 mr-1" />
                      取消
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* 块级便签内容 */}
            {blockNote ? (
              renderNoteItem(blockNote)
            ) : !isAddingBlockNote ? (
              <p className="text-sm text-[#6a7a66] text-center py-4">
                此块还没有便签
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
