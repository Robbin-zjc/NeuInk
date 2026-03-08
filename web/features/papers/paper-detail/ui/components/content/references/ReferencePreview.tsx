"use client";

import React from 'react';
import { StructuredReference } from '@/features/papers/shared/domain';
import { cn } from '@/lib/utils';

interface ReferencePreviewProps {
  reference: StructuredReference;
  className?: string;
}

export const ReferencePreview: React.FC<ReferencePreviewProps> = ({ reference, className }) => {
  return (
    <div className={cn('space-y-1 text-xs leading-relaxed', className)}>
      <p className="font-medium text-foreground">
        {reference.title || reference.content || '未命名引用'}
      </p>
      {reference.authors?.length ? (
        <p className="text-muted-foreground">
          {reference.authors.join(', ')}
        </p>
      ) : null}
      {reference.year ? (
        <p className="text-muted-foreground">{reference.year}</p>
      ) : null}
      {reference.url ? (
        <a
          href={reference.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-500"
        >
          打开链接
        </a>
      ) : null}
    </div>
  );
};
