import { useAuth } from '@/contexts/AuthContext';
import { PaperDetailAccessContextFactory } from '@/features/papers/paper-detail/domain/access-context';
import {
  createPaperBaseApi,
  createPaperMetadataApi,
  createPaperSectionsApi,
  createPaperBlocksApi,
  createPaperAttachmentsApi
} from '@/features/papers/paper-detail/infrastructure';
import type { PaperType } from '@/features/papers/paper-detail/infrastructure';

/**
 * 使用论文详情API的自定义Hook
 * 提供统一的API访问接口，自动处理权限和认证
 * 返回完整的API方法集合
 */
export function usePaperDetailApi(paperType: PaperType) {
  const { user } = useAuth();

  // 创建访问上下文
  const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined);

  // 创建API实例
  const baseApi = createPaperBaseApi(paperType)(accessContext);
  const metadataApi = createPaperMetadataApi(paperType)(accessContext);
  const sectionsApi = createPaperSectionsApi(paperType)(accessContext);
  const blocksApi = createPaperBlocksApi(paperType)(accessContext);
  const attachmentsApi = createPaperAttachmentsApi(paperType)(accessContext);

  // 返回统一的API接口
  return {
    // 基础API方法
    getPaper: (paperId: string) => baseApi.getPaper(paperId),
    getPublicPaperAdmin: (paperId: string) => baseApi.getPublicPaperAdmin(paperId),
    getPaperContent: (paperId: string) => baseApi.getPaperContent(paperId),
    searchPapers: (query: string) => baseApi.searchPapers(query),
    exportPaper: (paperId: string, format: string) => baseApi.exportPaper(paperId, format),

    // 元数据API方法
    updateMetadata: (paperId: string, metadata: any) => metadataApi.updateMetadata(paperId, metadata),
    updateAbstractKeywords: (paperId: string, data: { abstract: any; keywords: string[] }) =>
      metadataApi.updateAbstractKeywords(paperId, data),

    // 章节API方法
    createSection: (paperId: string, sectionData: any) => sectionsApi.createSection(paperId, sectionData),
    updateSection: (paperId: string, sectionId: string, sectionData: any) =>
      sectionsApi.updateSection(paperId, sectionId, sectionData),
    deleteSection: (paperId: string, sectionId: string) => sectionsApi.deleteSection(paperId, sectionId),
    getSection: (paperId: string, sectionId: string) => sectionsApi.getSection(paperId, sectionId),
    getSections: (paperId: string) => sectionsApi.getSections(paperId),
    moveSectionUp: (paperId: string, sectionId: string) => sectionsApi.moveSectionUp(paperId, sectionId),
    moveSectionDown: (paperId: string, sectionId: string) => sectionsApi.moveSectionDown(paperId, sectionId),

    // 内容块API方法
    createBlock: (paperId: string, sectionId: string, blockData: any) =>
      blocksApi.createBlock(paperId, sectionId, blockData),
    updateBlock: (paperId: string, sectionId: string, blockId: string, blockData: any) =>
      blocksApi.updateBlock(paperId, sectionId, blockId, blockData),
    deleteBlock: (paperId: string, sectionId: string, blockId: string) =>
      blocksApi.deleteBlock(paperId, sectionId, blockId),
    getBlock: (paperId: string, sectionId: string, blockId: string) =>
      blocksApi.getBlock(paperId, sectionId, blockId),
    getBlocks: (paperId: string, sectionId: string) => blocksApi.getBlocks(paperId, sectionId),
    uploadImageBlock: (paperId: string, sectionId: string, blockData: any, file: File) =>
      blocksApi.uploadImageBlock(paperId, sectionId, blockData, file),

    // 附件和参考文献API方法
    updatePaperReferences: (paperId: string, references: any[]) =>
      attachmentsApi.updatePaperReferences(paperId, references),
    getPaperReferences: (paperId: string) => attachmentsApi.getPaperReferences(paperId),
    addReference: (paperId: string, reference: any) => attachmentsApi.addReference(paperId, reference),
    updateReference: (paperId: string, referenceId: string, reference: any) =>
      attachmentsApi.updateReference(paperId, referenceId, reference),
    deleteReference: (paperId: string, referenceId: string) =>
      attachmentsApi.deleteReference(paperId, referenceId),
    uploadAttachment: (paperId: string, file: File) => attachmentsApi.uploadAttachment(paperId, file),
    getPaperAttachments: (paperId: string) => attachmentsApi.getPaperAttachments(paperId),
    deleteAttachment: (paperId: string, attachmentId: string) =>
      attachmentsApi.deleteAttachment(paperId, attachmentId),
    downloadAttachment: (paperId: string, attachmentId: string) =>
      attachmentsApi.downloadAttachment(paperId, attachmentId)
  };
}

export default usePaperDetailApi;