/**
 * PDF解析进度管理组件
 *
 * 功能：
 * - 显示PDF解析进度
 * - 主动查询解析状态
 * - 处理不同阶段的用户交互
 * - 支持图片修复、Section划分等
 */

import React, { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useCheckUserPaperParseProgressQuery } from '@/features/papers/user-papers/application/hooks/useCheckUserPaperParseProgressQuery'
import { useCheckPublicPaperParseProgressQuery } from '@/features/papers/public-papers/application/hooks/useCheckPublicPaperParseProgressQuery'
import { UserPaperAccessContext } from '@/features/papers/user-papers/domain/userPaperAccessContext'
import { PublicPaperAccessContext } from '@/features/papers/public-papers/domain/publicPaperAccessContext'
import ContentListRenderer from './ContentListRenderer'
import { toast } from 'sonner'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'

interface ParseProgress {
  status: string
  progress?: number
  message?: string
  pdf?: {
    stage: string
    mineru_task_id?: string
    mineru_state?: string
    mineru_progress?: {
      extracted_pages: number
      total_pages: number
    }
    artifacts?: {
      markdown_url?: string
      content_list_json_url?: string
      raw_zip_url?: string
    }
  }
}

interface PdfParseProgressProps {
  paperId: string
  paperType?: 'user' | 'public'
  accessContext?: UserPaperAccessContext | PublicPaperAccessContext
  onCompleted?: () => void
}

export const PdfParseProgress: React.FC<PdfParseProgressProps> = ({
  paperId,
  paperType = 'user',
  accessContext,
  onCompleted
}) => {
  const [pollingInterval, setPollingInterval] = useState(3000)
  const [isPolling, setIsPolling] = useState(true)
  const queryClient = useQueryClient()

  // 根据论文类型选择合适的hook
  let parseProgressQuery
  if (paperType === 'public' && accessContext) {
    const publicAccessContext = accessContext as PublicPaperAccessContext
    parseProgressQuery = useCheckPublicPaperParseProgressQuery({
      paperId,
      accessContext: publicAccessContext,
      enabled: isPolling && !!accessContext,
      refetchInterval: isPolling ? pollingInterval : undefined
    })
  } else if (paperType === 'user' && accessContext) {
    const userAccessContext = accessContext as UserPaperAccessContext
    parseProgressQuery = useCheckUserPaperParseProgressQuery({
      paperId,
      accessContext: userAccessContext,
      enabled: isPolling && !!accessContext,
      refetchInterval: isPolling ? pollingInterval : undefined
    })
  }

  const { data, isLoading } = parseProgressQuery || { data: undefined, isLoading: false }

  // 根据状态调整轮询间隔
  useEffect(() => {
    if (data?.pdf?.mineru_state === 'running') {
      setPollingInterval(5000) // 运行中5秒轮询一次
    } else if (data?.pdf?.mineru_state === 'pending') {
      setPollingInterval(10000) // 等待中10秒轮询一次
    } else if (data?.pdf?.stage === 'mineru-done') {
      setIsPolling(false) // Mineru完成，停止轮询
    } else if (data?.status === 'completed') {
      setIsPolling(false)
      toast.success('PDF解析完成！')
      
      // 重新拉取论文列表
      if (paperType === 'public') {
        queryClient.invalidateQueries({ queryKey: publicPaperQueryKeys.all })
        queryClient.refetchQueries({ queryKey: publicPaperQueryKeys.lists() })
      } else {
        queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.all })
        queryClient.refetchQueries({ queryKey: userPaperQueryKeys.lists() })
      }
      
      onCompleted?.()
    } else if (data?.status === 'failed') {
      setIsPolling(false)
      toast.error(data?.message || 'PDF解析失败')
    }
  }, [data?.pdf?.mineru_state, data?.pdf?.stage, data?.status])

  if (isLoading) {
    return <div>加载中...</div>
  }

  if (!data) {
    return <div>无法获取解析状态</div>
  }

  const stageLabel: Record<string, string> = {
    'idle': '空闲',
    'uploading': '上传中',
    'waiting-mineru': '等待Mineru处理',
    'mineru-processing': 'Mineru处理中',
    'mineru-done': 'Mineru完成',
    'image-fixing': '图片修复',
    'section-editing': '划分Section',
    'block-selecting': '选择Block',
    'content-built': '内容已生成',
    'translation-pending': '等待翻译确认',
    'translation-running': '翻译中',
    'completed': '完成',
    'failed': '失败'
  }

  // Mineru完成后，显示ContentList渲染器
  if (data.pdf?.stage === 'mineru-done' ||
      data.pdf?.stage === 'image-fixing' ||
      data.pdf?.stage === 'section-editing') {
    return (
      <div className="pdf-parse-content-review">
        <div className="stage-info">
          <h3>阶段：{stageLabel[data.pdf.stage]}</h3>
          <p>Mineru已完成解析，请查看并编辑内容</p>
        </div>
        <ContentListRenderer
          paperId={paperId}
          paperType={paperType}
          onSectionDivide={() => {
            // TODO: 进入Section划分阶段
          }}
        />
      </div>
    )
  }

  return (
    <div className="pdf-parse-progress">
      <div className="progress-header">
        <h3>PDF解析进度</h3>
        <div className="progress-status">
          {stageLabel[data.pdf?.stage || 'idle']}
        </div>
      </div>

      {/* 提示文字 */}
      <div className="progress-hint">
        <p>请点击按钮查看解析进度</p>
      </div>

      {/* Mineru状态 */}
      {data.pdf?.mineru_progress && (
        <div className="mineru-info">
          <div>已提取页数: {data.pdf.mineru_progress.extracted_pages} / {data.pdf.mineru_progress.total_pages}</div>
          <div>Mineru状态: {data.pdf.mineru_state}</div>
        </div>
      )}

      {/* 错误信息 */}
      {data.status === 'failed' && (
        <div className="error-message">
          <p>解析失败: {data.message}</p>
        </div>
      )}

      {/* 完成提示 */}
      {data.status === 'completed' && (
        <div className="success-message">
          <p>PDF解析已完成！</p>
        </div>
      )}

      <style>{`
        .pdf-parse-progress {
          padding: 20px;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          background: #f9f9f9;
        }

        .progress-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .progress-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
        }

        .progress-status {
          font-size: 14px;
          color: #666;
        }

        .progress-hint {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
          padding: 12px;
          background: #f0f9ff;
          border: 1px solid #e0f2fe;
          border-radius: 4px;
        }

        .progress-hint p {
          margin: 0;
          font-size: 14px;
          color: #0369a1;
          text-align: center;
        }

        .mineru-info {
          background: white;
          padding: 12px;
          border-radius: 4px;
          font-size: 14px;
          color: #666;
          margin-bottom: 12px;
        }

        .mineru-info div {
          margin: 4px 0;
        }

        .error-message {
          background: #ffebee;
          border-left: 4px solid #f44336;
          padding: 12px;
          border-radius: 4px;
          color: #c62828;
        }

        .error-message p {
          margin: 0;
        }

        .success-message {
          background: #e8f5e9;
          border-left: 4px solid #4CAF50;
          padding: 12px;
          border-radius: 4px;
          color: #2e7d32;
        }

        .success-message p {
          margin: 0;
        }
      `}</style>
    </div>
  )
}

export default PdfParseProgress
