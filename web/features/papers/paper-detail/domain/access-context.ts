import { BaseAccessContextImpl, ExtendedBaseAccessContext, Permission } from '../../shared/domain/permissions'
import { User, UserRole } from '@/features/users/domain/models'
import { PublicPaper, UserPaper } from '../../shared/domain/models'

/**
 * 论文详情权限上下文接口
 */
export interface PaperDetailAccessContext extends ExtendedBaseAccessContext {
  paperType: 'public' | 'user'
  paper?: PublicPaper | UserPaper | null
  
  canViewPaper: boolean
  canEditMetadata: boolean
  canEditContent: boolean
  canEditAbstract: boolean
  canEditReferences: boolean
  canEditAttachments: boolean
  canDownloadAttachments: boolean
  canViewFullContent: boolean
  canManageNotes: boolean
  canExportPaper: boolean
  canViewPaperDetail: boolean
  
  canEditPaper(paper: PublicPaper | UserPaper): boolean
  canDeletePaper(paper: PublicPaper | UserPaper): boolean
}

/**
 * 论文详情权限上下文实现
 */
class PaperDetailAccessContextImpl extends BaseAccessContextImpl implements PaperDetailAccessContext {
  paperType: 'public' | 'user'
  paper?: PublicPaper | UserPaper | null

  constructor(user: User | null, paperType: 'public' | 'user', paper?: PublicPaper | UserPaper | null) {
    super(user, user?.role || null)
    this.paperType = paperType
    this.paper = paper
  }

  get canViewPaper(): boolean {
    if (this.paperType === 'public') {
      return this.hasPermission(Permission.VIEW_PUBLISHED_PAPERS)
    }
    return this.isAuthenticated && this.hasPermission(Permission.VIEW_USER_PAPERS)
  }

  get canEditMetadata(): boolean {
    if (!this.isAuthenticated) return false
    if (this.isAdmin) return true

    if (this.paperType === 'public') {
      return this.hasPermission(Permission.EDIT_PUBLIC_PAPERS)
    }

    // 对于用户论文，需要检查论文所有权
    if (this.paper && 'user_id' in this.paper) {
      return this.user?.id === this.paper.user_id && this.hasPermission(Permission.EDIT_USER_PAPERS)
    }

    // 如果没有论文信息，假设有权限（后续由后端验证）
    return this.hasPermission(Permission.EDIT_USER_PAPERS)
  }

  get canEditContent(): boolean {
    if (!this.isAuthenticated) return false
    if (this.isAdmin) return true

    if (this.paperType === 'public') {
      return this.hasPermission(Permission.EDIT_PUBLIC_PAPERS)
    }

    // 对于用户论文，需要检查论文所有权
    if (this.paper && 'user_id' in this.paper) {
      return this.user?.id === this.paper.user_id && (
        this.hasPermission(Permission.EDIT_USER_PAPERS) || this.hasPermission(Permission.EDIT_CONTENT)
      )
    }

    // 如果没有论文信息，假设有权限（后续由后端验证）
    return this.hasPermission(Permission.EDIT_CONTENT) || this.hasPermission(Permission.EDIT_USER_PAPERS)
  }

  get canEditAbstract(): boolean {
    return this.canEditContent
  }

  get canEditReferences(): boolean {
    return this.canEditContent
  }

  get canEditAttachments(): boolean {
    return this.canEditContent
  }

  get canDownloadAttachments(): boolean {
    return this.canViewPaper
  }

  get canViewFullContent(): boolean {
    return this.hasPermission(Permission.VIEW_FULL_CONTENT)
  }

  get canManageNotes(): boolean {
    return this.isAuthenticated && this.hasPermission(Permission.MANAGE_NOTES)
  }

  get canExportPaper(): boolean {
    return this.hasPermission(Permission.EXPORT_PAPER)
  }

  get canViewPaperDetail(): boolean {
    return this.canViewPaper
  }

  canEditPaper(paper: PublicPaper | UserPaper): boolean {
    if (!this.isAuthenticated) return false
    if (this.isAdmin) return true

    if ('user_id' in paper) {
      return this.user?.id === paper.user_id && this.hasPermission(Permission.EDIT_USER_PAPERS)
    } else {
      return this.hasPermission(Permission.EDIT_PUBLIC_PAPERS)
    }
  }

  canDeletePaper(paper: PublicPaper | UserPaper): boolean {
    if (!this.isAuthenticated) return false
    if (this.isAdmin) return true

    if ('user_id' in paper) {
      return this.user?.id === paper.user_id && this.hasPermission(Permission.DELETE_USER_PAPERS)
    } else {
      return this.hasPermission(Permission.DELETE_PUBLIC_PAPERS)
    }
  }
}

/**
 * 论文详情权限上下文工厂
 */
export class PaperDetailAccessContextFactory {
  static create(
    user: User | null,
    paperType: 'public' | 'user',
    paper?: PublicPaper | UserPaper | null
  ): PaperDetailAccessContext {
    return new PaperDetailAccessContextImpl(user, paperType, paper)
  }
}

