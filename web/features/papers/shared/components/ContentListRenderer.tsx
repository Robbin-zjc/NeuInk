/**
 * ContentList 渲染组件
 * 
 * 功能：
 * - 渲染 Mineru 生成的 content_list.json
 * - 显示文本、图片、表格、公式等内容
 * - 支持图片修复功能
 * - 分页显示
 */

import React, { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import axios from 'axios'

interface ContentBlock {
  type: 'text' | 'image' | 'table' | 'equation' | 'code' | 'list'
  page_idx: number
  bbox: [number, number, number, number]  // [x0, y0, x1, y1] 映射到0-1000
  
  // text类型
  text?: string
  text_level?: number  // 0=正文, 1=一级标题, 2=二级标题
  
  // image类型
  img_path?: string
  image_caption?: string[]
  image_footnote?: string[]
  
  // table类型
  table_body?: string  // HTML表格
  table_caption?: string[]
  table_footnote?: string[]
  
  // equation类型
  text_format?: 'latex'
  
  // code类型
  sub_type?: 'code' | 'algorithm'
  code_body?: string
  code_caption?: string[]
  
  // list类型
  list_items?: string[]
}

interface ContentListRendererProps {
  paperId: string
  paperType?: 'user' | 'public'
  onImageEdit?: (blockIndex: number, newImageUrl: string) => void
  onSectionDivide?: () => void
}

export const ContentListRenderer: React.FC<ContentListRendererProps> = ({
  paperId,
  paperType = 'user',
  onImageEdit,
  onSectionDivide
}) => {
  const [currentPage, setCurrentPage] = useState(0)
  const [selectedBlocks, setSelectedBlocks] = useState<Set<number>>(new Set())

  // 获取content_list.json
  const { data: contentList, isLoading } = useQuery<ContentBlock[]>({
    queryKey: ['contentList', paperId],
    queryFn: async () => {
      const { data } = await axios.get(
        `/api/v1/papers/${paperId}/content-list`,
        { params: { paper_type: paperType } }
      )
      return data.data
    }
  })

  if (isLoading) {
    return <div className="content-list-loading">加载中...</div>
  }

  if (!contentList || contentList.length === 0) {
    return <div className="content-list-empty">暂无内容</div>
  }

  // 按页分组
  const pageBlocks = contentList.filter(block => block.page_idx === currentPage)
  const totalPages = Math.max(...contentList.map(b => b.page_idx)) + 1

  const renderBlock = (block: ContentBlock, index: number) => {
    const isSelected = selectedBlocks.has(index)
    
    const toggleSelection = () => {
      const newSet = new Set(selectedBlocks)
      if (isSelected) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      setSelectedBlocks(newSet)
    }

    const blockStyle = {
      border: isSelected ? '2px solid #4CAF50' : '1px solid #ddd',
      marginBottom: '12px',
      padding: '12px',
      borderRadius: '4px',
      cursor: 'pointer',
      background: isSelected ? '#f1f8f4' : 'white'
    }

    switch (block.type) {
      case 'text':
        const textLevel = block.text_level || 0
        const Tag = textLevel > 0 ? `h${textLevel}` : 'p' as any
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">文本</span>
              {textLevel > 0 && <span className="block-level">H{textLevel}</span>}
            </div>
            <Tag>{block.text}</Tag>
          </div>
        )

      case 'image':
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">图片</span>
              <button 
                className="edit-image-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  // TODO: 打开图片编辑器
                }}
              >
                修复图片
              </button>
            </div>
            <img 
              src={`/api/v1/papers/${paperId}/files/${block.img_path}`}
              alt="论文图片"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
            {block.image_caption && block.image_caption.length > 0 && (
              <div className="caption">{block.image_caption.join(' ')}</div>
            )}
            {block.image_footnote && block.image_footnote.length > 0 && (
              <div className="footnote">{block.image_footnote.join(' ')}</div>
            )}
          </div>
        )

      case 'table':
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">表格</span>
            </div>
            {block.table_caption && block.table_caption.length > 0 && (
              <div className="caption">{block.table_caption.join(' ')}</div>
            )}
            <div 
              dangerouslySetInnerHTML={{ __html: block.table_body || '' }}
              style={{ overflowX: 'auto' }}
            />
            {block.table_footnote && block.table_footnote.length > 0 && (
              <div className="footnote">{block.table_footnote.join(' ')}</div>
            )}
          </div>
        )

      case 'equation':
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">公式</span>
            </div>
            <div className="equation-display">{block.text}</div>
          </div>
        )

      case 'code':
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">代码</span>
              {block.sub_type && <span className="block-subtype">{block.sub_type}</span>}
            </div>
            {block.code_caption && block.code_caption.length > 0 && (
              <div className="caption">{block.code_caption.join(' ')}</div>
            )}
            <pre><code>{block.code_body}</code></pre>
          </div>
        )

      case 'list':
        return (
          <div key={index} style={blockStyle} onClick={toggleSelection}>
            <div className="block-header">
              <span className="block-type">列表</span>
            </div>
            <ul>
              {block.list_items?.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="content-list-renderer">
      <div className="content-list-header">
        <h3>Mineru 解析结果</h3>
        <div className="page-controls">
          <button 
            disabled={currentPage === 0}
            onClick={() => setCurrentPage(p => p - 1)}
          >
            上一页
          </button>
          <span>第 {currentPage + 1} / {totalPages} 页</span>
          <button 
            disabled={currentPage >= totalPages - 1}
            onClick={() => setCurrentPage(p => p + 1)}
          >
            下一页
          </button>
        </div>
        <div className="action-controls">
          <span>已选择 {selectedBlocks.size} 个块</span>
          <button 
            className="btn-primary"
            disabled={selectedBlocks.size === 0}
            onClick={() => {
              // TODO: 进入Section划分阶段
              onSectionDivide?.()
            }}
          >
            继续划分Section
          </button>
        </div>
      </div>

      <div className="content-list-body">
        {pageBlocks.map((block, index) => renderBlock(block, index))}
      </div>

      <style>{`
        .content-list-renderer {
          padding: 20px;
          background: #f9f9f9;
          border-radius: 8px;
        }

        .content-list-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 12px;
          border-bottom: 2px solid #ddd;
        }

        .content-list-header h3 {
          margin: 0;
          font-size: 18px;
        }

        .page-controls {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .page-controls button {
          padding: 6px 12px;
          border: 1px solid #ddd;
          background: white;
          border-radius: 4px;
          cursor: pointer;
        }

        .page-controls button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .action-controls {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .content-list-body {
          background: white;
          padding: 20px;
          border-radius: 4px;
          min-height: 400px;
        }

        .block-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          padding-bottom: 8px;
          border-bottom: 1px solid #eee;
        }

        .block-type {
          font-size: 12px;
          padding: 2px 8px;
          background: #e3f2fd;
          color: #1976d2;
          border-radius: 3px;
          font-weight: 600;
        }

        .block-level, .block-subtype {
          font-size: 12px;
          padding: 2px 8px;
          background: #f3e5f5;
          color: #7b1fa2;
          border-radius: 3px;
        }

        .edit-image-btn {
          padding: 4px 12px;
          background: #ff9800;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .caption {
          margin-top: 8px;
          font-size: 14px;
          color: #666;
          font-style: italic;
        }

        .footnote {
          margin-top: 4px;
          font-size: 12px;
          color: #999;
        }

        .equation-display {
          padding: 12px;
          background: #f5f5f5;
          border-radius: 4px;
          font-family: 'Courier New', monospace;
          overflow-x: auto;
        }

        pre {
          background: #282c34;
          color: #abb2bf;
          padding: 12px;
          border-radius: 4px;
          overflow-x: auto;
        }

        code {
          font-family: 'Courier New', monospace;
          font-size: 13px;
        }

        table {
          border-collapse: collapse;
          width: 100%;
        }

        table td, table th {
          border: 1px solid #ddd;
          padding: 8px;
        }

        table th {
          background: #f5f5f5;
          font-weight: 600;
        }

        .btn-primary {
          padding: 8px 20px;
          background: #4CAF50;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: 600;
        }

        .btn-primary:disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .content-list-loading, .content-list-empty {
          padding: 40px;
          text-align: center;
          color: #999;
        }
      `}</style>
    </div>
  )
}

export default ContentListRenderer

