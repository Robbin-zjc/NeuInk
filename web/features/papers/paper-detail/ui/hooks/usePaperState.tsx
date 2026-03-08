import { useReducer, useRef, useCallback, useEffect } from 'react';
import type {
  PaperMetadata,
  PaperContent,
  Section
} from '@/features/papers/shared/domain';
import type { StructuredReference, AttachmentInfo } from '@/features/papers/shared/domain';

// 定义本地类型
type PaperSection = Section;
type PaperReference = StructuredReference;
type PaperAttachment = AttachmentInfo;
type PaperAbstract = Record<string, string>;
type PaperType = 'public' | 'user';

interface DialogState {
  metadata: boolean;
  abstract: boolean;
  sections: boolean;
  references: boolean;
  attachments: boolean;
  pdf: boolean;
  deleteConfirm: boolean;
}

interface LoadingState {
  content: boolean;
  metadata: boolean;
  abstract: boolean;
  sections: boolean;
  references: boolean;
  attachments: boolean;
}

interface ErrorState {
  content: string | null;
  metadata: string | null;
  abstract: string | null;
  sections: string | null;
  references: string | null;
  attachments: string | null;
}

/**
 * 论文详情状态管理
 */
interface PaperDetailState {
  // 基础数据
  paperId: string;
  paperType: 'public' | 'user';
  paperContent: PaperContent | null;
  metadata: PaperMetadata | null;
  abstract: PaperAbstract | null;
  keywords: string[];
  sections: PaperSection[];
  references: PaperReference[];
  attachments: PaperAttachment[];
  userPaperId?: string;
  initialLang: string;
  
  // UI状态
  currentLang: 'en' | 'zh' | 'bilingual';
  activeSection: string | null;
  
  // 对话框状态
  dialogs: DialogState;
  
  // 加载和错误状态
  loading: LoadingState;
  error: ErrorState;
  
  // Refs
  contentRef: React.RefObject<HTMLElement>;
}

/**
 * 状态动作类型
 */
type PaperDetailAction = 
  | { type: 'SET_PAPER_CONTENT'; payload: PaperContent }
  | { type: 'SET_METADATA'; payload: PaperMetadata }
  | { type: 'SET_ABSTRACT'; payload: PaperAbstract }
  | { type: 'SET_KEYWORDS'; payload: string[] }
  | { type: 'SET_SECTIONS'; payload: PaperSection[] }
  | { type: 'SET_REFERENCES'; payload: PaperReference[] }
  | { type: 'SET_ATTACHMENTS'; payload: PaperAttachment[] }
  | { type: 'SET_LANGUAGE'; payload: 'en' | 'zh' | 'bilingual' }
  | { type: 'SET_ACTIVE_SECTION'; payload: string | null }
  | { type: 'OPEN_DIALOG'; payload: keyof DialogState }
  | { type: 'CLOSE_DIALOG'; payload: keyof DialogState }
  | { type: 'SET_LOADING'; payload: Partial<LoadingState> }
  | { type: 'SET_ERROR'; payload: Partial<ErrorState> }
  | { type: 'CLEAR_ERROR'; payload: keyof ErrorState }
  | { type: 'RESET_STATE' };

/**
 * 初始状态
 */
const initialState: Omit<PaperDetailState, 'paperId' | 'paperType' | 'initialLang' | 'contentRef'> & {
  paperId?: string;
  paperType?: 'public' | 'user';
  initialLang?: string;
  contentRef?: React.RefObject<HTMLElement>;
} = {
  paperContent: null,
  metadata: null,
  abstract: null,
  keywords: [],
  sections: [],
  references: [],
  attachments: [],
  userPaperId: undefined,
  currentLang: 'en' as 'en' | 'zh' | 'bilingual',
  activeSection: null,
  dialogs: {
    metadata: false,
    abstract: false,
    sections: false,
    references: false,
    attachments: false,
    pdf: false,
    deleteConfirm: false
  },
  loading: {
    content: false,
    metadata: false,
    abstract: false,
    sections: false,
    references: false,
    attachments: false
  },
  error: {
    content: null,
    metadata: null,
    abstract: null,
    sections: null,
    references: null,
    attachments: null
  }
};

/**
 * 状态reducer
 */
