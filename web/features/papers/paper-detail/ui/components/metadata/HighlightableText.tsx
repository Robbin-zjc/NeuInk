'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface HighlightableTextProps {
  text: string;
  searchQuery?: string;
  isActive?: boolean;
  className?: string;
}

/**
 * 带搜索高亮的文本组件
 * 支持标记当前激活的搜索结果
 */
export const HighlightableText: React.FC<HighlightableTextProps> = ({
  text,
  searchQuery,
  isActive,
  className
}) => {
  if (!searchQuery || !searchQuery.trim()) {
    return <span className={className}>{text}</span>;
  }

  const query = searchQuery.toLowerCase();
  const textLower = text.toLowerCase();
  const parts: Array<{ text: string; isMatch: boolean }> = [];
  
  let lastIndex = 0;
  let matchIndex = textLower.indexOf(query);

  while (matchIndex !== -1) {
    // 添加非匹配部分
    if (matchIndex > lastIndex) {
      parts.push({
        text: text.slice(lastIndex, matchIndex),
        isMatch: false
      });
    }

    // 添加匹配部分
    parts.push({
      text: text.slice(matchIndex, matchIndex + query.length),
      isMatch: true
    });

    lastIndex = matchIndex + query.length;
    matchIndex = textLower.indexOf(query, lastIndex);
  }

  // 添加剩余部分
  if (lastIndex < text.length) {
    parts.push({
      text: text.slice(lastIndex),
      isMatch: false
    });
  }

  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.isMatch ? (
          <mark
            key={index}
            className={cn(
              'rounded px-1',
              isActive
                ? 'bg-orange-400 text-white font-semibold'
                : 'bg-yellow-300 text-black'
            )}
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </span>
  );
};

