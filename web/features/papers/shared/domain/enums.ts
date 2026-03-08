/**
 * 共享枚举定义
 * 包含所有业务模块共用的枚举值
 */

// ==================== 论文状态 ====================

export enum PaperStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
  DELETED = 'deleted'
}

export enum PaperVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
  UNLISTED = 'unlisted',
  PUBLISHED = 'published',
  HIDDEN = 'hidden',
  DRAFT = 'draft'
}

// ==================== 阅读状态 ====================

export enum ReadingStatus {
  UNREAD = 'unread',
  READING = 'reading',
  READ = 'read',
  ARCHIVED = 'archived',
  FINISHED = 'finished'
}

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

// ==================== 解析状态 ====================

// 注意：这些枚举值必须与后端ParseStatus类中定义的状态常量保持一致
export enum ParseStatus {
  IDLE = 'idle',                    // 空闲状态（初始状态）
  MINERU_PARSING = 'mineru-parsing', // Mineru正在解析中
  PARSE_REVIEW = 'parse-review',     // 解析完成，等待用户审核
  SELECT_SECTION = 'select-section', // 用户选择sections和参考文献
  COMPLETED = 'completed',           // 解析完成
  FAILED = 'failed'                  // 解析失败（任何阶段都可能失败）
}

// ==================== 页面类型 ====================

export enum PageType {
  HOME = 'home',
  PAPERS = 'papers',
  PUBLIC_PAPERS = 'public_papers',
  USER_PAPERS = 'user_papers',
  PAPER_DETAIL = 'paper_detail',
  PROFILE = 'profile',
  SETTINGS = 'settings',
  USER_MANAGEMENT = 'user_management'
}