function paperDetailReducer(
  state: PaperDetailState, 
  action: PaperDetailAction
): PaperDetailState {
  switch (action.type) {
    case 'SET_PAPER_CONTENT':
      // 将 PaperAttachments 转换为 AttachmentInfo[]
      const attachments = action.payload.attachments || {};
      const attachmentArray: AttachmentInfo[] = [];
      if (attachments.pdf) attachmentArray.push(attachments.pdf);
      if (attachments.markdown) attachmentArray.push(attachments.markdown);
      if (attachments.content_list) attachmentArray.push(attachments.content_list);
      if (attachments.model) attachmentArray.push(attachments.model);
      if (attachments.layout) attachmentArray.push(attachments.layout);

      return {
        ...state,
        paperContent: action.payload,
        sections: action.payload.sections || [],
        references: Array.isArray(action.payload.references) ? action.payload.references : [],
        attachments: attachmentArray
      };
    
    case 'SET_METADATA':
      return { ...state, metadata: action.payload };
    
    case 'SET_ABSTRACT':
      return { ...state, abstract: action.payload };
    
    case 'SET_KEYWORDS':
      return { ...state, keywords: action.payload };
    
    case 'SET_SECTIONS':
      return { ...state, sections: action.payload };
    
    case 'SET_REFERENCES':
      return { ...state, references: action.payload };
    
    case 'SET_ATTACHMENTS':
      return { ...state, attachments: action.payload };
    
    case 'SET_LANGUAGE':
      return { ...state, currentLang: action.payload };
    
    case 'SET_ACTIVE_SECTION':
      return { ...state, activeSection: action.payload };
    
    case 'OPEN_DIALOG':
      return {
        ...state,
        dialogs: { ...state.dialogs, [action.payload]: true }
      };
    
    case 'CLOSE_DIALOG':
      return {
        ...state,
        dialogs: { ...state.dialogs, [action.payload]: false }
      };
    
    case 'SET_LOADING':
      return {
        ...state,
        loading: { ...state.loading, ...action.payload }
      };
    
    case 'SET_ERROR':
      return {
        ...state,
        error: { ...state.error, ...action.payload }
      };
    
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: { ...state.error, [action.payload]: null }
      };
    
    case 'RESET_STATE':
      return {
        ...state,
        ...initialState,
        paperId: state.paperId,
        paperType: state.paperType,
        initialLang: state.initialLang,
        contentRef: state.contentRef,
        currentLang: state.initialLang
      };
    
    default:
      return state;
  }
}

/**
 * 论文详情状态管理Hook
 */
export const usePaperDetailState = ({
  paperId,
  paperType,
  initialLang = 'en'
}: {
  paperId: string;
  paperType: 'public' | 'user';
  initialLang?: string;
}) => {
  const contentRef = useRef<HTMLElement>(null);
  
  const [state, dispatch] = useReducer(paperDetailReducer, {
    ...initialState,
    paperId,
    paperType,
    initialLang,
    contentRef,
    currentLang: initialLang
  } as PaperDetailState);

  // Actions
  const actions = {
    setPaperContent: useCallback((content: PaperContent) => {
      dispatch({ type: 'SET_PAPER_CONTENT', payload: content });
    }, []),
    
    setMetadata: useCallback((metadata: PaperMetadata) => {
      dispatch({ type: 'SET_METADATA', payload: metadata });
    }, []),
    
    setAbstract: useCallback((abstract: PaperAbstract) => {
      dispatch({ type: 'SET_ABSTRACT', payload: abstract });
    }, []),
    
    setKeywords: useCallback((keywords: string[]) => {
      dispatch({ type: 'SET_KEYWORDS', payload: keywords });
    }, []),
    
    setSections: useCallback((sections: PaperSection[]) => {
      dispatch({ type: 'SET_SECTIONS', payload: sections });
    }, []),
    
    setReferences: useCallback((references: PaperReference[]) => {
      dispatch({ type: 'SET_REFERENCES', payload: references });
    }, []),
    
    setAttachments: useCallback((attachments: PaperAttachment[]) => {
      dispatch({ type: 'SET_ATTACHMENTS', payload: attachments });
    }, []),
    
    setLanguage: useCallback((lang: 'en' | 'zh' | 'bilingual') => {
      dispatch({ type: 'SET_LANGUAGE', payload: lang });
    }, []),
    
    setActiveSection: useCallback((sectionId: string | null) => {
      dispatch({ type: 'SET_ACTIVE_SECTION', payload: sectionId });
    }, []),
    
    openDialog: useCallback((dialog: keyof DialogState) => {
      dispatch({ type: 'OPEN_DIALOG', payload: dialog });
    }, []),
    
    closeDialog: useCallback((dialog: keyof DialogState) => {
      dispatch({ type: 'CLOSE_DIALOG', payload: dialog });
    }, []),
    
    setLoading: useCallback((loading: Partial<LoadingState>) => {
      dispatch({ type: 'SET_LOADING', payload: loading });
    }, []),
    
    setError: useCallback((error: Partial<ErrorState>) => {
      dispatch({ type: 'SET_ERROR', payload: error });
    }, []),
    
    clearError: useCallback((field: keyof ErrorState) => {
      dispatch({ type: 'CLEAR_ERROR', payload: field });
    }, []),
    
    resetState: useCallback(() => {
      dispatch({ type: 'RESET_STATE' });
    }, [])
  };

  // 计算属性
  const derived = {
    hasContent: !!state.paperContent,
    hasMetadata: !!state.metadata,
    hasAbstract: !!state.abstract,
    hasSections: state.sections.length > 0,
    hasReferences: state.references.length > 0,
    hasAttachments: state.attachments.length > 0,
    isLoading: Object.values(state.loading).some(loading => loading),
    hasError: Object.values(state.error).some(error => error !== null),
    canEdit: paperType === 'user' // 简化的权限检查
  };

  return {
    // State
    ...state,
    
    // Actions
    ...actions,
    
    // Derived
    ...derived
  };
};

export { usePaperDetailState as usePaperState };
export default usePaperDetailState;
