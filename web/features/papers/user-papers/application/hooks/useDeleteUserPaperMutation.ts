import { useMutation, useQueryClient } from '@tanstack/react-query'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { toast } from 'sonner'
import { useUserPaperPermissions } from '@/contexts/PermissionContext'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'

export const useDeleteUserPaperMutation = () => {
  const queryClient = useQueryClient()
  const accessContext = useUserPaperPermissions()

  return useMutation({
    mutationFn: async (paperId: string) => {
      return userPaperApi.deleteUserPaper(accessContext, paperId)
    },
    onSuccess: () => {
      // 使所有相关查询失效
      queryClient.invalidateQueries({ queryKey: userPaperQueryKeys.all })
      toast.success('论文删除成功')
    },
    onError: (error: any) => {
      toast.error(`删除论文失败: ${error.message}`)
    }
  })
}

