import { HttpClient, getHttpClient } from '@/api/httpClient';
import type { PaperReferences, PaperAttachments } from '@/features/papers/shared/domain';
import type { StructuredReference, AttachmentInfo } from '@/features/papers/shared/domain';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';

// 定义本地类型
type PaperType = 'public' | 'user';
type PaperReference = StructuredReference;
type PaperAttachment = AttachmentInfo;

/**
 * 论文附件和参考文献API - 处理论文附件和参考文献的管理
 */
export class PaperAttachmentsApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
  }

  /**
   * 更新论文参考文献
   * 对应API文档中的"更新公共论文参考文献"和"更新用户论文参考文献"接口
   */
  async updatePaperReferences(paperId: string, references: PaperReference[]): Promise<void> {
    this.checkPermission('canEditReferences');

    // 使用统一的URL规范
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/references`
      : `/user-papers/${paperId}/references`;

    // 直接发送数组给后端
    await this.httpClient.put(endpoint, references);
  }

  /**
   * 获取论文参考文献
   */
  async getPaperReferences(paperId: string): Promise<PaperReferences> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/references`
      : `/user-papers/${paperId}/references`;
    
    const response = await this.httpClient.get(endpoint);
    return response.data;
  }

  /**
   * 添加单个参考文献
   */
  async addReference(paperId: string, reference: PaperReference): Promise<any> {
    this.checkPermission('canEditReferences');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/references`
      : `/user-papers/${paperId}/references`;
    
    return this.httpClient.post(endpoint, { reference });
  }

  /**
   * 更新单个参考文献
   */
  async updateReference(paperId: string, referenceId: string, reference: Partial<PaperReference>): Promise<any> {
    this.checkPermission('canEditReferences');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/references/${referenceId}`
      : `/user-papers/${paperId}/references/${referenceId}`;
    
    return this.httpClient.put(endpoint, reference);
  }

  /**
   * 删除参考文献
   */
  async deleteReference(paperId: string, referenceId: string): Promise<void> {
    this.checkPermission('canEditReferences');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/references/${referenceId}`
      : `/user-papers/${paperId}/references/${referenceId}`;
    
    await this.httpClient.delete(endpoint);
  }

  /**
   * 上传论文附件
   * 对应API文档中的"上传公共论文附件"和"上传用户论文附件"接口
   */
  async uploadAttachment(paperId: string, file: File): Promise<PaperAttachment> {
    this.checkPermission('canEditAttachments');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/attachments`
      : `/user-papers/${paperId}/attachments`;
    
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.httpClient.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  /**
   * 获取论文附件列表
   */
  async getPaperAttachments(paperId: string): Promise<PaperAttachments> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/attachments`
      : `/user-papers/${paperId}/attachments`;
    
    const response = await this.httpClient.get(endpoint);
    return response.data;
  }

  /**
   * 删除论文附件
   * 对应API文档中的"删除公共论文附件"和"删除用户论文附件"接口
   */
  async deleteAttachment(paperId: string, attachmentId: string): Promise<void> {
    this.checkPermission('canEditAttachments');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/attachments/${attachmentId}`
      : `/user-papers/${paperId}/attachments/${attachmentId}`;
    
    await this.httpClient.delete(endpoint);
  }

  /**
   * 下载论文附件
   */
  async downloadAttachment(paperId: string, attachmentId: string): Promise<Blob> {
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/attachments/${attachmentId}/download`
      : `/user-papers/${paperId}/attachments/${attachmentId}/download`;
    
    const response = await this.httpClient.get(endpoint, {
      responseType: 'blob'
    });
    return response.data;
  }

  /**
   * 更新附件信息
   */
  async updateAttachmentInfo(paperId: string, attachmentId: string, info: Partial<PaperAttachment>): Promise<any> {
    this.checkPermission('canEditAttachments');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/attachments/${attachmentId}`
      : `/user-papers/${paperId}/attachments/${attachmentId}`;
    
    return this.httpClient.put(endpoint, info);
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
 * 论文附件和参考文献API工厂
 */
export class PaperAttachmentsApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperAttachmentsApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperAttachmentsApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文附件和参考文献API的便捷函数
 */
export const createPaperAttachmentsApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperAttachmentsApiFactory.create(accessContext, paperType);

export default PaperAttachmentsApi;