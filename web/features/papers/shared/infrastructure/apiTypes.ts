// 统一的API类型定义
// 这个文件包含了所有papers模块相关的API类型，避免重复定义

// 重新导出web/api中的基础类型
export type {
  ApiResponse,
  ApiErrorResponse,
  HttpClientConfig
} from '@/api/httpClient';

export type {
  ApiError,
  ErrorCode
} from '@/api/apiError';

// 分页响应类型（与后端API保持一致，使用下划线命名）
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
  has_prev: boolean;
  has_next: boolean;
}

// 搜索结果类型（与后端API保持一致）
export interface SearchResult<T = any> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
  query: string;
  filters?: any;
}

// 上传响应类型
export interface UploadResponse {
  url: string;
  key: string;
  size: number;
  filename: string;
  content_type: string;
  uploaded_at: string;
}

// 下载响应类型
export interface DownloadResponse {
  url: string;
  filename: string;
  size: number;
  content_type: string;
}

// 请求配置类型
export interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  data?: any;
  params?: any;
  headers?: Record<string, string>;
  timeout?: number;
}

// API端点配置
export interface ApiEndpoints {
  // 公共论文端点
  publicPapers: {
    list: string;
    detail: string;
    create: string;
    update: string;
    delete: string;
    content: string;
    search: string;
    export: string;
  };
  
  // 用户论文端点
  userPapers: {
    list: string;
    detail: string;
    create: string;
    update: string;
    delete: string;
    content: string;
    search: string;
    export: string;
  };
  
  // 章节端点
  sections: {
    list: string;
    create: string;
    update: string;
    delete: string;
  };
  
  // 内容块端点
  blocks: {
    create: string;
    update: string;
    delete: string;
    uploadImage: string;
  };
  
  // 元数据端点
  metadata: {
    update: string;
    updateAbstractKeywords: string;
  };
  
  // 参考文献端点
  references: {
    update: string;
  };
  
  // 文件端点
  files: {
    upload: string;
    delete: string;
  };
}

// 默认API端点配置
export const DEFAULT_API_ENDPOINTS: ApiEndpoints = {
  publicPapers: {
    list: '/public-papers',
    detail: '/public-papers',
    create: '/public-papers',
    update: '/public-papers',
    delete: '/public-papers',
    content: '/public-papers/content',
    search: '/public-papers',
    export: '/public-papers/export'
  },
  userPapers: {
    list: '/user-papers',
    detail: '/user-papers',
    create: '/user-papers',
    update: '/user-papers',
    delete: '/user-papers',
    content: '/user-papers/content',
    search: '/user-papers',
    export: '/user-papers/export'
  },
  sections: {
    list: '/sections',
    create: '/sections',
    update: '/sections',
    delete: '/sections'
  },
  blocks: {
    create: '/blocks',
    update: '/blocks',
    delete: '/blocks',
    uploadImage: '/blocks'
  },
  metadata: {
    update: '/metadata',
    updateAbstractKeywords: '/metadata/abstract-keywords'
  },
  references: {
    update: '/references'
  },
  files: {
    upload: '/files',
    delete: '/files'
  }
};

// API请求类型定义
export interface CreatePublicPaperRequest {
  title: string;
  authors?: any[];
  year?: number;
  publication?: string;
  tags?: string[];
  visibility?: string;
  abstract?: Record<string, string>;
  keywords?: string[];
  doi?: string;
  article_type?: string;
  sci_quartile?: string;
  cas_quartile?: string;
  ccf_rank?: string;
  impact_factor?: number;
  language?: string;
  page_count?: number;
  arxiv_id?: string;
  issn_isbn?: string;
  categories?: string[];
  source_url?: string;
  file_key?: string;
}

export interface UpdatePublicPaperRequest {
  title?: string;
  title_zh?: string;
  authors?: any[];
  year?: number;
  publication?: string;
  tags?: string[];
  visibility?: string;
  abstract?: Record<string, string>;
  keywords?: string[];
  doi?: string;
  article_type?: string;
  sci_quartile?: string;
  cas_quartile?: string;
  ccf_rank?: string;
  impact_factor?: number;
  language?: string;
  page_count?: number;
  arxiv_id?: string;
  issn_isbn?: string;
  categories?: string[];
  source_url?: string;
}

export interface CreateUserPaperRequest {
  title: string;
  authors?: any[];
  year?: number;
  publication?: string;
  tags?: string[];
  abstract?: Record<string, string>;
  keywords?: string[];
  doi?: string;
  article_type?: string;
  sci_quartile?: string;
  cas_quartile?: string;
  ccf_rank?: string;
  impact_factor?: number;
  language?: string;
  page_count?: number;
  arxiv_id?: string;
  issn_isbn?: string;
  categories?: string[];
  source_url?: string;
  file_key?: string;
  custom_tags?: string[];
  reading_status?: string;
  priority?: string;
  remarks?: string;
  is_favorite?: boolean;
  rating?: number;
}

export interface CreateUserPaperFromPublicRequest {
  custom_tags?: string[];
  reading_status?: string;
  priority?: string;
  remarks?: string;
  is_favorite?: boolean;
  rating?: number;
}

export interface UpdateUserPaperRequest {
  title?: string;
  title_zh?: string;
  authors?: any[];
  year?: number;
  publication?: string;
  tags?: string[];
  abstract?: Record<string, string>;
  keywords?: string[];
  doi?: string;
  article_type?: string;
  sci_quartile?: string;
  cas_quartile?: string;
  ccf_rank?: string;
  impact_factor?: number;
  language?: string;
  page_count?: number;
  arxiv_id?: string;
  issn_isbn?: string;
  categories?: string[];
  source_url?: string;
  custom_tags?: string[];
  reading_status?: string;
  priority?: string;
  remarks?: string;
  is_favorite?: boolean;
  rating?: number;
}

export interface GetPaperListRequest {
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: string;
  query?: string;
  start_year?: number;
  end_year?: number;
  tags?: string[];
  // 公共论文筛选器
  article_type?: string;
  sci_quartile?: string;
  cas_quartile?: string;
  ccf_rank?: string;
  min_impact_factor?: number;
  max_impact_factor?: number;
  categories?: string[];
  // 用户论文特定过滤器
  reading_status?: string;
  priority?: string;
  is_favorite?: boolean;
}