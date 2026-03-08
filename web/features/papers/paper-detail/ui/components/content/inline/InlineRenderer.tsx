"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ReferencePreview } from '../references/ReferencePreview';
import {
  InlineNode,
  LinkNode,
  RendererLanguage,
  TextNode
} from '@/features/papers/paper-detail/domain/inline-types';
import { StructuredReference } from '@/features/papers/shared/domain';
import {
  InlineRenderable,
  extractInlineBundle,
  highlightTextSegments,
  pickLanguageNodes,
  fallbackMessage
} from './utils';
import { cn } from '@/lib/utils';

interface InlineRendererProps {
  content?: InlineRenderable;
  lang: RendererLanguage;
  searchQuery?: string;
  className?: string;
  referenceMap?: Map<string, StructuredReference>;
  onNavigate?: (payload: { type: InlineNode['type']; targetId?: string; referenceIds?: string[] }) => void;
}

interface InlineMathProps {
  latex: string;
}

const InlineMath: React.FC<InlineMathProps> = ({ latex }) => {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const ensureStylesheet = () => {
      if (typeof document === 'undefined') return;
      const id = 'katex-stylesheet';
      if (document.getElementById(id)) return;
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    };

    import('katex')
      .then((katex) => {
        if (cancelled) return;
        ensureStylesheet();
        const rendered = katex.renderToString(latex, {
          throwOnError: false,
          output: 'html',
          strict: 'ignore'
        });
        setHtml(rendered);
      })
      .catch(() => {
        if (!cancelled) {
          setHtml(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [latex]);

  if (html) {
    return (
      <span
        className="inline-flex items-center text-base"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return <span className="font-mono text-sm text-purple-600">{`$${latex}$`}</span>;
};

const TextSpan: React.FC<{ node: TextNode; searchQuery?: string }> = ({ node, searchQuery }) => {
  // 处理换行符
  if (node.content === '\n') {
    return <br />;
  }

  const segments = useMemo(() => highlightTextSegments(node.content, searchQuery), [node.content, searchQuery]);
  const style = node.style;
  const classNames = cn(
    style?.bold && 'font-semibold',
    style?.italic && 'italic',
    style?.underline && 'underline underline-offset-4',
    style?.strikethrough && 'line-through',
    style?.code && 'rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]'
  );

  const inlineStyle: React.CSSProperties = {
    color: style?.color || undefined,
    backgroundColor: style?.backgroundColor || undefined
  };

  return (
    <span className={classNames} style={inlineStyle}>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark key={index} className="bg-yellow-200 text-inherit">
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={index}>{segment.text}</React.Fragment>
        )
      )}
    </span>
  );
};

const LinkSpan: React.FC<{ node: LinkNode; searchQuery?: string }> = ({ node, searchQuery }) => {
  return (
    <a
      href={node.url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 underline underline-offset-2 hover:text-blue-500"
    >
      <InlineNodes nodes={node.children} searchQuery={searchQuery} />
    </a>
  );
};

const ReferenceBadge: React.FC<{
  node: InlineNode;
  referenceMap?: Map<string, StructuredReference>;
  onNavigate?: () => void;
}> = ({ node, referenceMap, onNavigate }) => {
  const referenceKey = 'referenceIds' in node ? node.referenceIds?.[0] : undefined;
  const reference = referenceKey && referenceMap?.get(referenceKey);
  const label = 'displayText' in node ? node.displayText : '引用';

  const content = (
    <button
      type="button"
      onClick={onNavigate}
      className="inline-flex items-center rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-600 transition hover:bg-blue-100"
    >
      {label}
    </button>
  );

  if (!reference) {
    return content;
  }

  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <ReferencePreview reference={reference} />
      </TooltipContent>
    </Tooltip>
  );
};

const InlineNodes: React.FC<{
  nodes?: InlineNode[];
  searchQuery?: string;
  referenceMap?: Map<string, StructuredReference>;
  onNavigate?: (payload: { type: InlineNode['type']; targetId?: string; referenceIds?: string[] }) => void;
}> = ({ nodes = [], searchQuery, referenceMap, onNavigate }) => {
  return (
    <>
      {nodes.map((node, index) => {
        switch (node.type) {
          case 'text':
            return <TextSpan key={index} node={node} searchQuery={searchQuery} />;
          case 'link':
            return <LinkSpan key={index} node={node} searchQuery={searchQuery} />;
          case 'inline-math':
            return <InlineMath key={index} latex={node.latex} />;
          case 'citation':
          case 'figure-ref':
          case 'table-ref':
          case 'section-ref':
          case 'equation-ref':
          case 'footnote':
            return (
              <ReferenceBadge
                key={index}
                node={node}
                referenceMap={referenceMap}
                onNavigate={() => onNavigate?.({
                  type: node.type,
                  targetId: 'figureId' in node ? node.figureId : 'tableId' in node ? node.tableId : 'sectionId' in node ? node.sectionId : 'equationId' in node ? node.equationId : 'id' in node ? node.id : undefined,
                  referenceIds: 'referenceIds' in node ? node.referenceIds : undefined
                })}
              />
            );
          default:
            return (
              <span key={index} className="rounded bg-orange-100 px-1 text-xs text-orange-700">
                未知节点
              </span>
            );
        }
      })}
    </>
  );
};

export const InlineRenderer: React.FC<InlineRendererProps> = ({
  content,
  lang,
  searchQuery,
  className,
  referenceMap,
  onNavigate
}) => {
  const bundle = useMemo(() => extractInlineBundle(content), [content]);
  const { primary, secondary } = useMemo(() => pickLanguageNodes(bundle, lang), [bundle, lang]);

  if (!primary?.length && !secondary?.length) {
    return (
      <p className="text-sm italic text-muted-foreground">
        {fallbackMessage(lang, 'primary')}
      </p>
    );
  }

  if (lang === 'bilingual') {
    return (
      <div className={cn('space-y-1', className)}>
        <div>
          <InlineNodes
            nodes={primary}
            searchQuery={searchQuery}
            referenceMap={referenceMap}
            onNavigate={onNavigate}
          />
          {!primary?.length && (
            <p className="text-sm italic text-muted-foreground">
              {fallbackMessage('en', 'primary')}
            </p>
          )}
        </div>
        <div className="text-muted-foreground">
          {secondary?.length ? (
            <InlineNodes
              nodes={secondary}
              searchQuery={searchQuery}
              referenceMap={referenceMap}
              onNavigate={onNavigate}
            />
          ) : (
            <p className="text-sm italic text-muted-foreground">
              {fallbackMessage('zh', 'primary')}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {primary?.length ? (
        <InlineNodes
          nodes={primary}
          searchQuery={searchQuery}
          referenceMap={referenceMap}
          onNavigate={onNavigate}
        />
      ) : (
        <p className="text-sm italic text-muted-foreground">
          {fallbackMessage(lang, 'primary')}
        </p>
      )}
    </div>
  );
};
