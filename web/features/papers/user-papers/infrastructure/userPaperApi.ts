import { BaseApi } from '@/features/papers/shared/infrastructure/baseApi'
import {
  UserPaper,
  PaperMetadata,
  PaperContent
} from '@/features/papers/shared/domain'
import {
  PaginatedResponse,
  CreateUserPaperRequest,
  CreateUserPaperFromPublicRequest,
  UpdateUserPaperRequest,
  GetPaperListRequest
} from '@/features/papers/shared/infrastructure/apiTypes'
import { UserPaperAccessContext } from '@/features/papers/user-papers/domain/userPaperAccessContext'
import { Permission } from '@/features/papers/shared/domain'

/**
 * 用户论文API客户端
 * 专门处理用户论文相关的API调用，集成权限检查
 */
export class UserPaperApi extends BaseApi {
  /**
   * 创建用户论文
   * @param accessContext 权限上下文
   * @param request 创建请求
   */
  async createUserPaper(
    accessContext: UserPaperAccessContext,
    request: CreateUserPaperRequest
  ): Promise<UserPaper> {
    // 权限检查 - 使用基础权限检查
    if (!accessContext.hasPermission(Permission.CREATE_USER_PAPERS)) {
      throw new Error('没有权限创建用户论文')
    }

    return this.handleCreateRequest<UserPaper>('/user-papers', request)
  }

  /**
   * 从公共论文创建用户论文
   * @param accessContext 权限上下文
   * @param publicPaperId 公共论文ID
   * @param request 创建请求
   */
  async createUserPaperFromPublic(
    accessContext: UserPaperAccessContext,
    publicPaperId: string,
    request: CreateUserPaperFromPublicRequest
  ): Promise<UserPaper> {
    // 权限检查 - 只需要基本的创建权限
    if (!accessContext.hasPermission(Permission.CREATE_USER_PAPERS)) {
      throw new Error('没有权限从公共论文库添加论文')
    }

    const url = `/user-papers/from-public/${publicPaperId}`
    return this.handleCreateRequest<UserPaper>(url, request)
  }

  /**
   * 获取用户论文详情
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getUserPaper(
    accessContext: UserPaperAccessContext,
    paperId: string
  ): Promise<UserPaper> {
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)
    
    // 权限检查：验证用户是否有权限查看此论文
    if (!accessContext.canViewPaper(paper)) {
      throw new Error('没有权限查看此论文')
    }
    
    return paper
  }

  /**
   * 获取用户论文列表
   * @param accessContext 权限上下文
   * @param request 请求参数
   */
  async getUserPapers(
    accessContext: UserPaperAccessContext,
    request?: GetPaperListRequest
  ): Promise<PaginatedResponse<UserPaper>> {
    // 权限检查 - 只需要基本的查看权限
    if (!accessContext.hasPermission(Permission.VIEW_USER_PAPERS)) {
      throw new Error('没有权限查看用户论文列表')
    }

    const params = this.buildQueryParams(request || {})
    const url = params.toString() ? `/user-papers?${params.toString()}` : '/user-papers'
    return this.handlePaginatedResponse<UserPaper>(url)
  }

  /**
   * 更新用户论文
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   * @param request 更新请求
   */
  async updateUserPaper(
    accessContext: UserPaperAccessContext,
    paperId: string,
    request: UpdateUserPaperRequest
  ): Promise<UserPaper> {
    // 先获取论文以进行权限检查
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)
    
    // 权限检查
    if (!accessContext.canEditPaper(paper)) {
      throw new Error('没有权限更新此论文')
    }

    return this.handleUpdateRequest<UserPaper>(`/user-papers/${paperId}`, request)
  }

  /**
   * 删除用户论文
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async deleteUserPaper(
    accessContext: UserPaperAccessContext,
    paperId: string
  ): Promise<void> {
    // 先获取论文以进行权限检查
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)
    
    // 权限检查
    if (!accessContext.canDeletePaper(paper)) {
      throw new Error('没有权限删除此论文')
    }

    await this.handleDeleteRequest(`/user-papers/${paperId}`)
  }

  /**
   * 获取用户论文内容
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getUserPaperContent(
    accessContext: UserPaperAccessContext,
    paperId: string
  ): Promise<PaperContent> {
    // 先获取论文以进行权限检查
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)

    // 权限检查：验证用户是否有权限查看此论文
    if (!accessContext.canViewPaper(paper)) {
      throw new Error('没有权限查看此论文内容')
    }

    const response = await this.httpClient.get<PaperContent>(`/user-papers/${paperId}`)
    return response.data
  }

  /**
   * 批量检查公共论文是否已在个人库中
   * @param accessContext 权限上下文
   * @param publicPaperIds 公共论文ID列表
   * @returns 已在个人库中的公共论文ID集合
   */
  async checkPublicPapersInLibrary(
    accessContext: UserPaperAccessContext,
    publicPaperIds: string[]
  ): Promise<Set<string>> {
    if (!accessContext.isAuthenticated || publicPaperIds.length === 0) {
      return new Set()
    }

    try {
      // 获取用户的所有论文（只需要source_public_paper_id字段）
      const response = await this.getUserPapers(accessContext, {
        page: 1,
        per_page: 1000 // 获取足够多的数据
      })

      // 提取所有source_public_paper_id
      const existingPublicPaperIds = new Set<string>()
      response.items.forEach(paper => {
        if (paper.source_public_paper_id) {
          existingPublicPaperIds.add(paper.source_public_paper_id)
        }
      })

      return existingPublicPaperIds
    } catch (error) {
      return new Set()
    }
  }

  /**
   * 获取用户论文解析状态
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getUserPaperParseStatus(
    accessContext: UserPaperAccessContext,
    paperId: string
  ): Promise<any> {
    // 先获取论文以进行权限检查
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)
    
    // 权限检查：验证用户是否有权限查看此论文
    if (!accessContext.canViewPaper(paper)) {
      throw new Error('没有权限查看此论文解析状态')
    }

    const response = await this.httpClient.get(`/user-papers/${paperId}/parse-status`)
    return response.data
  }

  /**
   * 检查并处理用户论文解析进度
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async checkUserPaperParseProgress(
    accessContext: UserPaperAccessContext,
    paperId: string
  ): Promise<any> {
    // 先获取论文以进行权限检查
    const paper = await this.handleSingleResponse<UserPaper>(`/user-papers/${paperId}`)
    
    // 权限检查：验证用户是否有权限查看此论文
    if (!accessContext.canViewPaper(paper)) {
      throw new Error('没有权限检查此论文解析进度')
    }

    const response = await this.httpClient.get(`/user-papers/${paperId}/check-parse-progress`)
    return response.data
  }
}

// 导出单例实例
export const userPaperApi = new UserPaperApi()