import { useMutation, useQueryClient } from '@tanstack/react-query'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { toast } from 'sonner'
import { useUserPaperPermissions } from '@/contexts/PermissionContext'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'
import { UpdateUserPaperRequest } from '@/features/papers/shared/infrastructure/apiTypes'

export const useUpdateUserPaperMutation = () => {
  const queryClient = useQueryClient()
  const accessContext = useUserPaperPermissions()

  return useMutation({
    mutationFn: async ({ paperId, request }: { paperId: string; request: UpdateUserPaperRequest }) => {
      return userPaperApi.updateUserPaper(accessContext, paperId, request)
    },
    onMutate: async ({ paperId, request }) => {
      await queryClient.cancelQueries({ queryKey: ['paper-detail', 'detail', paperId, 'user'] })
      const previousData = queryClient.getQueryData(['paper-detail', 'detail', paperId, 'user'])

      queryClient.setQueryData(['paper-detail', 'detail', paperId, 'user'], (old: any) => {
        if (!old?.data) {
          return old
        }

        const updated = {
          ...old,
          data: {
            ...old.data,
            reading_status: request.reading_status !== undefined ? request.reading_status : old.data.reading_status,
            is_favorite: request.is_favorite !== undefined ? request.is_favorite : old.data.is_favorite,
            priority: request.priority !== undefined ? request.priority : old.data.priority,
            rating: request.rating !== undefined ? request.rating : old.data.rating,
            custom_tags: request.custom_tags !== undefined ? request.custom_tags : old.data.custom_tags,
            remarks: request.remarks !== undefined ? request.remarks : old.data.remarks,
            updated_at: new Date().toISOString()
          }
        }

        return updated
      })

      return { previousData }
    },
    onSuccess: (data) => {
      // 更新详情页缓存（直接设置完整数据）
      queryClient.setQueryData(['paper-detail', 'detail', data.id, 'user'], {
        success: true,
        data
      })

      // 使列表查询失效以获取最新数据
      queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.detail(data.id) })

      toast.success('论文更新成功')
    },
    onError: (error: any, variables, context: any) => {
      // 回滚到之前的数据
      if (context?.previousData) {
        queryClient.setQueryData(
          ['paper-detail', 'detail', variables.paperId, 'user'],
          context.previousData
        )
      }
      toast.error(`更新论文失败: ${error.message}`)
    }
  })
}

