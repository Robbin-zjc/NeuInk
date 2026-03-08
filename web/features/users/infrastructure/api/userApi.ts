import { getHttpClient } from '@/api/httpClient'
import {
  LoginRequest,
  LoginResponse,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserRoleRequest,
  GetUserListRequest,
  ResetUserPasswordRequest,
  User
} from '@/features/users/domain/models'
import { ApiResponse, PaginatedApiResponse } from '@/types/apiResponse'

/**
 * 用户相关API调用
 * 遵循架构约束文档中的命名规范：<动作><对象>
 */
export class UserApi {
  private httpClient: ReturnType<typeof getHttpClient>
  private readonly basePath = '/users'

  constructor() {
    // 延迟获取HTTP客户端，确保在初始化后调用
    this.httpClient = getHttpClient()
  }

  private ensureHttpClient() {
    // 确保HTTP客户端已初始化
    if (!this.httpClient) {
      this.httpClient = getHttpClient()
    }
    return this.httpClient
  }

  /**
   * 用户登录
   */
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    const client = this.ensureHttpClient()
    const result = await client.post(`${this.basePath}/login`, credentials)
    return result
  }

  /**
   * 创建用户（管理员）
   */
  async createUser(userData: CreateUserRequest): Promise<ApiResponse<User>> {
    const client = this.ensureHttpClient()
    return client.post(`${this.basePath}/create`, userData)
  }

  /**
   * 获取用户列表（管理员）
   */
  async getUserList(params?: GetUserListRequest): Promise<PaginatedApiResponse<User>> {
    const client = this.ensureHttpClient()
    return client.get(`${this.basePath}/list`, { params })
  }

  /**
   * 获取用户详情
   */
  async getUserDetail(userId: string): Promise<ApiResponse<User>> {
    const client = this.ensureHttpClient()
    const token = localStorage.getItem('auth_token')
    const result = await client.get(`${this.basePath}/${userId}`)
    return result
  }

  /**
   * 更新用户信息
   */
  async updateUser(userId: string, userData: UpdateUserRequest): Promise<ApiResponse<User>> {
    const client = this.ensureHttpClient()
    return client.put(`${this.basePath}/${userId}`, userData)
  }

  /**
   * 修改用户角色（管理员）
   */
  async updateUserRole(userId: string, roleData: UpdateUserRoleRequest): Promise<ApiResponse<User>> {
    const client = this.ensureHttpClient()
    return client.put(`${this.basePath}/${userId}/role`, roleData)
  }

  /**
   * 重置用户密码（管理员）
   */
  async resetUserPassword(userId: string, passwordData: ResetUserPasswordRequest): Promise<ApiResponse<User>> {
    const client = this.ensureHttpClient()
    return client.put(`${this.basePath}/${userId}/reset-password`, passwordData)
  }

  /**
   * 删除用户（管理员）
   */
  async deleteUser(userId: string): Promise<ApiResponse<{ message: string }>> {
    const client = this.ensureHttpClient()
    return client.delete(`${this.basePath}/${userId}`)
  }
}

// 导出一个函数来获取 UserApi 单例
let userApiInstance: UserApi | null = null

export const getUserApi = (): UserApi => {
  if (!userApiInstance) {
    userApiInstance = new UserApi()
  }
  return userApiInstance
}
