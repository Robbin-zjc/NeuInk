'use client';

import React, { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Download, FileText, FileCode } from 'lucide-react';
import { toast } from 'sonner';
import type { PaperAttachments, AttachmentInfo, Section } from '@/features/papers/shared/domain';
import PdfRenderer, { ContentBlock, BlockInteractionHook } from '@/features/papers/shared/components/PdfRenderer';
import { useQuery } from '@tanstack/react-query';
import { usePdfBlockToSection } from '@/features/papers/shared/hooks/usePdfBlockToSection';
import SectionSelector from '@/features/papers/shared/components/SectionSelector';
import { PdfContentHoverCard } from './PdfContentHoverCard';
import { PdfBlock } from './types';
import { AnimatePresence } from 'framer-motion';

// 生成唯一ID
function generateId(): string {
  return crypto.randomUUID();
}

interface PaperAttachmentsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  attachments: PaperAttachments; // 一定存在（内部字段可能为空）
  onDownload?: (attachment: AttachmentInfo) => void;
  paperId?: string;
  paperType?: 'user' | 'public';
  onSectionsUpdate?: (sections: any[]) => void; // 添加章节更新回调
  currentSections?: Section[]; // 添加当前章节状态
}

export default function PaperAttachmentsDrawer({
  isOpen,
  onClose,
  className = '',
  attachments,
  onDownload,
  paperId,
  paperType = 'user',
  onSectionsUpdate,
  currentSections,
}: PaperAttachmentsDrawerProps) {
  // ✅ 默认 100%，组件不卸载就不会重置
  const [pdfScale, setPdfScale] = React.useState(1);

  // 悬停卡片状态
  const [hoverCard, setHoverCard] = useState<{
    block: PdfBlock;
    position: { x: number; y: number };
    key: string; // 添加唯一 key 用于动画切换
  } | null>(null);

  // 当前悬停的 block（用于高亮显示）
  const [hoveredBlock, setHoveredBlock] = useState<PdfBlock | null>(null);

  // 悬停延迟定时器
  const hoverTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  // 关闭延迟定时器
  const closeTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // 只使用 props.attachments
  const pdfAttachment = attachments?.pdf ?? null;
  const markdownAttachment = attachments?.markdown ?? null;
  const contentListUrl = attachments?.content_list?.url ?? null;

  const hasPdf = !!pdfAttachment?.url;
  const hasMarkdown = !!markdownAttachment?.url;
  const canPreview = hasPdf && !!contentListUrl;

  // ✅ content_list：不再跟 isOpen 绑定，避免“每次打开都触发”
  const {
    data: contentList,
    isLoading: isContentListLoading,
    error: contentListError,
  } = useQuery<ContentBlock[]>({
    queryKey: ['contentList', paperId, paperType, contentListUrl],
    queryFn: async () => {
      if (!contentListUrl) return [];
      const response = await fetch(contentListUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      return response.json();
    },
    enabled: !!contentListUrl,            // ✅ 只要有 url 就拉一次
    staleTime: Infinity,                 // ✅ 永远认为不“过期”，不重复拉
    gcTime: 1000 * 60 * 60,              // ✅ 缓存 1 小时（按需调整）
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // 下载：优先外部 onDownload，否则内部下载
  const handleDownload = async (attachment: AttachmentInfo) => {
    if (!attachment?.url) {
      toast.error('附件链接不存在，无法下载');
      return;
    }

    if (onDownload) {
      onDownload(attachment);
      return;
    }

    const toastId = toast.loading('正在准备下载...');

    try {
      const res = await fetch(attachment.url, { mode: 'cors' });
      if (!res.ok) throw new Error(res.statusText);

      const blob = await res.blob();

      let fileName = attachment.key || 'attachment';
      if (attachment.key === 'pdf') fileName = `${paperId || 'paper'}.pdf`;
      if (attachment.key === 'markdown') fileName = `${paperId || 'paper'}.md`;

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);

      toast.success('已开始下载', { id: toastId });
    } catch (e) {
      toast.error('下载失败（可能是云存储未开启CORS或被禁止跨域读取）', { id: toastId });
      window.open(attachment.url, '_blank', 'noopener,noreferrer');
    }
  };

  // 使用新的Hook处理PDF块到章节的功能
  const pdfBlockToSectionHook = usePdfBlockToSection({
    paperId: paperId || '',
    paperType,
    initialSections: currentSections,
  });

  // 监听章节变化，如果有更新回调则调用
  // ✅ 使用 ref 追踪上次的 sections，避免无限循环
  const lastSectionsRef = React.useRef<any[]>([]);

  React.useEffect(() => {
    // 只有当 sections 真正变化时才调用回调
    if (onSectionsUpdate && pdfBlockToSectionHook.sections.length > 0) {
      const sectionsChanged =
        pdfBlockToSectionHook.sections.length !== lastSectionsRef.current.length ||
        pdfBlockToSectionHook.sections.some((s, i) => s !== lastSectionsRef.current[i]);

      if (sectionsChanged) {
        lastSectionsRef.current = pdfBlockToSectionHook.sections;
        onSectionsUpdate(pdfBlockToSectionHook.sections);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfBlockToSectionHook.sections]);

  // 计算卡片智能定位（鼠标上方，避开边缘）
  const calculateCardPosition = useCallback((mouseX: number, mouseY: number) => {
    const cardWidth = 300; // 卡片宽度
    const cardHeight = 250; // 减少预估高度，更接近实际高度
    const offsetX = 15; // 增加鼠标 X 轴偏移量，避免太靠近
    const offsetY = 15; // 鼠标 Y 轴偏移量
    const padding = 16; // 距离边缘的安全距离

    let x = mouseX + offsetX;
    let y = mouseY + offsetY; // 改为默认在鼠标下方，更符合用户习惯

    // 检查右边界
    if (x + cardWidth > window.innerWidth - padding) {
      x = mouseX - cardWidth - offsetX; // 放到鼠标左侧
    }
    // 检查左边界
    if (x < padding) {
      x = padding;
    }

    // 检查下边界（如果下方空间不够，放到上方）
    if (y + cardHeight > window.innerHeight - padding) {
      y = mouseY - cardHeight - offsetY; // 放到鼠标上方
    }
    // 检查上边界
    if (y < padding) {
      y = padding;
    }

    return { x, y };
  }, []);

  // 处理块悬停
  const handleBlockHover = useCallback((block: ContentBlock, event: React.MouseEvent) => {
    // 立即设置高亮的 block
    setHoveredBlock(block as PdfBlock);

    // 清除之前的定时器
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
    }
    // 清除关闭定时器（如果鼠标重新进入 PDF 区域）
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    // 立即关闭当前卡片（如果存在），准备显示新卡片
    if (hoverCard) {
      setHoverCard(null);
    }

    // 设置新的定时器，延迟显示新卡片
    hoverTimerRef.current = setTimeout(() => {
      const position = calculateCardPosition(event.clientX, event.clientY);
      setHoverCard({
        block: block as PdfBlock,
        position,
        key: `${block.type}-${block.page_idx}-${Date.now()}`, // 生成唯一 key
      });
    }, 150); // 减少延迟，更快响应
  }, [hoverCard, calculateCardPosition]);

  // 处理鼠标离开 PDF 区域
  const handlePdfMouseLeave = useCallback(() => {
    // 清除高亮
    setHoveredBlock(null);

    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    // 延迟关闭卡片，让用户有时间移动到卡片上
    closeTimerRef.current = setTimeout(() => {
      setHoverCard(null);
    }, 300);
  }, []);

  // 处理鼠标进入卡片（取消关闭定时器）
  const handleCardMouseEnter = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  // 处理鼠标离开卡片（延迟关闭）
  const handleCardMouseLeave = useCallback(() => {
    closeTimerRef.current = setTimeout(() => {
      setHoverCard(null);
      setHoveredBlock(null);
    }, 300);
  }, []);

  // 关闭悬停卡片
  const closeHoverCard = useCallback(() => {
    setHoverCard(null);
    setHoveredBlock(null);
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  // 处理添加到章节
  const handleAddToSection = useCallback(async (sectionId: string, actionType: string) => {
    if (!hoverCard || !paperId) return;

    const block = hoverCard.block;

    try {
      if (actionType === 'section') {
        // 创建新章节 - 直接调用 API
        const httpClient = await import('@/api/httpClient').then(m => m.getHttpClient());
        const newSectionData = {
          id: generateId(),
          title: (block as any).text || '新章节',
          position: pdfBlockToSectionHook.sections.length,
        };

        await httpClient.post(`/${paperType}-papers/${paperId}/sections`, newSectionData);
        await pdfBlockToSectionHook.fetchSections();
        toast.success('章节创建成功');
      } else {
        // 添加到现有章节 - 使用 hook 的方法
        const contentBlock = block as any as ContentBlock;
        await pdfBlockToSectionHook.addBlockToSection(contentBlock, sectionId);
      }

      closeHoverCard();
    } catch (error) {
      toast.error('操作失败，请重试');
    }
  }, [hoverCard, paperId, paperType, pdfBlockToSectionHook, closeHoverCard]);

  // 清理定时器
  React.useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);


  const previewInteractionHook: BlockInteractionHook = {
    getBlockColor: (block: ContentBlock) => {
      // 如果是当前悬停的 block，使用深色高亮
      if (hoveredBlock && block === hoveredBlock) {
        return 'rgba(59, 130, 246, 0.35)'; // 深色高亮
      }
      return 'rgba(59, 130, 246, 0.08)'; // 默认浅色
    },
    getBlockStroke: (block: ContentBlock) => {
      // 如果是当前悬停的 block，使用更明显的边框
      if (hoveredBlock && block === hoveredBlock) {
        return 'rgb(37, 99, 235)'; // 深蓝色边框
      }
      return 'rgb(59, 130, 246)'; // 默认蓝色边框
    },
    getBlockStrokeWidth: (block: ContentBlock) => {
      // 如果是当前悬停的 block，使用更粗的边框
      if (hoveredBlock && block === hoveredBlock) {
        return 2;
      }
      return 1;
    },
    onBlockClick: () => {},
    onBlockHover: (block: ContentBlock, _index: number, event?: React.MouseEvent) => {
      if (event) {
        handleBlockHover(block, event);
      }
    },
    renderTooltipContent: () => null, // 不使用默认 tooltip，使用悬停卡片
    getCursor: () => 'pointer',
  };

  return (
    <div
      className={cn('fixed inset-0 z-50', className)}
      // ✅ 关闭时不拦截点击
      style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
      aria-hidden={!isOpen}
    >
      {/* 背景遮罩（不卸载，只切换透明度） */}
      <div
        className={cn(
          'absolute inset-0 bg-black/30 transition-all duration-300 ease-out',
          isOpen ? 'opacity-100 backdrop-blur-sm' : 'opacity-0 backdrop-blur-none',
        )}
        onClick={isOpen ? onClose : undefined}
      />

      {/* 抽屉（不卸载，只 translate） */}
      <div
        className={cn(
          'absolute right-0 top-0 h-full w-[50%] bg-background shadow-2xl border-l transform transition-all duration-300 ease-out flex flex-col',
          isOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-100',
        )}
        // ✅ 关闭时不让内部还能点到
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between p-4 border-b shrink-0">
          <h3 className="font-medium">附件</h3>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* 主体：填满剩余高度 */}
        <div className="flex-1 min-h-0 p-6 flex flex-col gap-6">
          {/* 下载卡片区（固定高度，不影响预览滚动） */}
          <div className="shrink-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className={cn('transition-all duration-200 hover:shadow-md', !hasPdf && 'opacity-50')}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-5 w-5 text-red-500" />
                    原文PDF
                  </CardTitle>
                  <CardDescription>论文的原始PDF文件，包含完整的排版和格式</CardDescription>
                </CardHeader>
                <CardContent>
                  {hasPdf ? (
                    <Button onClick={() => handleDownload(pdfAttachment!)} className="w-full" variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      下载
                    </Button>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">PDF文件暂不可用</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className={cn('transition-all duration-200 hover:shadow-md', !hasMarkdown && 'opacity-50')}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileCode className="h-5 w-5 text-blue-500" />
                    解析后的Markdown
                  </CardTitle>
                  <CardDescription>论文解析后的Markdown格式，便于阅读和编辑</CardDescription>
                </CardHeader>
                <CardContent>
                  {hasMarkdown ? (
                    <Button
                      onClick={() => handleDownload(markdownAttachment!)}
                      className="w-full"
                      variant="outline"
                      size="sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      下载Markdown
                    </Button>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <FileCode className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Markdown文件暂不可用</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* 预览区：不卸载，滚动位置不变 */}
          <div className="flex-1 min-h-0 border rounded-lg overflow-hidden flex flex-col">
            <div className="bg-muted/50 p-3 border-b flex items-center justify-between shrink-0">
              <h4 className="font-medium text-sm">PDF预览</h4>

              {/* 需要的话保留缩放按钮；不需要我也可以帮你删掉固定 100% */}
              <div className="flex items-center gap-2">
                <Button onClick={() => setPdfScale(Math.max(0.5, pdfScale - 0.2))} variant="outline" size="sm">
                  缩小
                </Button>
                <span className="text-xs text-muted-foreground">{Math.round(pdfScale * 100)}%</span>
                <Button onClick={() => setPdfScale(Math.min(2, pdfScale + 0.2))} variant="outline" size="sm">
                  放大
                </Button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto bg-gray-50">
              {!canPreview ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm p-6 text-center">
                  {hasPdf && !contentListUrl
                    ? '缺少 content_list.json，无法预览（但可以下载 PDF）。'
                    : !hasPdf && contentListUrl
                      ? '缺少 PDF 文件，无法预览。'
                      : '暂无可预览的 PDF（需要 pdf.url + content_list.url）。'}
                </div>
              ) : isContentListLoading ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  加载PDF预览中...
                </div>
              ) : contentListError ? (
                <div className="flex items-center justify-center h-full text-red-500 p-6 text-center">
                  <div>
                    <p className="mb-2">加载PDF预览内容失败</p>
                    <p className="text-sm text-gray-600">{(contentListError as any)?.message || '未知错误'}</p>
                  </div>
                </div>
              ) : (
                <div onMouseLeave={handlePdfMouseLeave}>
                  <PdfRenderer
                    pdfUrl={pdfAttachment!.url}
                    contentList={contentList || []}
                    scale={pdfScale}
                    onScaleChange={setPdfScale}
                    interactionHook={previewInteractionHook}
                    className="h-full"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 悬停卡片 */}
      <AnimatePresence>
        {hoverCard && (
          <PdfContentHoverCard
            key={hoverCard.key}
            block={hoverCard.block}
            position={hoverCard.position}
            sections={pdfBlockToSectionHook.sections}
            onAddToSection={handleAddToSection}
            onClose={closeHoverCard}
            onMouseEnter={handleCardMouseEnter}
            onMouseLeave={handleCardMouseLeave}
          />
        )}
      </AnimatePresence>

      {/* 章节选择对话框 */}
      <SectionSelector
        isOpen={pdfBlockToSectionHook.showSectionSelector}
        onClose={() => pdfBlockToSectionHook.setShowSectionSelector(false)}
        sections={pdfBlockToSectionHook.sections}
        selectedBlock={pdfBlockToSectionHook.selectedBlock}
        onAddToSection={pdfBlockToSectionHook.addBlockToSection}
        converting={pdfBlockToSectionHook.converting}
      />
    </div>
  );
}
