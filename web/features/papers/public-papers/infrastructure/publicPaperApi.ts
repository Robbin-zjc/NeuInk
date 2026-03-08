import { getHttpClient } from '@/api/httpClient'
import {
  PublicPaper,
  PaperContent
} from '@/features/papers/shared/domain'
import {
  PaginatedResponse,
  CreatePublicPaperRequest,
  UpdatePublicPaperRequest,
  GetPaperListRequest
} from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaperAccessContext } from '@/features/papers/public-papers/domain/publicPaperAccessContext'

/**
 * 公共论文API客户端
 * 专门处理公共论文相关的API调用，集成权限检查
 */
class PublicPaperApi {
  private get httpClient() {
    return getHttpClient()
  }

  /**
   * 创建公共论文（仅管理员）
   * @param accessContext 权限上下文
   * @param request 创建请求
   */
  async createPublicPaper(
    accessContext: PublicPaperAccessContext,
    request: CreatePublicPaperRequest
  ): Promise<PublicPaper> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限创建公共论文')
    }

    const response = await this.httpClient.post<PublicPaper>('/public-papers', request)
    return response.data
  }

  /**
   * 获取公共论文详情
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getPublicPaper(
    accessContext: PublicPaperAccessContext,
    paperId: string
  ): Promise<PublicPaper> {
    const response = await this.httpClient.get<PublicPaper>(`/public-papers/${paperId}`)
    const paper = response.data
    
    // 权限检查：验证用户是否有权限查看此论文
    if (!accessContext.canViewPaper(paper)) {
      throw new Error('没有权限查看此论文')
    }
    
    return paper
  }

  /**
   * 获取公共论文管理员详情
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getPublicPaperAdmin(
    accessContext: PublicPaperAccessContext,
    paperId: string
  ): Promise<PublicPaper> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限获取管理员详情')
    }

    const response = await this.httpClient.get<PublicPaper>(`/public-papers/admin/${paperId}`)
    return response.data
  }

  /**
   * 获取已发布的公共论文列表
   * @param request 请求参数
   * @param accessContext 权限上下文
   */
  async getPublishedPapers(
    request?: GetPaperListRequest
  ): Promise<PaginatedResponse<PublicPaper>> {
    const params = new URLSearchParams()

    if (request?.page) {
      params.append('page', request.page.toString())
    }
    if (request?.per_page) {
      params.append('per_page', request.per_page.toString())
    }
    if (request?.sort_by) {
      params.append('sort_by', request.sort_by)
    }
    if (request?.sort_order) {
      params.append('sort_order', request.sort_order)
    }
    if (request?.query) {
      params.append('query', request.query)
    }
    if (request?.start_year !== undefined) {
      params.append('start_year', request.start_year.toString())
    }
    if (request?.end_year !== undefined) {
      params.append('end_year', request.end_year.toString())
    }
    if (request?.tags && request.tags.length > 0) {
      params.append('tags', request.tags.join(','))
    }
    if (request?.article_type) {
      params.append('article_type', request.article_type)
    }
    if (request?.sci_quartile) {
      params.append('sci_quartile', request.sci_quartile)
    }
    if (request?.cas_quartile) {
      params.append('cas_quartile', request.cas_quartile)
    }
    if (request?.ccf_rank) {
      params.append('ccf_rank', request.ccf_rank)
    }
    if (request?.min_impact_factor !== undefined) {
      params.append('min_impact_factor', request.min_impact_factor.toString())
    }
    if (request?.max_impact_factor !== undefined) {
      params.append('max_impact_factor', request.max_impact_factor.toString())
    }
    if (request?.categories && request.categories.length > 0) {
      params.append('categories', request.categories.join(','))
    }

    const url = params.toString()
      ? `/public-papers?${params.toString()}`
      : '/public-papers'

    const response = await this.httpClient.get<PaginatedResponse<PublicPaper>>(url)
    return response.data
  }

  /**
   * 获取所有公共论文列表（管理员专用）
   * @param request 请求参数
   * @param accessContext 权限上下文
   */
  async getAllPapersForAdmin(
    request?: GetPaperListRequest & { visibility?: string }
  ): Promise<PaginatedResponse<PublicPaper>> {
    const params = new URLSearchParams()

    if (request?.page) {
      params.append('page', request.page.toString())
    }
    if (request?.per_page) {
      params.append('per_page', request.per_page.toString())
    }
    if (request?.sort_by) {
      params.append('sort_by', request.sort_by)
    }
    if (request?.sort_order) {
      params.append('sort_order', request.sort_order)
    }
    if (request?.query) {
      params.append('query', request.query)
    }
    if (request?.start_year !== undefined) {
      params.append('start_year', request.start_year.toString())
    }
    if (request?.end_year !== undefined) {
      params.append('end_year', request.end_year.toString())
    }
    if (request?.tags && request.tags.length > 0) {
      params.append('tags', request.tags.join(','))
    }
    if (request?.article_type) {
      params.append('article_type', request.article_type)
    }
    if (request?.sci_quartile) {
      params.append('sci_quartile', request.sci_quartile)
    }
    if (request?.cas_quartile) {
      params.append('cas_quartile', request.cas_quartile)
    }
    if (request?.ccf_rank) {
      params.append('ccf_rank', request.ccf_rank)
    }
    if (request?.min_impact_factor !== undefined) {
      params.append('min_impact_factor', request.min_impact_factor.toString())
    }
    if (request?.max_impact_factor !== undefined) {
      params.append('max_impact_factor', request.max_impact_factor.toString())
    }
    if (request?.categories && request.categories.length > 0) {
      params.append('categories', request.categories.join(','))
    }
    if (request?.visibility) {
      params.append('visibility', request.visibility)
    }

    const url = params.toString()
      ? `/public-papers/admin?${params.toString()}`
      : '/public-papers/admin'

    const response = await this.httpClient.get<PaginatedResponse<PublicPaper>>(url)
    return response.data
  }

  /**
   * 更新公共论文（仅管理员）
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   * @param request 更新请求
   */
  async updatePublicPaper(
    accessContext: PublicPaperAccessContext,
    paperId: string,
    request: UpdatePublicPaperRequest
  ): Promise<PublicPaper> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限更新公共论文')
    }

    const response = await this.httpClient.put<PublicPaper>(`/public-papers/${paperId}`, request)
    return response.data
  }

  /**
   * 删除公共论文（仅管理员）
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async deletePublicPaper(
    accessContext: PublicPaperAccessContext,
    paperId: string
  ): Promise<void> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限删除公共论文')
    }

    await this.httpClient.delete(`/public-papers/${paperId}`)
  }

  /**
   * 获取公共论文内容
   * @param paperId 论文ID
   */
  async getPublicPaperContent(paperId: string): Promise<PaperContent> {
    const response = await this.httpClient.get<PaperContent>(`/public-papers/${paperId}/content`)
    return response.data
  }

  /**
   * 更新公共论文元数据（不含摘要和关键词）
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   * @param metadata 元数据
   */
  async updatePublicPaperMetadata(
    accessContext: PublicPaperAccessContext,
    paperId: string,
    metadata: any
  ): Promise<any> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限更新公共论文元数据')
    }

    const response = await this.httpClient.put(`/public-papers/${paperId}/metadata`, metadata)
    return response.data
  }

  /**
   * 更新公共论文摘要和关键词
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   * @param data 更新数据
   */
  async updatePaperAbstractAndKeywords(
    accessContext: PublicPaperAccessContext,
    paperId: string,
    data: { abstract: Record<string, string>; keywords: string[] }
  ): Promise<any> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限更新公共论文摘要和关键词')
    }

    const response = await this.httpClient.put(`/public-papers/${paperId}/abstract-keywords`, data)
    return response.data
  }

  /**
   * 更新公共论文可见性
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   * @param visibility 可见性状态
   */
  async updatePublicPaperVisibility(
    accessContext: PublicPaperAccessContext,
    paperId: string,
    visibility: 'draft' | 'published' | 'hidden'
  ): Promise<{ visibility: string }> {
    // 权限检查
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限更新公共论文可见性')
    }

    const response = await this.httpClient.put(`/public-papers/${paperId}/visibility`, { visibility })
    return response.data
  }

  /**
   * 获取公共论文解析状态
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async getPublicPaperParseStatus(
    accessContext: PublicPaperAccessContext,
    paperId: string
  ): Promise<any> {
    // 先获取论文以进行权限检查
    const paper = await this.getPublicPaper(accessContext, paperId)
    
    // 权限检查已在getPublicPaper中完成

    const response = await this.httpClient.get(`/public-papers/${paperId}/parse-status`)
    return response.data
  }

  /**
   * 检查并处理公共论文解析进度
   * @param accessContext 权限上下文
   * @param paperId 论文ID
   */
  async checkPublicPaperParseProgress(
    accessContext: PublicPaperAccessContext,
    paperId: string
  ): Promise<any> {
    // 权限检查：只有管理员可以检查解析进度
    if (!accessContext.canManageAllPapers) {
      throw new Error('没有权限检查公共论文解析进度')
    }

    const response = await this.httpClient.get(`/public-papers/${paperId}/check-parse-progress`)
    return response.data
  }
}

// 导出单例实例
export const publicPaperApi = new PublicPaperApi()
