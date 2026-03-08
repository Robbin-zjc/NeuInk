// 导出权限Hook
export { usePaperDetailPermissions } from './usePaperDetailPermissions';

// 导出查询Hook
export {
  usePaperDetailQuery,
  usePaperContentQuery,
  usePaperSectionsQuery,
  usePaperReferencesQuery
} from './usePaperDetailQuery';

// 导出变更Hook
export {
  useCreateSectionMutation,
  useUpdateSectionMutation,
  useDeleteSectionMutation,
  useCreateBlockMutation,
  useUpdateBlockMutation,
  useDeleteBlockMutation,
  useUpdateMetadataMutation,
  useUpdateAbstractKeywordsMutation,
  useUpdateReferencesMutation,
  useUploadImageMutation,
  useExportPaperMutation,
  useUpdateVisibilityMutation
} from './usePaperDetailMutations';

// 导出阅读时长追踪Hook
export { useReadingTimeTracker } from './useReadingTimeTracker';

import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { usePaperDetailApi } from './usePaperDetailApi'
import type { PaperMetadata } from '@/features/papers/shared/domain'
import type { PaperType } from '@/features/papers/paper-detail/infrastructure'

export function usePaperMetadataEditor(paperId: string, paperType: PaperType) {
  const paperApi = usePaperDetailApi(paperType)

  const [isMetadataEditorOpen, setIsMetadataEditorOpen] = useState(false)
  const [isAbstractKeywordsEditorOpen, setIsAbstractKeywordsEditorOpen] = useState(false)
  const [isOtherInfoEditorOpen, setIsOtherInfoEditorOpen] = useState(false)
  const [metadataEditorInitial, setMetadataEditorInitial] = useState<any>(null)
  const [abstractKeywordsEditorInitial, setAbstractKeywordsEditorInitial] = useState<any>(null)
  const [otherInfoEditorInitial, setOtherInfoEditorInitial] = useState<any>(null)

  const handleMetadataUpdate = useCallback(async (metadata: Partial<PaperMetadata>, onOptimisticUpdate?: (data: any) => void): Promise<void> => {
    try {
      onOptimisticUpdate?.({ metadata })
      await paperApi.updateMetadata(paperId, metadata)
      toast.message('元数据已更新')
      setIsMetadataEditorOpen(false)
    } catch (error) {
      if (metadataEditorInitial) {
        onOptimisticUpdate?.({ metadata: metadataEditorInitial })
      }
      const errorMsg = error instanceof Error ? error.message : '更新元数据失败'
      toast.error(errorMsg)
    }
  }, [paperApi, paperId, metadataEditorInitial])

  const handleAbstractKeywordsUpdate = useCallback(async (abstract: Record<string, string>, keywords: string[], onOptimisticUpdate?: (data: any) => void): Promise<void> => {
    try {
      onOptimisticUpdate?.({ abstract, keywords })
      await paperApi.updateAbstractKeywords(paperId, { abstract, keywords })
      toast.message('摘要和关键词已更新')
      setIsAbstractKeywordsEditorOpen(false)
    } catch (error) {
      if (abstractKeywordsEditorInitial) {
        onOptimisticUpdate?.({
          abstract: abstractKeywordsEditorInitial.abstract,
          keywords: abstractKeywordsEditorInitial.keywords
        })
      }
      const errorMsg = error instanceof Error ? error.message : '更新摘要和关键词失败'
      toast.error(errorMsg)
    }
  }, [paperApi, paperId, abstractKeywordsEditorInitial])

  const handleOtherInfoUpdate = useCallback(async (otherInfo: any, onOptimisticUpdate?: (data: any) => void): Promise<void> => {
    try {
      onOptimisticUpdate?.({ metadata: otherInfo })
      await paperApi.updateMetadata(paperId, otherInfo)
      toast.message('其他信息已更新')
      setIsOtherInfoEditorOpen(false)
    } catch (error) {
      if (otherInfoEditorInitial) {
        onOptimisticUpdate?.({ metadata: otherInfoEditorInitial })
      }
      const errorMsg = error instanceof Error ? error.message : '更新其他信息失败'
      toast.error(errorMsg)
    }
  }, [paperApi, paperId, otherInfoEditorInitial])

  return {
    isMetadataEditorOpen,
    isAbstractKeywordsEditorOpen,
    isOtherInfoEditorOpen,
    metadataEditorInitial,
    abstractKeywordsEditorInitial,
    otherInfoEditorInitial,
    setIsMetadataEditorOpen,
    setIsAbstractKeywordsEditorOpen,
    setIsOtherInfoEditorOpen,
    setMetadataEditorInitial,
    setAbstractKeywordsEditorInitial,
    setOtherInfoEditorInitial,
    handleMetadataUpdate,
    handleAbstractKeywordsUpdate,
    handleOtherInfoUpdate
  }
}

