import { useMutation, useQueryClient } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { adminPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

export const useDeletePublicPaperMutation = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const accessContext = PublicPaperAccessContextFactory.create(user)

  return useMutation({
    mutationFn: (paperId: string) =>
      publicPaperApi.deletePublicPaper(accessContext, paperId),

    onSuccess: (_, paperId) => {
      toast.success('论文删除成功')

      // 使列表查询失效
      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.lists()
      })

      // 使管理员查询失效
      queryClient.invalidateQueries({
        queryKey: adminPaperQueryKeys.lists()
      })

      // 移除详情缓存
      queryClient.removeQueries({
        queryKey: publicPaperQueryKeys.detail(paperId)
      })
    },

    onError: (error: any) => {
      toast.error(`删除论文失败: ${error.message}`)
    },
  })
}

