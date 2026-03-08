import { useQuery } from '@tanstack/react-query'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'
import { UserPaperAccessContextImpl } from '@/features/papers/user-papers/domain/userPaperAccessContext'
import { useAuth } from '@/contexts/AuthContext'
import { useMemo } from 'react'

/**
 * 检查公共论文是否已在个人库中的Hook
 * @param publicPaperIds 公共论文ID列表
 * @returns 已在个人库中的公共论文ID集合
 */
export const useCheckPapersInLibrary = (publicPaperIds: string[]) => {
  const { user } = useAuth()
  
  // 创建访问上下文
  const accessContext = useMemo(() => new UserPaperAccessContextImpl(user), [user?.id])

  const { data: existingPaperIds, isLoading } = useQuery({
    queryKey: ['user-papers-check', user?.id, publicPaperIds],
    queryFn: () => userPaperApi.checkPublicPapersInLibrary(accessContext, publicPaperIds),
    enabled: !!user && publicPaperIds.length > 0,
    staleTime: 1000 * 60 * 5, // 5分钟内不重新请求
  })

  return {
    existingPaperIds: existingPaperIds || new Set<string>(),
    isLoading,
    isPaperInLibrary: (paperId: string) => existingPaperIds?.has(paperId) || false
  }
}

