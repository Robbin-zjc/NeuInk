import { useQuery } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { GetPaperListRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

// 公共论文列表查询参数
export interface UsePublicPaperListParams {
  query?: string
  startYear?: number
  endYear?: number
  tags?: string[]
  page?: number
  perPage?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const usePublicPaperListQueryWithAuth = (params: UsePublicPaperListParams = {}) => {
  const { user } = useAuth()
  
  // 创建权限上下文
  const accessContext = PublicPaperAccessContextFactory.create(user)
  
  const query = useQuery({
    queryKey: publicPaperQueryKeys.list(params),
    queryFn: () => publicPaperApi.getPublishedPapers({
      query: params.query,
      start_year: params.startYear,
      end_year: params.endYear,
      tags: params.tags,
      page: params.page || 1,
      per_page: params.perPage || 20,
      sort_by: params.sortBy || 'created_at',
      sort_order: params.sortOrder || 'desc'
    }),
    staleTime: 5 * 60 * 1000, // 5分钟
    placeholderData: (previousData: any) => previousData, // 保持之前的数据作为占位符
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401) {
        return false;
      }
      // 其他错误最多重试1次
      return failureCount < 1;
    },
    // 公共论文列表不需要认证，所以不需要条件执行
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        toast.error(`获取公共论文列表失败: ${error.message}`)
      }
    }
  }, [query.error])

  return {
    ...query,
    accessContext
  }
}


