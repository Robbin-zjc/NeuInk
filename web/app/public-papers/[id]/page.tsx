'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PublicPaper, UserPaper, PaperContent } from '@/features/papers/shared/domain';
import {
  usePaperDetailPermissions,
  usePaperDetailQuery,
  usePaperContentQuery,
  useUpdateMetadataMutation,
  useUpdateAbstractKeywordsMutation,
  useUpdateReferencesMutation,
  useUpdateVisibilityMutation
} from '@/features/papers/paper-detail/application';
import { useDeletePublicPaperMutation } from '@/features/papers/public-papers/application';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PaperLayout } from '@/features/papers/paper-detail/ui/components';

const PublicPaperDetailPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const paperId = params.id as string;

  // 获取用户信息
  const { user } = useAuth();

  // 公共论文页面固定使用 'public' 类型
  const paperType: 'public' = 'public';

  // 数据查询 - 只使用一个查询获取所有数据
  const { data: paperData, isLoading: paperLoading, error: paperError } = usePaperDetailQuery({ paperId, paperType });
  const contentLoading = false; // 不再需要单独的内容加载状态
  const contentError = null; // 不再需要单独的内容错误状态

  // 从 paperData 中提取所需的数据
  // paperData 是 ApiResponse 结构，包含 { data: Paper, success, message }
  const apiResponse = paperData as any;
  const paper = apiResponse?.data || null;
  const content = apiResponse?.data || null;

  // Permissions
  const permissions = usePaperDetailPermissions(paperId, paperType);

  // Mutations
  const metadataMutation = useUpdateMetadataMutation({ paperId, paperType });
  const abstractKeywordsMutation = useUpdateAbstractKeywordsMutation({ paperId, paperType });
  const referenceMutation = useUpdateReferencesMutation({ paperId, paperType });
  const visibilityMutation = useUpdateVisibilityMutation({ paperId, paperType });
  const deleteMutation = useDeletePublicPaperMutation();

  // 删除处理函数
  const handleDelete = async () => {
    if (!confirm('确定要删除这篇论文吗？此操作不可恢复。')) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(paperId);
      toast.success('论文删除成功');
      router.push('/public-papers');
    } catch (error) {
      toast.error(`删除论文失败: ${(error as Error).message || '未知错误'}`);
    }
  };

  // 错误处理
  React.useEffect(() => {
    if (paperError) {
      toast.error(`加载论文详情失败: ${paperError.message || '未知错误'}`);
    }
  }, [paperError]);

  // 权限检查
  React.useEffect(() => {
    if (paper && !permissions.canView) {
      toast.error('您没有权限访问此论文');
    }
  }, [paper, permissions.canView]);
  
  if (paperLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">加载中...</div>
      </div>
    );
  }
  
  if (paperError || contentError) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-red-500">加载失败</div>
      </div>
    );
  }

  // 权限检查
  if (paper && !permissions.canView) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="text-lg text-red-500 mb-4">访问被拒绝</div>
          <div className="text-sm text-gray-600">您没有权限访问此论文</div>
        </div>
      </div>
    );
  }
  
  // 获取可见性状态（只有公共论文才有）
  const visibility = paper && 'visibility' in paper ? paper.visibility : undefined;

  return (
    <PaperLayout
      paperId={paperId}
      paperType={paperType}
      paperContent={content || null}
      metadata={content?.metadata || null}
      abstract={content?.abstract || null}
      keywords={content?.keywords || []}
      sections={content?.sections || []}
      references={content?.references || []}
      attachments={content?.attachments || {}}
      userPaperId={undefined} // 公共论文没有用户论文ID
      isPersonalOwner={permissions.canEditMetadata}
      isAdmin={permissions.isAdmin}
      visibility={visibility} // 传递可见性状态
      parseStatus={content?.parse_status} // 传递解析状态
      onMetadataUpdate={async (metadata: any) => {
        try {
          await metadataMutation.mutateAsync(metadata);
          toast.success('元数据更新成功');
        } catch (error) {
          toast.error(`更新元数据失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onAbstractKeywordsUpdate={async (abstract: any, keywords: any) => {
        try {
          await abstractKeywordsMutation.mutateAsync({ abstract, keywords });
          toast.success('摘要和关键词更新成功');
        } catch (error) {
          toast.error(`更新摘要和关键词失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onSectionUpdate={async (sections: any) => {
        try {
          // 章节通过单独的接口已经处理了（添加、编辑、删除、移动），无需此处处理
        } catch (error) {
          toast.error(`更新章节失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onReferenceUpdate={async (references: any) => {
        try {
          await referenceMutation.mutateAsync(references);
          toast.success('参考文献更新成功');
        } catch (error) {
          toast.error(`更新参考文献失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onAttachmentUpdate={async (attachments: any) => {
        try {
          // 注意：这里需要实现附件更新的逻辑，当前API不支持批量更新附件
          // 可能需要逐个调用 uploadAttachment/deleteAttachment
          toast.info('附件更新功能正在开发中');
        } catch (error) {
          toast.error(`更新附件失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onVisibilityChange={async (newVisibility: 'draft' | 'published' | 'hidden') => {
        try {
          await visibilityMutation.mutateAsync(newVisibility);
        } catch (error) {
          toast.error(`更新可见性失败: ${(error as Error).message || '未知错误'}`);
        }
      }}
      onDelete={permissions.isAdmin ? handleDelete : undefined}
    />
  );
};

export default PublicPaperDetailPage;