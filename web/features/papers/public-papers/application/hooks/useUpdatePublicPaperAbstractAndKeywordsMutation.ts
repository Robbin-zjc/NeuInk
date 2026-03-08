import React from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

export interface UpdatePublicPaperAbstractAndKeywordsParams {
  paperId: string
  abstract: Record<string, string>
  keywords: string[]
}

export const useUpdatePublicPaperAbstractAndKeywordsMutation = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  
  // 使用 useMemo 来稳定 accessContext 的引用
  const accessContext = React.useMemo(
    () => PublicPaperAccessContextFactory.create(user),
    [user?.id, user?.role] // 只依赖用户的关键属性
  )

  return useMutation({
    mutationFn: ({ paperId, abstract, keywords }: UpdatePublicPaperAbstractAndKeywordsParams) =>
      publicPaperApi.updatePaperAbstractAndKeywords(accessContext, paperId, { abstract, keywords }),
    
    onSuccess: (data, variables) => {
      toast.success('论文摘要和关键词更新成功')
      
      // 使缓存失效以触发重新获取
      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.detail(variables.paperId)
      })

      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.lists()
      })
    },
    
    onError: (error: any) => {
      toast.error(`更新论文摘要和关键词失败: ${error.message}`)
    }
  })
}
