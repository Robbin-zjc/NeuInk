import { HttpClient, getHttpClient } from '@/api/httpClient';
import type { Section } from '@/features/papers/shared/domain';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';

// 定义本地类型
type PaperType = 'public' | 'user';
type PaperSection = Section;

/**
 * 论文章节API - 处理论文章节的CRUD操作
 * 对应API文档中的"公共论文章节管理API"和"用户论文章节管理API"
 */
export class PaperSectionsApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
  }

  /**
   * 创建章节
   * 对应API文档中的"创建公共论文章节"和"创建用户论文章节"接口
   */
  async createSection(paperId: string, sectionData: any): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections`
      : `/user-papers/${paperId}/sections`;
    
    return this.httpClient.post(endpoint, sectionData);
  }

  /**
   * 更新章节
   * 对应API文档中的"更新公共论文章节"和"更新用户论文章节"接口
   */
  async updateSection(paperId: string, sectionId: string, sectionData: any): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}`
      : `/user-papers/${paperId}/sections/${sectionId}`;
    
    return this.httpClient.put(endpoint, sectionData);
  }

  /**
   * 删除章节
   * 对应API文档中的"删除公共论文章节"和"删除用户论文章节"接口
   */
  async deleteSection(paperId: string, sectionId: string): Promise<void> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}`
      : `/user-papers/${paperId}/sections/${sectionId}`;
    
    await this.httpClient.delete(endpoint);
  }

  /**
   * 获取单个章节详情
   */
  async getSection(paperId: string, sectionId: string): Promise<any> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}`
      : `/user-papers/${paperId}/sections/${sectionId}`;
    
    return this.httpClient.get(endpoint);
  }

  /**
   * 获取论文的所有章节
   */
  async getSections(paperId: string): Promise<PaperSection[]> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections`
      : `/user-papers/${paperId}/sections`;
    
    const response = await this.httpClient.get(endpoint);
    return response.data;
  }

  /**
   * 向上移动章节
   */
  async moveSectionUp(paperId: string, sectionId: string): Promise<any> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/move-up`
      : `/user-papers/${paperId}/sections/${sectionId}/move-up`;

    return this.httpClient.put(endpoint, {});
  }

  /**
   * 向下移动章节
   */
  async moveSectionDown(paperId: string, sectionId: string): Promise<any> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/move-down`
      : `/user-papers/${paperId}/sections/${sectionId}/move-down`;

    return this.httpClient.put(endpoint, {});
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
 * 论文章节API工厂
 */
export class PaperSectionsApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperSectionsApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperSectionsApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文章节API的便捷函数
 */
export const createPaperSectionsApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperSectionsApiFactory.create(accessContext, paperType);

export default PaperSectionsApi;