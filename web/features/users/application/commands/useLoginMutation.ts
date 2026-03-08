import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { LoginRequest, LoginResponse } from '@/features/users/domain/models'
import { ApiError, isApiError } from '@/api/apiError'
import { ApiResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 登录 Mutation 的选项类型
export type UseLoginMutationOptions = Omit<
  UseMutationOptions<ApiResponse<LoginResponse>, ApiError, LoginRequest>,
  'mutationFn'
>

/**
 * 用户登录Mutation React Query Hook
 * 遵循架构约束文档中的命名规范：use<动作><对象>
 */
export const useLoginMutation = (options?: UseLoginMutationOptions) => {
  return useMutation<ApiResponse<LoginResponse>, ApiError, LoginRequest>({
    mutationFn: async (credentials: LoginRequest) => {
      const userApi = getUserApi()
      const response = await userApi.login(credentials)
      return response
    },
    onSuccess: (data, variables, context, mutation) => {
      // 显示成功提示，使用后端返回的消息
      toast.success(data.message || `登录成功`)
      // 调用用户自定义的成功回调，传递登录响应数据
      options?.onSuccess?.(data, variables, context, mutation)
    },
    onError: (error, variables, context, mutation) => {
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (isApiError(error) && error.statusCode !== 401) {
        // 显示错误提示，使用后端返回的错误消息
        toast.error(`登录失败: ${error.message}`)
      }
      // 调用用户传入的错误处理函数
      options?.onError?.(error, variables, context, mutation)
    },
    ...options
  })
}