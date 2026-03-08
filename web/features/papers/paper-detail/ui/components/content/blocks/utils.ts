import { InlineRenderable, extractInlineBundle, fallbackMessage, pickLanguageNodes } from '../inline/utils';
import { RendererLanguage } from '@/features/papers/paper-detail/domain/inline-types';
import { BaseBlockRendererProps } from './types';

export const resolveInlineContent = (content: unknown, lang: RendererLanguage) => {
  const bundle = extractInlineBundle(content as InlineRenderable);
  const { primary, secondary } = pickLanguageNodes(bundle, lang);
  return { primary, secondary };
};

export const sanitizeHtml = (html: string): string => {
  if (typeof window === 'undefined' || !window.DOMParser) {
    return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, iframe, object, embed').forEach((el) => el.remove());
  return doc.body.innerHTML;
};

export const MISSING_IMAGE = 'https://placehold.co/640x360?text=No+Image';

// 提取笔记相关的属性，方便传递给 BlockWrapper
export const extractNoteProps = (props: BaseBlockRendererProps) => ({
  onBlockClick: props.onBlockClick,
  isSelected: props.isSelected,
  hasNote: props.hasNote
});