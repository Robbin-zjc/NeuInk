import { UseMutationOptions, useQueryClient } from '@tanstack/react-query'
import {
  createPaperDetailMutation,
  createStandardPaperDetailConfig,
  PaperDetailMutationParams
} from '@/features/papers/shared/application/hooks/mutationFactory'
import { createPaperDetailApi } from '@/features/papers/paper-detail/infrastructure/paperDetailApi'
import { PaperDetailAccessContextFactory } from '@/features/papers/paper-detail/domain/access-context'
import { useAuth } from '@/contexts/AuthContext'
import {
  CreateSectionRequest,
  UpdateSectionRequest,
  CreateBlockRequest,
  UpdateBlockRequest,
  UpdateReferencesRequest,
  UpdateAbstractKeywordsRequest,
  UpdateMetadataRequest
} from '@/features/papers/shared/domain'

// 论文详情操作参数
export interface UsePaperDetailMutationsParams {
  paperId: string
  paperType: 'public' | 'user'
}

// 创建章节Hook
export const useCreateSectionMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<any, Error, CreateSectionRequest>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    // API 调用函数
    async (params: PaperDetailMutationParams, variables: CreateSectionRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.createSection(params.paperId, variables)
    },
    // 标准配置
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'section')
  )(params, options)
}

// 更新章节Hook
export const useUpdateSectionMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  options?: UseMutationOptions<any, Error, UpdateSectionRequest>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateSectionRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.updateSection(params.paperId, sectionId, variables)
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'section')
  )(params, options)
}

// 删除章节Hook
export const useDeleteSectionMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  options?: UseMutationOptions<void, Error, void>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.deleteSection(params.paperId, sectionId)
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'section')
  )(params, options)
}

// 创建内容块Hook
export const useCreateBlockMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  options?: UseMutationOptions<any, Error, CreateBlockRequest>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: CreateBlockRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.createBlock(params.paperId, sectionId, variables)
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'block')
  )(params, options)
}

// 创建内容块（带乐观更新）
export const useCreateBlockMutationWithOptimistic = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  targetBlockId?: string,
  options?: UseMutationOptions<any, Error, CreateBlockRequest>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: CreateBlockRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.createBlock(params.paperId, sectionId, variables)
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'block'),
      // 乐观更新：立即添加新块到 UI
      onMutate: async (variables: CreateBlockRequest) => {
        // 取消查询
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        // 获取旧数据
        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        // 更新数据
        queryClient.setQueryData(
          ['paper-detail', 'detail', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            const sections = oldData.data?.sections || oldData.sections;
            if (!sections) return oldData;

            const updatedSections = sections.map((section: any) => {
              if (section.id === sectionId) {
                const blocks = section.blocks || [];

                // 找到目标块的位置
                let insertIndex = blocks.length; // 默认添加到末尾
                if (targetBlockId) {
                  const targetIndex = blocks.findIndex((b: any) => b.id === targetBlockId);
                  if (targetIndex !== -1) {
                    insertIndex = targetIndex + 1; // 在目标块后面插入
                  }
                }

                // 插入新块
                const newBlocks = [...blocks];
                newBlocks.splice(insertIndex, 0, variables);

                return {
                  ...section,
                  blocks: newBlocks
                }
              }
              return section
            })

            // 保持原有结构
            if (oldData.data?.sections) {
              return {
                ...oldData,
                data: { ...oldData.data, sections: updatedSections }
              }
            }
            return { ...oldData, sections: updatedSections }
          }
        )

        return { previousData }
      },
      onError: (_error: any, _variables: CreateBlockRequest, context: any) => {
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 更新内容块Hook
export const useUpdateBlockMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string,
  options?: UseMutationOptions<any, Error, UpdateBlockRequest>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateBlockRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.updateBlock(params.paperId, sectionId, blockId, variables)
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'block')
  )(params, options)
}

// 删除内容块Hook
export const useDeleteBlockMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string,
  options?: UseMutationOptions<void, Error, void>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.deleteBlock(params.paperId, sectionId, blockId)
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'block')
  )(params, options)
}

