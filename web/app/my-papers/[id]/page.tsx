'use client';

import React, { useMemo } from 'react';
import { useParams } from 'next/navigation';
import {
  usePaperDetailPermissions,
  usePaperDetailQuery,
  useUpdateMetadataMutation,
  useUpdateAbstractKeywordsMutation,
  useUpdateReferencesMutation
} from '@/features/papers/paper-detail/application';
import { toast } from 'sonner';
import { PaperLayout } from '@/features/papers/paper-detail/ui/components';
import {
  useUpdateUserPaperMutation,
} from '@/features/papers/user-papers/application/hooks';
import { UserPaperInfoEditorDialog } from '@/features/papers/paper-detail/ui/components/dialogs/UserPaperInfoEditorDialog';

const UserPaperDetailPage: React.FC = () => {
  const params = useParams();
  const paperId = params.id as string;

  const paperType: 'user' = 'user';
  const { data: paperData, isLoading: paperLoading, error: paperError } = usePaperDetailQuery({ paperId, paperType });

  const apiResponse = paperData as any;
  const content = apiResponse?.data || null;

  const permissions = usePaperDetailPermissions(paperId, paperType);

  const metadataMutation = useUpdateMetadataMutation({ paperId, paperType });
  const abstractKeywordsMutation = useUpdateAbstractKeywordsMutation({ paperId, paperType });
  const referenceMutation = useUpdateReferencesMutation({ paperId, paperType });

  const updateUserPaperMutation = useUpdateUserPaperMutation();

  const [isUserPaperInfoEditorOpen, setIsUserPaperInfoEditorOpen] = React.useState(false);

  React.useEffect(() => {
    if (paperError) {
      toast.error(`加载论文详情失败: ${paperError.message || '未知错误'}`);
    }
  }, [paperError]);

  React.useEffect(() => {
    if (content && !permissions.canView) {
      toast.error('您没有权限访问此论文');
    }
  }, [content, permissions.canView]);

  const handleUserPaperInfoSave = async (data: any) => {
    await updateUserPaperMutation.mutateAsync({
      paperId,
      request: {
        reading_status: data.reading_status,
        is_favorite: data.is_favorite,
        priority: data.priority,
        rating: data.rating,
        custom_tags: data.custom_tags,
        remarks: data.remarks,
      }
    });
  };

  // 为 metadata 添加个人论文库特有的属性（必须在所有条件返回之前）
  const extendedMetadata = useMemo(() => {
    if (!content?.metadata) return null;

    const result = {
      ...content.metadata,
      _userPaperInfo: {
        readingStatus: content.reading_status,
        isFavorite: content.is_favorite,
        priority: content.priority,
        rating: content.rating,
        customTags: content.custom_tags,
        remarks: content.remarks,
        totalReadingTime: content.total_reading_time_sec || 0,
        lastReadTime: content.last_read_time,
        createdAt: content.created_at,
        onOpenEditor: () => setIsUserPaperInfoEditorOpen(true),
        isUpdating: updateUserPaperMutation.isPending,
      }
    };

    console.log('🔍 [UserPaperDetail] extendedMetadata:', result);
    console.log('🔍 [UserPaperDetail] _userPaperInfo exists?', !!result._userPaperInfo);

    return result;
  }, [
    content?.metadata,
    content?.reading_status,
    content?.is_favorite,
    content?.priority,
    content?.rating,
    content?.custom_tags,
    content?.remarks,
    content?.total_reading_time_sec,
    content?.last_read_time,
    content?.created_at,
    updateUserPaperMutation.isPending
  ]);

  // 条件渲染必须在所有 Hooks 之后
  if (paperLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">加载中...</div>
      </div>
    );
  }

  if (paperError) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg text-red-500">加载失败</div>
      </div>
    );
  }

  if (content && !permissions.canView) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="text-lg text-red-500 mb-4">访问被拒绝</div>
          <div className="text-sm text-gray-600">您没有权限访问此论文</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PaperLayout
        paperId={paperId}
        paperType={paperType}
        paperContent={content || null}
        metadata={extendedMetadata || null}
        abstract={content?.abstract || null}
        keywords={content?.keywords || []}
        sections={content?.sections || []}
        references={content?.references || []}
        attachments={content?.attachments || {}}
        userPaperId={content?.id}
        isPersonalOwner={permissions.canEditMetadata}
        isAdmin={permissions.isAdmin}
        parseStatus={content?.parse_status}
        onMetadataUpdate={async (metadata: any) => {
          try {
            await metadataMutation.mutateAsync(metadata);
          } catch (error) {
          }
        }}
        onAbstractKeywordsUpdate={async (abstract: any, keywords: any) => {
          try {
            await abstractKeywordsMutation.mutateAsync({ abstract, keywords });
          } catch (error) {
          }
        }}
        onSectionUpdate={async () => {
          try {
            // 章节通过单独的接口已经处理了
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
        onAttachmentUpdate={async () => {
          try {
            toast.info('附件更新功能正在开发中');
          } catch (error) {
            toast.error(`更新附件失败: ${(error as Error).message || '未知错误'}`);
          }
        }}
      />

      {/* 个人论文信息编辑对话框 */}
      {content && (
        <UserPaperInfoEditorDialog
          open={isUserPaperInfoEditorOpen}
          onOpenChange={setIsUserPaperInfoEditorOpen}
          initialData={{
            reading_status: content.reading_status || 'unread',
            is_favorite: content.is_favorite || false,
            priority: content.priority || 'medium',
            rating: content.rating,
            custom_tags: content.custom_tags || [],
            remarks: content.remarks,
          }}
          onSave={handleUserPaperInfoSave}
          submitting={updateUserPaperMutation.isPending}
        />
      )}
    </>
  );
};

export default UserPaperDetailPage;

