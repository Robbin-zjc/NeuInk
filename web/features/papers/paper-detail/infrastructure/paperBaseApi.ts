import { HttpClient, getHttpClient } from '@/api/httpClient';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';
import type { PaginatedResponse } from '@/features/papers/shared/infrastructure/apiTypes';

// 定义本地类型
export type PaperType = 'public' | 'user';

/**
 * 论文基础API - 处理论文的获取、搜索等基础操作
 */
export class PaperBaseApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
  }

  /**
   * 获取论文详情
   */
  async getPaper(paperId: string): Promise<any> {
    // 对于公共论文，根据权限自动选择正确的端点
    if (this.paperType === 'public') {
      // 检查是否为管理员
      const isAdmin = this.accessContext.isAdmin;
      if (isAdmin) {
        return this.getPublicPaperAdmin(paperId);
      }
    }
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}`
      : `/user-papers/${paperId}`;
    
    return this.httpClient.get(endpoint);
  }

  /**
   * 获取公共论文管理员详情
   */
  async getPublicPaperAdmin(paperId: string): Promise<any> {
    const endpoint = `/public-papers/admin/${paperId}`;
    
    return this.httpClient.get(endpoint);
  }

  /**
   * 获取论文内容
   */
  async getPaperContent(paperId: string): Promise<any> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}`
      : `/user-papers/${paperId}`;
    
    const response = await this.httpClient.get(endpoint);
    // 返回完整的响应，包含 data 字段，保持与 getPaper 方法一致
    return response;
  }

  /**
   * 搜索论文
   */
  async searchPapers(query: string): Promise<PaginatedResponse<any>> {
    const endpoint = this.paperType === 'public'
      ? '/public-papers'
      : '/user-papers';
    
    const response = await this.httpClient.get(endpoint, { params: { query } });
    return response.data as PaginatedResponse<any>;
  }

  /**
   * 导出论文
   */
  async exportPaper(paperId: string, format: string): Promise<Blob> {
    this.checkPermission('canExportPaper');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/export`
      : `/user-papers/${paperId}/export`;
    
    const response = await this.httpClient.get(endpoint, {
      params: { format },
      responseType: 'blob'
    });
    return response.data;
  }

  /**
   * 更新公共论文可见性
   */
  async updatePublicPaperVisibility(paperId: string, visibility: 'draft' | 'published' | 'hidden'): Promise<void> {
    this.checkPermission('isAdmin');

    const endpoint = `/public-papers/${paperId}/visibility`;

    await this.httpClient.put(endpoint, { visibility });
  }

  /**
   * 检查权限
   */
  private checkPermission(permissionName: keyof PaperDetailAccessContext): void {
    // 获取权限值（它们是 getter 属性，不是方法）
    const hasPermission = this.accessContext[permissionName];

    if (typeof hasPermission !== 'boolean') {
      throw new Error(`Permission check failed: ${String(permissionName)}`);
    }

    if (!hasPermission) {
      throw new Error(`Permission denied: ${String(permissionName)}`);
    }
  }
}

/**
 * 论文基础API工厂
 */
export class PaperBaseApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperBaseApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperBaseApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文基础API的便捷函数
 */
export const createPaperBaseApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperBaseApiFactory.create(accessContext, paperType);

export default PaperBaseApi;