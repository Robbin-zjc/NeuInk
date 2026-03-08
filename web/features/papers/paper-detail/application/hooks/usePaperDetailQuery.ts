import { useQuery } from '@tanstack/react-query'
import { createPaperDetailApi } from '@/features/papers/paper-detail/infrastructure/paperDetailApi'
import { paperDetailQueryKeys } from '@/features/papers/paper-detail/application/queryKeys'
import { PublicPaper, UserPaper, PaperContent } from '@/features/papers/shared/domain'
import { toast } from 'sonner'
import { useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PaperDetailAccessContextFactory } from '@/features/papers/paper-detail/domain/access-context'

// 论文详情查询参数
export interface UsePaperDetailParams {
  paperId: string
  paperType: 'public' | 'user'
}

export const usePaperDetailQuery = ({ paperId, paperType }: UsePaperDetailParams) => {
  const { user } = useAuth()

  const query = useQuery<any>({
    queryKey: ['paper-detail', 'detail', paperId, paperType, user?.id],
    queryFn: async () => {
      const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined)
      const api = createPaperDetailApi(paperType)(accessContext)

      try {
        // 对于公共论文，根据用户权限使用不同的接口
        if (paperType === 'public' && accessContext.isAdmin) {
          const response = await api.getPublicPaperAdmin(paperId)
          // 返回 ApiResponse 对象，包含 { data, success, message }
          return response
        }

        const response = await api.getPaper(paperId)
        return response
      } catch (error: any) {
        // 如果是公共论文加载失败（404），尝试加载用户论文
        if (paperType === 'public' && error.statusCode === 404) {
          const userAccessContext = PaperDetailAccessContextFactory.create(user, 'user', undefined)
          const userApi = createPaperDetailApi('user')(userAccessContext)
          const response = await userApi.getPaper(paperId)
          return response
        }
        throw error
      }
    },
    staleTime: 5 * 60 * 1000, // 5分钟
    placeholderData: (previousData: any | undefined) => previousData, // 保持之前的数据作为占位符
    retry: (failureCount, error: any) => {
      // 对于公共论文的404错误，我们会在queryFn中处理，不重试
      if (paperType === 'public' && error.statusCode === 404) {
        return false;
      }
      // 对于认证错误，不重试
      if (error.statusCode === 401 || error.statusCode === 403) {
        return false;
      }
      // 其他错误最多重试1次
      return failureCount < 1;
    },
    enabled: !!paperId, // 只有当论文ID存在时才执行
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401 && error.statusCode !== 403 && error.statusCode !== 404) {
        toast.error(`获取论文详情失败: ${error.message}`)
      }
    }
  }, [query.error])

  return query
}

// 获取论文内容Hook
export const usePaperContentQuery = ({ paperId, paperType }: UsePaperDetailParams) => {
  const { user } = useAuth()
  
  const query = useQuery<PaperContent>({
    queryKey: ['paper-detail', 'content', paperId, paperType],
    queryFn: async () => {
      const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined)
      const api = createPaperDetailApi(paperType)(accessContext)
      const response = await api.getPaperContent(paperId)
      // 确保返回的是 data 字段，与 usePaperDetailQuery 保持一致
      return (response as any).data || response
    },
    staleTime: 5 * 60 * 1000, // 5分钟
    placeholderData: (previousData: PaperContent | undefined) => previousData,
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401 || error.statusCode === 403 || error.statusCode === 404) {
        return false;
      }
      // 其他错误最多重试1次
      return failureCount < 1;
    },
    enabled: !!paperId, // 只有当论文ID存在时才执行
  })

  // 使用 useEffect 处理错误，替代onError
  useEffect(() => {
    if (query.error) {
      const error = query.error as any
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401 && error.statusCode !== 403 && error.statusCode !== 404) {
        toast.error(`获取论文内容失败: ${error.message}`)
      }
    }
  }, [query.error])

  return query
}

// 获取论文章节Hook
export const usePaperSectionsQuery = ({ paperId, paperType }: UsePaperDetailParams) => {
  const { data: content } = usePaperContentQuery({ paperId, paperType })
  
  return {
    data: content?.sections || [], // 从论文内容中获取章节
    isLoading: false, // 依赖usePaperContentQuery的loading状态
    error: null,
    isFetching: false,
    isSuccess: !!content?.sections,
    isRefetching: false,
    refetch: () => {},
    failureCount: 0,
    failureReason: null,
    fetchStatus: 'idle' as any,
  } as any
}

// 获取论文参考文献Hook
export const usePaperReferencesQuery = ({ paperId, paperType }: UsePaperDetailParams) => {
  const { data: content } = usePaperContentQuery({ paperId, paperType })

  return {
    data: content?.references || [], // 参考文献列表
    isLoading: false,
    error: null,
    isFetching: false,
    isSuccess: !!content?.references,
    isRefetching: false,
    refetch: () => {},
    failureCount: 0,
    failureReason: null,
    fetchStatus: 'idle' as any,
  } as any
}


