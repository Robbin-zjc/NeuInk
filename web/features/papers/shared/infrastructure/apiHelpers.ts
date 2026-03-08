import { UseMutationOptions, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

/**
 * 通用的 API 请求配置
 */
export interface ApiRequestConfig {
  successMessage?: string
  errorMessage?: string
  invalidateQueries?: Array<{
    queryKey: any[]
    type?: 'active' | 'all'
  }>
  onSuccess?: (data: any, variables: any, context: any) => void
  onError?: (error: any, variables: any, context: any) => void
}

/**
 * 创建通用的 Mutation 配置
 * @param queryClient - React Query 的 QueryClient 实例
 * @param config - API 请求配置
 */
export function createMutationConfig<TData = any, TVariables = any, TContext = any>(
  queryClient: QueryClient,
  config: ApiRequestConfig
): UseMutationOptions<TData, Error, TVariables, TContext> {
  return {
    onSuccess: (data, variables, context) => {
      // 显示成功消息
      if (config.successMessage) {
        toast.success(config.successMessage)
      }

      // 使相关查询失效
      if (config.invalidateQueries) {
        config.invalidateQueries.forEach(({ queryKey, type = 'active' }) => {
          queryClient.invalidateQueries({ queryKey, type })
        })
      }

      // 调用自定义成功回调
      config.onSuccess?.(data, variables, context)
    },
    onError: (error, variables, context) => {
      // 显示错误消息
      const errorMessage = config.errorMessage || `操作失败: ${error.message}`
      toast.error(errorMessage)

      // 调用自定义错误回调
      config.onError?.(error, variables, context)
    },
  }
}

/**
 * 通用的权限检查函数
 */
export function checkPermission(
  accessContext: any,
  permission: string | ((context: any) => boolean),
  errorMessage?: string
): void {
  if (typeof permission === 'function') {
    if (!permission(accessContext)) {
      throw new Error(errorMessage || '权限不足')
    }
  } else {
    if (!accessContext[permission]) {
      throw new Error(errorMessage || '权限不足')
    }
  }
}

/**
 * 构建端点 URL 的辅助函数
 */
export function buildEndpoint(
  baseUrl: string,
  pathSegments: (string | number | undefined)[],
  queryParams?: Record<string, any>
): string {
  const path = pathSegments
    .filter(segment => segment !== undefined && segment !== null)
    .map(String)
    .join('/')

  let url = `${baseUrl}/${path}`

  if (queryParams) {
    const searchParams = new URLSearchParams()
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    const queryString = searchParams.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  }

  return url
}