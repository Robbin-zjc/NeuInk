import React from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'
import { CreateUserPaperFromPublicRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { UserPaper } from '@/features/papers/shared/domain'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { UserPaperAccessContextImpl } from '@/features/papers/user-papers/domain/userPaperAccessContext'

export const useCopyPublicPaperToUser = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  // 创建稳定的访问上下文 - 使用实际的 UserPaperAccessContext 实现
  const accessContext = React.useMemo(() => {
    return new UserPaperAccessContextImpl(user)
  }, [user?.id])

  // 使用 useMemo 来稳定 mutation 函数的引用
  const mutationFn = React.useCallback(({
    publicPaperId,
    request
  }: {
    publicPaperId: string
    request: CreateUserPaperFromPublicRequest
  }) => {
    return userPaperApi.createUserPaperFromPublic(accessContext, publicPaperId, request)
  }, [accessContext])

  return useMutation({
    mutationFn,

    onSuccess: (newPaper: UserPaper) => {
      toast.success(`论文已添加到个人库`)

      // 使用户论文列表查询失效，以便重新获取数据
      queryClient.invalidateQueries({
        queryKey: userPaperQueryKeys.lists()
      })

      // 可选：如果需要，可以预取新创建的论文详情
      queryClient.prefetchQuery({
        queryKey: userPaperQueryKeys.detail(newPaper.id),
        queryFn: () => userPaperApi.getUserPaper(accessContext, newPaper.id)
      })
    },
    
    onError: (error: any) => {
      if (error.statusCode === 409) {
        toast.error('该论文已经存在于您的个人库中')
      } else {
        toast.error(`添加到个人库失败: ${error.message}`)
      }
    },
  })
}


