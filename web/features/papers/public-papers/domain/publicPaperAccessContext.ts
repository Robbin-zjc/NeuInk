import { BaseAccessContextImpl, ExtendedBaseAccessContext, Permission, FilterOption, PageMetaInfo } from '@/features/papers/shared/domain'
import { User, UserRole } from '@/features/users/domain/models'
import { PublicPaper, PaperVisibility } from '@/features/papers/shared/domain'

/**
 * 公共论文库权限上下文接口
 */
export interface PublicPaperAccessContext extends ExtendedBaseAccessContext {
  // 公共论文特有权限
  canViewDraftPapers: boolean      // 查看草稿论文
  canManageAllPapers: boolean      // 管理所有论文
  canPublishPapers: boolean        // 发布论文
  
  // 权限检查方法
  canViewPaper(paper: PublicPaper): boolean
  canEditPaper(paper: PublicPaper): boolean
  canDeletePaper(paper: PublicPaper): boolean
  canPublishPaper(paper: PublicPaper): boolean
  canCopyToUser(paper: PublicPaper): boolean
}

/**
 * 公共论文库权限上下文实现
 */
export class PublicPaperAccessContextImpl extends BaseAccessContextImpl implements PublicPaperAccessContext {
  constructor(user: User | null) {
    super(user, user?.role || null)
  }

  get canViewDraftPapers(): boolean {
    return this.hasPermission(Permission.VIEW_DRAFT_PAPERS)
  }

  get canManageAllPapers(): boolean {
    return this.hasPermission(Permission.MANAGE_ALL_PAPERS)
  }

  get canPublishPapers(): boolean {
    return this.hasPermission(Permission.PUBLISH_PAPERS)
  }

  /**
   * 检查是否可以查看指定论文
   */
  canViewPaper(paper: PublicPaper): boolean {
    // 未登录用户只能查看已发布的论文
    if (!this.isAuthenticated) {
      return paper.visibility === PaperVisibility.PUBLISHED
    }

    // 管理员可以查看所有论文
    if (this.isAdmin) {
      return true
    }

    // 普通用户只能查看已发布的论文
    return paper.visibility === PaperVisibility.PUBLISHED
  }

  /**
   * 检查是否可以编辑指定论文
   */
  canEditPaper(paper: PublicPaper): boolean {
    // 未登录用户不能编辑
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以编辑所有论文
    if (this.isAdmin) {
      return true
    }

    // 其他用户不能编辑公共论文
    return false
  }

  /**
   * 检查是否可以删除指定论文
   */
  canDeletePaper(paper: PublicPaper): boolean {
    // 未登录用户不能删除
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以删除所有论文
    if (this.isAdmin) {
      return true
    }

    // 其他用户不能删除公共论文
    return false
  }

  /**
   * 检查是否可以发布指定论文
   */
  canPublishPaper(paper: PublicPaper): boolean {
    // 未登录用户不能发布
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以发布论文
    if (this.isAdmin) {
      return true
    }

    // 其他用户不能发布公共论文
    return false
  }

  /**
   * 检查是否可以复制论文到个人库
   */
  canCopyToUser(paper: PublicPaper): boolean {
    // 未登录用户不能复制
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以复制
    if (this.isAdmin) {
      return true
    }

    // 普通用户只能复制已发布的论文
    if (this.isRegularUser) {
      return paper.visibility === PaperVisibility.PUBLISHED
    }

    return false
  }

  /**
   * 检查是否可以查看解析进度
   */
  canCheckParseProgress(paper: PublicPaper): boolean {
    // 未登录用户不能查看解析进度
    if (!this.isAuthenticated) {
      return false
    }

    // 只有管理员可以查看公共论文的解析进度
    return this.isAdmin
  }

  /**
   * 获取可见性过滤选项
   * 根据用户权限返回可用的可见性过滤选项
   */
  getVisibilityFilterOptions(): FilterOption[] {
    const baseOptions = [
      { value: PaperVisibility.PUBLISHED, label: '已发布' }
    ]

    if (this.canViewDraftPapers) {
      baseOptions.unshift({ value: PaperVisibility.DRAFT, label: '草稿' })
    }

    if (this.isAdmin) {
      baseOptions.push({ value: PaperVisibility.HIDDEN, label: '隐藏' })
    }

    return baseOptions
  }

  /**
   * 获取可执行的操作
   * 根据用户权限和论文状态返回可执行的操作
   */
  getAvailableActions(paper: PublicPaper): string[] {
    const actions: string[] = []

    // 查看详情
    if (this.canViewPaper(paper)) {
      actions.push('view')
    }

    // 编辑
    if (this.canEditPaper(paper)) {
      actions.push('edit')
    }

    // 删除
    if (this.canDeletePaper(paper)) {
      actions.push('delete')
    }

    // 发布
    if (this.canPublishPaper(paper) && paper.visibility === PaperVisibility.DRAFT) {
      actions.push('publish')
    }

    // 复制到个人库
    if (this.canCopyToUser(paper)) {
      actions.push('copy')
    }

    return actions
  }

  /**
   * 获取页面标题和描述
   * 根据用户权限返回不同的页面标题和描述
   */
  getPageInfo(): PageMetaInfo {
    if (this.isAdmin) {
      return {
        title: '论文库管理',
        description: '管理所有论文，包括草稿、已发布和隐藏的论文'
      }
    }

    if (this.isAuthenticated) {
      return {
        title: '公共论文库',
        description: '浏览和搜索系统中的所有公开论文资源'
      }
    }

    return {
      title: '公共论文库',
      description: '浏览和搜索系统中的公开论文资源'
    }
  }

  /**
   * 检查是否显示创建论文按钮
   */
  get shouldShowCreateButton(): boolean {
    return this.hasPermission(Permission.CREATE_PUBLIC_PAPERS)
  }

  /**
   * 检查是否显示管理功能
   */
  get shouldShowAdminFeatures(): boolean {
    return this.isAdmin
  }

  /**
   * 获取默认视图模式
   * 根据用户角色返回推荐的默认视图模式
   */
  getDefaultViewMode(): 'card' | 'table' {
    // 管理员默认使用表格视图，便于管理
    if (this.isAdmin) {
      return 'table'
    }

    // 普通用户默认使用卡片视图，便于浏览
    return 'card'
  }

  /**
   * 获取可用的搜索字段
   * 根据用户权限返回可搜索的字段
   */
  getSearchableFields(): string[] {
    const baseFields = ['title', 'authors', 'tags', 'publication']

    // 管理员可以搜索更多字段
    if (this.isAdmin) {
      return [...baseFields, 'visibility', 'created_by_admin_id']
    }

    return baseFields
  }

  /**
   * 检查是否可以访问高级搜索
   */
  get canAccessAdvancedSearch(): boolean {
    return this.isAuthenticated
  }

  /**
   * 检查是否可以查看论文统计
   */
  get canViewStatistics(): boolean {
    return this.hasPermission(Permission.VIEW_ANALYTICS)
  }
}

/**
 * 公共论文库权限上下文工厂
 */
export class PublicPaperAccessContextFactory {
  /**
   * 创建公共论文库权限上下文
   */
  static create(user: User | null): PublicPaperAccessContext {
    return new PublicPaperAccessContextImpl(user)
  }
}
