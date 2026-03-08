import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PaperHeader from './PaperHeader';
import PaperToc from '../navigation/PaperToc';
import PaperMetadataComponent from '../metadata/PaperMetadata';
import PaperContentComponent from '../content/PaperContent';
import { ReferencesList } from '../content';
import type { BlockTypeOption } from '../content/toolbars/BlockActionBar';
import PaperAttachmentsDrawer from '../attachments/PaperAttachmentsDrawer';
import PaperDialogs from '../dialogs/PaperDialogs';
import { NotesPanel } from '@/features/papers/notes/ui/NotesPanel';
import { PaperAIChatModal } from '../ai-chat/PaperAIChatModal';
import { usePaperState, usePaperScroll, usePaperDetail } from '../../hooks';
import { usePaperDetailPermissions, useReadingTimeTracker } from '@/features/papers/paper-detail/application/hooks';
import { usePaperMetadataEditor, useSectionEditor } from '@/features/papers/paper-detail/application/hooks';
import { PaperDetailAccessContextFactory } from '@/features/papers/paper-detail/domain/access-context';
import { useAuth } from '@/contexts/AuthContext';
import { useBlockNotes } from '@/features/papers/notes/application/hooks';
import type {
  PaperMetadata,
  PaperContent as PaperContentType,
  Section,
  PaperReferences,
  PaperAttachments
} from '@/features/papers/shared/domain';
import type { StructuredReference, AttachmentInfo } from '@/features/papers/shared/domain';
import { createPaperDetailApi } from '@/features/papers/paper-detail/infrastructure/paperDetailApi';
import { generateDefaultBlockData } from '@/features/papers/paper-detail/utils/defaultBlockData';

// 定义缺失的类型
type PaperType = 'public' | 'user';
type PaperAbstract = Record<string, string>;
type PaperSection = Section;
type PaperReference = StructuredReference;
type PaperAttachment = AttachmentInfo;

interface PaperLayoutProps {
  paperId: string;
  paperType: PaperType;
  paperContent: PaperContentType | null;
  metadata: PaperMetadata | null;
  abstract: PaperAbstract | null;
  keywords: string[];
  sections: Section[];
  references: PaperReferences;
  attachments: PaperAttachments;
  userPaperId?: string;
  initialLang?: string;
  isPersonalOwner?: boolean;
  isAdmin?: boolean;
  visibility?: string;
  parseStatus?: any;
  onMetadataUpdate?: (metadata: Partial<PaperMetadata>) => void;
  onAbstractKeywordsUpdate?: (abstract: PaperAbstract, keywords: string[]) => void;
  onSectionUpdate?: (sections: Section[]) => void;
  onReferenceUpdate?: (references: PaperReference[]) => void;
  onAttachmentUpdate?: (attachments: PaperAttachment[]) => void;
  onVisibilityChange?: (visibility: 'draft' | 'published' | 'hidden') => void;
  onDelete?: () => void;
}

/**
 * 论文详情布局组件
 * 职责单一：负责布局和状态管理
 */
