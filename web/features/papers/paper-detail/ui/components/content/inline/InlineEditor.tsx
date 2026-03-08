"use client";

import React, { useCallback, useEffect, useLayoutEffect, useState, forwardRef } from 'react';
import { useEditor, EditorContent, type Editor as TiptapEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import { Extension, InputRule, Mark, mergeAttributes } from '@tiptap/core';
import HardBreak from '@tiptap/extension-hard-break'

import { cn } from '@/lib/utils';
import {
  InlineNode,
  MultilingualInlineContent,
  RendererLanguage,
  TextNode,
  LinkNode,
  InlineMathNode,
  CitationNode,
  FigureRefNode,
  TableRefNode,
  SectionRefNode,
  EquationRefNode,
  FootnoteNode,
  TextStyle as InlineTextStyle
} from '@/features/papers/paper-detail/domain/inline-types';
import { ReferenceSelector } from './ReferenceSelector';
import { StructuredReference } from '@/features/papers/shared/domain';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Palette,
  Highlighter,
  Link as LinkIcon,
  FileText,
  Image,
  Table,
  Sigma,
  FileText as FileTextIcon,
  StickyNote,
  X
} from 'lucide-react';
import MarkdownIt from 'markdown-it'
const md = new MarkdownIt({
  html: false,
  breaks: true,   // ✅ 支持换行 -> <br>
  linkify: true,
})

