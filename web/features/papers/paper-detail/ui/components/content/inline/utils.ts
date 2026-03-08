import {
  InlineNode,
  MultilingualInlineContent,
  RendererLanguage,
  TextNode,
  TextStyle,
  isInlineNodeArray,
  isMultilingualInlineContent
} from '@/features/papers/paper-detail/domain/inline-types';

export type InlineRenderable =
  | InlineNode[]
  | InlineNode
  | MultilingualInlineContent
  | string
  | null
  | undefined;

const createTextNode = (content: string, style?: TextStyle): TextNode => ({
  type: 'text',
  content,
  style
});

const coerceToMultilingual = (content: InlineRenderable): MultilingualInlineContent | undefined => {
  if (!content) return undefined;

  if (typeof content === 'string') {
    return { en: [createTextNode(content)] };
  }

  if (isInlineNodeArray(content)) {
    return { en: content };
  }

  if (Array.isArray(content) && content.length > 0 && 'type' in content[0]) {
    return { en: content as InlineNode[] };
  }

  if (isMultilingualInlineContent(content)) {
    return content;
  }

  if (typeof content === 'object' && content !== null) {
    if ('en' in content || 'zh' in content) {
      return content as MultilingualInlineContent;
    }
  }

  return undefined;
};

export interface InlineContentBundle {
  en?: InlineNode[];
  zh?: InlineNode[];
}

export const extractInlineBundle = (content: InlineRenderable): InlineContentBundle => {
  const multilingual = coerceToMultilingual(content);
  if (!multilingual) return {};
  const { en, zh } = multilingual;

  // 过滤掉 null/undefined 节点，但保留所有有效节点
  const filterNodes = (nodes: InlineNode[] | null | undefined): InlineNode[] | undefined => {
    if (nodes === null || nodes === undefined) return undefined;
    const filtered = nodes.filter(isInlineNodeArrayItemValid);
    return filtered.length > 0 ? filtered : undefined;
  };

  return {
    en: filterNodes(en),
    zh: filterNodes(zh)
  };
};

const isInlineNodeArrayItemValid = (node: InlineNode | undefined | null): node is InlineNode => Boolean(node);

export const pickLanguageNodes = (
  bundle: InlineContentBundle,
  lang: RendererLanguage
): {
  primary?: InlineNode[];
  secondary?: InlineNode[];
} => {
  if (lang === 'bilingual') {
    // 双语模式：英文为主，中文为辅
    return {
      primary: bundle.en,
      secondary: bundle.zh
    };
  }

  if (lang === 'zh') {
    // 中文模式：只显示中文
    return { primary: bundle.zh, secondary: undefined };
  }

  // 英文模式：只显示英文
  return { primary: bundle.en, secondary: undefined };
};

export const fallbackMessage = (lang: RendererLanguage, missing: 'primary' | 'secondary'): string => {
  if (missing === 'primary') {
    return lang === 'zh' ? '该组件未配置中文内容' : 'This block has no English translation';
  }

  if (lang === 'zh') {
    return '该组件未提供英文内容';
  }
  if (lang === 'en') {
    return 'This block has no Chinese translation';
  }
  return '该组件未配置中文内容';
};

export const highlightTextSegments = (text: string, query?: string): Array<{ text: string; highlighted: boolean }> => {
  if (!query) {
    return [{ text, highlighted: false }];
  }
  const matcher = new RegExp(`(${escapeRegExp(query)})`, 'gi');
  const segments: Array<{ text: string; highlighted: boolean }> = [];
  let lastIndex = 0;
  text.replace(matcher, (match, _group, offset) => {
    if (offset > lastIndex) {
      segments.push({ text: text.slice(lastIndex, offset), highlighted: false });
    }
    segments.push({ text: match, highlighted: true });
    lastIndex = offset + match.length;
    return match;
  });
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), highlighted: false });
  }
  return segments.length ? segments : [{ text, highlighted: false }];
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
