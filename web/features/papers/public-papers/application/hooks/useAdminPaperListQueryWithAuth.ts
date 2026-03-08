import { useQuery } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { adminPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { GetPaperListRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '@/features/papers/public-papers/domain/publicPaperAccessContext'

// 管理员论文列表查询参数
export interface UseAdminPaperListParams {
  query?: string
  startYear?: number
  endYear?: number
  tags?: string[]
  visibility?: string // draft, published, hidden
  page?: number
  perPage?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const useAdminPaperListQueryWithAuth = (params: UseAdminPaperListParams = {}) => {
  // 获取当前用户并创建权限上下文
  const { user } = useAuth()
  const accessContext = useMemo(
    () => PublicPaperAccessContextFactory.create(user),
    [user?.id, user?.role]
  )
  
  const query = useQuery({
    queryKey: adminPaperQueryKeys.list(params),
    queryFn: () => {
      // 前端权限检查
      if (!accessContext.canManageAllPapers) {
        throw new Error('没有权限访问管理员功能')
      }
      
      return publicPaperApi.getPublishedPapers({
        query: params.query,
        start_year: params.startYear,
        end_year: params.endYear,
        tags: params.tags,
        page: params.page || 1,
        per_page: params.perPage || 20,
        sort_by: params.sortBy || 'created_at',
        sort_order: params.sortOrder || 'desc'
      })
    },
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
    // 条件执行：只有管理员才能执行此查询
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

  return {
    ...query,
    accessContext
  }
}