// 向上移动内容块Hook（带乐观更新）
export const useMoveBlockUpMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string,
  options?: UseMutationOptions<void, Error, void>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.moveBlockUp(params.paperId, sectionId, blockId)
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'block'),
      successMessage: '内容块已向上移动',
      // 乐观更新：立即更新 UI
      onMutate: async () => {
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        queryClient.setQueryData(
          ['paper-detail', 'detail', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            const sections = oldData.data?.sections || oldData.sections
            if (!sections) return oldData

            const updatedSections = sections.map((section: any) => {
              if (section.id === sectionId) {
                const blocks = section.blocks || []
                const blockIndex = blocks.findIndex((b: any) => b.id === blockId)

                if (blockIndex > 0) {
                  const newBlocks = [...blocks]
                  const [movedBlock] = newBlocks.splice(blockIndex, 1)
                  newBlocks.splice(blockIndex - 1, 0, movedBlock)

                  return {
                    ...section,
                    blocks: newBlocks
                  }
                }
              }
              return section
            })

            return oldData.data
              ? { ...oldData, data: { ...oldData.data, sections: updatedSections } }
              : { ...oldData, sections: updatedSections }
          }
        )

        return { previousData }
      },
      onError: (_error: any, _variables: any, context: any) => {
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 向下移动内容块Hook（带乐观更新）
export const useMoveBlockDownMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string,
  options?: UseMutationOptions<void, Error, void>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.moveBlockDown(params.paperId, sectionId, blockId)
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'block'),
      successMessage: '内容块已向下移动',
      // 乐观更新：立即更新 UI
      onMutate: async () => {
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        queryClient.setQueryData(
          ['paper-detail', 'detail', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            const sections = oldData.data?.sections || oldData.sections
            if (!sections) return oldData

            const updatedSections = sections.map((section: any) => {
              if (section.id === sectionId) {
                const blocks = section.blocks || []
                const blockIndex = blocks.findIndex((b: any) => b.id === blockId)

                if (blockIndex >= 0 && blockIndex < blocks.length - 1) {
                  const newBlocks = [...blocks]
                  const [movedBlock] = newBlocks.splice(blockIndex, 1)
                  newBlocks.splice(blockIndex + 1, 0, movedBlock)

                  return {
                    ...section,
                    blocks: newBlocks
                  }
                }
              }
              return section
            })

            return oldData.data
              ? { ...oldData, data: { ...oldData.data, sections: updatedSections } }
              : { ...oldData, sections: updatedSections }
          }
        )

        return { previousData }
      },
      onError: (_error: any, _variables: any, context: any) => {
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 更新元数据Hook
export const useUpdateMetadataMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<any, Error, UpdateMetadataRequest>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateMetadataRequest) => {
      // 这里权限检查由后端进行，前端只需要确保用户有基本的编辑权限
      // 对于用户论文，后端会检查 user_id 是否匹配
      // 对于公共论文，后端会检查用户是否是管理员
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      const result = await api.updateMetadata(params.paperId, variables)
      return result
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'metadata'),
      // 乐观更新：立即更新 UI
      onMutate: async (variables: UpdateMetadataRequest) => {
        // 取消任何正在进行的重新获取查询
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        // 获取旧数据用于回滚
        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        // 立即更新 UI，显示新值
        queryClient.setQueryData(
          ['paper-detail', 'detail', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            // 更新元数据
            const updatedData = {
              ...oldData,
              metadata: {
                ...oldData.metadata,
                ...variables
              }
            }

            return updatedData
          }
        )

        // 返回旧数据用于失败时回滚
        return { previousData }
      },
      onError: (_error: any, _variables: UpdateMetadataRequest, context: any) => {
        // 失败时回滚到旧数据
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 更新摘要和关键词Hook
export const useUpdateAbstractKeywordsMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<any, Error, UpdateAbstractKeywordsRequest>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateAbstractKeywordsRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      // 确保 abstract 字段存在，如果不存在则使用空对象
      const abstract = variables.abstract || {}
      return api.updateAbstractKeywords(params.paperId, { abstract, keywords: variables.keywords || [] })
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'abstract'),
      // 乐观更新：立即更新 UI
      onMutate: async (variables: UpdateAbstractKeywordsRequest) => {
        // 取消任何正在进行的重新获取查询
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        // 获取旧数据用于回滚
        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        // 立即更新 UI，显示新值
        queryClient.setQueryData(
          ['paper-detail', 'detail', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            // 更新摘要和关键词
            const updatedData = {
              ...oldData,
              abstract: variables.abstract || oldData.abstract,
              keywords: variables.keywords || oldData.keywords
            }

            return updatedData
          }
        )

        // 返回旧数据用于失败时回滚
        return { previousData }
      },
      onError: (_error: any, _variables: UpdateAbstractKeywordsRequest, context: any) => {
        // 失败时回滚到旧数据
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 更新参考文献Hook
export const useUpdateReferencesMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<any, Error, UpdateReferencesRequest>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateReferencesRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      // UpdateReferencesRequest 现在直接是数组
      return api.updatePaperReferences(params.paperId, Array.isArray(variables) ? variables : [])
    },
    createStandardPaperDetailConfig(params.paperId, params.paperType, 'references')
  )(params, options)
}

