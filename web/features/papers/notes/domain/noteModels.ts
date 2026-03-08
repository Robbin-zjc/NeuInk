/**
 * 笔记相关的域模型
 * 预留扩展，暂时包含基础类型定义
 */

/**
 * 笔记类型枚举
 */
export enum NoteType {
  TEXT = 'text',
  HIGHLIGHT = 'highlight',
  COMMENT = 'comment',
  REFERENCE = 'reference',
  QUESTION = 'question',
  SUMMARY = 'summary'
}

/**
 * 笔记状态枚举
 */
export enum NoteStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  DELETED = 'deleted'
}

/**
 * 笔记优先级枚举
 */
export enum NotePriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

/**
 * 笔记基础接口
 */
export interface Note {
  id: string
  paper_id: string
  user_id: string
  type: NoteType
  content: string
  position?: {
    block_id?: string
    section_id?: string
    page_number?: number
    x?: number
    y?: number
  }
  status: NoteStatus
  priority: NotePriority
  created_at: string
  updated_at: string
  tags?: string[]
  is_public?: boolean
  shared_with?: string[]
}

/**
 * 创建笔记请求参数
 */
export interface CreateNoteRequest {
  paper_id: string
  type: NoteType
  content: string
  position?: {
    block_id?: string
    section_id?: string
    page_number?: number
    x?: number
    y?: number
  }
  priority?: NotePriority
  tags?: string[]
  is_public?: boolean
  shared_with?: string[]
}

/**
 * 更新笔记请求参数
 */
export interface UpdateNoteRequest {
  type?: NoteType
  content?: string
  position?: {
    block_id?: string
    section_id?: string
    page_number?: number
    x?: number
    y?: number
  }
  status?: NoteStatus
  priority?: NotePriority
  tags?: string[]
  is_public?: boolean
  shared_with?: string[]
}

/**
 * 笔记查询参数
 */
export interface GetNotesRequest {
  paper_id?: string
  type?: NoteType
  status?: NoteStatus
  priority?: NotePriority
  tags?: string[]
  is_public?: boolean
  page?: number
  per_page?: number
  sort_by?: 'created_at' | 'updated_at' | 'priority'
  sort_order?: 'asc' | 'desc'
}

/**
 * 笔记权限上下文接口
 */
export interface NoteAccessContext {
  user: any | null
  userRole: any | null
  
  // 笔记权限检查
  canViewNotes: boolean
  canCreateNotes: boolean
  canEditNotes: boolean
  canDeleteNotes: boolean
  canShareNotes: boolean
  canManagePublicNotes: boolean
  
  // 权限检查方法
  canViewNote(note: Note): boolean
  canEditNote(note: Note): boolean
  canDeleteNote(note: Note): boolean
  canShareNote(note: Note): boolean
  canMakeNotePublic(note: Note): boolean
}

/**
 * 笔记统计信息
 */
export interface NoteStats {
  total_notes: number
  public_notes: number
  private_notes: number
  shared_notes: number
  notes_by_type: Record<NoteType, number>
  notes_by_priority: Record<NotePriority, number>
  recent_notes: Note[]
}

/**
 * 笔记分享信息
 */
export interface NoteShare {
  id: string
  note_id: string
  shared_by: string
  shared_with: string
  shared_at: string
  expires_at?: string
  permission: 'view' | 'edit' | 'comment'
}

/**
 * 笔记评论接口
 */
export interface NoteComment {
  id: string
  note_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
  is_deleted: boolean
}

/**
 * 笔记标签接口
 */
export interface NoteTag {
  id: string
  user_id: string
  name: string
  color?: string
  description?: string
  created_at: string
  usage_count: number
}
