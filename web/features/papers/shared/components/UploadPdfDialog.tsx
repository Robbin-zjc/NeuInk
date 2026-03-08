/**
 * PDF上传和解析对话框
 *
 * 功能：
 * - 拖拽上传PDF
 * - 显示上传进度
 * - 显示解析进度
 * - 处理错误
 */

import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getHttpClient } from '@/api/httpClient'
import { PdfUpload } from '@/components/ui/pdf-upload'
import { toast } from 'sonner'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'

interface UploadPdfDialogProps {
  onSuccess?: (paperId: string) => void
  paperType?: 'user' | 'public'
}

export const UploadPdfDialog: React.FC<UploadPdfDialogProps> = ({
  onSuccess,
  paperType = 'user'
}) => {
  const queryClient = useQueryClient()
  const [uploadProgress, setUploadProgress] = useState(0)

  // 上传PDF
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const httpClient = getHttpClient()
      // 根据论文类型选择不同的接口
      const endpoint = paperType === 'public'
        ? `/public-papers/from-pdf`
        : `/user-papers/from-pdf`

      // 生成请求ID用于去重
      const generateRequestId = () => {
        // 基于文件名、大小和时间戳生成唯一ID
        const timestamp = Date.now()
        const randomStr = Math.random().toString(36).substring(2, 8)
        return `req_${timestamp}_${randomStr}`
      }

      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', file.name.replace('.pdf', ''))
      formData.append('authors', JSON.stringify([{ name: 'Unknown' }]))
      formData.append('request_id', generateRequestId())

      const response = await httpClient.post(
        endpoint,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progress) => {
            const percent = Math.round((progress.loaded / (progress.total || 1)) * 100)
            setUploadProgress(percent)
          }
        }
      )
      return response.data
    },
    onSuccess: (data) => {
      toast.success('PDF上传成功，正在后台解析中...')
      
      // 重新拉取论文列表
      if (paperType === 'public') {
        queryClient.invalidateQueries({ queryKey: publicPaperQueryKeys.all })
        queryClient.refetchQueries({ queryKey: publicPaperQueryKeys.lists() })
      } else {
        queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.all })
        queryClient.refetchQueries({ queryKey: userPaperQueryKeys.lists() })
      }
      
      // 直接调用成功回调，关闭对话框
      onSuccess?.(data.paper_id)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || '上传失败，请稍后重试')
    }
  })

  // 处理文件上传
  const handleFileUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('请选择PDF文件')
      return
    }
    if (file.size > 200 * 1024 * 1024) { // 200MB
      toast.error('文件大小不能超过200MB')
      return
    }
    
    uploadMutation.mutate(file)
  }

  // PDF上传成功后不再显示解析进度，直接返回上传组件
  // 这样可以确保对话框在上传成功后立即关闭

  return (
    <div className="w-full">
      <PdfUpload
        onUpload={handleFileUpload}
        isUploading={uploadMutation.isPending}
        uploadProgress={uploadProgress}
      />
    </div>
  )
}

export default UploadPdfDialog

