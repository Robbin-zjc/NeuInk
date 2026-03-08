'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ContentBlock {
  type: string;
  page_idx: number;
  bbox: number[]; // [x0,y0,x1,y1] in 0~1000
  text?: string;
  text_level?: number;
  img_path?: string;
  image_caption?: string[];
  image_footnote?: string[];
  [key: string]: any;
}

// 块类型颜色映射
export const DEFAULT_BLOCK_COLORS: Record<string, string> = {
  text: 'rgba(59, 130, 246, 0.2)',      // 蓝色
  title: 'rgba(139, 92, 246, 0.2)',     // 紫色
  list: 'rgba(34, 197, 94, 0.2)',       // 绿色
  image: 'rgba(251, 146, 60, 0.2)',     // 橙色
  table: 'rgba(236, 72, 153, 0.2)',     // 粉色
  equation: 'rgba(14, 165, 233, 0.2)',   // 天蓝色
  code: 'rgba(168, 85, 247, 0.2)',      // 紫罗兰色
  ref_text: 'rgba(245, 158, 11, 0.2)',  // 黄色
  discarded: 'rgba(156, 163, 175, 0.2)', // 灰色
};

// 块类型边框颜色映射
export const DEFAULT_BLOCK_STROKE: Record<string, string> = {
  text: 'rgb(59, 130, 246)',      // 蓝色
  title: 'rgb(139, 92, 246)',     // 紫色
  list: 'rgb(34, 197, 94)',       // 绿色
  image: 'rgb(251, 146, 60)',     // 橙色
  table: 'rgb(236, 72, 153)',     // 粉色
  equation: 'rgb(14, 165, 233)',   // 天蓝色
  code: 'rgb(168, 85, 247)',      // 紫罗兰色
  ref_text: 'rgb(245, 158, 11)',  // 黄色
  discarded: 'rgb(156, 163, 175)', // 灰色
};

// 获取块类型键的辅助函数
export const getBlockTypeKey = (block: ContentBlock): string => {
  if (block.type === 'text') {
    if (block.text_level === 1) return 'title';
    if (block.text_level === 2) return 'title';
    return 'text';
  }
  if (block.type === 'list') {
    if (block.sub_type === 'ref_text') return 'ref_text';
    return 'list';
  }
  return block.type;
};

interface BlockInteractionHook {
  // Block样式
  getBlockColor: (block: ContentBlock, index: number) => string;
  getBlockStroke: (block: ContentBlock, index: number) => string;
  getBlockStrokeWidth: (block: ContentBlock, index: number) => number;

  // 交互处理
  onBlockClick: (block: ContentBlock, index: number) => void;
  onBlockHover: (block: ContentBlock, index: number, event?: React.MouseEvent) => void;

  // Tooltip内容
  renderTooltipContent: (block: ContentBlock, index: number) => React.ReactNode;

  // 额外的SVG元素
  renderAdditionalSvgElements?: (pageIdx: number) => React.ReactNode;

  // 鼠标样式
  getCursor: () => string;

  // ✅ 可选：绘制/选择模式事件（你现有 hook 里如果实现了就会被调用）
  onSvgMouseDown?: (x: number, y: number, pageIdx: number) => void;
  onSvgMouseMove?: (x: number, y: number, pageIdx: number) => void;
  onSvgMouseUp?: (pageIdx: number) => void;
}

interface PdfRendererProps {
  pdfUrl: string;
  contentList: ContentBlock[];
  scale: number;
  onScaleChange: (scale: number) => void;
  interactionHook: BlockInteractionHook;
  className?: string;
}

interface PdfDocLike {
  numPages: number;
  getPage: (n: number) => Promise<any>;
}