import type { Section } from '@/features/papers/shared/domain'

export function useSectionEditor(paperId: string, paperType: PaperType) {
  const paperApi = usePaperDetailApi(paperType)

  const [editingSectionId, setEditingSectionId] = useState<string | null>(null)
  const [sectionEditorInitial, setSectionEditorInitial] = useState<Section | null>(null)

  /**
   * 乐观更新：修改章节标题
   */
  const handleSectionUpdate = useCallback(async (
    sectionId: string,
    updates: Partial<Section>,
    onOptimisticUpdate?: (data: any) => void
  ): Promise<void> => {
    try {
      // 乐观更新UI
      onOptimisticUpdate?.(updates)
      // 发送请求到后端
      await paperApi.updateSection(paperId, sectionId, updates)
      toast.success('章节已更新')
      setEditingSectionId(null)
    } catch (error) {
      // 失败回滚
      if (sectionEditorInitial) {
        onOptimisticUpdate?.(sectionEditorInitial)
      }
      const errorMsg = error instanceof Error ? error.message : '更新章节失败'
      toast.error(errorMsg)
    }
  }, [paperApi, paperId, sectionEditorInitial])

  /**
   * 乐观删除：删除章节
   */
  const handleSectionDelete = useCallback(async (
    sectionId: string,
    onOptimisticDelete?: () => void
  ): Promise<void> => {
    try {
      // 乐观删除UI
      onOptimisticDelete?.()
      // 发送删除请求
      await paperApi.deleteSection(paperId, sectionId)
      toast.success('章节已删除')
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '删除章节失败'
      toast.error(errorMsg)
      throw error // 抛出错误以便UI可以恢复
    }
  }, [paperApi, paperId])

  /**
   * 创建章节
   */
  const handleSectionCreate = useCallback(async (
    newSection: Section,
    position: number
  ): Promise<void> => {
    try {
      // 发送创建请求到后端
      const response = await paperApi.createSection(paperId, {
        id: newSection.id,
        title: newSection.title,
        title_zh: newSection.title_zh,
        number: newSection.number,
        position: position,
        is_appendix: false,
        blocks: newSection.blocks || []
      })
      toast.success('章节已创建')
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '创建章节失败'
      toast.error(errorMsg)
      throw error
    }
  }, [paperApi, paperId])

  /**
   * 乐观上移：向上移动章节
   */
  const handleSectionMoveUp = useCallback(async (
    sectionIndex: number,
    allSections: Section[],
    onOptimisticMove?: () => void
  ): Promise<void> => {
    if (sectionIndex === 0) {
      toast.error('已经是第一个章节')
      return
    }

    try {
      const sectionId = allSections[sectionIndex].id

      // 乐观更新UI
      onOptimisticMove?.()

      // 发送上移请求
      await paperApi.moveSectionUp(paperId, sectionId)
      toast.success('章节已上移')
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '上移章节失败'
      toast.error(errorMsg)
      throw error
    }
  }, [paperApi, paperId])

  /**
   * 乐观下移：向下移动章节
   */
  const handleSectionMoveDown = useCallback(async (
    sectionIndex: number,
    allSections: Section[],
    onOptimisticMove?: () => void
  ): Promise<void> => {
    if (sectionIndex >= allSections.length - 1) {
      toast.error('已经是最后一个章节')
      return
    }

    try {
      const sectionId = allSections[sectionIndex].id

      // 乐观更新UI
      onOptimisticMove?.()

      // 发送下移请求
      await paperApi.moveSectionDown(paperId, sectionId)
      toast.success('章节已下移')
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '下移章节失败'
      toast.error(errorMsg)
      throw error
    }
  }, [paperApi, paperId])

  return {
    editingSectionId,
    sectionEditorInitial,
    setEditingSectionId,
    setSectionEditorInitial,
    handleSectionUpdate,
    handleSectionDelete,
    handleSectionCreate,
    handleSectionMoveUp,
    handleSectionMoveDown
  }
}
