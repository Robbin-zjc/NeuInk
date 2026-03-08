/**
 * 共享UI类型定义
 */

// ==================== UI状态类型 ====================

export interface FilterState {
  searchQuery: string
  selectedCategories: string[]
  selectedTags: string[]
  sortBy: string
  sortOrder: 'asc' | 'desc'
}

export type ViewMode = 'card' | 'table' | 'list'

export interface ViewState {
  viewMode: ViewMode
  pageSize: number
  currentPage: number
}

export interface SelectionState {
  selectedIds: string[]
  isAllSelected: boolean
}

