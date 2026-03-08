import React from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { CreatePublicPaperRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { adminPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys/adminPaperQueryKeys'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

export const useCreatePublicPaperMutation = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  
  // 使用 useMemo 来稳定 accessContext 的引用
  const accessContext = React.useMemo(
    () => PublicPaperAccessContextFactory.create(user),
    [user?.id, user?.role] // 只依赖用户的关键属性
  )

  // 使用 useMemo 来稳定 mutation 函数的引用
  const mutationFn = React.useCallback((request: CreatePublicPaperRequest) =>
    publicPaperApi.createPublicPaper(accessContext, request),
    [accessContext]
  )

  return useMutation({
    mutationFn,
    
    onSuccess: (newPaper: PublicPaper) => {
      toast.success(`论文 "${newPaper.metadata.title}" 创建成功`)
      
      // 使所有公共论文查询失效，包括列表、搜索和过滤
      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.all
      })
      
      // 使所有管理员查询失效
      queryClient.invalidateQueries({
        queryKey: adminPaperQueryKeys.all
      })
      
      // 强制重新获取当前页面的数据
      queryClient.refetchQueries({
        queryKey: publicPaperQueryKeys.lists()
      })
      
      queryClient.refetchQueries({
        queryKey: adminPaperQueryKeys.lists()
      })
    },
    
    onError: (error: any) => {
      toast.error(`创建论文失败: ${error.message}`)
    },
  })
}