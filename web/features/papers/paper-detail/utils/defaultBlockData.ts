/**
 * 默认 Block 数据生成器
 * 为不同类型的 Block 生成默认数据
 */

export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'math'
  | 'code'
  | 'figure'
  | 'table'
  | 'ordered-list'
  | 'unordered-list'
  | 'quote'
  | 'divider';

/**
 * 生成默认的 Block 数据
 */
export function generateDefaultBlockData(blockType: BlockType): any {
  const blockId = crypto.randomUUID();

  switch (blockType) {
    case 'heading':
      return {
        id: blockId,
        type: 'heading',
        level: 2,
        content: {
          en: [{ type: 'text', content: 'New Heading' }],
          zh: [{ type: 'text', content: '新标题' }]
        },
        number: null
      };

    case 'paragraph':
      return {
        id: blockId,
        type: 'paragraph',
        content: {
          en: [{ type: 'text', content: 'New paragraph content.' }],
          zh: [{ type: 'text', content: '新段落内容。' }]
        },
        align: 'left'
      };

    case 'math':
      return {
        id: blockId,
        type: 'math',
        latex: 'E = mc^2',
        label: null,
        number: 1
      };

    case 'code':
      return {
        id: blockId,
        type: 'code',
        language: 'javascript',
        code: '// Write your code here',
        caption: {
          en: [{ type: 'text', content: 'Code Example' }],
          zh: [{ type: 'text', content: '代码示例' }]
        },
        show_line_numbers: true
      };

    case 'figure':
      return {
        id: blockId,
        type: 'figure',
        src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="400"%3E%3Crect width="800" height="400" fill="%23f0f0f0"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="%23999"%3EPlease upload an image%3C/text%3E%3C/svg%3E',
        alt: 'Please upload an image',
        number: 1,
        caption: {
          en: [{ type: 'text', content: 'Figure caption' }],
          zh: [{ type: 'text', content: '图片标题' }]
        },
        description: {
          en: [{ type: 'text', content: 'Please upload an image to display here.' }],
          zh: [{ type: 'text', content: '请上传图片以在此处显示。' }]
        },
        width: '100%',
        height: 'auto'
      };

    case 'table':
      return {
        id: blockId,
        type: 'table',
        number: 1,
        caption: {
          en: [{ type: 'text', content: 'Table caption' }],
          zh: [{ type: 'text', content: '表格标题' }]
        },
        content: `<table>
  <thead>
    <tr>
      <th>Header 1</th>
      <th>Header 2</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Cell 1</td>
      <td>Cell 2</td>
    </tr>
    <tr>
      <td>Cell 3</td>
      <td>Cell 4</td>
    </tr>
  </tbody>
</table>`,
        description: {
          en: [],
          zh: []
        }
      };

    case 'ordered-list':
      return {
        id: blockId,
        type: 'ordered-list',
        items: [
          {
            content: {
              en: [{ type: 'text', content: 'First item' }],
              zh: [{ type: 'text', content: '第一项' }]
            }
          },
          {
            content: {
              en: [{ type: 'text', content: 'Second item' }],
              zh: [{ type: 'text', content: '第二项' }]
            }
          }
        ],
        start: 1
      };

    case 'unordered-list':
      return {
        id: blockId,
        type: 'unordered-list',
        items: [
          {
            content: {
              en: [{ type: 'text', content: 'First item' }],
              zh: [{ type: 'text', content: '第一项' }]
            }
          },
          {
            content: {
              en: [{ type: 'text', content: 'Second item' }],
              zh: [{ type: 'text', content: '第二项' }]
            }
          }
        ]
      };

    case 'quote':
      return {
        id: blockId,
        type: 'quote',
        content: {
          en: [{ type: 'text', content: 'This is a quote.' }],
          zh: [{ type: 'text', content: '这是一段引用。' }]
        },
        author: null
      };

    case 'divider':
      return {
        id: blockId,
        type: 'divider'
      };

    default:
      throw new Error(`Unknown block type: ${blockType}`);
  }
}

