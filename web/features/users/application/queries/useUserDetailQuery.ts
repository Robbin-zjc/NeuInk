import { useQuery, UseQueryOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { User } from '@/features/users/domain/models'
import { ApiError } from '@/api/apiError'
import { toast } from 'sonner'

// 用户详情查询的选项类型
export type UseUserDetailQueryOptions = Omit<
  UseQueryOptions<User, ApiError>,
  'queryKey' | 'queryFn'
>

/**
 * 获取用户详情React Query Hook
 * 遵循架构约束文档中的命名规范：use<对象><操作>Query
 */
export const useUserDetailQuery = (
  userId: string,
  options?: UseUserDetailQueryOptions
) => {
  return useQuery<User, ApiError>({
    queryKey: ['users', 'detail', userId],
    queryFn: async () => {
      const userApi = getUserApi()
      const response = await userApi.getUserDetail(userId)
      return response.data
    },
    enabled: !!userId && typeof window !== 'undefined' && !!localStorage.getItem('auth_token'), // 只有userId 存在且有 token 时才执行查询
    staleTime: 5 * 60 * 1000, // 5 分钟
    retry: (failureCount, error: any) => {
      // 对于认证错误，不重试
      if (error.statusCode === 401) {
        return false;
      }
      // 其他错误最多重试2次
      return failureCount < 2;
    },
    ...options
  })
}