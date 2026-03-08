import { useQuery } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { PublicPaper } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect } from 'react'

// 搜索公共论文查询参数
export interface UseSearchPublicPapersParams {
  query: string
  page?: number
  perPage?: number
}

export const useSearchPublicPapersQuery = (params: UseSearchPublicPapersParams) => {
  const query = useQuery({
    queryKey: publicPaperQueryKeys.search(params),
    queryFn: () => publicPaperApi.getPublishedPapers({
      query: params.query,
      page: params.page || 1,
      per_page: params.perPage || 20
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
    enabled: !!params.query.trim(), // 只有当查询字符串不为空时才执行
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        toast.error(`搜索公共论文失败: ${error.message}`)
      }
    }
  }, [query.error])

  return query
}
