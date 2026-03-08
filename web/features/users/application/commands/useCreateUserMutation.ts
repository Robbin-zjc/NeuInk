import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { CreateUserRequest, User } from '@/features/users/domain/models'
import { ApiError } from '@/api/apiError'
import { ApiResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 创建用户变更的选项类型
export type UseCreateUserMutationOptions = Omit<
  UseMutationOptions<ApiResponse<User>, ApiError, CreateUserRequest>,
  'mutationFn'
> & {
  onSuccess?: (data: User, variables: CreateUserRequest, context: unknown) => void
  onError?: (error: ApiError, variables: CreateUserRequest, context: unknown) => void
}

/**
 * 创建用户Mutation React Query Hook
 * 遵循架构约束文档中的命名规范：use<动作><对象>
 */
export const useCreateUserMutation = (
  options?: UseCreateUserMutationOptions
) => {
  return useMutation<ApiResponse<User>, ApiError, CreateUserRequest>({
    mutationFn: async (userData) => {
      const userApi = getUserApi()
      try {
        const response = await userApi.createUser(userData)
        return response
      } catch (error) {
        throw error
      }
    },
    onSuccess: (response, variables, context) => {
      // 显示成功提示，使用后端返回的消息
      toast.success(response.message || `用户 ${variables.username} 创建成功`)
      // 调用用户自定义的成功回调，传递用户数据
      options?.onSuccess?.(response.data, variables, context)
    },
    onError: (error, variables, context) => {
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        // 显示错误提示，使用后端返回的错误消息
        toast.error(`创建用户失败: ${error.message}`)
      }
      // 调用用户自定义的错误回调
      options?.onError?.(error, variables, context)
    },
    ...options
  })
}