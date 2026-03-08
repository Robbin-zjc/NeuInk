import React from 'react'
import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { ResetUserPasswordRequest, User } from '@/features/users/domain/models'
import { ApiError } from '@/api/apiError'
import { ApiResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 重置用户密码的选项类型
export type UseResetUserPasswordMutationOptions = Omit<
  UseMutationOptions<ApiResponse<User>, ApiError, { userId: string; passwordData: ResetUserPasswordRequest }>,
  'mutationFn'
> & {
  onSuccess?: (data: User, variables: { userId: string; passwordData: ResetUserPasswordRequest }, context: unknown) => void
  onError?: (error: ApiError, variables: { userId: string; passwordData: ResetUserPasswordRequest }, context: unknown) => void
}

/**
 * 重置用户密码Mutation React Query Hook
 * 遵循架构约束文档中的命名规范：use<动作><对象>
 */
export const useResetUserPasswordMutation = (
  options?: UseResetUserPasswordMutationOptions
) => {
  // 使用 useMemo 来稳定mutation 函数的引用
  const mutationFn = React.useCallback(async ({ userId, passwordData }: { userId: string; passwordData: ResetUserPasswordRequest }) => {
    const userApi = getUserApi()
    const response = await userApi.resetUserPassword(userId, passwordData)
    return response
  }, [])

  return useMutation<ApiResponse<User>, ApiError, { userId: string; passwordData: ResetUserPasswordRequest }>({
    mutationFn,
    onSuccess: (response, variables, context) => {
      // 显示成功提示，使用后端返回的消息
      toast.success(response.message || `用户密码重置成功`)
      // 调用用户自定义的成功回调，传递用户数据
      options?.onSuccess?.(response.data, variables, context)
    },
    onError: (error: any, variables, context) => {
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        // 显示错误提示，使用后端返回的错误消息
        toast.error(`重置用户密码失败: ${error.message}`)
      }
      // 调用用户自定义的错误回调
      options?.onError?.(error, variables, context)
    },
    ...options
  })
}