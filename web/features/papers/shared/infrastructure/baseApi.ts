import { PaginatedResponse } from './apiTypes'
import { getHttpClient } from '../../../../api/httpClient'

/**
 * 基础API客户端
 * 提供通用的HTTP客户端功能，不包含业务逻辑
 */
export abstract class BaseApi {
  protected get httpClient() {
    return getHttpClient()
  }

  /**
   * 构建查询参数
   */
  protected buildQueryParams(params: Record<string, any>): URLSearchParams {
    const searchParams = new URLSearchParams()
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          searchParams.append(key, value.join(','))
        } else {
          searchParams.append(key, value.toString())
        }
      }
    })
    
    return searchParams
  }

  /**
   * 构建分页查询参数
   */
  protected buildPaginationParams(
    page?: number,
    perPage?: number,
    sortBy?: string,
    sortOrder?: 'asc' | 'desc'
  ): URLSearchParams {
    return this.buildQueryParams({
      page,
      per_page: perPage,
      sort_by: sortBy,
      sort_order: sortOrder
    })
  }

  /**
   * 构建过滤查询参数
   */
  protected buildFilterParams(
    filters: Record<string, any>,
    pagination?: {
      page?: number
      perPage?: number
      sortBy?: string
      sortOrder?: 'asc' | 'desc'
    }
  ): URLSearchParams {
    const params = { ...filters }
    
    if (pagination) {
      Object.assign(params, {
        page: pagination.page,
        per_page: pagination.perPage,
        sort_by: pagination.sortBy,
        sort_order: pagination.sortOrder
      })
    }
    
    return this.buildQueryParams(params)
  }

  /**
   * 处理分页响应
   */
  protected async handlePaginatedResponse<T>(
    url: string
  ): Promise<PaginatedResponse<T>> {
    const response = await this.httpClient.get<PaginatedResponse<T>>(url)
    return response.data
  }

  /**
   * 处理单个资源响应
   */
  protected async handleSingleResponse<T>(url: string): Promise<T> {
    const response = await this.httpClient.get<T>(url)
    // HttpClient.get 已经返回了 response.data，所以这里直接返回 response.data
    return response.data
  }

  /**
   * 处理创建请求
   */
  protected async handleCreateRequest<T>(
    url: string,
    data: any
  ): Promise<T> {
    const response = await this.httpClient.post<T>(url, data)
    return response.data
  }

  /**
   * 处理更新请求
   */
  protected async handleUpdateRequest<T>(
    url: string,
    data: any
  ): Promise<T> {
    const response = await this.httpClient.put<T>(url, data)
    return response.data
  }

  /**
   * 处理删除请求
   */
  protected async handleDeleteRequest(url: string): Promise<void> {
    await this.httpClient.delete(url)
  }
}