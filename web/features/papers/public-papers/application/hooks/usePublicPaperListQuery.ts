import { useQuery } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { GetPaperListRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect, useMemo } from 'react'
import { usePublicPaperPermissions } from '@/contexts/PermissionContext'

// 公共论文列表查询参数
export interface UsePublicPaperListParams {
  query?: string
  startYear?: number
  endYear?: number
  tags?: string[]
  articleType?: string
  sciQuartile?: string
  casQuartile?: string
  ccfRank?: string
  minImpactFactor?: number
  maxImpactFactor?: number
  categories?: string[]
  page?: number
  perPage?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const usePublicPaperListQuery = (params: UsePublicPaperListParams = {}) => {
  // 使用统一的权限上下文
  const accessContext = usePublicPaperPermissions()
  
  const query = useQuery({
    queryKey: publicPaperQueryKeys.list(params),
    queryFn: () => publicPaperApi.getPublishedPapers({
      query: params.query,
      start_year: params.startYear,
      end_year: params.endYear,
      tags: params.tags,
      article_type: params.articleType,
      sci_quartile: params.sciQuartile,
      cas_quartile: params.casQuartile,
      ccf_rank: params.ccfRank,
      min_impact_factor: params.minImpactFactor,
      max_impact_factor: params.maxImpactFactor,
      categories: params.categories,
      page: params.page || 1,
      per_page: params.perPage || 20,
      sort_by: params.sortBy || 'createdAt',
      sort_order: params.sortOrder || 'desc'
    }),
    staleTime: 5 * 60 * 1000, // 5分钟
    placeholderData: (previousData: any) => previousData, // 保持之前的数据作为占位符
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401) {
        return false;
      }
      // 其他错误最多重试一次
      return failureCount < 1;
    },
    // 添加权限检查- 只有非管理员用户才执行此查询
    enabled: accessContext.canView && !accessContext.isAdmin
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
