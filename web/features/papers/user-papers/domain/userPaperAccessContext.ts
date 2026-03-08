import { BaseAccessContextImpl, ExtendedBaseAccessContext, Permission, FilterOption, PageMetaInfo, BatchOption } from '@/features/papers/shared/domain'
import { User, UserRole } from '@/features/users/domain/models'
import { UserPaper, ReadingStatus, Priority } from '@/features/papers/shared/domain'

/**
 * 个人论文库权限上下文接口
 */
export interface UserPaperAccessContext extends ExtendedBaseAccessContext {
  // 个人论文特有权限
  canManageOtherUsers: boolean      // 管理其他用户论文
  
  // 权限检查方法
  canViewPaper(paper: UserPaper): boolean
  canEditPaper(paper: UserPaper): boolean
  canDeletePaper(paper: UserPaper): boolean
  canManagePaper(paper: UserPaper): boolean  // 管理员管理用户论文
  canChangeReadingStatus(paper: UserPaper): boolean
  canChangePriority(paper: UserPaper): boolean
  canAddNotes(paper: UserPaper): boolean
  canManageCustomTags(paper: UserPaper): boolean
}

/**
 * 个人论文库权限上下文实现
 */
export class UserPaperAccessContextImpl extends BaseAccessContextImpl implements UserPaperAccessContext {
  constructor(user: User | null) {
    super(user, user?.role || null)
    
    // 初始化权限
    this.permissions = this.getUserPermissions()
  }

  get canManageOtherUsers(): boolean {
    return this.hasPermission(Permission.MANAGE_OTHER_USERS_PAPERS)
  }

  /**
   * 检查是否可以查看指定论文
   */
  canViewPaper(paper: UserPaper): boolean {
    // 未登录用户不能查看个人论文
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以查看所有用户的论文
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能查看自己的论文
    return this.user?.id === paper.user_id
  }

  /**
   * 检查是否可以编辑指定论文
   */
  canEditPaper(paper: UserPaper): boolean {
    // 未登录用户不能编辑
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以编辑所有用户的论文
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能编辑自己的论文
    return this.user?.id === paper.user_id && this.hasPermission(Permission.EDIT_USER_PAPERS)
  }

  /**
   * 检查是否可以删除指定论文
   */
  canDeletePaper(paper: UserPaper): boolean {
    // 未登录用户不能删除
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以删除所有用户的论文
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能删除自己的论文
    return this.user?.id === paper.user_id && this.hasPermission(Permission.DELETE_USER_PAPERS)
  }

  /**
   * 检查是否可以管理指定论文（管理员专用）
   */
  canManagePaper(paper: UserPaper): boolean {
    // 只有管理员可以管理其他用户的论文
    if (!this.canManageOtherUsers) {
      return false
    }

    // 管理员不能管理自己的论文（应该使用普通用户权限）
    return this.user?.id !== paper.user_id
  }

  /**
   * 检查是否可以更改阅读状态
   */
  canChangeReadingStatus(paper: UserPaper): boolean {
    // 未登录用户不能更改
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以更改所有论文的阅读状态
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能更改自己的论文阅读状态
    return this.user?.id === paper.user_id
  }

  /**
   * 检查是否可以更改优先级
   */
  canChangePriority(paper: UserPaper): boolean {
    // 未登录用户不能更改
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以更改所有论文的优先级
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能更改自己的论文优先级
    return this.user?.id === paper.user_id
  }

  /**
   * 检查是否可以添加笔记
   */
  canAddNotes(paper: UserPaper): boolean {
    // 未登录用户不能添加笔记
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以为所有论文添加笔记
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能为自己的论文添加笔记
    return this.user?.id === paper.user_id && this.hasPermission(Permission.ADD_NOTES)
  }

  /**
   * 检查是否可以管理自定义标签
   */
  canManageCustomTags(paper: UserPaper): boolean {
    // 未登录用户不能管理标签
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以管理所有论文的标签
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能管理自己的论文标签
    return this.user?.id === paper.user_id
  }

  /**
   * 检查是否可以查看解析进度
   */
  canCheckParseProgress(paper: UserPaper): boolean {
    // 未登录用户不能查看解析进度
    if (!this.isAuthenticated) {
      return false
    }

    // 管理员可以查看所有论文的解析进度
    if (this.canManageOtherUsers) {
      return true
    }

    // 用户只能查看自己的论文解析进度
    return this.user?.id === paper.user_id
  }