// 上传图片Hook
export const useUploadImageMutation = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  options?: UseMutationOptions<any, Error, { blockData: any; file: File }>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: { blockData: any; file: File }) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.uploadImageBlock(params.paperId, sectionId, variables.blockData, variables.file)
    },
    {
      successMessage: '图片上传成功',
      invalidateQueries: [
        { queryKey: ['paper-detail', 'sections', params.paperId, params.paperType], type: 'active' },
        { queryKey: ['paper-detail', 'content', params.paperId, params.paperType], type: 'active' }
      ]
    }
  )(params, options)
}

// 更新内容块（带乐观更新）
export const useUpdateBlockMutationWithOptimistic = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string,
  options?: UseMutationOptions<any, Error, UpdateBlockRequest>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: UpdateBlockRequest) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      return api.updateBlock(params.paperId, sectionId, blockId, variables)
    },
    {
      ...createStandardPaperDetailConfig(params.paperId, params.paperType, 'block'),
      // 乐观更新：立即更新 UI
      onMutate: async (variables: UpdateBlockRequest) => {
        // 取消查询
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })

        // 获取旧数据
        const previousData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )

        // 更新函数：更新对应的块
        const updateBlockInSections = (sections: any[] = []) => {
          return sections.map((section: any) => {
            if (section.id === sectionId) {
              return {
                ...section,
                blocks: (section.blocks || []).map((block: any) => {
                  if (block.id === blockId) {
                    const updatedBlock = {
                      ...block,
                      ...variables
                    };
                    return updatedBlock;
                  }
                  return block
                })
              }
            }
            return section
          })
        }

        // 立即更新详情查询（如果存在sections）
        // 注意：detail 查询的数据结构可能是 {data: {sections: ...}} 或直接 {sections: ...}
        const detailSections = previousData?.data?.sections || previousData?.sections;
        if (detailSections) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            (oldData: any) => {
              if (!oldData) return oldData

              // 处理嵌套的 data 结构
              const currentSections = oldData.data?.sections || oldData.sections;
              if (!currentSections) return oldData;

              const updatedSections = updateBlockInSections(currentSections);

              // 保持原有的数据结构
              if (oldData.data?.sections) {
                const result1 = {
                  ...oldData,
                  data: {
                    ...oldData.data,
                    sections: updatedSections
                  }
                };
                return result1;
              }
              const result2 = {
                ...oldData,
                sections: updatedSections
              };
              return result2;
            }
          )
        }

        

        // 返回旧数据用于失败时回滚
        return { previousData }
      },
      onError: (_error: any, _variables: UpdateBlockRequest, context: any) => {
        if (context?.previousData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousData
          )
        }
      }
    }
  )(params, options)
}

