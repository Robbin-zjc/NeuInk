'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { ContentBlock } from '../components/PdfRenderer';
import { getHttpClient } from '@/api/httpClient';
import { getImageUrl } from '../config/storage';

// 从 domain 导入 Section 类型，避免重复定义
import type { Section } from '@/features/papers/shared/domain';

// 定义转换后的块类型（对齐后端模型字段：尽量用 null，不用 undefined）
export interface ConvertedBlock {
  id: string;
  type: string;
  content?: any;
  level?: number | null;
  align?: string | null;
  src?: string | null;
  alt?: string | null;
  caption?: any;
  width?: string | null;
  height?: string | null;
  latex?: string | null;
  label?: string | null;
  number?: string | null;
  language?: string | null;
  code?: string | null;
  show_line_numbers?: boolean;
  items?: any[];
  start?: number;
  author?: string | null;
  description?: any;
  uploaded_filename?: string | null;
  [key: string]: any;
}

interface UsePdfBlockToSectionProps {
  paperId: string;
  paperType: 'user' | 'public';
  initialSections?: Section[]; // 添加初始章节状态
}

type InlineNode =
  | { type: 'text'; content: string }
  | { type: 'inline-math'; latex: string };

const newClientId = () => {
  // 优先使用原生 UUID，保证低碰撞
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `block_${crypto.randomUUID()}`;
  }
  // fallback
  return `block_${Date.now()}_${Math.random().toString(36).slice(2)}`;
};

