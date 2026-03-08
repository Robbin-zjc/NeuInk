import { InlineNode, TextNode } from '@/features/papers/paper-detail/domain/entities/content';

/**
 * 将Markdown文本转换为InlineNode数组
 * 支持：# 标题、**粗体**、*斜体*、`代码`、[链接](url)、$公式$
 */
export function markdownToInlineNodes(markdown: string): InlineNode[] {
  if (!markdown || markdown.trim() === '') {
    return [{ type: 'text', content: '' }];
  }

  const nodes: InlineNode[] = [];
  const lines = markdown.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (i > 0) {
      nodes.push({ type: 'text', content: '\n' });
    }

    // 检查是否是标题
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];

      // 根据标题级别设置样式
      const fontSize = level === 1 ? '1.5em' : level === 2 ? '1.3em' : level === 3 ? '1.1em' : undefined;

      nodes.push({
        type: 'text',
        content: text,
        style: {
          bold: true,
          ...(fontSize && { color: undefined }) // 可以在这里添加标题颜色
        }
      });

      // 添加额外的换行使标题更明显
      if (i < lines.length - 1) {
        nodes.push({ type: 'text', content: '\n' });
      }
      continue;
    }

    // 解析行内的markdown语法
    parseInlineMarkdown(line, nodes);
  }

  return nodes;
}

function parseInlineMarkdown(text: string, nodes: InlineNode[]): void {
  if (!text) {
    nodes.push({ type: 'text', content: '' });
    return;
  }

  let currentPos = 0;
  const patterns = [
    // 行内公式 $latex$
    { regex: /\$([^$]+)\$/g, type: 'math' as const },
    // 链接 [text](url)
    { regex: /\[([^\]]+)\]\(([^)]+)\)/g, type: 'link' as const },
    // 粗体 **text**
    { regex: /\*\*([^*]+)\*\*/g, type: 'bold' as const },
    // 斜体 *text*
    { regex: /\*([^*]+)\*/g, type: 'italic' as const },
    // 代码 `code`
    { regex: /`([^`]+)`/g, type: 'code' as const },
  ];

  const matches: Array<{ start: number; end: number; type: string; content: string; url?: string }> = [];

  // 收集所有匹配
  for (const pattern of patterns) {
    const regex = new RegExp(pattern.regex);
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        type: pattern.type,
        content: match[1],
        url: match[2], // 仅用于链接
      });
    }
  }

  // 按位置排序
  matches.sort((a, b) => a.start - b.start);

  // 处理文本和匹配
  for (const match of matches) {
    // 添加匹配前的普通文本
    if (currentPos < match.start) {
      const plainText = text.substring(currentPos, match.start);
      if (plainText) {
        nodes.push({ type: 'text', content: plainText });
      }
    }

    // 添加匹配的节点
    if (match.type === 'math') {
      nodes.push({
        type: 'inline-math',
        latex: match.content,
      });
    } else if (match.type === 'link') {
      nodes.push({
        type: 'link',
        url: match.url || '',
        children: [{ type: 'text', content: match.content }],
      });
    } else if (match.type === 'bold') {
      nodes.push({
        type: 'text',
        content: match.content,
        style: { bold: true },
      });
    } else if (match.type === 'italic') {
      nodes.push({
        type: 'text',
        content: match.content,
        style: { italic: true },
      });
    } else if (match.type === 'code') {
      nodes.push({
        type: 'text',
        content: match.content,
        style: { code: true },
      });
    }

    currentPos = match.end;
  }

  // 添加剩余的普通文本
  if (currentPos < text.length) {
    const plainText = text.substring(currentPos);
    if (plainText) {
      nodes.push({ type: 'text', content: plainText });
    }
  }

  // 如果没有任何节点，添加空文本
  if (nodes.length === 0) {
    nodes.push({ type: 'text', content: text });
  }
}

