export interface TextStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  color?: string | null;
  backgroundColor?: string | null;
}

export interface BaseInlineNode<TType extends string> {
  type: TType;
}

export interface TextNode extends BaseInlineNode<'text'> {
  content: string;
  style?: TextStyle;
}

export interface LinkNode extends BaseInlineNode<'link'> {
  url: string;
  title?: string | null;
  children: InlineNode[];
}

export interface InlineMathNode extends BaseInlineNode<'inline-math'> {
  latex: string;
}

export interface CitationNode extends BaseInlineNode<'citation'> {
  referenceIds: string[];
  displayText: string;
}

export interface FigureRefNode extends BaseInlineNode<'figure-ref'> {
  figureId: string;
  displayText: string;
}

export interface TableRefNode extends BaseInlineNode<'table-ref'> {
  tableId: string;
  displayText: string;
}

export interface SectionRefNode extends BaseInlineNode<'section-ref'> {
  sectionId: string;
  displayText: string;
}

export interface EquationRefNode extends BaseInlineNode<'equation-ref'> {
  equationId: string;
  displayText: string;
}

export interface FootnoteNode extends BaseInlineNode<'footnote'> {
  id: string;
  content: string;
  displayText: string;
}

export type InlineNode =
  | TextNode
  | LinkNode
  | InlineMathNode
  | CitationNode
  | FigureRefNode
  | TableRefNode
  | SectionRefNode
  | EquationRefNode
  | FootnoteNode;

export interface MultilingualInlineContent {
  en?: InlineNode[] | null;
  zh?: InlineNode[] | null;
}

export type RendererLanguage = 'en' | 'zh' | 'bilingual';

export const INLINE_NODE_TYPES: InlineNode['type'][] = [
  'text',
  'link',
  'inline-math',
  'citation',
  'figure-ref',
  'table-ref',
  'section-ref',
  'equation-ref',
  'footnote'
];

export const isInlineNode = (value: unknown): value is InlineNode => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const maybeNode = value as Partial<InlineNode>;
  return typeof maybeNode.type === 'string' && INLINE_NODE_TYPES.includes(maybeNode.type as InlineNode['type']);
};

export const isInlineNodeArray = (value: unknown): value is InlineNode[] => {
  return Array.isArray(value) && value.every(isInlineNode);
};

export const isMultilingualInlineContent = (value: unknown): value is MultilingualInlineContent => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const maybe = value as MultilingualInlineContent;
  return (
    maybe.en === undefined || isInlineNodeArray(maybe.en)
  ) && (
    maybe.zh === undefined || isInlineNodeArray(maybe.zh)
  );
};
