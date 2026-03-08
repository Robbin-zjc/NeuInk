/**
 * 共享领域模型
 * 包含所有业务模块共用的核心数据模型
 */

import {
  PaperVisibility,
  ReadingStatus,
  Priority
} from './enums'

// ==================== 作者信息 ====================

export interface Author {
  name: string
  affiliation?: string
  email?: string
}

// ==================== 论文元数据 ====================

export interface PaperMetadata {
  title: string
  title_zh?: string
  authors: Author[]
  publication?: string
  year?: number
  date?: string
  doi?: string
  article_type?: string
  sci_quartile?: string
  cas_quartile?: string
  ccf_rank?: string
  impact_factor?: number
  language?: string
  page_count?: number
  arxiv_id?: string
  issn_isbn?: string
  categories: string[]
  source_url?: string
  tags: string[]
}

// ==================== 解析状态 ====================

export interface MineruProgress {
  extracted_pages: number
  total_pages: number
  extra?: Record<string, any>
}

export interface PaperParseStatus {
  status: string                    // 整体解析状态: idle/mineru-parsing/parse-review/select-section/completed/failed
  progress?: number                 // 解析进度百分比
  message?: string                  // 状态消息
  mineru_task_id?: string          // Mineru任务ID
  mineru_state?: string            // Mineru服务状态
  mineru_progress?: MineruProgress  // Mineru解析进度
  stage?: string                   // 解析阶段
  extra?: Record<string, any>       // 额外信息
}

// ==================== 论文内容 ====================

/**
 * 论文内容结构（对应后端 PaperContent）
 * 用于详情页面，包含完整的章节、参考文献等内容
 */
export interface PaperContentData {
  metadata: PaperMetadata
  abstract?: Record<string, string>
  keywords: string[]
  sections?: any[]  // Section[] - 从 content-types.ts 导入
  appendix_sections?: any[]
  references?: any[]  // PaperReferences
  attachments?: any  // PaperAttachments
  extra?: Record<string, any>
}

// ==================== 论文模型 ====================

/**
 * 公共论文（列表视图）
 * 对应后端 _public_paper_to_dict 返回的扁平化结构
 */
export interface PublicPaper {
  id: string
  created_by_admin_id: string
  visibility: PaperVisibility
  metadata: PaperMetadata
  abstract?: Record<string, string>
  keywords: string[]
  parse_status?: PaperParseStatus
  created_at: string
  updated_at: string
}

/**
 * 用户论文（列表视图）
 * 对应后端 _user_paper_to_dict 返回的扁平化结构
 */
export interface UserPaper {
  id: string
  user_id: string
  source_public_paper_id?: string
  metadata: PaperMetadata
  abstract?: Record<string, string>
  keywords: string[]
  custom_tags: string[]
  reading_status: ReadingStatus
  priority: Priority
  reading_position_block_id?: string
  total_reading_time_sec: number
  last_read_time?: string
  remarks?: string
  is_favorite: boolean
  rating?: number
  note_count?: number
  parse_status?: PaperParseStatus
  created_at: string
  updated_at: string
}

// 论文类型联合类型
export type Paper = PublicPaper | UserPaper

