import { useMutation, useQueryClient } from '@tanstack/react-query'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { PaperMetadata, PublicPaper } from '@/features/papers/shared/domain'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { adminPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { PublicPaperAccessContextFactory } from '../../domain/publicPaperAccessContext'

interface UpdatePublicPaperMetadataVariables {
  paperId: string
  metadata: Partial<PaperMetadata>
}

export const useUpdatePublicPaperMetadataMutation = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const accessContext = PublicPaperAccessContextFactory.create(user)

  return useMutation({
    mutationFn: ({ paperId, metadata }: UpdatePublicPaperMetadataVariables) =>
      publicPaperApi.updatePublicPaperMetadata(accessContext, paperId, metadata),

    // 乐观更新：提交前立即更新 UI
    onMutate: async (variables) => {
      // 取消任何正在进行的重新获取查询
      await queryClient.cancelQueries({
        queryKey: publicPaperQueryKeys.detail(variables.paperId),
      })

      // 获取旧数据用于回滚
      const previousData = queryClient.getQueryData<PublicPaper>(
        publicPaperQueryKeys.detail(variables.paperId)
      )

      // 立即更新 UI，显示新值
      queryClient.setQueryData(
        publicPaperQueryKeys.detail(variables.paperId),
        (oldData: PublicPaper | undefined) => {
          if (!oldData) return oldData
          return {
            ...oldData,
            metadata: {
              ...oldData.metadata,
              ...variables.metadata
            }
          }
        }
      )

      // 返回旧数据用于失败时回滚
      return { previousData }
    },

    onSuccess: () => {
      toast.success(`论文元数据更新成功`)

      // 使列表查询失效，以便重新获取数据
      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.lists()
      })

      // 使管理员查询失效
      queryClient.invalidateQueries({
        queryKey: adminPaperQueryKeys.lists()
      })
    },

    onError: (error: any, variables, context: any) => {
      toast.error(`更新论文元数据失败: ${error.message}`)

      // 失败时回滚到旧数据
      if (context?.previousData) {
        queryClient.setQueryData(
          publicPaperQueryKeys.detail(variables.paperId),
          context.previousData
        )
      }
    },
  })
}

interface UpdatePublicPaperAbstractAndKeywordsVariables {
  paperId: string
  abstract?: Record<string, string>
  keywords?: string[]
}

export const useUpdatePublicPaperAbstractAndKeywordsMutation = () => {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const accessContext = PublicPaperAccessContextFactory.create(user)

  return useMutation({
    mutationFn: ({ paperId, abstract, keywords }: UpdatePublicPaperAbstractAndKeywordsVariables) =>
      publicPaperApi.updatePaperAbstractAndKeywords(accessContext, paperId, { abstract, keywords }),

    // 乐观更新：提交前立即更新 UI
    onMutate: async (variables) => {
      // 取消任何正在进行的重新获取查询
      await queryClient.cancelQueries({
        queryKey: publicPaperQueryKeys.detail(variables.paperId),
      })

      // 获取旧数据用于回滚
      const previousData = queryClient.getQueryData<PublicPaper>(
        publicPaperQueryKeys.detail(variables.paperId)
      )

      // 立即更新 UI，显示新值
      queryClient.setQueryData(
        publicPaperQueryKeys.detail(variables.paperId),
        (oldData: PublicPaper | undefined) => {
          if (!oldData) return oldData
          return {
            ...oldData,
            abstract: variables.abstract || oldData.abstract,
            keywords: variables.keywords || oldData.keywords
          }
        }
      )

      // 返回旧数据用于失败时回滚
      return { previousData }
    },

    onSuccess: () => {
      toast.success(`论文摘要和关键词更新成功`)

      // 使列表查询失效，以便重新获取数据
      queryClient.invalidateQueries({
        queryKey: publicPaperQueryKeys.lists()
      })

      // 使管理员查询失效
      queryClient.invalidateQueries({
        queryKey: adminPaperQueryKeys.lists()
      })
    },

    onError: (error: any, variables, context: any) => {
      toast.error(`更新论文摘要和关键词失败: ${error.message}`)

      // 失败时回滚到旧数据
      if (context?.previousData) {
        queryClient.setQueryData(
          publicPaperQueryKeys.detail(variables.paperId),
          context.previousData
        )
      }
    },
  })
}


