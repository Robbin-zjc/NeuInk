import { HttpClient, getHttpClient } from '@/api/httpClient';
import type {
  PaperMetadata,
  PaperContent,
  Section,
  PaperReferences,
  PaperAttachments
} from '@/features/papers/shared/domain';
import type { StructuredReference, AttachmentInfo } from '@/features/papers/shared/domain';
import type { PaperDetailAccessContext } from '@/features/papers/paper-detail/domain/access-context';
import type { PaginatedResponse } from '@/features/papers/shared/infrastructure/apiTypes';
import type { PaperType } from './paperBaseApi';

// 导入模块化的API类
import {
  PaperBaseApi,
  PaperMetadataApi,
  PaperSectionsApi,
  PaperBlocksApi,
  PaperAttachmentsApi
} from './index';

// 定义本地类型
type PaperSection = Section;
type PaperReference = StructuredReference;
type PaperAttachment = AttachmentInfo;
type PaperAbstract = Record<string, string>;


/**
 * 统一的论文详情API客户端
 * 支持公共论文和用户论文的统一接口
 * 现在使用模块化的API类组合而成
 */
export class PaperDetailApi {
  private accessContext: PaperDetailAccessContext;
  private paperType: PaperType;
  private httpClient: HttpClient;
  
  // 模块化的API实例
  private baseApi: PaperBaseApi;
  private metadataApi: PaperMetadataApi;
  private sectionsApi: PaperSectionsApi;
  private blocksApi: PaperBlocksApi;
  private attachmentsApi: PaperAttachmentsApi;

  constructor(accessContext: PaperDetailAccessContext, paperType: PaperType, httpClient: HttpClient) {
    this.accessContext = accessContext;
    this.paperType = paperType;
    this.httpClient = httpClient;
    
    // 初始化模块化的API实例
    this.baseApi = new PaperBaseApi(accessContext, paperType, httpClient);
    this.metadataApi = new PaperMetadataApi(accessContext, paperType, httpClient);
    this.sectionsApi = new PaperSectionsApi(accessContext, paperType, httpClient);
    this.blocksApi = new PaperBlocksApi(accessContext, paperType, httpClient);
    this.attachmentsApi = new PaperAttachmentsApi(accessContext, paperType, httpClient);
  }

  // 基础API方法 - 委托给baseApi
  async getPaper(paperId: string): Promise<any> {
    return this.baseApi.getPaper(paperId);
  }

  async getPublicPaperAdmin(paperId: string): Promise<any> {
    return this.baseApi.getPublicPaperAdmin(paperId);
  }

  async getPaperContent(paperId: string): Promise<PaperContent> {
    return this.baseApi.getPaperContent(paperId);
  }

  async searchPapers(query: string): Promise<PaginatedResponse<any>> {
    return this.baseApi.searchPapers(query);
  }

  async exportPaper(paperId: string, format: string): Promise<Blob> {
    return this.baseApi.exportPaper(paperId, format);
  }

  async updatePublicPaperVisibility(paperId: string, visibility: 'draft' | 'published' | 'hidden'): Promise<void> {
    return this.baseApi.updatePublicPaperVisibility(paperId, visibility);
  }

  // 元数据API方法 - 委托给metadataApi
  async updateMetadata(paperId: string, metadata: Partial<PaperMetadata>): Promise<{ metadata: PaperMetadata }> {
    return this.metadataApi.updateMetadata(paperId, metadata);
  }

  async updateAbstractKeywords(
    paperId: string,
    data: { abstract: PaperAbstract; keywords: string[] }
  ): Promise<void> {
    return this.metadataApi.updateAbstractKeywords(paperId, data);
  }

  // 章节API方法 - 委托给sectionsApi
  async createSection(paperId: string, sectionData: any): Promise<any> {
    return this.sectionsApi.createSection(paperId, sectionData);
  }

  async updateSection(paperId: string, sectionId: string, sectionData: any): Promise<any> {
    return this.sectionsApi.updateSection(paperId, sectionId, sectionData);
  }

  async deleteSection(paperId: string, sectionId: string): Promise<void> {
    return this.sectionsApi.deleteSection(paperId, sectionId);
  }

  async getSection(paperId: string, sectionId: string): Promise<any> {
    return this.sectionsApi.getSection(paperId, sectionId);
  }

  async getSections(paperId: string): Promise<PaperSection[]> {
    return this.sectionsApi.getSections(paperId);
  }

  async updatePaperSections(paperId: string, sections: PaperSection[]): Promise<void> {
    // 这个方法可能需要特殊处理，因为它是批量更新
    // 暂时保留原始实现
    this.checkPermission('canEditContent');
    
    const endpoint = this.paperType === 'public'
      ? `/public-papers/${paperId}/content`
      : `/user-papers/${paperId}/content`;
    
    await this.httpClient.put(endpoint, { sections });
  }