  /**
   * 获取阅读状态过滤选项
   */
  getReadingStatusFilterOptions(): FilterOption[] {
    return [
      { value: ReadingStatus.UNREAD, label: '未读' },
      { value: ReadingStatus.READING, label: '在读' },
      { value: ReadingStatus.FINISHED, label: '已读' }
    ]
  }

  /**
   * 获取优先级过滤选项
   */
  getPriorityFilterOptions(): FilterOption[] {
    return [
      { value: Priority.HIGH, label: '高优先级' },
      { value: Priority.MEDIUM, label: '中优先级' },
      { value: Priority.LOW, label: '低优先级' }
    ]
  }

  /**
   * 获取可执行的操作
   * 根据用户权限和论文状态返回可执行的操作
   */
  getAvailableActions(paper: UserPaper): string[] {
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

    // 更改阅读状态
    if (this.canChangeReadingStatus(paper)) {
      actions.push('change_reading_status')
    }

    // 更改优先级
    if (this.canChangePriority(paper)) {
      actions.push('change_priority')
    }

    // 添加笔记
    if (this.canAddNotes(paper)) {
      actions.push('add_notes')
    }

    // 管理员专用操作
    if (this.canManagePaper(paper)) {
      actions.push('manage')
    }

    return actions
  }

  /**
   * 获取页面标题和描述
   */
  getPageInfo(): { title: string; description: string } {
    if (this.canManageOtherUsers) {
      return {
        title: '用户论文管理',
        description: '管理所有用户的个人论文库，包括阅读状态和优先级'
      }
    }

    return {
      title: '个人论文库',
      description: '管理您的个人论文收藏、阅读笔记和研究资料'
    }
  }

  /**
   * 检查是否显示创建论文按钮
   */
  get shouldShowCreateButton(): boolean {
    return this.hasPermission(Permission.CREATE_USER_PAPERS)
  }

  /**
   * 检查是否显示管理功能
   */
  get shouldShowAdminFeatures(): boolean {
    return this.canManageOtherUsers
  }

  /**
   * 获取默认视图模式
   */
  getDefaultViewMode(): 'card' | 'table' {
    // 管理员默认使用表格视图，便于管理
    if (this.canManageOtherUsers) {
      return 'table'
    }

    // 普通用户默认使用卡片视图，便于浏览
    return 'card'
  }

  /**
   * 获取可用的搜索字段
   */
  getSearchableFields(): string[] {
    const baseFields = ['title', 'authors', 'tags', 'publication', 'custom_tags']

    // 管理员可以搜索更多字段
    if (this.canManageOtherUsers) {
      return [...baseFields, 'user_id', 'reading_status', 'priority']
    }

    return [...baseFields, 'reading_status', 'priority']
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

  /**
   * 检查是否可以导出论文
   */
  get canExportPapers(): boolean {
    return this.hasPermission(Permission.EXPORT_PAPER)
  }

  /**
   * 获取可用的排序字段
   */
  getSortableFields(): string[] {
    const baseFields = ['created_at', 'updated_at', 'title', 'year']

    // 管理员可以按更多字段排序
    if (this.canManageOtherUsers) {
      return [...baseFields, 'user_id', 'reading_status', 'priority', 'total_reading_time_sec']
    }

    return [...baseFields, 'reading_status', 'priority', 'total_reading_time_sec']
  }

  /**
   * 检查是否可以批量操作
   */
  get canBatchOperations(): boolean {
    return this.isAuthenticated
  }

  /**
   * 获取批量操作选项
   */
  getBatchOperationOptions(): { value: string; label: string }[] {
    const options: { value: string; label: string }[] = []

    if (this.canChangeReadingStatus({} as UserPaper)) {
      options.push({ value: 'change_reading_status', label: '更改阅读状态' })
    }

    if (this.canChangePriority({} as UserPaper)) {
      options.push({ value: 'change_priority', label: '更改优先级' })
    }

    if (this.canManageCustomTags({} as UserPaper)) {
      options.push({ value: 'manage_tags', label: '管理标签' })
    }

    if (this.canDeletePaper({} as UserPaper)) {
      options.push({ value: 'delete', label: '删除' })
    }

    return options
  }
}

/**
 * 个人论文库权限上下文工厂
 */
export class UserPaperAccessContextFactory {
  /**
   * 创建个人论文库权限上下文
   */
  static create(user: User | null): UserPaperAccessContext {
    return new UserPaperAccessContextImpl(user)
  }
}
