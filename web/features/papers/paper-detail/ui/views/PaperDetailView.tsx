'use client';

import React from 'react';
import { PaperLayout } from '../components';
import {
  usePaperDetailQuery,
  usePaperContentQuery,
  usePaperSectionsQuery,
  usePaperReferencesQuery,
  usePaperDetailPermissions
} from '../../application';
import {
  useUpdateMetadataMutation,
  useUpdateAbstractKeywordsMutation,
  useUpdateReferencesMutation
} from '../../application/hooks/usePaperDetailMutations';
import { useAuth } from '@/contexts/AuthContext';
import type { PaperContent } from '@/features/papers/shared/domain';

interface PaperDetailViewProps {
  paperId: string;
  paperType: 'public' | 'user';
}

export default function PaperDetailView({ paperId, paperType }: PaperDetailViewProps) {
  // 获取论文数据
  const { data: paperData, isLoading, error } = usePaperDetailQuery({
    paperId,
    paperType,
  });

  // 获取论文内容
  const { data: paperContent, isLoading: contentLoading, error: contentError } = usePaperContentQuery({
    paperId,
    paperType,
  });

  // 获取论文章节
  const { data: sections } = usePaperSectionsQuery({
    paperId,
    paperType,
  });

  // 获取论文参考文献
  const { data: references } = usePaperReferencesQuery({
    paperId,
    paperType,
  });

  // 获取权限信息
  const { user } = useAuth();
  const permissions = usePaperDetailPermissions(paperId, paperType);

  // 初始化所有mutations
  const updateMetadataMutation = useUpdateMetadataMutation({ paperId, paperType });
  const updateAbstractKeywordsMutation = useUpdateAbstractKeywordsMutation({ paperId, paperType });
  const updateReferencesMutation = useUpdateReferencesMutation({ paperId, paperType });

  // 处理元数据更新
  const handleMetadataUpdate = async (metadata: any) => {
    try {
      await updateMetadataMutation.mutateAsync(metadata);
    } catch (error) {
      throw error;
    }
  };

  // 处理摘要和关键词更新
  const handleAbstractKeywordsUpdate = async (abstract: Record<string, string>, keywords: string[]) => {
    try {
      await updateAbstractKeywordsMutation.mutateAsync({ abstract, keywords });
    } catch (error) {
      throw error;
    }
  };

  // 处理章节更新
  const handleSectionUpdate = async (sections: any[]) => {
    try {
      // TODO: 实现章节批量更新逻辑
    } catch (error) {
      throw error;
    }
  };

  // 处理参考文献更新
  const handleReferenceUpdate = async (references: any[]) => {
    try {
      await updateReferencesMutation.mutateAsync(references as any);
    } catch (error) {
      throw error;
    }
  };

  // 处理附件更新
  const handleAttachmentUpdate = async (attachments: any) => {
    try {
      // TODO: 实现附件更新逻辑
    } catch (error) {
      throw error;
    }
  };

  if (isLoading || contentLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">加载论文中...</p>
        </div>
      </div>
    );
  }

  if (error || contentError || !paperData) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            加载论文失败: {error instanceof Error ? error.message : contentError instanceof Error ? contentError.message : '未知错误'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <PaperLayout
      paperId={paperId}
      paperType={paperType}
      paperContent={paperContent || {
        metadata: paperData.metadata,
        abstract: paperData.abstract,
        keywords: paperData.keywords || [],
        sections: sections || [],
        references: references || { raw: [], structured: [] },
        attachments: {}, // 暂时为空对象，后续可以从API获取
      }}
      metadata={paperData.metadata}
      abstract={paperData.abstract || null}
      keywords={paperData.keywords || []}
      sections={sections || []}
      references={references || []}
      attachments={paperContent?.attachments || {}} // 从论文内容中获取附件
      userPaperId={paperType === 'user' ? paperData.id : undefined}
      isPersonalOwner={permissions.canEditMetadata}
      isAdmin={permissions.isAdmin}
      onMetadataUpdate={permissions.canEditMetadata ? handleMetadataUpdate : undefined}
      onAbstractKeywordsUpdate={permissions.canEditAbstract ? handleAbstractKeywordsUpdate : undefined}
      onSectionUpdate={permissions.canEditContent ? handleSectionUpdate : undefined}
      onReferenceUpdate={permissions.canEditReferences ? handleReferenceUpdate : undefined}
      onAttachmentUpdate={permissions.canEditAttachments ? handleAttachmentUpdate : undefined}
    />
  );
}