  // 内容块API方法 - 委托给blocksApi
  async createBlock(paperId: string, sectionId: string, blockData: any): Promise<any> {
    return this.blocksApi.createBlock(paperId, sectionId, blockData);
  }

  async updateBlock(paperId: string, sectionId: string, blockId: string, blockData: any): Promise<any> {
    return this.blocksApi.updateBlock(paperId, sectionId, blockId, blockData);
  }

  async deleteBlock(paperId: string, sectionId: string, blockId: string): Promise<void> {
    return this.blocksApi.deleteBlock(paperId, sectionId, blockId);
  }

  async getBlock(paperId: string, sectionId: string, blockId: string): Promise<any> {
    return this.blocksApi.getBlock(paperId, sectionId, blockId);
  }

  async getBlocks(paperId: string, sectionId: string): Promise<any[]> {
    return this.blocksApi.getBlocks(paperId, sectionId);
  }

  async uploadImageBlock(paperId: string, sectionId: string, blockData: any, file: File): Promise<any> {
    return this.blocksApi.uploadImageBlock(paperId, sectionId, blockData, file);
  }

  async updateImageBlock(paperId: string, sectionId: string, blockId: string, blockData: any, file?: File): Promise<any> {
    return this.blocksApi.updateImageBlock(paperId, sectionId, blockId, blockData, file);
  }

  async moveBlockUp(paperId: string, sectionId: string, blockId: string): Promise<void> {
    return this.blocksApi.moveBlockUp(paperId, sectionId, blockId);
  }

  async moveBlockDown(paperId: string, sectionId: string, blockId: string): Promise<void> {
    return this.blocksApi.moveBlockDown(paperId, sectionId, blockId);
  }

  // 附件和参考文献API方法 - 委托给attachmentsApi
  async updatePaperReferences(paperId: string, references: PaperReference[]): Promise<void> {
    return this.attachmentsApi.updatePaperReferences(paperId, references);
  }

  async getPaperReferences(paperId: string): Promise<PaperReferences> {
    return this.attachmentsApi.getPaperReferences(paperId);
  }

  async addReference(paperId: string, reference: PaperReference): Promise<any> {
    return this.attachmentsApi.addReference(paperId, reference);
  }

  async updateReference(paperId: string, referenceId: string, reference: Partial<PaperReference>): Promise<any> {
    return this.attachmentsApi.updateReference(paperId, referenceId, reference);
  }

  async deleteReference(paperId: string, referenceId: string): Promise<void> {
    return this.attachmentsApi.deleteReference(paperId, referenceId);
  }

  async uploadAttachment(paperId: string, file: File): Promise<PaperAttachment> {
    return this.attachmentsApi.uploadAttachment(paperId, file);
  }

  async getPaperAttachments(paperId: string): Promise<PaperAttachments> {
    return this.attachmentsApi.getPaperAttachments(paperId);
  }

  async deleteAttachment(paperId: string, attachmentId: string): Promise<void> {
    return this.attachmentsApi.deleteAttachment(paperId, attachmentId);
  }

  async downloadAttachment(paperId: string, attachmentId: string): Promise<Blob> {
    return this.attachmentsApi.downloadAttachment(paperId, attachmentId);
  }

  /**
   * 检查权限
   */
  private checkPermission(methodName: string): void {
    // 简化的权限检查，因为 PaperDetailAccessContext 的结构可能不明确
    if (!this.accessContext) {
      throw new Error(`Access context not found: ${methodName}`);
    }

    // 检查是否有对应的权限方法（methodName 应该是 'canEditMetadata' 这种格式）
    const permissionMethod = this.accessContext[methodName as keyof PaperDetailAccessContext];
    if (typeof permissionMethod !== 'function') {
      throw new Error(`Permission method not found: ${methodName}`);
    }

    // 调用权限方法并检查结果
    const hasPermission = (permissionMethod as Function)();
    if (!hasPermission) {
      throw new Error(`Permission denied: ${methodName}`);
    }
  }
}

/**
 * 论文详情API工厂
 */
export class PaperDetailApiFactory {
  static create(accessContext: PaperDetailAccessContext, paperType: PaperType): PaperDetailApi {
    // 使用全局的 HTTP 客户端实例，确保认证 token 被正确传递
    const httpClient = getHttpClient();
    return new PaperDetailApi(accessContext, paperType, httpClient);
  }
}

/**
 * 创建论文详情API的便捷函数
 */
export const createPaperDetailApi = (paperType: PaperType) => 
  (accessContext: PaperDetailAccessContext) => PaperDetailApiFactory.create(accessContext, paperType);

export default PaperDetailApi;

// 导出 PaperType 类型供其他文件使用
export type { PaperType };

// 移除有问题的默认实例，强制使用工厂方法创建正确的实例
// export const paperDetailApi = new PaperDetailApi(
//   {} as any, // 默认 accessContext，实际使用时需要提供
//   'user', // 默认 paperType
//   new HttpClient({ baseURL: '/api/v1' }) // 默认 httpClient
// );