export default function PaperLayout({
  paperId,
  paperType,
  paperContent,
  metadata,
  abstract,
  keywords,
  sections,
  references,
  attachments,
  userPaperId,
  initialLang = 'en',
  isPersonalOwner = false,
  isAdmin = false,
  visibility,
  parseStatus,
  onMetadataUpdate,
  onAbstractKeywordsUpdate,
  onSectionUpdate,
  onReferenceUpdate,
  onAttachmentUpdate,
  onVisibilityChange,
  onDelete,
}: PaperLayoutProps) {
  // 使用状态管理Hook
  const layoutState = usePaperState({
    paperId,
    paperType,
    initialLang
  });

  // 获取 queryClient 以监听缓存变化
  const queryClient = useQueryClient();

  // 使用滚动导航Hook
  usePaperScroll({
    contentRef: layoutState.contentRef,
    sections: layoutState.sections
  });

  // 使用权限Hook
  const { user } = useAuth();
  const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined);
  usePaperDetailPermissions(paperId, paperType);

  // 使用元数据编辑Hook
  const metadataEditor = usePaperMetadataEditor(paperId, paperType);

  // 使用章节编辑Hook
  const sectionEditor = useSectionEditor(paperId, paperType);

  // 使用性能优化Hook
  usePaperDetail(layoutState.paperContent, {
    virtualScrolling: {
      enabled: true,
      itemHeight: 60,
      overscan: 5,
      threshold: 100,
    }
  });

  // 使用阅读时长追踪Hook（仅个人论文）
  useReadingTimeTracker({
    paperId,
    paperType,
    enabled: paperType === 'user' && isPersonalOwner,
  });


  const lastQuerySyncAtRef = useRef<number>(0);

  useEffect(() => {
    const cache = queryClient.getQueryCache();

    const unsubscribe = cache.subscribe((event: any) => {
      if (!event || event.type !== 'updated') return;

      const query = event.query;
      if (!query) return;

      const queryKey = query.queryKey;
      if (!Array.isArray(queryKey)) return;

      const isCurrentPaper =
        queryKey[0] === 'paper-detail' &&
        (
          (queryKey[1] === paperId && queryKey[2] === paperType) ||
          (queryKey[1] === 'detail' && queryKey[2] === paperId && queryKey[3] === paperType)
        );

      if (!isCurrentPaper) return;

      const updatedAt = query.state?.dataUpdatedAt ?? 0;
      if (updatedAt <= lastQuerySyncAtRef.current) return;
      lastQuerySyncAtRef.current = updatedAt;

      const data = query.state?.data as any;
      if (!data) return;

      const paperData = data.data ?? data;

      // 使用 setTimeout 批量更新状态，避免多次触发渲染
      setTimeout(() => {
        if (paperData.metadata) {
          // 如果传入的 metadata 包含 _userPaperInfo，保留它
          const updatedMetadata = (metadata as any)?._userPaperInfo
            ? { ...paperData.metadata, _userPaperInfo: (metadata as any)._userPaperInfo }
            : paperData.metadata;
          layoutState.setMetadata(updatedMetadata);
        }
        if (paperData.abstract) layoutState.setAbstract(paperData.abstract);
        if (paperData.keywords) layoutState.setKeywords(paperData.keywords);
        if (paperData.sections) layoutState.setSections(paperData.sections);
        if (paperData.references) {
          layoutState.setReferences(Array.isArray(paperData.references) ? paperData.references : []);
        }
      }, 0);
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    queryClient,
    paperId,
    paperType,
    // 注意：不包含 setter 函数，它们是稳定的 useCallback
  ]);

 
  const initKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const initKey = `${paperId}::${paperType}`;
    if (initKeyRef.current === initKey) return;
    initKeyRef.current = initKey;

    // 优先使用 paperContent，如果不存在则使用单独的 props
    if (paperContent) {
      layoutState.setPaperContent(paperContent);
      // 优先使用传入的 metadata prop（可能包含 _userPaperInfo）
      layoutState.setMetadata(metadata || paperContent.metadata);
      if (paperContent.abstract) layoutState.setAbstract(paperContent.abstract);
      else if (abstract) layoutState.setAbstract(abstract);
      layoutState.setKeywords(paperContent.keywords || keywords);
      layoutState.setSections(paperContent.sections || sections);
      layoutState.setReferences(Array.isArray(paperContent.references) ? paperContent.references : references);
      
      // 处理附件数据
      if (paperContent.attachments) {
        const attachmentArray: PaperAttachment[] = [];
        if (paperContent.attachments.pdf) attachmentArray.push(paperContent.attachments.pdf);
        if (paperContent.attachments.markdown) attachmentArray.push(paperContent.attachments.markdown);
        if (paperContent.attachments.content_list) attachmentArray.push(paperContent.attachments.content_list);
        if (paperContent.attachments.model) attachmentArray.push(paperContent.attachments.model);
        if (paperContent.attachments.layout) attachmentArray.push(paperContent.attachments.layout);
        layoutState.setAttachments(attachmentArray);
      }
    } else {
      // 如果没有 paperContent，使用单独的 props
      if (metadata) layoutState.setMetadata(metadata);
      if (abstract) layoutState.setAbstract(abstract);
      if (keywords) layoutState.setKeywords(keywords);
      if (sections) layoutState.setSections(sections);
      if (references) layoutState.setReferences(Array.isArray(references) ? references : []);
      if (attachments) {
        const attachmentArray: PaperAttachment[] = [];
        if (attachments.pdf) attachmentArray.push(attachments.pdf);
        if (attachments.markdown) attachmentArray.push(attachments.markdown);
        if (attachments.content_list) attachmentArray.push(attachments.content_list);
        if (attachments.model) attachmentArray.push(attachments.model);
        if (attachments.layout) attachmentArray.push(attachments.layout);
        layoutState.setAttachments(attachmentArray);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    paperId,
    paperType,
    // 注意：不包含 paperContent, metadata, abstract 等，避免引用变化导致重复初始化
  ]);

  // 乐观更新本地状态，同时向后端发送请求
  const handleOptimisticUpdateMetadata = (data: any) => {
    if (data.metadata) {
      layoutState.setMetadata(data.metadata);
    }
  };

  const handleOptimisticUpdateAbstractKeywords = (data: any) => {
    if (data.abstract) layoutState.setAbstract(data.abstract);
    if (data.keywords) layoutState.setKeywords(data.keywords);
  };

  // 章节、引用、附件的更新直接通过回调传递给父组件，由父组件处理
  const handleSectionUpdate = async (updatedSections: Section[]) => {
    layoutState.setSections(updatedSections);
    await onSectionUpdate?.(updatedSections);
  };

  const handleReferenceUpdate = async (updatedReferences: PaperReference[]) => {
    layoutState.setReferences(updatedReferences);
    await onReferenceUpdate?.(updatedReferences);
  };

  const handleAttachmentUpdate = async (updatedAttachments: PaperAttachment[]) => {
    layoutState.setAttachments(updatedAttachments);
    await onAttachmentUpdate?.(updatedAttachments);
  };

  // 章节操作处理函数
  const handleSectionEdit = (sectionId: string, updates: Partial<Section>) => {
    const updatedSections = layoutState.sections.map(section =>
      section.id === sectionId ? { ...section, ...updates } : section
    );

    layoutState.setSections(updatedSections);

    sectionEditor.handleSectionUpdate(sectionId, updates, (data) => {
      if (data && typeof data === 'object') {
        const finalSections = layoutState.sections.map(section =>
          section.id === sectionId ? { ...section, ...data } : section
        );
        layoutState.setSections(finalSections);
      }
    });
  };

  const handleSectionDelete = (sectionId: string) => {
    const updatedSections = layoutState.sections.filter(section => section.id !== sectionId);
    layoutState.setSections(updatedSections);
    sectionEditor.handleSectionDelete(sectionId);
  };

  const handleSectionMoveUp = (sectionIndex: number, allSections: Section[]) => {
    if (sectionIndex > 0) {
      const updatedSections = [...layoutState.sections];
      [updatedSections[sectionIndex], updatedSections[sectionIndex - 1]] =
        [updatedSections[sectionIndex - 1], updatedSections[sectionIndex]];
      layoutState.setSections(updatedSections);

      sectionEditor.handleSectionMoveUp(sectionIndex, allSections, () => {})
        .catch(() => {
          const revertedSections = [...layoutState.sections];
          [revertedSections[sectionIndex - 1], revertedSections[sectionIndex]] =
            [revertedSections[sectionIndex], revertedSections[sectionIndex - 1]];
          layoutState.setSections(revertedSections);
        });
    }
  };

  const handleSectionMoveDown = (sectionIndex: number, allSections: Section[]) => {
    if (sectionIndex < layoutState.sections.length - 1) {
      const updatedSections = [...layoutState.sections];
      [updatedSections[sectionIndex], updatedSections[sectionIndex + 1]] =
        [updatedSections[sectionIndex + 1], updatedSections[sectionIndex]];
      layoutState.setSections(updatedSections);

      sectionEditor.handleSectionMoveDown(sectionIndex, allSections, () => {})
        .catch(() => {
          const revertedSections = [...layoutState.sections];
          [revertedSections[sectionIndex + 1], revertedSections[sectionIndex]] =
            [revertedSections[sectionIndex], revertedSections[sectionIndex + 1]];
          layoutState.setSections(revertedSections);
        });
    }
  };

  const handleSectionAddAbove = (position: number, newSection: Section) => {
    const updatedSections = [...layoutState.sections];
    updatedSections.splice(position, 0, newSection);

    updatedSections.forEach((section, index) => {
      section.number = `${index + 1}`;
    });

    layoutState.setSections(updatedSections);

    sectionEditor.handleSectionCreate(newSection, position)
      .then(() => {
        onSectionUpdate?.(updatedSections);
      })
      .catch(() => {
        const revertedSections = [...layoutState.sections];
        revertedSections.splice(position, 1);
        layoutState.setSections(revertedSections);
      });
  };

  const handleSectionAddBelow = (position: number, newSection: Section) => {
    const updatedSections = [...layoutState.sections];
    updatedSections.splice(position + 1, 0, newSection);

    updatedSections.forEach((section, index) => {
      section.number = `${index + 1}`;
    });

    layoutState.setSections(updatedSections);

    sectionEditor.handleSectionCreate(newSection, position + 1)
      .then(() => {
        onSectionUpdate?.(updatedSections);
      })
      .catch(() => {
        const revertedSections = [...layoutState.sections];
        revertedSections.splice(position + 1, 1);
        layoutState.setSections(revertedSections);
      });
  };

  const handleBlockEdit = (sectionId: string, blockId: string) => {};

  const handleBlockMove = async ({ sectionId, blockId, direction }: { sectionId: string; blockId: string; direction: 'up' | 'down' }) => {
    const section = layoutState.sections.find(s => s.id === sectionId);
    if (!section) return;

    const blockIndex = section.blocks.findIndex(b => b.id === blockId);
    if (blockIndex === -1) return;

    if (direction === 'up' && blockIndex === 0) {
      toast.warning('已是第一个内容块，无法向上移动');
      return;
    }
    if (direction === 'down' && blockIndex === section.blocks.length - 1) {
      toast.warning('已是最后一个内容块，无法向下移动');
      return;
    }

    const updatedSections = layoutState.sections.map(s => {
      if (s.id === sectionId) {
        const newBlocks = [...s.blocks];
        if (direction === 'up') {
          [newBlocks[blockIndex], newBlocks[blockIndex - 1]] =
            [newBlocks[blockIndex - 1], newBlocks[blockIndex]];
        } else {
          [newBlocks[blockIndex], newBlocks[blockIndex + 1]] =
            [newBlocks[blockIndex + 1], newBlocks[blockIndex]];
        }
        return { ...s, blocks: newBlocks };
      }
      return s;
    });

    layoutState.setSections(updatedSections);

    try {
      const api = createPaperDetailApi(paperType)(accessContext);

      if (direction === 'up') {
        await api.moveBlockUp(paperId, sectionId, blockId);
        toast.success('内容块已向上移动');
      } else {
        await api.moveBlockDown(paperId, sectionId, blockId);
        toast.success('内容块已向下移动');
      }

      queryClient.invalidateQueries({ queryKey: ['paper-detail', 'detail', paperId, paperType] });
    } catch (error) {
      layoutState.setSections(layoutState.sections);
      toast.error('移动内容块失败，请重试');
    }
  };

  const handleBlockCopy = (sectionId: string, blockId: string) => {};

  const handleBlockDelete = async (sectionId: string, blockId: string) => {
    try {
      const section = layoutState.sections.find(s => s.id === sectionId);
      if (!section) return;

      const block = section.blocks.find(b => b.id === blockId);
      if (!block) return;

      const confirmDelete = window.confirm('确定要删除这个内容块吗？此操作不可撤销。');
      if (!confirmDelete) return;

      const updatedSections = layoutState.sections.map(s => {
        if (s.id === sectionId) {
          return { ...s, blocks: s.blocks.filter(b => b.id !== blockId) };
        }
        return s;
      });

      layoutState.setSections(updatedSections);

      const api = createPaperDetailApi(paperType)(accessContext);
      await api.deleteBlock(paperId, sectionId, blockId);

      toast.success('内容块已删除');
      queryClient.invalidateQueries({ queryKey: ['paper-detail', 'detail', paperId, paperType] });
    } catch (error) {
      layoutState.setSections(layoutState.sections);
      toast.error('删除内容块失败，请重试');
    }
  };

  const handleBlockAddBelow = async ({ sectionId, blockId, blockType }: { sectionId: string; blockId: string; blockType: BlockTypeOption }) => {
    try {
      const section = layoutState.sections.find(s => s.id === sectionId);
      if (!section) return;

      let insertPosition: number;

      if (!blockId) {
        insertPosition = section.blocks.length;
      } else {
        const targetBlockIndex = section.blocks.findIndex(b => b.id === blockId);
        if (targetBlockIndex === -1) return;
        insertPosition = targetBlockIndex + 1;
      }

      const defaultBlockData = generateDefaultBlockData(blockType as any);
      (defaultBlockData as any).position = insertPosition;

      const accessContext = PaperDetailAccessContextFactory.create(user, paperType, undefined);
      const { createPaperDetailApi } = await import('@/features/papers/paper-detail/infrastructure/paperDetailApi');
      const api = createPaperDetailApi(paperType)(accessContext);

      await api.createBlock(paperId, sectionId, defaultBlockData);

      queryClient.invalidateQueries({
        queryKey: ['paper-detail', 'detail', paperId, paperType]
      });
    } catch (error) {
      toast.error(`块添加失败: ${(error as Error).message || '未知错误'}`);
    }
  };

  // 搜索相关状态
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string, text: string, element: Element, position: number }>>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(-1);
  const contentRef = useRef<HTMLDivElement>(null);

  // 目录活动章节状态
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  // 搜索功能 - 基于字符匹配的全局搜索
  const handleSearch = (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      setCurrentSearchIndex(-1);
      return;
    }

    const results: Array<{ id: string, text: string, element: Element, position: number }> = [];
    let globalResultIndex = 0;

    const searchInElement = (element: Element, query: string) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);

      let node;
      while ((node = walker.nextNode() as Text)) {
        const text = node.textContent || '';
        const lowerText = text.toLowerCase();
        const lowerQuery = query.toLowerCase();
        let pos = 0;

        while ((pos = lowerText.indexOf(lowerQuery, pos)) !== -1) {
          const el = node.parentElement;
          if (el) {
            results.push({
              id: `search-${globalResultIndex++}`,
              text: text.substring(Math.max(0, pos - 15), Math.min(text.length, pos + query.length + 15)),
              element: el,
              position: pos
            });
          }
          pos += 1;
        }
      }
    };

    const abstractElement = document.getElementById('abstract');
    if (abstractElement) searchInElement(abstractElement, query);

    const keywordsElement = document.getElementById('keywords');
    if (keywordsElement) searchInElement(keywordsElement, query);

    if (contentRef.current) {
      const sectionNodes = contentRef.current.querySelectorAll('.section-group');
      sectionNodes.forEach(section => searchInElement(section, query));
    }

    setSearchResults(results);
    setCurrentSearchIndex(results.length > 0 ? 0 : -1);
  };

  const handleSearchNavigate = (_direction: 'next' | 'prev') => {
    return;
  };

  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isAttachmentsDrawerOpen, setIsAttachmentsDrawerOpen] = useState(false);

  const [isNotesPanelOpen, setIsNotesPanelOpen] = useState(false);
  const [selectedBlockIdForNote, setSelectedBlockIdForNote] = useState<string | null>(null);

  const { data: blockNotesData } = useBlockNotes(paperType === 'user' ? paperId : '');
  const blockNotes = blockNotesData || [];

  const blockNotesMap = React.useMemo(() => {
    const map = new Map<string, boolean>();
    blockNotes.forEach(note => {
      if (note.block_id) map.set(note.block_id, true);
    });
    return map;
  }, [blockNotes]);

  const handleAttachmentDownload = (attachment: any) => {
    const link = document.createElement('a');
    link.href = attachment.url || '#';
    link.download = attachment.key || `attachment`;
    link.click();
  };

  const handleToggleNotes = () => {
    setIsNotesPanelOpen(!isNotesPanelOpen);
    if (!isNotesPanelOpen) {
      setSelectedBlockIdForNote(null);
    }
  };

  const handleBlockClick = (blockId: string) => {
    if (selectedBlockIdForNote === blockId && isNotesPanelOpen) {
      setSelectedBlockIdForNote(null);
      setIsNotesPanelOpen(false);
    } else {
      setSelectedBlockIdForNote(blockId);
      setIsNotesPanelOpen(true);
    }
  };

  const handleElementClick = useCallback((elementId: string) => {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });

      element.classList.add('ring-2', 'ring-primary', 'shadow-[0_0_0_2px_rgba(99,102,241,0.5),0_0_20px_rgba(99,102,241,0.3)]');

      setTimeout(() => {
        element.classList.remove('ring-2', 'ring-primary', 'shadow-[0_0_0_2px_rgba(99,102,241,0.5),0_0_20px_rgba(99,102,241,0.3)]');
      }, 1000);

      // ✅ 防止重复 setState（避免某些情况下放大更新链）
      // 使用 setTimeout 确保状态更新在滚动完成后执行，避免冲突
      setTimeout(() => {
        setActiveSectionId(prev => (prev === elementId ? prev : elementId));
      }, 100);
    }
  }, []);

  // 监听滚动事件，更新活动章节
  useEffect(() => {
    let ticking = false;
    
    const handleScroll = () => {
      if (!contentRef.current || layoutState.sections.length === 0 || ticking) return;

      ticking = true;
      requestAnimationFrame(() => {
        const sectionElements = layoutState.sections
          .map(section => ({ id: section.id, element: document.getElementById(section.id) }))
          .filter(item => item.element !== null);

        if (sectionElements.length === 0) {
          ticking = false;
          return;
        }

        const viewportHeight = window.innerHeight;
        let currentSection = sectionElements[0];

        sectionElements.forEach(section => {
          if (section.element) {
            const rect = section.element.getBoundingClientRect();
            if (rect.top <= viewportHeight / 2 && rect.bottom > 0) {
              currentSection = section;
            }
          }
        });

        // ✅ 关键修复：只有在 id 变化时才 setState
        setActiveSectionId(prev => (prev === currentSection.id ? prev : currentSection.id));
        ticking = false;
      });
    };

    const contentElement = contentRef.current;
    if (contentElement) {
      contentElement.addEventListener('scroll', handleScroll, { passive: true });
      // 初始调用一次，但使用 requestAnimationFrame 避免阻塞
      requestAnimationFrame(handleScroll);
    }

    return () => {
      if (contentElement) {
        contentElement.removeEventListener('scroll', handleScroll);
      }
    };
  }, [layoutState.sections]);

  const handleToggleToc = () => setIsTocOpen(!isTocOpen);
  const handleToggleAttachments = () => setIsAttachmentsDrawerOpen(!isAttachmentsDrawerOpen);

  return (
    <div className="flex flex-col h-full w-full paper-layout">
      <PaperHeader
        lang={layoutState.currentLang === 'bilingual' ? 'both' : layoutState.currentLang as 'en' | 'zh'}
        onLangChange={(lang) => layoutState.setLanguage(lang === 'both' ? 'bilingual' : lang)}
        searchQuery={searchQuery}
        onSearchChange={handleSearch}
        searchResultsCount={searchResults.length}
        currentSearchIndex={currentSearchIndex}
        onSearchNavigate={handleSearchNavigate}
        paperId={paperId}
        isAdmin={isAdmin}
        isPersonalOwner={isPersonalOwner}
        isUserPaper={paperType === 'user'}
        visibility={visibility as 'draft' | 'published' | 'hidden'}
        onVisibilityChange={onVisibilityChange}
        onOpenNotes={handleToggleNotes}
        onToggleToc={handleToggleToc}
        onToggleAttachments={handleToggleAttachments}
        isTocOpen={isTocOpen}
        isAttachmentsOpen={isAttachmentsDrawerOpen}
        onDelete={onDelete}
      />

      <div className="flex flex-1 overflow-hidden relative">
        <div
          className={`absolute left-6 top-1/2 -translate-y-1/2 z-40 transition-all duration-300 ease-out ${
            isTocOpen
              ? 'opacity-100 scale-100 pointer-events-auto'
              : 'opacity-0 scale-95 pointer-events-none'
          }`}
        >
          <div className="bg-background border border-border rounded-lg shadow-xl max-h-[75vh] min-h-[300px] w-72 flex flex-col">
            <div className="flex items-center justify-between p-3 border-b border-border">
              <h3 className="font-semibold text-sm">目录</h3>
              <button
                onClick={handleToggleToc}
                className="p-1 hover:bg-accent rounded transition-colors"
                title="关闭目录"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <PaperToc
                sections={layoutState.sections}
                activeElementId={activeSectionId || undefined}
                onElementClick={handleElementClick}
              />
            </div>
          </div>
        </div>

        {!isTocOpen && (
          <button
            onClick={handleToggleToc}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-lg bg-background border border-border hover:bg-accent transition-all duration-200 hover:scale-110"
            title="打开目录"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        <div ref={contentRef} className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="flex min-h-full">
            <div
              className={`shrink-0 transition-all duration-300 ease-in-out ${
                isNotesPanelOpen && paperType === 'user'
                  ? 'w-[calc(100%-420px)]'
                  : 'w-full'
              }`}
            >
              <div className="max-w-4xl mx-auto">
                <div id="metadata" className="p-4">
                  {layoutState.metadata && (
                    <PaperMetadataComponent
                      metadata={layoutState.metadata}
                      abstract={layoutState.abstract || undefined}
                      keywords={layoutState.keywords}
                      lang={layoutState.currentLang}
                      visibility={visibility}
                      isAdmin={isAdmin}
                      isPersonalOwner={isPersonalOwner}
                      parseStatus={parseStatus}
                      searchQuery={searchQuery}
                      isMetadataEditorOpen={metadataEditor.isMetadataEditorOpen}
                      setIsMetadataEditorOpen={(open) => {
                        metadataEditor.setIsMetadataEditorOpen(open);
                        if (open) metadataEditor.setMetadataEditorInitial(metadata);
                      }}
                      isAbstractKeywordsEditorOpen={metadataEditor.isAbstractKeywordsEditorOpen}
                      setIsAbstractKeywordsEditorOpen={(open) => {
                        metadataEditor.setIsAbstractKeywordsEditorOpen(open);
                        if (open) metadataEditor.setAbstractKeywordsEditorInitial({ abstract, keywords });
                      }}
                      isOtherInfoEditorOpen={metadataEditor.isOtherInfoEditorOpen}
                      setIsOtherInfoEditorOpen={(open) => {
                        metadataEditor.setIsOtherInfoEditorOpen(open);
                        if (open) metadataEditor.setOtherInfoEditorInitial(metadata);
                      }}
                      metadataEditorInitial={metadataEditor.metadataEditorInitial}
                      setMetadataEditorInitial={(data: any) => metadataEditor.setMetadataEditorInitial(data)}
                      abstractKeywordsEditorInitial={metadataEditor.abstractKeywordsEditorInitial}
                      setAbstractKeywordsEditorInitial={(data: any) => metadataEditor.setAbstractKeywordsEditorInitial(data)}
                      otherInfoEditorInitial={metadataEditor.otherInfoEditorInitial}
                      setOtherInfoEditorInitial={(data: any) => metadataEditor.setOtherInfoEditorInitial(data)}
                      onMetadataUpdate={onMetadataUpdate}
                      onAbstractKeywordsUpdate={onAbstractKeywordsUpdate}
                    />
                  )}
                </div>

                <div className="p-4">
                  <PaperContentComponent
                    sections={layoutState.sections}
                    lang={layoutState.currentLang as 'en' | 'zh' | 'bilingual'}
                    searchQuery={searchQuery}
                    searchResults={searchResults}
                    currentSearchIndex={currentSearchIndex}
                    isEditable={(paperType === 'user' && (isPersonalOwner || isAdmin)) || (paperType === 'public' && isAdmin)}
                    paperId={paperId}
                    paperType={paperType}
                    onSectionEdit={handleSectionEdit}
                    onSectionDelete={handleSectionDelete}
                    onSectionMoveUp={handleSectionMoveUp}
                    onSectionMoveDown={handleSectionMoveDown}
                    onSectionAddAbove={handleSectionAddAbove}
                    onSectionAddBelow={handleSectionAddBelow}
                    onBlockEdit={handleBlockEdit}
                    onBlockMove={handleBlockMove}
                    onBlockCopy={handleBlockCopy}
                    onBlockDelete={handleBlockDelete}
                    onBlockAddBelow={handleBlockAddBelow}
                    onBlockClick={handleBlockClick}
                    selectedBlockId={selectedBlockIdForNote}
                    blockNotesMap={blockNotesMap}
                  />
                </div>

                <ReferencesList
                  references={layoutState.references}
                  isEditable={isPersonalOwner || isAdmin}
                  onUpdate={handleReferenceUpdate}
                />
              </div>
            </div>

            {paperType === 'user' && (
              <div
                className={`shrink-0 transition-all duration-300 ease-in-out relative ${
                  isNotesPanelOpen ? 'w-[420px] opacity-100' : 'w-0 opacity-0 overflow-hidden'
                }`}
              >
                {isNotesPanelOpen && (
                  <div className="sticky top-4 pr-2">
                    <div className="h-[calc(100vh-10rem)] bg-background border border-border rounded-lg shadow-xl overflow-hidden flex flex-col">
                      <NotesPanel
                        paperId={paperId}
                        isOpen={isNotesPanelOpen}
                        selectedBlockId={selectedBlockIdForNote}
                        onClose={() => setIsNotesPanelOpen(false)}
                        attachments={attachments}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <PaperAttachmentsDrawer
        isOpen={isAttachmentsDrawerOpen}
        attachments={attachments}
        onClose={() => setIsAttachmentsDrawerOpen(false)}
        onDownload={handleAttachmentDownload}
        paperId={paperId}
        paperType={paperType}
        onSectionsUpdate={handleSectionUpdate}
        currentSections={layoutState.sections}
      />

      <PaperDialogs
        canEditContent={isPersonalOwner || isAdmin}
        editingReferenceId={null}
        referenceDraft={null}
        referenceEditorMode="create"
        handleReferenceDraftChange={() => { }}
        handleReferenceEditorSubmit={() => { }}
        handleReferenceEditorCancel={() => { }}
        isMetadataEditorOpen={metadataEditor.isMetadataEditorOpen}
        setIsMetadataEditorOpen={(open) => {
          metadataEditor.setIsMetadataEditorOpen(open);
          if (open) metadataEditor.setMetadataEditorInitial(metadata);
        }}
        metadataEditorInitial={metadataEditor.metadataEditorInitial}
        setMetadataEditorInitial={metadataEditor.setMetadataEditorInitial}
        handleMetadataOverlaySubmit={useCallback(async (metadata, abstract, keywords) => {
          if (metadata) {
            layoutState.setMetadata({ ...layoutState.metadata, ...metadata } as PaperMetadata);
            try {
              await metadataEditor.handleMetadataUpdate(metadata, handleOptimisticUpdateMetadata);
            } catch {}
          }
          if (abstract && keywords) {
            layoutState.setAbstract(abstract);
            layoutState.setKeywords(keywords);
            try {
              await metadataEditor.handleAbstractKeywordsUpdate(abstract, keywords, handleOptimisticUpdateAbstractKeywords);
            } catch {}
          }
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])}
        handleMetadataOverlayCancel={() => {
          metadataEditor.setIsMetadataEditorOpen(false);
        }}
        isAbstractKeywordsEditorOpen={metadataEditor.isAbstractKeywordsEditorOpen}
        setIsAbstractKeywordsEditorOpen={metadataEditor.setIsAbstractKeywordsEditorOpen}
        abstractKeywordsEditorInitial={metadataEditor.abstractKeywordsEditorInitial}
        setAbstractKeywordsEditorInitial={metadataEditor.setAbstractKeywordsEditorInitial}
        handleAbstractKeywordsOverlaySubmit={useCallback(async (setIsOpen, setInitial, setError, setSubmitting, abstract, keywords) => {
          if (abstract && keywords) {
            layoutState.setAbstract(abstract);
            layoutState.setKeywords(keywords);
            try {
              await metadataEditor.handleAbstractKeywordsUpdate(abstract, keywords, handleOptimisticUpdateAbstractKeywords);
            } catch {}
          }
          setIsOpen(false);
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])}
        handleAbstractKeywordsOverlayCancel={() => {
          metadataEditor.setIsAbstractKeywordsEditorOpen(false);
        }}
        isOtherInfoEditorOpen={metadataEditor.isOtherInfoEditorOpen}
        setIsOtherInfoEditorOpen={metadataEditor.setIsOtherInfoEditorOpen}
        otherInfoEditorInitial={metadataEditor.otherInfoEditorInitial}
        setOtherInfoEditorInitial={metadataEditor.setOtherInfoEditorInitial}
        handleOtherInfoOverlaySubmit={useCallback(async (otherInfo) => {
          layoutState.setMetadata({ ...layoutState.metadata, ...otherInfo } as PaperMetadata);
          try {
            await metadataEditor.handleOtherInfoUpdate(otherInfo, handleOptimisticUpdateMetadata);
          } catch {}
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])}
        handleOtherInfoOverlayCancel={() => {
          metadataEditor.setIsOtherInfoEditorOpen(false);
        }}
        isParseReferencesOpen={false}
        paperId={paperId}
        resolvedUserPaperId={userPaperId || null}
        isPersonalOwner={isPersonalOwner}
        handleReferencesAdded={() => { }}
        closeParseDialog={() => { }}
        metadataEditorError={null}
        setMetadataEditorError={function (_error: string | null): void { throw new Error('Function not implemented.'); }}
        isMetadataSubmitting={false}
        setIsMetadataSubmitting={function (_submitting: boolean): void { throw new Error('Function not implemented.'); }}
        abstractKeywordsEditorError={null}
        setAbstractKeywordsEditorError={function (_error: string | null): void { throw new Error('Function not implemented.'); }}
        isAbstractKeywordsSubmitting={false}
        setIsAbstractKeywordsSubmitting={function (_submitting: boolean): void { throw new Error('Function not implemented.'); }}
        otherInfoEditorError={null}
        setOtherInfoEditorError={function (_error: string | null): void { throw new Error('Function not implemented.'); }}
        isOtherInfoSubmitting={false}
        setIsOtherInfoSubmitting={function (_submitting: boolean): void { throw new Error('Function not implemented.'); }}
      />

      {/* AI对话浮动按钮 */}
      <PaperAIChatModal paperId={paperId} paperType={paperType} />
    </div>
  );
}

export type { PaperLayoutProps };
