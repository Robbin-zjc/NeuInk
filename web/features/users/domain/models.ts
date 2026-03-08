// 用户角色枚举（与后端API保持一致，使用小写字符串）
export enum UserRole {
  SYSTEM_ADMIN = 'system-admin',
  LIBRARY_ADMIN = 'library-admin',
  USER = 'user'
}

// 用户状态枚举（与后端API保持一致，使用小写字符串）
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  DELETED = 'deleted'
}

// 用户资料（与后端API保持一致，使用下划线命名）
export interface UserProfile {
  nickname: string
  organization?: string
  research_areas: string[]  // 后端字段
  homepage_url?: string    // 后端字段
  avatar_url?: string      // 后端字段
  bio?: string
}

// 用户统计信息（与后端API保持一致，使用下划线命名）
export interface UserStats {
  total_papers_read: number     // 后端字段
  total_reading_time_sec: number // 后端字段
  total_notes_count: number     // 后端字段
  last_active_at?: string       // 后端字段
}

// 用户基础信息（与后端API保持一致，使用下划线命名）
export interface User {
  id: string
  username: string
  email?: string
  phone?: string
  role: UserRole
  status: UserStatus
  profile: UserProfile
  stats: UserStats
  created_at: string    // 后端字段
  updated_at: string    // 后端字段
  last_login_at?: string // 后端字段
}

// 登录请求参数
export interface LoginRequest {
  username: string
  password: string
}

// 登录响应
export interface LoginResponse {
  access_token: string
  token_type: string
  expires_in: number    // 令牌过期时间（秒）
  user_id: string
  role: UserRole
}

// 创建用户请求参数
export interface CreateUserRequest {
  username: string
  password: string
  nickname: string
  email?: string
  phone?: string
  organization?: string
  role: UserRole
}

// 更新用户信息请求参数（与后端API保持一致，使用下划线命名）
export interface UpdateUserRequest {
  nickname?: string
  avatar_url?: string      // 后端字段
  bio?: string
  organization?: string
  research_areas?: string[]  // 后端字段
  homepage_url?: string    // 后端字段
  role?: UserRole
  status?: UserStatus
}

// 修改用户角色请求参数
export interface UpdateUserRoleRequest {
  role: UserRole
}

// 重置用户密码请求参数
export interface ResetUserPasswordRequest {
  new_password: string
}

// 获取用户列表请求参数
export interface GetUserListRequest {
  page?: number
  perPage?: number
  role?: UserRole
  status?: UserStatus
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

