import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { adminPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { GetPaperListRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

// 管理员论文列表查询参数
export interface UseAdminPaperListParams {
  query?: string
  startYear?: number
  endYear?: number
  tags?: string[]
  visibility?: string // draft, published, hidden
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

export const useAdminPaperListQuery = (params: UseAdminPaperListParams = {}) => {
  const { user } = useAuth()
  // 使用 useMemo 来稳定 accessContext 的引用
  const accessContext = React.useMemo(
    () => PublicPaperAccessContextFactory.create(user),
    [user?.id, user?.role] // 只依赖用户的关键属性
  )
  
  const query = useQuery({
    queryKey: adminPaperQueryKeys.list(params),
    queryFn: () => publicPaperApi.getAllPapersForAdmin({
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
      sort_order: params.sortOrder || 'desc',
      visibility: params.visibility
    }),
    staleTime: 5 * 60 * 1000, // 5分钟
    placeholderData: (previousData: any) => previousData, // 保持之前的数据作为占位符
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401 || error.statusCode === 403) {
        return false;
      }
      // 其他错误最多重试1次
      return failureCount < 1;
    },
    // 只有管理员才能执行此查询
    enabled: accessContext.canManageAllPapers
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401 && error.statusCode !== 403) {
        toast.error(`获取所有论文列表失败: ${error.message}`)
      }
    }
  }, [query.error])

  return query
}


