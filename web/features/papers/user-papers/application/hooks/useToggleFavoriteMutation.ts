import { useMutation, useQueryClient } from '@tanstack/react-query'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { toast } from 'sonner'
import { useUserPaperPermissions } from '@/contexts/PermissionContext'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'
import { UserPaper } from '@/features/papers/shared/domain'

export const useToggleFavoriteMutation = () => {
  const queryClient = useQueryClient()
  const accessContext = useUserPaperPermissions()

  return useMutation({
    mutationFn: async (paper: UserPaper) => {
      return userPaperApi.updateUserPaper(accessContext, paper.id, {
        is_favorite: !paper.is_favorite
      })
    },
    onSuccess: (data) => {
      // 使所有相关查询失效
      queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.detail(data.id) })
      toast.success(data.is_favorite ? '已添加到收藏' : '已取消收藏')
    },
    onError: (error: any) => {
      toast.error(`操作失败: ${error.message}`)
    }
  })
}

