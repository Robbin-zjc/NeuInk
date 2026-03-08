/**
 * PDF 内容块类型定义
 * 对应 content_list.json 中的块结构
 */

export type BBox = [number, number, number, number]; // [x0, y0, x1, y1] 映射到 0-1000

export interface PdfTextBlock {
  type: 'text';
  bbox: BBox;
  page_idx: number;
  text?: string;
  text_level?: number; // 0=正文, 1-6=标题级别
}

export interface PdfImageBlock {
  type: 'image';
  bbox: BBox;
  page_idx: number;
  img_path?: string;
  image_caption?: string[];
  image_footnote?: string[];
}

export interface PdfTableBlock {
  type: 'table';
  bbox: BBox;
  page_idx: number;
  table_caption?: string[];
  table_footnote?: string[];
  table_body?: string; // HTML 表格
}

export interface PdfEquationBlock {
  type: 'equation';
  bbox: BBox;
  page_idx: number;
  text: string;
  text_format: 'latex';
}

export interface PdfCodeBlock {
  type: 'code';
  bbox: BBox;
  page_idx: number;
  sub_type: 'code' | 'algorithm';
  code_body: string;
  code_caption?: string[];
}

export interface PdfListBlock {
  type: 'list';
  bbox: BBox;
  page_idx: number;
  sub_type: 'text' | 'ref_text';
  list_items?: string[];
}

export interface PdfHeaderBlock {
  type: 'header';
  bbox: BBox;
  page_idx: number;
  text: string;
}

export interface PdfFooterBlock {
  type: 'footer';
  bbox: BBox;
  page_idx: number;
  text: string;
}

export interface PdfPageNumberBlock {
  type: 'page_number';
  bbox: BBox;
  page_idx: number;
  text: string;
}

export interface PdfAsideTextBlock {
  type: 'aside_text';
  bbox: BBox;
  page_idx: number;
  text: string;
}

export interface PdfPageFootnoteBlock {
  type: 'page_footnote';
  bbox: BBox;
  page_idx: number;
  text: string;
}

export type PdfContentBlock =
  | PdfTextBlock
  | PdfImageBlock
  | PdfTableBlock
  | PdfEquationBlock
  | PdfCodeBlock
  | PdfListBlock;

export type PdfDiscardedBlock =
  | PdfHeaderBlock
  | PdfFooterBlock
  | PdfPageNumberBlock
  | PdfAsideTextBlock
  | PdfPageFootnoteBlock;

export type PdfBlock = PdfContentBlock | PdfDiscardedBlock;

/**
 * 内容类型元数据
 */
export interface ContentTypeInfo {
  label: string;
  color: string;
  icon?: string;
}

/**
 * 获取内容类型信息
 */
export function getContentTypeInfo(block: PdfBlock): ContentTypeInfo {
  switch (block.type) {
    case 'text':
      if (block.text_level && block.text_level > 0) {
        return {
          label: `标题 H${block.text_level}`,
          color: 'bg-blue-500',
        };
      }
      return { label: '文本', color: 'bg-gray-500' };
    
    case 'image':
      return { label: '图片', color: 'bg-green-500' };
    
    case 'table':
      return { label: '表格', color: 'bg-purple-500' };
    
    case 'equation':
      return { label: '公式', color: 'bg-orange-500' };
    
    case 'code':
      return {
        label: block.sub_type === 'algorithm' ? '算法' : '代码',
        color: 'bg-indigo-500',
      };
    
    case 'list':
      return {
        label: block.sub_type === 'ref_text' ? '参考文献' : '列表',
        color: 'bg-yellow-500',
      };
    
    case 'header':
      return { label: '页眉', color: 'bg-gray-400' };
    
    case 'footer':
      return { label: '页脚', color: 'bg-gray-400' };
    
    case 'page_number':
      return { label: '页码', color: 'bg-gray-400' };
    
    case 'aside_text':
      return { label: '旁注', color: 'bg-gray-400' };
    
    case 'page_footnote':
      return { label: '脚注', color: 'bg-gray-400' };
    
    default:
      return { label: '未知', color: 'bg-gray-500' };
  }
}

