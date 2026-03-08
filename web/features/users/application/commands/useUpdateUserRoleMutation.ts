import { useMutation, UseMutationOptions } from '@tanstack/react-query'
import { getUserApi } from '@/features/users/infrastructure/api/userApi'
import { UpdateUserRoleRequest, User } from '@/features/users/domain/models'
import { ApiError } from '@/api/apiError'
import { ApiResponse } from '@/types/apiResponse'
import { toast } from 'sonner'

// 更新用户角色变更的选项类型
export type UseUpdateUserRoleMutationOptions = Omit<
  UseMutationOptions<ApiResponse<User>, ApiError, { userId: string; roleData: UpdateUserRoleRequest }>,
  'mutationFn'
> & {
  onSuccess?: (data: User, variables: { userId: string; roleData: UpdateUserRoleRequest }, context: unknown) => void
  onError?: (error: ApiError, variables: { userId: string; roleData: UpdateUserRoleRequest }, context: unknown) => void
}

/**
 * 更新用户角色Mutation React Query Hook
 * 遵循架构约束文档中的命名规范：use<动作><对象>
 */
export const useUpdateUserRoleMutation = (
  options?: UseUpdateUserRoleMutationOptions
) => {
  return useMutation<ApiResponse<User>, ApiError, { userId: string; roleData: UpdateUserRoleRequest }>({
    mutationFn: async ({ userId, roleData }) => {
      const userApi = getUserApi()
      const response = await userApi.updateUserRole(userId, roleData)
      return response
    },
    onSuccess: (response, variables, context) => {
      // 显示成功提示，使用后端返回的消息
      toast.success(response.message || `用户角色更新成功`)
      // 调用用户自定义的成功回调，传递用户数据
      options?.onSuccess?.(response.data, variables, context)
    },
    onError: (error, variables, context) => {
      // 对于认证错误，不显示 toast，因为已经在 HttpClient 中处理了
      if (error.statusCode !== 401) {
        // 显示错误提示，使用后端返回的错误消息
        toast.error(`更新用户角色失败: ${error.message}`)
      }
      // 调用用户自定义的错误回调
      options?.onError?.(error, variables, context)
    },
    ...options
  })
}