// 上传图片块（带乐观更新）
export const useUploadImageBlockMutationWithOptimistic = (
  params: UsePaperDetailMutationsParams,
  sectionId: string,
  blockId: string | null, // null 表示创建新块
  options?: UseMutationOptions<any, Error, { blockData: any; file: File }>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const standardConfig = createStandardPaperDetailConfig(params.paperId, params.paperType, 'block')

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, variables: { blockData: any; file: File }) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)

      if (blockId) {
        // 更新现有图片块
        return api.updateImageBlock(params.paperId, sectionId, blockId, variables.blockData, variables.file)
      } else {
        // 创建新图片块
        return api.uploadImageBlock(params.paperId, sectionId, variables.blockData, variables.file)
      }
    },
    {
      successMessage: standardConfig.successMessage,
      // 强制重新获取数据，而不是依赖 invalidateQueries
      // 因为图片上传后后端返回的 URL 需要立即更新
      invalidateQueries: [
        { queryKey: ['paper-detail', 'content', params.paperId, params.paperType], type: 'active' },
        { queryKey: ['paper-detail', 'detail', params.paperId, params.paperType], type: 'active' }
      ],
      // 自定义乐观更新：立即更新 UI
      onMutate: async (variables: { blockData: any; file: File }) => {
        // 取消任何正在进行的重新获取查询
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType],
        })
        await queryClient.cancelQueries({
          queryKey: ['paper-detail', 'content', params.paperId, params.paperType],
        })

        // 获取旧数据用于回滚
        const previousDetailData = queryClient.getQueryData<any>(
          ['paper-detail', 'detail', params.paperId, params.paperType]
        )
        const previousContentData = queryClient.getQueryData<any>(
          ['paper-detail', 'content', params.paperId, params.paperType]
        )

        // 更新函数：更新对应的块
        const updateBlockInSections = (sections: any[] = []) => {
          return sections.map((section: any) => {
            if (section.id === sectionId) {
              if (blockId) {
                // 更新现有块
                return {
                  ...section,
                  blocks: (section.blocks || []).map((block: any) => {
                    if (block.id === blockId) {
                      // 检查是否有真实的图片文件（不是empty.txt占位符）
                      const hasRealFile = variables.file &&
                                         variables.file.size > 0 &&
                                         variables.file.name !== 'empty.txt' &&
                                         (variables.file.type === '' || variables.file.type.startsWith('image/'))


                      const updatedBlock = {
                        ...block,
                        ...variables.blockData,
                      }

                      // 只有当有真实图片文件时才更新src
                      if (hasRealFile) {
                        try {
                          updatedBlock.src = URL.createObjectURL(variables.file)
                        } catch (error) {
                        }
                      } else {
                      }

                      return updatedBlock
                    }
                    return block
                  })
                }
              } else {
                // 创建新块 - 不在乐观更新时添加，等待后端返回
                return section
              }
            }
            return section
          })
        }

        // 立即更新详情查询（如果存在sections）
        if (previousDetailData?.sections) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            (oldData: any) => {
              if (!oldData) return oldData

              const updatedSections = updateBlockInSections(oldData.sections)

              return {
                ...oldData,
                sections: updatedSections
              }
            }
          )
        }

        // 立即更新内容查询
        queryClient.setQueryData(
          ['paper-detail', 'content', params.paperId, params.paperType],
          (oldData: any) => {
            if (!oldData) return oldData

            const updatedSections = updateBlockInSections(oldData.sections)

            return {
              ...oldData,
              sections: updatedSections
            }
          }
        )

        return {
          previousDetailData,
          previousContentData
        }
      },
      onError: (error: any, _variables: any, context: any) => {
        if (context?.previousDetailData) {
          queryClient.setQueryData(
            ['paper-detail', 'detail', params.paperId, params.paperType],
            context.previousDetailData
          )
        }
        if (context?.previousContentData) {
          queryClient.setQueryData(
            ['paper-detail', 'content', params.paperId, params.paperType],
            context.previousContentData
          )
        }
      }
    }
  )(params, options)
}

// 导出论文Hook
export const useExportPaperMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<Blob, Error, string>
) => {
  const { user } = useAuth()

  return createPaperDetailMutation(
    async (params: PaperDetailMutationParams, format: string) => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)
      const blob = await api.exportPaper(params.paperId, format)

      // 创建下载链接
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `paper.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      return blob
    },
    {
      successMessage: '论文导出成功',
      invalidateQueries: [], // 导出操作不需要失效任何查询
      onSuccess: (_data: Blob, variables: string) => {
        // 在成功回调中显示具体的格式信息
      }
    }
  )(params, options)
}

// 更新公共论文可见性Hook
export const useUpdateVisibilityMutation = (
  params: UsePaperDetailMutationsParams,
  options?: UseMutationOptions<any, Error, 'draft' | 'published' | 'hidden'>
) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return createPaperDetailMutation(
    // API 调用函数
    async (params: PaperDetailMutationParams, visibility: 'draft' | 'published' | 'hidden') => {
      const accessContext = PaperDetailAccessContextFactory.create(user, params.paperType, undefined)
      const api = createPaperDetailApi(params.paperType)(accessContext)

      // 只有公共论文才有可见性
      if (params.paperType !== 'public') {
        throw new Error('只有公共论文才能更新可见性')
      }

      // 调用 API
      return api.updatePublicPaperVisibility(params.paperId, visibility)
    },
    // 配置
    {
      successMessage: '可见性更新成功',
      invalidateQueries: [
        { queryKey: ['paper-detail', 'detail', params.paperId, params.paperType] },
        { queryKey: ['paper-detail', 'content', params.paperId, params.paperType] }
      ],
      onSuccess: () => {
        // 刷新论文详情
        queryClient.invalidateQueries({
          queryKey: ['paper-detail', 'detail', params.paperId, params.paperType]
        })
      }
    }
  )(params, options)
}
