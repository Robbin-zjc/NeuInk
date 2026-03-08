import { useQuery, UseQueryOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { GetUserListRequest, User } from '@/features/users/domain/models'
import { ApiError } from '@/api/apiError'
import { PaginatedResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 用户列表查询的选项类型
export type UseUserListQueryOptions = Omit<
  UseQueryOptions<PaginatedResponse<User>, ApiError>,
  'queryKey' | 'queryFn'
>

/**
 * 获取用户列表React Query Hook
 * 遵循架构约束文档中的命名规范：use<对象><操作>Query
 */
export const useUserListQuery = (
  params?: GetUserListRequest,
  options?: UseUserListQueryOptions
) => {
  return useQuery<PaginatedResponse<User>, ApiError>({
    queryKey: ['users', 'list', params],
    queryFn: async () => {
      const userApi = getUserApi()
      const response = await userApi.getUserList(params)
      return response.data
    },
    staleTime: 5 * 60 * 1000, // 5 分钟
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401) {
        return false;
      }
      // 其他错误最多重试2次
      return failureCount < 2;
    },
    // 添加条件执行，只有在有token时才执行查询
    enabled: typeof window !== 'undefined' && !!localStorage.getItem('auth_token'),
    ...options
  })
}