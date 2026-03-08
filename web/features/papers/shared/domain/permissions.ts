import { User, UserRole } from '@/features/users/domain/models'

/**
 * 基础权限上下文接口
 * 定义了所有权限上下文都应该具备的基础能力
 */
export interface BaseAccessContext {
  // 用户信息
  user: User | null
  userRole: UserRole | null
  
  // 基础权限检查
  canView: boolean
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  
  // 特定权限检查方法
  hasPermission(permission: Permission): boolean
  hasAnyPermission(permissions: Permission[]): boolean
  
  // 角色检查
  isAdmin: boolean
  isSystemAdmin: boolean
  isLibraryAdmin: boolean
  isRegularUser: boolean
  isGuest: boolean
  isAuthenticated: boolean
}

/**
 * 扩展的基础权限上下文接口
 * 包含所有基础权限上下文的方法
 */
export interface ExtendedBaseAccessContext extends BaseAccessContext {
  // 继承所有基础权限上下文的方法
  // 这里可以添加额外的通用方法
}

/**
 * 权限枚举
 */
export enum Permission {
  // 公共论文权限
  VIEW_PUBLISHED_PAPERS = 'view_published_papers',
  VIEW_DRAFT_PAPERS = 'view_draft_papers',
  CREATE_PUBLIC_PAPERS = 'create_public_papers',
  EDIT_PUBLIC_PAPERS = 'edit_public_papers',
  DELETE_PUBLIC_PAPERS = 'delete_public_papers',
  PUBLISH_PAPERS = 'publish_papers',
  MANAGE_ALL_PAPERS = 'manage_all_papers',
  
  // 个人论文权限
  VIEW_USER_PAPERS = 'view_user_papers',
  CREATE_USER_PAPERS = 'create_user_papers',
  EDIT_USER_PAPERS = 'edit_user_papers',
  DELETE_USER_PAPERS = 'delete_user_papers',
  MANAGE_OTHER_USERS_PAPERS = 'manage_other_users_papers',
  
  // 论文详情权限
  VIEW_FULL_CONTENT = 'view_full_content',
  EDIT_CONTENT = 'edit_content',
  MANAGE_NOTES = 'manage_notes',
  EXPORT_PAPER = 'export_paper',
  
  // 通用权限
  COPY_TO_USER = 'copy_to_user',
  ADD_NOTES = 'add_notes',
  VIEW_ANALYTICS = 'view_analytics',
  
  // 用户管理权限
  MANAGE_USERS = 'manage_users',
  VIEW_USER_LIST = 'view_user_list',
  EDIT_USER_ROLES = 'edit_user_roles',
  
  // 系统权限
  SYSTEM_CONFIG = 'system_config',
  VIEW_SYSTEM_STATS = 'view_system_stats'
}

/**
 * 角色权限映射
 * 使用字符串键以支持未登录用户
 */
export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  // 未登录用户（访客）
  guest: [
    Permission.VIEW_PUBLISHED_PAPERS,
    Permission.VIEW_FULL_CONTENT
  ],
  
  // 普通登录用户
  [UserRole.USER]: [
    // 公共论文权限
    Permission.VIEW_PUBLISHED_PAPERS,
    Permission.VIEW_FULL_CONTENT,
    Permission.COPY_TO_USER,
    
    // 个人论文权限
    Permission.VIEW_USER_PAPERS,
    Permission.CREATE_USER_PAPERS,
    Permission.EDIT_USER_PAPERS,
    Permission.DELETE_USER_PAPERS,
    
    // 论文详情权限
    Permission.EDIT_CONTENT,
    Permission.MANAGE_NOTES,
    Permission.EXPORT_PAPER,
    Permission.ADD_NOTES
  ],
  
  // 系统管理员 - 拥有所有权限
  [UserRole.SYSTEM_ADMIN]: [
    // 包含所有权限
    Permission.VIEW_PUBLISHED_PAPERS,
    Permission.VIEW_DRAFT_PAPERS,
    Permission.CREATE_PUBLIC_PAPERS,
    Permission.EDIT_PUBLIC_PAPERS,
    Permission.DELETE_PUBLIC_PAPERS,
    Permission.PUBLISH_PAPERS,
    Permission.MANAGE_ALL_PAPERS,
    Permission.VIEW_USER_PAPERS,
    Permission.CREATE_USER_PAPERS,
    Permission.EDIT_USER_PAPERS,
    Permission.DELETE_USER_PAPERS,
    Permission.MANAGE_OTHER_USERS_PAPERS,
    Permission.VIEW_FULL_CONTENT,
    Permission.EDIT_CONTENT,
    Permission.MANAGE_NOTES,
    Permission.EXPORT_PAPER,
    Permission.COPY_TO_USER,
    Permission.ADD_NOTES,
    Permission.VIEW_ANALYTICS,
    Permission.MANAGE_USERS,
    Permission.VIEW_USER_LIST,
    Permission.EDIT_USER_ROLES,
    Permission.SYSTEM_CONFIG,
    Permission.VIEW_SYSTEM_STATS
  ],
  
  // 图书管理员 - 可以管理公共论文库
  [UserRole.LIBRARY_ADMIN]: [
    // 公共论文权限
    Permission.VIEW_PUBLISHED_PAPERS,
    Permission.VIEW_DRAFT_PAPERS,
    Permission.CREATE_PUBLIC_PAPERS,
    Permission.EDIT_PUBLIC_PAPERS,
    Permission.DELETE_PUBLIC_PAPERS,
    Permission.PUBLISH_PAPERS,
    Permission.MANAGE_ALL_PAPERS,
    
    // 个人论文权限（查看其他用户的论文）
    Permission.VIEW_USER_PAPERS,
    Permission.MANAGE_OTHER_USERS_PAPERS,
    
    // 论文详情权限
    Permission.VIEW_FULL_CONTENT,
    Permission.EDIT_CONTENT,
    Permission.MANAGE_NOTES,
    Permission.EXPORT_PAPER,
    Permission.COPY_TO_USER,
    Permission.ADD_NOTES,
    Permission.VIEW_ANALYTICS
  ]
}

