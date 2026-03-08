'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { UserPaperAccessContextImpl } from '@/features/papers/user-papers/domain/userPaperAccessContext';
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi';
import { getHttpClient } from '@/api/httpClient';
import { toast } from 'sonner';
import dynamic from 'next/dynamic';
import { KeepAlive, useKeepAlive } from '@/components/layout/KeepAlive';

const PdfEditor = dynamic(() => import('@/features/papers/shared/components/PdfEditor'), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-screen">加载编辑器...</div>
});

export default function ParseReviewPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const paperId = params.id as string;
  const { isCached, getCache } = useKeepAlive();
  
  // 生成缓存键
  const cacheKey = `user-parse-review-${paperId}`;
  

  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [contentListUrl, setContentListUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [parseStatus, setParseStatus] = useState<any>(null);
  const [initialMode, setInitialMode] = useState<'edit' | 'select'>('edit');


  useEffect(() => {
    // 如果已经缓存，不重新加载数据
    if (isCached(cacheKey)) {
      setLoading(false);
      return;
    }

    if (!user) {
      return;
    }

    const fetchPaperData = async () => {
      try {
        const accessContext = new UserPaperAccessContextImpl(user);
        
        const paper = await userPaperApi.getUserPaper(accessContext, paperId) as any;

        setParseStatus(paper.parse_status);

        const pdf = paper.attachments?.pdf?.url;
        const contentList = paper.attachments?.content_list?.url;

        if (!pdf) {
          const msg = '缺少 PDF 文件，请重新上传PDF文件';
          setError(msg);
          toast.error(msg);
          setLoading(false);
          return;
        }
        
        if (!contentList) {
          const msg = '缺少 content_list.json 文件，请确保解析已完成';
          setError(msg);
          toast.error(msg);
          setLoading(false);
          return;
        }
        
        setPdfUrl(pdf);
        setContentListUrl(contentList);

        // ✅ 在设置完 URL 后再根据解析状态决定显示的步骤
        if (paper.parse_status?.status === 'parse-review') {
          // 50%：显示编辑器，但添加确认按钮
          setInitialMode('edit');
        } else if (paper.parse_status?.status === 'select-section') {
          // 60%：显示 SectionSelector
          setInitialMode('select');
        } else if (paper.parse_status?.status === 'completed') {
          toast.info('论文解析已完成');
          router.push(`/my-papers/${paperId}`);
          return;
        }
      } catch (error: any) {
        setError(error.message);
        toast.error('加载失败: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPaperData();
  }, [user, paperId, router, cacheKey, isCached]);

  const handleBack = () => {
    if (initialMode === 'select') {
      setInitialMode('edit');
    } else {
      router.push('/my-papers');
    }
  };

  const handleSave = async (updatedContentList: any[], imagesToUpload?: Array<{ file: File; path: string }>) => {
    if (!user) {
      toast.error('用户未登录');
      return;
    }

    try {

      toast.loading('保存中...');
      const httpClient = getHttpClient();

      // 构建FormData
      const formData = new FormData();
      const contentListJson = JSON.stringify(updatedContentList);

      formData.append('content_list', contentListJson);

      // 添加图片文件 - 重要：需要用文件名来标识对应的 path
      if (imagesToUpload && imagesToUpload.length > 0) {
        for (const image of imagesToUpload) {
          // 使用自定义的文件名格式来传递路径信息
          const fileWithPath = new File([image.file], `${image.path}|${image.file.name}`, { type: image.file.type });
          formData.append('images', fileWithPath);
        }
      }

      // 调用API
      const response = await httpClient.post(
        `/user-papers/${paperId}/update-layout`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      toast.success('保存成功，进入 Section 选择');

      // ✅ 保存成功后，进入 SectionSelector 而不是返回列表
      setInitialMode('select');

      // 刷新 content_list URL 以获取最新的时间戳版本
      const accessContext = new UserPaperAccessContextImpl(user);
      const paper = await userPaperApi.getUserPaper(accessContext, paperId) as any;
      if (paper.content?.attachments?.content_list?.url) {
        setContentListUrl(paper.content.attachments.content_list.url);
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '未知错误';
      toast.error('保存失败: ' + errorMsg);
    }
  };

  const handleSectionComplete = () => {
    toast.success('论文解析完成！');
    
    // 延迟关闭解析审核标签页并跳转到论文详情页
    setTimeout(() => {
      // 使用正确的标签页ID格式
      const tabId = `user-paper-parse-review-${paperId}`;
      
      // 先打开论文详情页
      router.push(`/my-papers/${paperId}`);
      
      // 然后关闭解析审核标签页
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('closeParseReviewTab', {
          detail: { tabId, targetPath: `/my-papers/${paperId}` }
        }));
      }, 200);
    }, 100);
  };

  const handleConfirmParseResult = async () => {
    if (!user) {
      toast.error('用户未登录');
      return;
    }

    try {
      toast.loading('确认中...');
      const httpClient = getHttpClient();
      
      // 调用确认解析结果API
      const response = await httpClient.post(
        `/user-papers/${paperId}/confirm-parse-result`
      );
      
      toast.success('解析结果已确认，请继续选择sections和references');
      
      // 刷新解析状态
      const accessContext = new UserPaperAccessContextImpl(user);
      const paper = await userPaperApi.getUserPaper(accessContext, paperId) as any;
      setParseStatus(paper.parse_status);
      
      // 进入选择步骤
      setInitialMode('select');
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '未知错误';
      
      // 如果是parse-review或select-section状态，允许继续
      if ((errorMsg.includes('parse-review') || errorMsg.includes('select-section')) && errorMsg.includes('无法确认解析结果')) {
        toast.success('继续编辑，请选择sections和references');
        
        // 刷新解析状态
        const accessContext = new UserPaperAccessContextImpl(user);
        const paper = await userPaperApi.getUserPaper(accessContext, paperId) as any;
        setParseStatus(paper.parse_status);
        
        // 进入选择步骤
        setInitialMode('select');
      } else {
        toast.error('确认解析结果失败: ' + errorMsg);
      }
    }
  };

  if (!user) {
    return <div className="flex items-center justify-center h-screen">请先登录</div>;
  }

  if (loading) {
    return <div className="flex items-center justify-center h-screen">加载中...paperId: {paperId}</div>;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <p className="text-red-600">错误: {error}</p>
        <button onClick={handleBack} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
          返回
        </button>
      </div>
    );
  }

  const pageContent = (
    <div className="h-[calc(100vh-4rem-2rem)] flex flex-col bg-[linear-gradient(180deg,rgba(251,248,241,.96),rgba(245,238,226,.96))]">
      {/* 显示 PdfEditor（编辑步骤） */}
      {initialMode === 'edit' && (
        <div className="flex-1 min-h-0">
          {pdfUrl && contentListUrl ? (
            <PdfEditor
              pdfUrl={pdfUrl}
              contentListUrl={contentListUrl}
              paperId={paperId}
              paperType="user"
              initialMode="edit"
              onComplete={() => {
                // 编辑模式完成后切换到选择模式
                setInitialMode('select');
              }}
              onBack={handleBack}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">缺少必要的文件</p>
            </div>
          )}
        </div>
      )}

      {/* 显示 PdfEditor（选择步骤） */}
      {initialMode === 'select' && (
        <div className="flex-1 min-h-0">
          {pdfUrl && contentListUrl ? (
            <PdfEditor
              pdfUrl={pdfUrl}
              contentListUrl={contentListUrl}
              paperId={paperId}
              paperType="user"
              initialMode="select-section"
              onComplete={handleSectionComplete}
              onBack={() => {
                setInitialMode('edit');
              }}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-500">缺少必要的文件</p>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <KeepAlive cacheKey={cacheKey} isActive={true}>
      {pageContent}
    </KeepAlive>
  );
}
