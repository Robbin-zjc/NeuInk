import { HttpClient, getHttpClient } from '@/api/httpClient';
import type { PaperMetadata } from '@/features/papers/shared/domain';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';

// 定义本地类型
type PaperType = 'public' | 'user';
type PaperAbstract = Record<string, string>;

/**
 * 论文元数据API - 处理论文元数据的更新操作
 */
export class PaperMetadataApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
  }

  async updateMetadata(paperId: string, metadata: Partial<PaperMetadata>): Promise<{ metadata: PaperMetadata }> {
    // 权限检查
    this.checkPermission('canEditMetadata');

    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/metadata`
      : `/user-papers/${paperId}/metadata`;

    // 返回后端响应数据，包含更新后的完整元数据
    const response = await this.httpClient.put(endpoint, metadata);
    return response.data;
  }

  /**
   * 更新论文摘要和关键词
   * 对应API文档中的"更新公共论文摘要和关键词"和"更新用户论文摘要和关键词"接口
   * 注意：权限检查由后端执行，前端只做基本检查确保用户有编辑该论文类型的权限
   */
  async updateAbstractKeywords(
    paperId: string,
    data: { abstract: PaperAbstract; keywords: string[] }
  ): Promise<void> {
    // 权限检查
    this.checkPermission('canEditAbstract');

    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/abstract-keywords`
      : `/user-papers/${paperId}/abstract-keywords`;

    await this.httpClient.put(endpoint, data);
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
 * 论文元数据API工厂
 */
export class PaperMetadataApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperMetadataApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperMetadataApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文元数据API的便捷函数
 */
export const createPaperMetadataApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperMetadataApiFactory.create(accessContext, paperType);

export default PaperMetadataApi;