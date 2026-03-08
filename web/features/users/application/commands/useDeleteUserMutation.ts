import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { ApiError } from '@/api/apiError'
import { ApiResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 删除用户变更的选项类型
export type UseDeleteUserMutationOptions = Omit<
  UseMutationOptions<ApiResponse<{ message: string }>, ApiError, string>,
  'mutationFn'
> & {
  onSuccess?: (data: { message: string }, variables: string, context: unknown) => void
  onError?: (error: ApiError, variables: string, context: unknown) => void
}

/**
 * 删除用户Mutation React Query Hook
 * 遵循架构约束文档中的命名规范：use<动作><对象>
 */
export const useDeleteUserMutation = (
  options?: UseDeleteUserMutationOptions
) => {
  return useMutation<ApiResponse<{ message: string }>, ApiError, string>({
    mutationFn: async (userId) => {
      const userApi = getUserApi()
      const response = await userApi.deleteUser(userId)
      return response
    },
    onSuccess: (response, variables, context) => {
      // 显示成功提示，使用后端返回的消息
      toast.success(response.message || `用户删除成功`)
      // 调用用户自定义的成功回调，传递消息数据
      options?.onSuccess?.(response.data, variables, context)
    },
    onError: (error, variables, context) => {
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        // 显示错误提示，使用后端返回的错误消息
        toast.error(`删除用户失败: ${error.message}`)
      }
      // 调用用户自定义的错误回调
      options?.onError?.(error, variables, context)
    },
    ...options
  })
}