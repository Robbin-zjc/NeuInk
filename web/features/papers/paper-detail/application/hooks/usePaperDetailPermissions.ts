import { useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PaperDetailAccessContextFactory } from '@/features/papers/paper-detail/domain/access-context'

export const usePaperDetailPermissions = (paperId: string, paperType: 'public' | 'user') => {
  const { user } = useAuth()
  
  return useMemo(() => {
    const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined)
    return {
      canView: accessContext.canView,
      canEdit: accessContext.canEdit,
      canDelete: accessContext.canDelete,
      canShare: accessContext.canShare,
      canDownload: accessContext.canDownload,
      canViewPaper: accessContext.canViewPaper,
      canEditMetadata: accessContext.canEditMetadata,
      canEditContent: accessContext.canEditContent,
      canEditAbstract: accessContext.canEditAbstract,
      canEditReferences: accessContext.canEditReferences,
      canEditAttachments: accessContext.canEditAttachments,
      canDownloadAttachments: accessContext.canDownloadAttachments,
      canViewFullContent: accessContext.canViewFullContent,
      canManageNotes: accessContext.canManageNotes,
      canExportPaper: accessContext.canExportPaper,
      canViewPaperDetail: accessContext.canViewPaperDetail,
      isAdmin: accessContext.isAdmin,
    }
  }, [user?.id, user?.role, paperId, paperType])
}