const PdfRenderer: React.FC<PdfRendererProps> = ({
  pdfUrl,
  contentList,
  scale,
  onScaleChange,
  interactionHook,
  className = '',
}) => {
  const [loading, setLoading] = useState(true);
  const [numPages, setNumPages] = useState(0);

  // pageIdx -> image src (jpeg base64)
  const [rendered, setRendered] = useState<Record<number, string>>({});

  const [hoveredBlockIndex, setHoveredBlockIndex] = useState<number | null>(null);

  // IntersectionObserver 记录可见页
  const [visiblePages, setVisiblePages] = useState<Set<number>>(new Set());

  // refs
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const svgRefs = useRef<Record<number, SVGSVGElement | null>>({});

  // pdf doc cache
  const pdfDocRef = useRef<PdfDocLike | null>(null);

  // render queue (串行渲染，避免同时渲染多页卡死)
  const renderQueueRef = useRef<number[]>([]);
  const isRenderingRef = useRef(false);

  // ✅ blocks 按页索引，避免每次 render 都 filter
  const blocksByPage = useMemo(() => {
    const map = new Map<number, ContentBlock[]>();
    for (const b of contentList) {
      const arr = map.get(b.page_idx) ?? [];
      arr.push(b);
      map.set(b.page_idx, arr);
    }
    return map;
  }, [contentList]);

  // 初始化 PDF（只获取 numPages + doc 对象）
  useEffect(() => {
    let cancelled = false;

    const initPdf = async () => {
      setLoading(true);
      setNumPages(0);
      setRendered({});
      setVisiblePages(new Set());
      renderQueueRef.current = [];
      isRenderingRef.current = false;
      pdfDocRef.current = null;

      try {
        const pdfjsLib = await import('pdfjs-dist');

        if (typeof window !== 'undefined') {
          // 你说已经在 public 下
          (pdfjsLib as any).GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.js';
        }

        const doc = await (pdfjsLib as any).getDocument(pdfUrl).promise;
        if (cancelled) return;

        pdfDocRef.current = doc as PdfDocLike;
        setNumPages(doc.numPages);
      } catch (e) {
        setNumPages(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initPdf();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  // 监听可视页：进入视口就标记为 visible
  useEffect(() => {
    if (numPages <= 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        setVisiblePages((prev) => {
          const next = new Set(prev);
          for (const it of entries) {
            const pageIdx = Number((it.target as HTMLElement).dataset.pageIdx);
            if (Number.isNaN(pageIdx)) continue;
            if (it.isIntersecting) next.add(pageIdx);
          }
          return next;
        });
      },
      {
        root: null,
        rootMargin: '800px 0px', // ✅ 提前 800px 预渲染，滚动更顺
        threshold: 0.01,
      }
    );

    for (let p = 0; p < numPages; p++) {
      const el = pageRefs.current[p];
      if (el) io.observe(el);
    }

    return () => io.disconnect();
  }, [numPages]);

  // 渲染队列：把 visiblePages 中未渲染的页加入队列，然后串行渲染
  useEffect(() => {
    if (visiblePages.size === 0) return;

    const need: number[] = [];
    visiblePages.forEach((p) => {
      if (!rendered[p]) need.push(p);
    });

    if (need.length === 0) return;

    // 去重入队
    const q = renderQueueRef.current;
    for (const p of need) {
      if (!q.includes(p)) q.push(p);
    }

    const pump = async () => {
      if (isRenderingRef.current) return;
      isRenderingRef.current = true;

      try {
        const doc = pdfDocRef.current;
        if (!doc) return;

        while (renderQueueRef.current.length > 0) {
          const pageIdx = renderQueueRef.current.shift()!;
          if (rendered[pageIdx]) continue; // 可能已渲染

          const page = await doc.getPage(pageIdx + 1);

          // ✅ 不要太高：2 会很卡；1.4~1.6 更合适
          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({ canvasContext: ctx, viewport }).promise;

          // ✅ jpeg 大幅降低内存占用
          const src = canvas.toDataURL('image/jpeg', 0.82);

          // 帮助 GC 回收
          canvas.width = 0;
          canvas.height = 0;

          setRendered((prev) => ({ ...prev, [pageIdx]: src }));

          // ✅ 让出主线程，避免连续渲染导致 UI 卡顿
          await new Promise((r) => setTimeout(r, 0));
        }
      } catch (e) {
      } finally {
        isRenderingRef.current = false;
      }
    };

    pump();
    // 这里故意不把 rendered 放依赖，避免频繁触发；用当前闭包足够
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visiblePages, pdfUrl]);

  // SVG 鼠标事件坐标换算（0~1000）
  const getSvgXY = (e: React.MouseEvent<SVGSVGElement>, pageIdx: number) => {
    const svg = svgRefs.current[pageIdx];
    if (!svg) return null;

    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1000;
    const y = ((e.clientY - rect.top) / rect.height) * 1000;
    return { x, y };
  };

  const handleSvgMouseDown = (e: React.MouseEvent<SVGSVGElement>, pageIdx: number) => {
    const p = getSvgXY(e, pageIdx);
    if (!p) return;
    interactionHook.onSvgMouseDown?.(p.x, p.y, pageIdx);
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>, pageIdx: number) => {
    const p = getSvgXY(e, pageIdx);
    if (!p) return;
    interactionHook.onSvgMouseMove?.(p.x, p.y, pageIdx);
  };

  const handleSvgMouseUp = (_e: React.MouseEvent<SVGSVGElement>, pageIdx: number) => {
    interactionHook.onSvgMouseUp?.(pageIdx);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full text-gray-500">加载 PDF 中...</div>;
  }

  if (numPages === 0) {
    return <div className="flex items-center justify-center h-full text-gray-500">PDF 加载失败</div>;
  }

  return (
    <div className={`h-full min-h-0 flex flex-col ${className}`}>
      <div className="flex-1 min-h-0 flex justify-center bg-[linear-gradient(180deg,rgba(251,248,241,.96),rgba(245,238,226,.96))] p-8 overflow-y-auto">

        <div className="space-y-8" style={{ maxWidth: '800px', width: '100%' }}>
          {Array.from({ length: numPages }).map((_, pageIdx) => {
            const pageBlocks = blocksByPage.get(pageIdx) ?? [];
            const imgSrc = rendered[pageIdx];

            return (
              <div
                key={pageIdx}
                data-page-idx={pageIdx}
                ref={(el) => {
                  pageRefs.current[pageIdx] = el;
                }}
                className="space-y-2"
              >
                <div className="text-sm font-semibold text-gray-600 py-2">第 {pageIdx + 1} 页</div>

                <div
                  className="relative inline-block w-full"
                  style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={`Page ${pageIdx + 1}`}
                      className="border shadow-sm w-full"
                      style={{ display: 'block' }}
                    />
                  ) : (
                    // ✅ 占位：没渲染的页先不画 svg，DOM 压力更小
                    <div
                      className="w-full border bg-white flex items-center justify-center text-gray-400"
                      style={{ height: 900 }}
                    >
                      渲染中...
                    </div>
                  )}

                  {imgSrc && (
                    <svg
                      ref={(el) => {
                        svgRefs.current[pageIdx] = el;
                      }}
                      viewBox="0 0 1000 1000"
                      preserveAspectRatio="none"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        pointerEvents: 'auto',
                        cursor: interactionHook.getCursor(),
                      }}
                      onMouseDown={(e) => handleSvgMouseDown(e, pageIdx)}
                      onMouseMove={(e) => handleSvgMouseMove(e, pageIdx)}
                      onMouseUp={(e) => handleSvgMouseUp(e, pageIdx)}
                    >
                      {pageBlocks.map((block) => {
                        const idx = contentList.indexOf(block);
                        const [x0, y0, x1, y1] = block.bbox;

                        // 检查是否需要渲染 tooltip
                        const tooltipContent = interactionHook.renderTooltipContent(block, idx);
                        const hasTooltip = tooltipContent !== null && tooltipContent !== undefined;
                        const isHovered = hoveredBlockIndex === idx;

                        const rectElement = (

                        <rect
                          key={idx}
                          x={x0}
                          y={y0}
                          width={x1 - x0}
                          height={y1 - y0}
                          fill={
                            isHovered
                              ? 'rgba(0,0,0,0.25)' // ✅ hover 深色遮罩
                              : interactionHook.getBlockColor(block, idx)
                          }
                          stroke={
                            isHovered
                              ? 'rgba(0,0,0,0.8)'
                              : interactionHook.getBlockStroke(block, idx)
                          }
                          strokeWidth={isHovered ? 2 : interactionHook.getBlockStrokeWidth(block, idx)}
                          vectorEffect="non-scaling-stroke"
                          style={{
                            cursor: 'pointer',
                            transition: 'fill 120ms ease, stroke 120ms ease',
                          }}
                          onClick={() => interactionHook.onBlockClick(block, idx)}
                          onMouseEnter={(e) => {
                            setHoveredBlockIndex(idx);           // ✅ 关键
                            interactionHook.onBlockHover(block, idx, e);
                          }}
                          onMouseLeave={() => {
                            setHoveredBlockIndex(null);          // ✅ 关键
                          }}
                        />

                        );

                      // 如果有 tooltip 内容，用 Tooltip 包裹；否则直接渲染
                      if (hasTooltip) {
                          return (
                      <Tooltip key={idx} delayDuration={120}>
                        <TooltipTrigger asChild>
                          {rectElement}
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs rounded-md border border-gray-200 bg-white p-3 text-xs leading-relaxed text-gray-900 shadow-md">
                          {tooltipContent}
                        </TooltipContent>
                      </Tooltip>
                      );
                        }

                      return rectElement;
                      })}

                      {/* 额外 SVG（绘制框等） */}
                      {interactionHook.renderAdditionalSvgElements?.(pageIdx)}
                    </svg>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PdfRenderer;
export type { ContentBlock, BlockInteractionHook };
