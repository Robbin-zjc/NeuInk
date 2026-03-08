import { useMutation, UseMutationOptions, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

/**
 * 论文详情 Mutation 参数
 */
export interface PaperDetailMutationParams {
  paperId: string
  paperType: 'public' | 'user'
}

/**
 * 论文详情 Mutation 配置
 */
export interface PaperDetailMutationConfig {
  successMessage?: string
  errorMessage?: string
  invalidateQueries?: Array<{
    queryKey: any[]
    type?: 'active' | 'all'
  }>
  onMutate?: (variables: any) => Promise<any> | any
  onSuccess?: (data: any, variables: any, context?: any) => void
  onError?: (error: any, variables: any, context?: any) => void
}

/**
 * 创建论文详情 Mutation
 * 
 * @param mutationFn - Mutation 函数，接收 params 和 variables
 * @param config - Mutation 配置
 * @returns 返回一个函数，该函数接收 params 和 options，返回 useMutation 的结果
 */
export function createPaperDetailMutation<TData = any, TVariables = any>(
  mutationFn: (params: PaperDetailMutationParams, variables: TVariables) => Promise<TData>,
  config: PaperDetailMutationConfig
) {
  return (
    params: PaperDetailMutationParams,
    options?: UseMutationOptions<TData, Error, TVariables>
  ) => {
    const queryClient = useQueryClient()

    // 提取 options 中的回调，避免被 ...options 覆盖
    const { onMutate: optionsOnMutate, onSuccess: optionsOnSuccess, onError: optionsOnError, ...restOptions } = options || {}

    return useMutation<TData, Error, TVariables>({
      ...restOptions,
      mutationFn: (variables: TVariables) => mutationFn(params, variables),

      // 乐观更新：提交前执行
      onMutate: async (variables: TVariables) => {
        // 调用配置的 onMutate 回调
        const context = await config.onMutate?.(variables)

        // 调用用户自定义的 onMutate 回调（如果存在）
        // 使用类型断言来处理参数不匹配的问题
        let userContext: any = undefined
        if (optionsOnMutate) {
          try {
            userContext = await optionsOnMutate(variables, context as any)
          } catch (error) {
            // 错误处理
          }
        }

        // 合并两个 context
        return {
          ...(typeof context === 'object' ? context : {}),
          ...(typeof userContext === 'object' ? userContext : {})
        }
      },

      onSuccess: (data, variables, context, mutation) => {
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

        // 调用配置的成功回调
        config.onSuccess?.(data, variables, context)

        // 调用用户自定义的成功回调
        optionsOnSuccess?.(data, variables, context, mutation)
      },

      onError: (error, variables, context, mutation) => {
        // 显示错误消息
        const errorMessage = config.errorMessage || `操作失败: ${error.message}`
        toast.error(errorMessage)

        // 调用配置的错误回调
        config.onError?.(error, variables, context)

        // 调用用户自定义的错误回调
        optionsOnError?.(error, variables, context, mutation)
      }
    })
  }
}

/**
 * 创建标准的论文详情 Mutation 配置
 * 
 * @param paperId - 论文 ID
 * @param paperType - 论文类型
 * @param operationType - 操作类型（用于生成消息）
 * @returns Mutation 配置
 */
export function createStandardPaperDetailConfig(
  paperId: string,
  paperType: 'public' | 'user',
  operationType: 'section' | 'block' | 'metadata' | 'abstract' | 'references'
): PaperDetailMutationConfig {
  const operationMessages: Record<typeof operationType, { success: string; error: string }> = {
    section: { success: '章节操作成功', error: '章节操作失败' },
    block: { success: '内容块操作成功', error: '内容块操作失败' },
    metadata: { success: '元数据更新成功', error: '元数据更新失败' },
    abstract: { success: '摘要和关键词更新成功', error: '摘要和关键词更新失败' },
    references: { success: '参考文献更新成功', error: '参考文献更新失败' }
  }

  const messages = operationMessages[operationType]

  return {
    successMessage: messages.success,
    errorMessage: messages.error,
    // 对于 block 操作，不立即失效查询，让乐观更新保持
    // 其他操作仍然需要失效查询以获取最新数据
    invalidateQueries: operationType === 'block' ? [] : [
      { queryKey: ['paper-detail', paperId, paperType], type: 'active' },
      { queryKey: ['paper-detail', 'content', paperId, paperType], type: 'active' },
      { queryKey: ['paper-detail', 'sections', paperId, paperType], type: 'active' }
    ]
  }
}

