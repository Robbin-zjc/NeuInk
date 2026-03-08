import { useQuery } from '@tanstack/react-query'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys'
import { toast } from 'sonner'
import { useEffect } from 'react'
import { useUserPaperPermissions } from '@/contexts/PermissionContext'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'

// 用户论文列表查询参数
export interface UseUserPaperListParams {
  query?: string
  startYear?: number
  endYear?: number
  tags?: string[]
  readingStatus?: string
  priority?: string
  isFavorite?: boolean
  page?: number
  perPage?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const useUserPaperListQuery = (params: UseUserPaperListParams = {}) => {
  // 使用统一的权限上下文
  const accessContext = useUserPaperPermissions()
  
  const query = useQuery({
    queryKey: userPaperQueryKeys.list(params as any),
    queryFn: () => userPaperApi.getUserPapers(accessContext, {
      query: params.query,
      start_year: params.startYear,
      end_year: params.endYear,
      tags: params.tags,
      reading_status: params.readingStatus,
      priority: params.priority,
      is_favorite: params.isFavorite,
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
      // 其他错误最多重�?�?
      return failureCount < 1;
    },
    // 添加权限检�?
    enabled: accessContext.canView
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        toast.error(`获取用户论文列表失败: ${error.message}`)
      }
    }
  }, [query.error])

  return {
    ...query,
    accessContext
  }
}
