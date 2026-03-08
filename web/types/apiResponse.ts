// API 响应基础类型
export interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data: T
}

// API 错误响应类型
export interface ApiErrorResponse {
  success: false
  error: string
  message: string
  details?: any
}

// 分页请求参数
export interface PaginationParams {
  page?: number
  perPage?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// 分页响应数据
export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  perPage: number
  pages: number
  hasPrev: boolean
  hasNext: boolean
}

// 分页 API 响应
export type PaginatedApiResponse<T> = ApiResponse<PaginatedResponse<T>>

// 删除操作响应
export interface DeleteResponse {
  message: string
}

// 更新操作响应
export interface UpdateResponse<T> {
  id: string
  [key: string]: any
}

// 创建操作响应
export interface CreateResponse<T> {
  id: string
  [key: string]: any
}