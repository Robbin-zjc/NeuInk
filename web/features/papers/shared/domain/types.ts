/**
 * 共享类型定义
 * 包含所有业务模块共用的通用类型
 */

// ==================== 通用类型 ====================

export interface PageInfo {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface PaginationResponse<T> {
  data: T[]
  pageInfo: PageInfo
}

export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
  errors?: string[]
}

export interface ErrorResponse {
  success: false
  message: string
  errors?: string[]
  code?: string
}

// ==================== 滚动和可见性 ====================

export interface ScrollPosition {
  x: number
  y: number
}

export interface SectionVisibility {
  sectionId: string
  isVisible: boolean
  visibilityRatio: number
  top: number
  bottom: number
}

// ==================== 搜索相关 ====================

export interface SearchResult {
  id: string
  text: string
  sectionId: string
  blockId: string
  position: number
}

export interface SearchOptions {
  query: string
  caseSensitive?: boolean
  wholeWord?: boolean
  regex?: boolean
  sectionIds?: string[]
  blockTypes?: string[]
}

export interface SearchResultItem {
  id: string
  text: string
  sectionId: string
  blockId: string
  position: number
  context?: {
    before: string
    after: string
  }
  metadata?: {
    blockType: string
    sectionTitle: string
    relevance: number
  }
}

export interface SearchState {
  query: string
  results: SearchResultItem[]
  currentIndex: number
  isSearching: boolean
  options: SearchOptions
}

export interface SearchNavigation {
  canGoToNext: boolean
  canGoToPrevious: boolean
  goToNext: () => void
  goToPrevious: () => void
  goToResult: (index: number) => void
  clearSearch: () => void
}