export const usePdfBlockToSection = ({ paperId, paperType, initialSections }: UsePdfBlockToSectionProps) => {
  const [sections, setSections] = useState<Section[]>(initialSections || []);
  const [loading, setLoading] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<ContentBlock | null>(null);
  const [showSectionSelector, setShowSectionSelector] = useState(false);
  const [converting, setConverting] = useState(false);

  // ============ ✅ inline math helpers（全分支统一复用） ============

  const stripMathDelimiters = (latex: string): string => {
    if (!latex) return '';
    let s = latex.trim();

    // $$ ... $$
    s = s.replace(/^\s*\$\$\s*/, '').replace(/\s*\$\$\s*$/, '');

    // \[ ... \]
    s = s.replace(/^\s*\\\[\s*/, '').replace(/\s*\\\]\s*$/, '');

    // \( ... \)
    s = s.replace(/^\s*\\\(\s*/, '').replace(/\s*\\\)\s*$/, '');

    // $ ... $（只在首尾都出现时才剥离）
    if (s.startsWith('$') && s.endsWith('$') && s.length >= 2) {
      s = s.substring(1, s.length - 1).trim();
    }

    return s.trim();
  };

  const INLINE_MATH_PATTERN = /(\$[^$]+\$|\\\([^)]*\\\))/g;

  const parseInlineMathOnly = (text: string): InlineNode[] => {
    if (!text) return [];

    const parts = text.split(INLINE_MATH_PATTERN);
    const nodes: InlineNode[] = [];

    for (const part of parts) {
      if (!part) continue;

      // $...$
      if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
        const latex = stripMathDelimiters(part);
        if (latex) nodes.push({ type: 'inline-math', latex });
        continue;
      }

      // \( ... \)
      if (part.startsWith('\\(') && part.endsWith('\\)')) {
        const latex = stripMathDelimiters(part);
        if (latex) nodes.push({ type: 'inline-math', latex });
        continue;
      }

      // 普通文本
      nodes.push({ type: 'text', content: part });
    }

    // 合并相邻文本节点
    const merged: InlineNode[] = [];
    for (const node of nodes) {
      const last = merged[merged.length - 1];
      if (last && node.type === 'text' && last.type === 'text') {
        last.content += node.content;
      } else {
        merged.push(node);
      }
    }

    // 去掉纯空白文本节点
    return merged.filter((n) => !(n.type === 'text' && !n.content.trim()));
  };

  const multilingualEn = (nodes: InlineNode[] | null) => ({ en: nodes && nodes.length ? nodes : null, zh: null });

  // ============ 获取论文章节列表 ============

  const fetchSections = useCallback(async () => {
    if (!paperId) return;

    setLoading(true);
    try {
      const httpClient = getHttpClient();
      const response = await httpClient.get(`/${paperType}-papers/${paperId}`);

      const paperData = response.data;
      const sectionsData = paperData?.sections || [];
      setSections(sectionsData);
    } catch (error: any) {
      toast.error('获取章节列表失败');
    } finally {
      setLoading(false);
    }
  }, [paperId, paperType]);

  useEffect(() => {
    // 如果有初始章节，则不立即获取
    if (!initialSections || initialSections.length === 0) {
      fetchSections();
    }
  }, [fetchSections, initialSections]);

  // 处理块悬停
  const handleBlockHover = useCallback((block: ContentBlock, index: number) => {
    setSelectedBlock(block);
  }, []);

  // 处理添加到章节按钮点击
  const handleAddToSection = useCallback((block: ContentBlock) => {
    if (!block) return;
    setSelectedBlock(block);
    setShowSectionSelector(true);
  }, []);

  // ============ ✅ 转换 ContentBlock -> ConvertedBlock（对齐 Python 逻辑） ============

  const convertContentBlock = useCallback(
    (block: ContentBlock): ConvertedBlock | null => {
      if (!block || !block.type) return null;

      try {
        // ---- text ----
        if (block.type === 'text') {
          const textLevel = (block as any).text_level ?? 0;
          const textContent = ((block as any).text || '').trim();
          if (!textContent) return null;

          // heading
          if (typeof textLevel === 'number' && textLevel >= 1) {
            return {
              id: newClientId(),
              type: 'heading',
              level: textLevel,
              content: multilingualEn(parseInlineMathOnly(textContent)),
              number: null,
            };
          }

          // paragraph
          return {
            id: newClientId(),
            type: 'paragraph',
            content: multilingualEn(parseInlineMathOnly(textContent)),
            align: 'left',
          };
        }

        // ---- image ----
        if (block.type === 'image') {
          const imgPath = (((block as any).img_path || '') as string).trim();
          if (!imgPath) return null;

          const src = getImageUrl(imgPath, paperId);

          const captionList = (block as any).image_caption || [];
          const captionStr =
            Array.isArray(captionList) && captionList.length > 0 ? String(captionList[0] ?? '').trim() : '';

          return {
            id: newClientId(),
            type: 'figure',
            src,
            alt: null,
            number: null,
            caption: captionStr ? multilingualEn(parseInlineMathOnly(captionStr)) : multilingualEn(null),
            description: null,
            width: null,
            height: null,
            uploaded_filename: null,
          };
        }

        // ---- table ----
        if (block.type === 'table') {
          const tableBody = (((block as any).table_body || '') as string).trim();
          const captionList = (block as any).table_caption || [];
          const captionStr =
            Array.isArray(captionList) && captionList.length > 0 ? String(captionList[0] ?? '').trim() : '';

          if (!tableBody && !captionStr) return null;

          return {
            id: newClientId(),
            type: 'table',
            number: null,
            caption: captionStr ? multilingualEn(parseInlineMathOnly(captionStr)) : multilingualEn(null),
            content: tableBody, // TableBlock.content (HTML)
            description: null,
          };
        }

        // ---- list ----
        if (block.type === 'list') {
          const listItems: any[] = (block as any).list_items || [];
          const subType: any = (block as any).sub_type;

          const orderedFlag = (block as any).ordered === true;

          const isOrderedBySubtype =
            typeof subType === 'string' &&
            [
              'ordered',
              'order',
              'ol',
              'number',
              'numbered',
              'ordered-list',
              'ordered_list',
            ].includes(subType.toLowerCase());

          const isOrdered = orderedFlag || isOrderedBySubtype;
          const listType = isOrdered ? 'ordered-list' : 'unordered-list';

          const items = listItems
            .filter((item) => typeof item === 'string' && item.trim())
            .map((item: string) => ({
              content: multilingualEn(parseInlineMathOnly(item.trim())),
            }));

          if (items.length === 0) return null;

          const result: ConvertedBlock = {
            id: newClientId(),
            type: listType,
            items,
          };

          if (listType === 'ordered-list') {
            result.start = 1;
          }

          return result;
        }

        // ---- equation ----
        if (block.type === 'equation') {
          const raw = (((block as any).text || '') as string).trim();
          const latex = stripMathDelimiters(raw);
          if (!latex) return null;

          return {
            id: newClientId(),
            type: 'math',
            latex,
            label: null,
            number: null,
          };
        }

        // ---- code ----
        if (block.type === 'code') {
          return {
            id: newClientId(),
            type: 'code',
            language: (block as any).language ?? null,
            code: (block as any).text ?? '',
            caption: null,
            show_line_numbers: false,
          };
        }

        // ---- fallback: unknown -> paragraph（也要支持 inline math） ----
        const textContent = (((block as any).text || '') as string).trim();
        if (textContent) {
          return {
            id: newClientId(),
            type: 'paragraph',
            content: multilingualEn(parseInlineMathOnly(textContent)),
            align: 'left',
          };
        }

        return null;
      } catch {
        // 后备：尽量输出 paragraph（也拆 inline math）
        const textContent = (((block as any).text || '') as string).trim();
        if (textContent) {
          return {
            id: newClientId(),
            type: 'paragraph',
            content: multilingualEn(parseInlineMathOnly(textContent)),
            align: 'left',
          };
        }
        return null;
      }
    },
    [paperId]
  );

  // 添加块到指定章节（带乐观更新）
  const addBlockToSection = useCallback(
    async (block: ContentBlock, sectionId: string) => {
      if (!block || !sectionId) {
        toast.error('参数错误');
        return;
      }

      setConverting(true);
      try {
        const convertedBlock = convertContentBlock(block);
        if (!convertedBlock) {
          toast.error('块格式转换失败');
          return;
        }

        // 乐观更新：立即更新本地状态
        const targetSectionIndex = sections.findIndex(section => section.id === sectionId);
        if (targetSectionIndex === -1) {
          toast.error('找不到目标章节');
          return;
        }

        // 创建更新后的章节列表
        const updatedSections = [...sections];
        const targetSection = { ...updatedSections[targetSectionIndex] };
        // 类型转换：将 ConvertedBlock 转换为 ContentBlock
        const blockToAdd = convertedBlock as any;
        targetSection.blocks = [...(targetSection.blocks || []), blockToAdd];
        updatedSections[targetSectionIndex] = targetSection;

        // 立即更新本地状态
        setSections(updatedSections);
        setShowSectionSelector(false);
        toast.success('已添加到章节');

        // 发送API请求
        const httpClient = getHttpClient();
        await httpClient.post(`/${paperType}-papers/${paperId}/sections/${sectionId}/blocks`, convertedBlock);

        // 成功后刷新数据以确保同步
        await fetchSections();
      } catch (error: any) {
        // 失败时回滚状态
        await fetchSections();
        const errorMsg = error?.response?.data?.message || error?.message || '未知错误';
        toast.error(`添加失败: ${errorMsg}`);
      } finally {
        setConverting(false);
      }
    },
    [paperId, paperType, convertContentBlock, fetchSections, sections]
  );

  // 渲染Tooltip内容（bbox 增加健壮性）
  const renderTooltipContent = useCallback(
    (block: ContentBlock, index: number) => {
      const bbox = Array.isArray((block as any).bbox) ? (block as any).bbox : null;
      const bboxText = bbox ? `[${bbox.map((n: any) => Math.round(Number(n))).join(', ')}]` : 'N/A';

      return (
        <div className="space-y-2">
          <div className="font-semibold">
            <span className="inline-block w-12 text-gray-600">类型：</span>
            <span className="font-mono">{(block as any).type}</span>
          </div>

          <div>
            <span className="inline-block w-12 text-gray-600">坐标：</span>
            <span className="font-mono">{bboxText}</span>
          </div>

          {(block as any).text && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <div className="font-semibold mb-1 text-gray-700">文字：</div>
              <div className="text-xs text-gray-700 line-clamp-3">{(block as any).text}</div>
            </div>
          )}

          <div className="mt-2 pt-2 border-t border-gray-200">
            <button
              className="w-full px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleAddToSection(block);
              }}
              disabled={converting}
            >
              添加到章节
            </button>
          </div>
        </div>
      );
    },
    [handleAddToSection, converting]
  );

  return {
    // 状态
    sections,
    loading,
    selectedBlock,
    showSectionSelector,
    converting,

    // 操作方法
    fetchSections,
    handleBlockHover,
    handleAddToSection,
    addBlockToSection,
    setShowSectionSelector,
    convertContentBlock,

    // BlockInteractionHook接口
    renderTooltipContent,
  };
};
