import { HttpClient, getHttpClient } from '@/api/httpClient';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';

// 定义本地类型
type PaperType = 'public' | 'user';

/**
 * 论文内容块API - 处理论文内容块的CRUD操作
 * 对应API文档中的"公共论文内容块管理API"和"用户论文内容块管理API"
 */
export class PaperBlocksApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
  }

  /**
   * 创建内容块
   * 对应API文档中的"创建公共论文内容块"和"创建用户论文内容块"接口
   */
  async createBlock(paperId: string, sectionId: string, blockData: any): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks`;
    
    return this.httpClient.post(endpoint, blockData);
  }

  /**
   * 更新内容块
   * 对应API文档中的"更新公共论文内容块"和"更新用户论文内容块"接口
   */
  async updateBlock(paperId: string, sectionId: string, blockId: string, blockData: any): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`;
    
    return this.httpClient.put(endpoint, blockData);
  }

  /**
   * 删除内容块
   * 对应API文档中的"删除公共论文内容块"和"删除用户论文内容块"接口
   */
  async deleteBlock(paperId: string, sectionId: string, blockId: string): Promise<void> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`;
    
    await this.httpClient.delete(endpoint);
  }

  /**
   * 获取单个内容块详情
   */
  async getBlock(paperId: string, sectionId: string, blockId: string): Promise<any> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`;
    
    return this.httpClient.get(endpoint);
  }

  /**
   * 获取章节的所有内容块
   */
  async getBlocks(paperId: string, sectionId: string): Promise<any[]> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks`;
    
    const response = await this.httpClient.get(endpoint);
    return response.data;
  }

  /**
   * 上传图片块
   * 对应API文档中的图片块创建接口，使用multipart/form-data格式
   */
  async uploadImageBlock(paperId: string, sectionId: string, blockData: any, file: File): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks`;
    
    const formData = new FormData();
    formData.append('block_data', JSON.stringify(blockData));
    formData.append('file', file);
    
    return this.httpClient.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  /**
   * 更新图片块
   * 对应API文档中的图片块更新接口，支持更新图片文件
   */
  async updateImageBlock(paperId: string, sectionId: string, blockId: string, blockData: any, file?: File): Promise<any> {
    this.checkPermission('canEditContent');
    
    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`;
    
    if (file) {
      // 如果有新文件，使用multipart/form-data格式
      const formData = new FormData();
      formData.append('block_data', JSON.stringify(blockData));
      formData.append('file', file);
      
      return this.httpClient.put(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } else {
      // 如果没有新文件，使用普通JSON格式
      return this.httpClient.put(endpoint, blockData);
    }
  }

  /**
   * 批量更新内容块顺序
   */
  async updateBlocksOrder(paperId: string, sectionId: string, blocksOrder: { id: string; position: number }[]): Promise<any> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/order`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/order`;

    return this.httpClient.put(endpoint, { blocks: blocksOrder });
  }

  /**
   * 复制内容块
   */
  async duplicateBlock(paperId: string, sectionId: string, blockId: string): Promise<any> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/duplicate`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/duplicate`;

    return this.httpClient.post(endpoint);
  }

  /**
   * 向上移动内容块
   * 对应API文档中的"向上移动公共论文内容块"和"向上移动用户论文内容块"接口
   */
  async moveBlockUp(paperId: string, sectionId: string, blockId: string): Promise<void> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/move-up`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/move-up`;

    await this.httpClient.put(endpoint);
  }

  /**
   * 向下移动内容块
   * 对应API文档中的"向下移动公共论文内容块"和"向下移动用户论文内容块"接口
   */
  async moveBlockDown(paperId: string, sectionId: string, blockId: string): Promise<void> {
    this.checkPermission('canEditContent');

    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/move-down`
      : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}/move-down`;

    await this.httpClient.put(endpoint);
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
 * 论文内容块API工厂
 */
export class PaperBlocksApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperBlocksApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperBlocksApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文内容块API的便捷函数
 */
export const createPaperBlocksApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperBlocksApiFactory.create(accessContext, paperType);

export default PaperBlocksApi;