/**
 * 权限缓存管理
 */
export class PermissionCache {
  private cache = new Map<string, boolean>()
  private ttl = 5 * 60 * 1000 // 5分钟
  
  set(key: string, value: boolean): void {
    this.cache.set(key, value)
    setTimeout(() => this.cache.delete(key), this.ttl)
  }
  
  get(key: string): boolean | undefined {
    return this.cache.get(key)
  }
  
  clear(): void {
    this.cache.clear()
  }
  
  delete(key: string): boolean {
    return this.cache.delete(key)
  }
}

export const permissionCache = new PermissionCache()

/**
 * 权限审计
 */
export class PermissionAuditor {
  static logPermissionCheck(
    userId: string | null,
    permission: Permission,
    result: boolean,
    context: string,
    resourceId?: string
  ): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      userId,
      permission,
      result,
      context,
      resourceId,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server'
    }
    
    // 在生产环境中发送到审计服务
    if (process.env.NODE_ENV === 'production') {
      // TODO: 实现审计服务调用
      // auditService.log(logEntry)
    }
  }
}

/**
 * 基础权限上下文实现
 */
export abstract class BaseAccessContextImpl implements BaseAccessContext {
  constructor(
    public user: User | null,
    public userRole: UserRole | null,
    protected permissions: Permission[] = []
  ) {
    // 初始化权限
    this.permissions = this.getUserPermissions()
  }

  get canView(): boolean {
    return this.hasAnyPermission([
      Permission.VIEW_PUBLISHED_PAPERS,
      Permission.VIEW_USER_PAPERS,
      Permission.VIEW_DRAFT_PAPERS
    ])
  }

  get canCreate(): boolean {
    return this.hasAnyPermission([
      Permission.CREATE_PUBLIC_PAPERS,
      Permission.CREATE_USER_PAPERS
    ])
  }

  get canEdit(): boolean {
    return this.hasAnyPermission([
      Permission.EDIT_PUBLIC_PAPERS,
      Permission.EDIT_USER_PAPERS,
      Permission.EDIT_CONTENT
    ])
  }

  get canDelete(): boolean {
    return this.hasAnyPermission([
      Permission.DELETE_PUBLIC_PAPERS,
      Permission.DELETE_USER_PAPERS
    ])
  }

  hasPermission(permission: Permission): boolean {
    const cacheKey = `${this.user?.id}-${this.userRole}-${permission}`
    const cached = permissionCache.get(cacheKey)
    
    if (cached !== undefined) {
      return cached
    }
    
    const result = this.permissions.includes(permission)
    permissionCache.set(cacheKey, result)
    
    // 记录权限检查
    PermissionAuditor.logPermissionCheck(
      this.user?.id || null,
      permission,
      result,
      this.constructor.name + '.hasPermission'
    )
    
    return result
  }

  hasAnyPermission(permissions: Permission[]): boolean {
    return permissions.some(permission => this.hasPermission(permission))
  }

  /**
   * 获取用户的所有权限
   */
  protected getUserPermissions(): Permission[] {
    if (!this.user) {
      // 未登录用户（访客）权限
      return ROLE_PERMISSIONS.guest || []
    }
    
    if (!this.userRole) {
      return []
    }
    
    // 基础角色权限
    const rolePermissions = ROLE_PERMISSIONS[this.userRole] || []
    
    // 用户自定义权限（如果有的话）
    const userPermissions = (this.user as any)?.permissions || []
    
    // 合并权限并去重
    return [...new Set([...rolePermissions, ...userPermissions])]
  }

  /**
   * 检查用户是否为管理员
   */
  get isAdmin(): boolean {
    return this.userRole === UserRole.SYSTEM_ADMIN || this.userRole === UserRole.LIBRARY_ADMIN
  }

  /**
   * 检查用户是否为系统管理员
   */
  get isSystemAdmin(): boolean {
    return this.userRole === UserRole.SYSTEM_ADMIN
  }

  /**
   * 检查用户是否为库管理员
   */
  get isLibraryAdmin(): boolean {
    return this.userRole === UserRole.LIBRARY_ADMIN
  }

  /**
   * 检查用户是否为普通用户
   */
  get isRegularUser(): boolean {
    return this.userRole === UserRole.USER
  }

  /**
   * 检查用户是否为访客（未登录）
   */
  get isGuest(): boolean {
    return this.user === null
  }

  /**
   * 检查用户是否已认证
   */
  get isAuthenticated(): boolean {
    return this.user !== null && this.userRole !== null
  }
}

// UI 辅助类型定义
export interface FilterOption {
  value: string
  label: string
}

export interface PageMetaInfo {
  title: string
  description: string
}

export interface BatchOption {
  value: string
  label: string
}

// 权限检查器接口（分离职责）
export interface PermissionChecker {
  hasPermission(permission: Permission): boolean
  canViewPaper(paper: any): boolean
  canEditPaper(paper: any): boolean
}

// UI 辅助接口
export interface PermissionUIHelper {
  getAvailableActions(paper: any): string[]
  shouldShowEditButton: boolean
  getPageInfo(): PageMetaInfo
}

// 数据过滤接口
export interface PermissionDataFilter {
  getVisibilityFilterOptions(): FilterOption[]
  getSearchableFields(): string[]
}