// 禁用所有 block 语法
md.disable([
  'heading',
  'lheading',
  'hr',
  'blockquote',
  'list',
  'table',
  'code',
])
const InlineMarkdownInput = Extension.create({
  name: 'inlineMarkdownInput',

  addInputRules() {
    return [
      // **bold**
      new InputRule({
        find: /(?:^|\s)\*\*([^*]+)\*\*$/,
        handler: ({ range, match, chain }) => {
          const full = match[0]
          const text = match[1]
          const from = range.to - full.length
          const to = range.to

          chain()
            .deleteRange({ from, to })
            .insertContent(text)
            .setTextSelection({ from, to: from + text.length })
            .toggleBold()
            .run()

          chain().setTextSelection(from + text.length).run()
        },
      }),

      // *italic*
      new InputRule({
        find: /(?:^|\s)\*([^*]+)\*$/,
        handler: ({ range, match, chain }) => {
          const full = match[0]
          const text = match[1]
          const from = range.to - full.length
          const to = range.to

          chain()
            .deleteRange({ from, to })
            .insertContent(text)
            .setTextSelection({ from, to: from + text.length })
            .toggleItalic()
            .run()

          chain().setTextSelection(from + text.length).run()
        },
      }),

      // `code`
      new InputRule({
        find: /`([^`]+)`$/,
        handler: ({ range, match, chain }) => {
          const full = match[0]
          const text = match[1]
          const from = range.to - full.length
          const to = range.to

          chain()
            .deleteRange({ from, to })
            .insertContent(text)
            .setTextSelection({ from, to: from + text.length })
            .toggleCode()
            .run()

          chain().setTextSelection(from + text.length).run()
        },
      }),
    ]
  },
})
// 自定义扩展 - 使用 Mark 替代 Highlight.extend 来避免冲突
const InlineMath = Mark.create({
  name: 'inlineMath',
  addAttributes() {
    return {
      latex: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="inline-math"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'inline-math' }, HTMLAttributes), `$${HTMLAttributes.latex || ''}$`];
  },
});

const Citation = Mark.create({
  name: 'citation',
  addAttributes() {
    return {
      referenceIds: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="citation"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'citation' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

const FigureRef = Mark.create({
  name: 'figureRef',
  addAttributes() {
    return {
      figureId: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="figure-ref"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'figure-ref' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

const TableRef = Mark.create({
  name: 'tableRef',
  addAttributes() {
    return {
      tableId: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="table-ref"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'table-ref' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

const SectionRef = Mark.create({
  name: 'sectionRef',
  addAttributes() {
    return {
      sectionId: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="section-ref"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'section-ref' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

const EquationRef = Mark.create({
  name: 'equationRef',
  addAttributes() {
    return {
      equationId: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="equation-ref"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'equation-ref' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

const Footnote = Mark.create({
  name: 'footnote',
  addAttributes() {
    return {
      id: {
        default: null,
      },
      content: {
        default: null,
      },
      displayText: {
        default: null,
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-type="footnote"]',
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes({ 'data-type': 'footnote' }, HTMLAttributes), HTMLAttributes.displayText || ''];
  },
});

// 编辑器配置接口
export interface InlineEditorProps {
  value?: InlineNode[];
  onChange?: (value: InlineNode[]) => void;
  placeholder?: string;
  className?: string;
  editable?: boolean;
  lang?: RendererLanguage;
  enableReferences?: boolean;
  enableFootnotes?: boolean;
  maxHeight?: number;
  minHeight?: number;
  autoFocus?: boolean;
  references?: StructuredReference[];
  blocks?: any[];
  onReferenceSelect?: (type: 'citation' | 'figure' | 'table' | 'equation' | 'section', ids: string[]) => void;
  onFootnoteInsert?: (content: string, displayText: string) => void;
}

// 工具栏按钮组件
interface ToolbarButtonProps {
  onClick: (e?: React.MouseEvent) => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
  className?: string;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ onClick, isActive, disabled, children, title, className }) => (
  <button
    type="button"
    onMouseDown={(e) => {
      e.preventDefault();
      e.stopPropagation();
    }}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick(e);
    }}
    disabled={disabled}
    title={title}
    className={cn(
      'inline-flex items-center justify-center rounded-md p-2 text-sm font-medium transition-colors',
      'hover:bg-accent hover:text-accent-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      'disabled:pointer-events-none disabled:opacity-50',
      isActive && 'bg-accent text-accent-foreground',
      className
    )}
  >
    {children}
  </button>
);

// 颜色选择器组件
interface ColorPickerProps {
  value?: string;
  onChange: (color: string | null) => void;
  title: string;
  colors: string[];
  icon: React.ReactNode;
}

const ColorPicker: React.FC<ColorPickerProps & { pickerType: string; editor: TiptapEditor | null }> = ({ value, onChange, title, colors, icon, pickerType, editor }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const savedSelectionRef = React.useRef<any>(null);

  // 点击外部关闭下拉菜单
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // 安全地获取颜色值
  const safeValue = value || '';
  const displayColor = safeValue === 'transparent' || safeValue === '' ? 'transparent' : safeValue;

  const handleColorSelect = (color: string | null) => {
    try {
      // 关闭选择器
      setIsOpen(false);

      // 调用 onChange 并传递颜色
      onChange(color);
    } catch (error) {
      // 颜色选择失败
    }
  };

  const handleOpen = () => {
    // 保存当前选区
    if (editor && !editor.isDestroyed) {
      try {
        savedSelectionRef.current = editor.state.selection;
      } catch (error) {
        // 保存选区失败
      }
    }
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative" ref={pickerRef}>
      <ToolbarButton onClick={handleOpen} title={title}>
        <div className="flex items-center gap-1">
          <div
            className="w-3 h-3 rounded border border-border"
            style={{ backgroundColor: displayColor }}
          />
          {icon}
        </div>
      </ToolbarButton>
      {isOpen && (
        <div
          className="absolute top-full left-0 mt-1 p-2 bg-popover border border-border rounded-md shadow-lg z-100 min-w-[200px]"
          onMouseDown={(e) => {
            // 阻止颜色选择器的鼠标按下事件冒泡，防止编辑器失去焦点
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div className="grid grid-cols-6 gap-1 mb-2">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleColorSelect(color);
                }}
                className="w-6 h-6 rounded border border-border hover:scale-110 transition-transform"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleColorSelect(null);
            }}
            className="w-full px-2 py-1 text-xs bg-muted hover:bg-muted/80 rounded"
          >
            默认
          </button>
        </div>
      )}
    </div>
  );
};

// 主编辑器组件
export const InlineEditor = forwardRef<HTMLDivElement, InlineEditorProps>(({
  value = [],
  onChange,
  placeholder = '输入内容...',
  className,
  editable = true,
  lang = 'en',
  enableReferences = false,
  enableFootnotes = false,
  maxHeight = 200,
  minHeight = 80,
  autoFocus = false,
  references = [],
  blocks = [],
  onReferenceSelect,
  onFootnoteInsert
}, ref) => {
  const [editor, setEditor] = useState<TiptapEditor | null>(null);
  const [isInternalUpdate, setIsInternalUpdate] = useState(false);

  // 将 InlineNode[] 转换为 HTML
  const inlineNodesToHtml = useCallback((nodes: InlineNode[]): string => {
    return nodes.map(node => {
      switch (node.type) {
        case 'text':
          const textNode = node as TextNode;
          const style = textNode.style || {};
          const escapeHtml = (s: string) =>
            s
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')

          let html = escapeHtml(textNode.content).replace(/\n/g, '<br/>')


          // 应用样式
          if (style.bold) html = `<strong>${html}</strong>`;
          if (style.italic) html = `<em>${html}</em>`;
          if (style.underline) html = `<u>${html}</u>`;
          if (style.strikethrough) html = `<s>${html}</s>`;
          if (style.code) html = `<code>${html}</code>`;

          // 应用颜色
          const styleAttrs: string[] = [];
          if (style.color) styleAttrs.push(`color: ${style.color}`);
          if (style.backgroundColor) styleAttrs.push(`background-color: ${style.backgroundColor}`);

          if (styleAttrs.length > 0) {
            html = `<span style="${styleAttrs.join('; ')}">${html}</span>`;
          }

          return html;

        case 'link':
          const linkNode = node as LinkNode;
          const childrenHtml = inlineNodesToHtml(linkNode.children);
          return `<a href="${linkNode.url}"${linkNode.title ? ` title="${linkNode.title}"` : ''} target="_blank" rel="noopener noreferrer">${childrenHtml}</a>`;

        case 'inline-math':
          const mathNode = node as InlineMathNode;
          return `<span data-type="inline-math" data-latex="${mathNode.latex}">$${mathNode.latex}$</span>`;

        case 'citation':
          const citationNode = node as CitationNode;
          return `<span data-type="citation" data-reference-ids="${citationNode.referenceIds.join(',')}" data-display-text="${citationNode.displayText}">${citationNode.displayText}</span>`;

        case 'figure-ref':
          const figureRefNode = node as FigureRefNode;
          return `<span data-type="figure-ref" data-figure-id="${figureRefNode.figureId}" data-display-text="${figureRefNode.displayText}">${figureRefNode.displayText}</span>`;

        case 'table-ref':
          const tableRefNode = node as TableRefNode;
          return `<span data-type="table-ref" data-table-id="${tableRefNode.tableId}" data-display-text="${tableRefNode.displayText}">${tableRefNode.displayText}</span>`;

        case 'section-ref':
          const sectionRefNode = node as SectionRefNode;
          return `<span data-type="section-ref" data-section-id="${sectionRefNode.sectionId}" data-display-text="${sectionRefNode.displayText}">${sectionRefNode.displayText}</span>`;

        case 'equation-ref':
          const equationRefNode = node as EquationRefNode;
          return `<span data-type="equation-ref" data-equation-id="${equationRefNode.equationId}" data-display-text="${equationRefNode.displayText}">${equationRefNode.displayText}</span>`;

        case 'footnote':
          const footnoteNode = node as FootnoteNode;
          return `<span data-type="footnote" data-footnote-id="${footnoteNode.id}" data-content="${footnoteNode.content}" data-display-text="${footnoteNode.displayText}">${footnoteNode.displayText}</span>`;

        default:
          return '';
      }
    }).join('');
  }, []);

  // 将 HTML 转换为 InlineNode[]
  const htmlToInlineNodes = useCallback((html: string): InlineNode[] => {
    if (typeof window === 'undefined') {
      return [{ type: 'text', content: '' }];
    }

    if (!html || html.trim() === '') {
      return [{ type: 'text', content: '' }];
    }

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    const applyStyle = (nodes: InlineNode[], style: Partial<InlineTextStyle>): InlineNode[] => {
      if (!style || Object.keys(style).length === 0) {
        return nodes;
      }

      return nodes.map((node) => {
        if (node.type !== 'text') {
          return node;
        }

        return {
          ...node,
          style: {
            ...(node.style || {}),
            ...style,
          },
        };
      });
    };

    const normalizeCssValue = (value?: string | null): string | undefined => {
      if (!value) {
        return undefined;
      }
      return value.trim();
    };

    const extractStyleFromAttribute = (style: string | null): Partial<InlineTextStyle> => {
      if (!style) {
        return {};
      }

      const colorMatch = style.match(/color:\s*([^;]+)/i);
      const bgMatch = style.match(/background-color:\s*([^;]+)/i);

      const extracted: Partial<InlineTextStyle> = {};

      if (colorMatch) {
        extracted.color = colorMatch[1].trim();
      }

      if (bgMatch) {
        extracted.backgroundColor = bgMatch[1].trim();
      }

      return extracted;
    };

    const processNode = (element: Node | null | undefined): InlineNode[] => {
      if (!element || typeof (element as Node).nodeType !== 'number') {
        return [];
      }

      if (element.nodeType === Node.TEXT_NODE) {
        const textContent = element.textContent ?? '';
        if (textContent.trim() === '') {
          return [];
        }
        return [
          {
            type: 'text',
            content: textContent,
          },
        ];
      }

      if (element.nodeType !== Node.ELEMENT_NODE) {
        return [];
      }

      const el = element as HTMLElement;
      const tagName = (el.tagName || '').toLowerCase();

      const childNodes = Array.from(el.childNodes).flatMap((child) => processNode(child));

      switch (tagName) {
        case 'strong':
        case 'b':
          return applyStyle(childNodes, { bold: true });
        case 'em':
        case 'i':
          return applyStyle(childNodes, { italic: true });
        case 'u':
          return applyStyle(childNodes, { underline: true });
        case 's':
        case 'strike':
          return applyStyle(childNodes, { strikethrough: true });
        case 'code':
          return applyStyle(childNodes, { code: true });
        case 'mark': {
          const backgroundColor = normalizeCssValue(el.getAttribute('data-color'))
            || normalizeCssValue(el.style.backgroundColor)
            || extractStyleFromAttribute(el.getAttribute('style')).backgroundColor;
          return applyStyle(childNodes, backgroundColor ? { backgroundColor } : {});
        }
        case 'a': {
          return [
            {
              type: 'link',
              url: el.getAttribute('href') || '',
              title: el.getAttribute('title') || undefined,
              children: childNodes,
            },
          ];
        }
        case 'span': {
          const dataType = el.getAttribute('data-type');
          if (dataType) {
            switch (dataType) {
              case 'inline-math':
                return [
                  {
                    type: 'inline-math',
                    latex: el.getAttribute('data-latex') || '',
                  },
                ];
              case 'citation': {
                const refIds = el.getAttribute('data-reference-ids');
                return [
                  {
                    type: 'citation',
                    referenceIds: refIds ? refIds.split(',') : [],
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
              }
              case 'figure-ref':
                return [
                  {
                    type: 'figure-ref',
                    figureId: el.getAttribute('data-figure-id') || '',
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
              case 'table-ref':
                return [
                  {
                    type: 'table-ref',
                    tableId: el.getAttribute('data-table-id') || '',
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
              case 'section-ref':
                return [
                  {
                    type: 'section-ref',
                    sectionId: el.getAttribute('data-section-id') || '',
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
              case 'equation-ref':
                return [
                  {
                    type: 'equation-ref',
                    equationId: el.getAttribute('data-equation-id') || '',
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
              case 'footnote':
                return [
                  {
                    type: 'footnote',
                    id: el.getAttribute('data-footnote-id') || '',
                    content: el.getAttribute('data-content') || '',
                    displayText: el.getAttribute('data-display-text') || '',
                  },
                ];
            }
          }

          const inlineStyle = extractStyleFromAttribute(el.getAttribute('style'));
          const markAttr = normalizeCssValue(el.getAttribute('mark'));
          const styleToApply: Partial<InlineTextStyle> = {
            ...inlineStyle,
          };

          if (normalizeCssValue(el.style.color)) {
            styleToApply.color = normalizeCssValue(el.style.color);
          }

          if (normalizeCssValue(el.style.backgroundColor)) {
            styleToApply.backgroundColor = normalizeCssValue(el.style.backgroundColor);
          }

          if (markAttr) {
            styleToApply.backgroundColor = markAttr;
          }

          return applyStyle(childNodes, styleToApply);
        }
        case 'br':
          return [
            {
              type: 'text',
              content: '\n',
            },
          ];
        default:
          return childNodes;
      }
    };

    const nodes = Array.from(tempDiv.childNodes).flatMap((child) => processNode(child));

    return nodes.length > 0 ? nodes : [{ type: 'text', content: '' }];
  }, []);

  // 初始化编辑器
  const editorInstance = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // 禁用标题，这是块级元素
        listItem: false, // 禁用列表项，这是块级元素
        bulletList: false, // 禁用无序列表，这是块级元素
        orderedList: false, // 禁用有序列表，这是块级元素
        blockquote: false, // 禁用引用块
        codeBlock: false, // 禁用代码块
        horizontalRule: false, // 禁用分割线
        link: false, // 禁用 StarterKit 中的 Link 扩展，避免重复
      }),
        HardBreak.extend({
      addKeyboardShortcuts() {
        return {
          Enter: () => this.editor.commands.setHardBreak(),
          'Shift-Enter': () => this.editor.commands.setHardBreak(),
        }
      },
    }),
      InlineMarkdownInput,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 underline underline-offset-2 hover:text-blue-500',
        },
      }),
      TextStyle,
      Color.configure({
        types: ['textStyle'],
      }),
      Highlight.configure({
        multicolor: true,
        HTMLAttributes: {
          class: 'highlight',
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['textStyle'],
        defaultAlignment: 'left',
      }),
      Placeholder.configure({
        placeholder,
      }),
      CharacterCount,
      // 自定义扩展
      InlineMath,
      Citation,
      FigureRef,
      TableRef,
      SectionRef,
      EquationRef,
      Footnote,
    ],
    content: inlineNodesToHtml(value),
    editable,
    autofocus: autoFocus,
    immediatelyRender: false, // 完全禁用 SSR 渲染以避免水合问题
    onUpdate: ({ editor }) => {
      try {
        // 先重置内部更新标志
        if (isInternalUpdate) {
          setIsInternalUpdate(false);
        }

        // 即使是内部更新，也需要触发 onChange 来保存最新状态
        if (onChange) {
          const html = editor.getHTML();
          // 添加额外的错误处理
          if (html && html.trim() !== '') {
            const inlineNodes = htmlToInlineNodes(html);
            if (inlineNodes && inlineNodes.length > 0) {
              onChange(inlineNodes);
            }
          }
        }
      } catch (error) {
        // 编辑器更新时出错
        // 重置内部更新标志，防止后续操作被阻止
        if (isInternalUpdate) {
          setIsInternalUpdate(false);
        }
      }
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm max-w-none focus:outline-none',
          'min-h-[80px] max-h-[200px] overflow-y-auto',
          'px-3 py-2 border border-border rounded-md bg-background',
          'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
          className
        ),
        style: `min-height: ${minHeight}px; max-height: ${maxHeight}px;`,
      },

      handlePaste(view, event) {
        const text = event.clipboardData?.getData('text/plain')
        if (!text) return false

        // 只在「看起来像 markdown」时拦截
        const looksLikeMarkdown =
          /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\n)/.test(text)

        if (!looksLikeMarkdown) return false

        event.preventDefault()

        const html = md.renderInline(text)
        editorInstance?.chain().focus().insertContent(html).run()

        return true
      },
    },

  });

  useEffect(() => {
    setEditor(editorInstance);
  }, [editorInstance]);

  // 外部值变化时更新编辑器内容
  useEffect(() => {
    if (editorInstance) {
      const currentHtml = editorInstance.getHTML();
      const newHtml = inlineNodesToHtml(value);
      // 只有当编辑器没有焦点且内容确实不同时才更新
      // 或者当编辑器为空且外部有内容时才更新（初始化情况）
      if (!editorInstance.isFocused && currentHtml !== newHtml && currentHtml !== '<p></p>') {
        editorInstance.commands.setContent(newHtml);
      }
    }
  }, [value, editorInstance, inlineNodesToHtml]);

  // 自动调整高度
  useLayoutEffect(() => {
    if (editorInstance) {
      const editorElement = editorInstance.options.element;
      if (editorElement) {
        // 监听内容变化并调整高度
        const updateHeight = () => {
          const scrollHeight = (editorElement as HTMLElement).scrollHeight;
          const newHeight = Math.max(minHeight, Math.min(maxHeight, scrollHeight));
          (editorElement as HTMLElement).style.height = `${newHeight}px`;
        };

        // 初始设置高度
        updateHeight();

        // 监听输入事件
        editorInstance.on('update', updateHeight);
        editorInstance.on('transaction', updateHeight);

        return () => {
          editorInstance.off('update', updateHeight);
          editorInstance.off('transaction', updateHeight);
        };
      }
    }
  }, [editorInstance, minHeight, maxHeight]);

  // 预定义颜色
  const textColors = [
    '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#6b7280'
  ];

  const bgColors = [
    '#fef2f2', '#fff7ed', '#fefce8', '#f0fdf4', '#ecfeff', '#eff6ff', '#f5f3ff', '#fdf4ff', '#f9fafb'
  ];

  if (!editorInstance) {
    return (
      <div
        ref={ref}
        className={cn(
          'min-h-20 max-h-[200px] px-3 py-2 border border-border rounded-md bg-background',
          'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
          className
        )}
        style={{ minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
      >
        <div className="animate-pulse bg-muted h-4 w-3/4 rounded mb-2"></div>
        <div className="animate-pulse bg-muted h-4 w-1/2 rounded"></div>
      </div>
    );
  }

  return (
    <div ref={ref} className="space-y-2">
      {/* 工具栏 */}
      <div className="flex flex-wrap items-center gap-1 p-2 border border-border rounded-md bg-muted/50">
        {/* 文本样式 */}
        <ToolbarButton
          onClick={() => {
            if (!editorInstance || editorInstance.isDestroyed) return;
            setIsInternalUpdate(true);
            editorInstance.chain().focus().toggleBold().run();
          }}
          isActive={editorInstance.isActive('bold')}
          title="粗体 (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => {
            if (!editorInstance || editorInstance.isDestroyed) return;
            setIsInternalUpdate(true);
            editorInstance.chain().focus().toggleItalic().run();
          }}
          isActive={editorInstance.isActive('italic')}
          title="斜体 (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => {
            if (!editorInstance || editorInstance.isDestroyed) return;
            setIsInternalUpdate(true);
            editorInstance.chain().focus().toggleUnderline().run();
          }}
          isActive={editorInstance.isActive('underline')}
          title="下划线 (Ctrl+U)"
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => {
            if (!editorInstance || editorInstance.isDestroyed) return;
            setIsInternalUpdate(true);
            editorInstance.chain().focus().toggleStrike().run();
          }}
          isActive={editorInstance.isActive('strike')}
          title="删除线"
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => {
            if (!editorInstance || editorInstance.isDestroyed) return;
            setIsInternalUpdate(true);
            editorInstance.chain().focus().toggleCode().run();
          }}
          isActive={editorInstance.isActive('code')}
          title="行内代码"
        >
          <Code className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-6 bg-border" />

        {/* 公式工具 */}
        <ToolbarButton
          onClick={() => {
            if (editorInstance) {
              const latex = window.prompt('请输入 LaTeX 公式:');
              if (latex) {
                setIsInternalUpdate(true);
                editorInstance.chain().insertContent(`<span data-type="inline-math" data-latex="${latex}">$${latex}$</span>`).run();
              }
            }
          }}
          title="插入公式"
        >
          <Sigma className="h-4 w-4" />
        </ToolbarButton>

        {/* 代码工具 */}
        <ToolbarButton
          onClick={() => {
            if (editorInstance) {
              setIsInternalUpdate(true);
              editorInstance.chain().toggleCode().run();
            }
          }}
          isActive={editorInstance?.isActive('code')}
          title="行内代码"
        >
          <Code className="h-4 w-4" />
        </ToolbarButton>

        <div className="w-px h-6 bg-border" />

        {/* 颜色选择 */}
        <div className="flex items-center gap-1">
          <ColorPicker
            pickerType="text"
            editor={editorInstance}
            value={editorInstance?.getAttributes('textStyle')?.color || ''}
            onChange={(color) => {
              if (!editorInstance || editorInstance.isDestroyed) {
                return;
              }

              try {
                setIsInternalUpdate(true);

                // 确保编辑器有焦点
                editorInstance.commands.focus();

                // 检查是否有选中的文本
                const { from, to } = editorInstance.state.selection;
                const hasSelection = from !== to;

                if (!hasSelection) {
                  setIsInternalUpdate(false);
                  return;
                }

                // 应用或移除颜色
                if (color && color !== '') {
                  editorInstance.chain().focus().setColor(color).run();
                } else {
                  editorInstance.chain().focus().unsetColor().run();
                }
              } catch (error) {
                // 设置文字颜色失败
                setIsInternalUpdate(false);
              }
            }}
            title="文字颜色"
            colors={textColors}
            icon={<Palette className="h-3 w-3" />}
          />

          <ColorPicker
            pickerType="background"
            editor={editorInstance}
            value={editorInstance?.getAttributes('highlight')?.color || ''}
            onChange={(color) => {
              if (!editorInstance || editorInstance.isDestroyed) {
                return;
              }

              try {
                setIsInternalUpdate(true);

                // 确保编辑器有焦点
                editorInstance.commands.focus();

                // 检查是否有选中的文本
                const { from, to } = editorInstance.state.selection;
                const hasSelection = from !== to;

                if (!hasSelection) {
                  setIsInternalUpdate(false);
                  return;
                }

                // 应用或移除背景颜色
                if (color && color !== '') {
                  editorInstance.chain().focus().setHighlight({ color }).run();
                } else {
                  editorInstance.chain().focus().unsetHighlight().run();
                }
              } catch (error) {
                // 设置背景颜色失败
                setIsInternalUpdate(false);
              }
            }}
            title="背景颜色"
            colors={bgColors}
            icon={<Highlighter className="h-3 w-3" />}
          />
        </div>

        <div className="w-px h-6 bg-border" />

        {/* 链接 */}
        <ToolbarButton
          onClick={() => {
            if (!editorInstance) return;
            const url = window.prompt('请输入链接地址:');
            if (url) {
              setIsInternalUpdate(true);
              editorInstance.chain().setLink({ href: url }).run();
            }
          }}
          isActive={editorInstance.isActive('link')}
          title="插入链接"
        >
          <LinkIcon className="h-4 w-4" />
        </ToolbarButton>

        {/* 引用功能 */}
        {enableReferences && (
          <>
            <div className="w-px h-6 bg-border" />
            <ReferenceSelector
              type="citation"
              references={references}
              onSelect={(ids) => {
                if (ids.length > 0 && editorInstance) {
                  const citationNode: CitationNode = {
                    type: 'citation',
                    referenceIds: ids,
                    displayText: ids.length === 1 ? `[${ids[0]}]` : `[${ids.join(', ')}]`
                  };
                  setIsInternalUpdate(true);
                  editorInstance.chain().insertContent(`<span data-type="citation" data-reference-ids="${ids.join(',')}" data-display-text="${citationNode.displayText}">${citationNode.displayText}</span>`).run();
                }
              }}
            />
            <ReferenceSelector
              type="figure"
              blocks={blocks?.filter(b => b.type === 'figure')}
              onSelect={(ids) => {
                if (ids.length > 0 && editorInstance) {
                  const figureId = ids[0];
                  const figureNode: FigureRefNode = {
                    type: 'figure-ref',
                    figureId,
                    displayText: `Figure ${blocks?.find(b => b.id === figureId)?.number || '?'}`
                  };
                  setIsInternalUpdate(true);
                  editorInstance.chain().insertContent(`<span data-type="figure-ref" data-figure-id="${figureId}" data-display-text="${figureNode.displayText}">${figureNode.displayText}</span>`).run();
                }
              }}
            />
            <ReferenceSelector
              type="table"
              blocks={blocks?.filter(b => b.type === 'table')}
              onSelect={(ids) => {
                if (ids.length > 0 && editorInstance) {
                  const tableId = ids[0];
                  const tableNode: TableRefNode = {
                    type: 'table-ref',
                    tableId,
                    displayText: `Table ${blocks?.find(b => b.id === tableId)?.number || '?'}`
                  };
                  setIsInternalUpdate(true);
                  editorInstance.chain().insertContent(`<span data-type="table-ref" data-table-id="${tableId}" data-display-text="${tableNode.displayText}">${tableNode.displayText}</span>`).run();
                }
              }}
            />
            <ReferenceSelector
              type="equation"
              blocks={blocks?.filter(b => b.type === 'math')}
              onSelect={(ids) => {
                if (ids.length > 0 && editorInstance) {
                  const equationId = ids[0];
                  const equationNode: EquationRefNode = {
                    type: 'equation-ref',
                    equationId,
                    displayText: `Equation (${blocks?.find(b => b.id === equationId)?.number || '?'})`
                  };
                  setIsInternalUpdate(true);
                  editorInstance.chain().insertContent(`<span data-type="equation-ref" data-equation-id="${equationId}" data-display-text="${equationNode.displayText}">${equationNode.displayText}</span>`).run();
                }
              }}
            />
            <ReferenceSelector
              type="section"
              blocks={blocks?.filter(b => b.type === 'heading')}
              onSelect={(ids) => {
                if (ids.length > 0 && editorInstance) {
                  const sectionId = ids[0];
                  const sectionNode: SectionRefNode = {
                    type: 'section-ref',
                    sectionId,
                    displayText: `Section ${blocks?.find(b => b.id === sectionId)?.number || ''}`
                  };
                  setIsInternalUpdate(true);
                  editorInstance.chain().insertContent(`<span data-type="section-ref" data-section-id="${sectionId}" data-display-text="${sectionNode.displayText}">${sectionNode.displayText}</span>`).run();
                }
              }}
            />
          </>
        )}

        {/* 脚注功能 */}
        {enableFootnotes && (
          <>
            <div className="w-px h-6 bg-border" />
            <ToolbarButton
              onClick={() => {
                if (!editorInstance) return;
                const content = window.prompt('请输入脚注内容:');
                const displayText = window.prompt('请输入脚注显示编号 (可选):') || '1';
                if (content) {
                  onFootnoteInsert?.(content, displayText);
                }
              }}
              title="插入脚注"
            >
              <StickyNote className="h-4 w-4" />
            </ToolbarButton>
          </>
        )}
      </div>

      {/* 编辑器内容 */}
      <EditorContent editor={editorInstance} />
    </div>
  );
});

InlineEditor.displayName = 'InlineEditor';