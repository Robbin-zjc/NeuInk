// API 错误类
export class ApiError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly details?: any

  constructor(code: string, message: string, statusCode: number = 0, details?: any) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.statusCode = statusCode
    this.details = details

    // 确保错误堆栈正确显示
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError)
    }
  }

  // 判断是否为网络错误
  public isNetworkError(): boolean {
    return this.code === 'network_error'
  }

  // 判断是否为认证错误
  public isAuthenticationError(): boolean {
    return this.statusCode === 401 || this.code === 'authentication_error'
  }

  // 判断是否为授权错误
  public isAuthorizationError(): boolean {
    return this.statusCode === 403 || this.code === 'authorization_error'
  }

  // 判断是否为资源不存在错误
  public isNotFoundError(): boolean {
    return this.statusCode === 404 || this.code === 'not_found'
  }

  // 判断是否为验证错误
  public isValidationError(): boolean {
    return this.statusCode === 400 || this.code === 'validation_error'
  }

  // 判断是否为服务器错误
  public isServerError(): boolean {
    return this.statusCode >= 500 || this.code === 'internal_error'
  }

  // 获取用户友好的错误消息
  public getUserFriendlyMessage(): string {
    if (this.isNetworkError()) {
      return '网络连接失败，请检查网络设置'
    }
    
    if (this.isAuthenticationError()) {
      return '登录已过期，请重新登录'
    }
    
    if (this.isAuthorizationError()) {
      return '权限不足，无法执行此操作'
    }
    
    if (this.isNotFoundError()) {
      return '请求的资源不存在'
    }
    
    if (this.isValidationError()) {
      return '输入数据有误，请检查后重试'
    }
    
    if (this.isServerError()) {
      return '服务器暂时不可用，请稍后重试'
    }
    
    return this.message || '操作失败，请重试'
  }
}

// 错误代码枚举
export enum ErrorCode {
  // 通用错误
  UNKNOWN_ERROR = 'unknown_error',
  NETWORK_ERROR = 'network_error',
  REQUEST_ERROR = 'request_error',
  
  // 认证相关错误
  AUTHENTICATION_ERROR = 'authentication_error',
  AUTHORIZATION_ERROR = 'authorization_error',
  
  // 请求相关错误
  INVALID_REQUEST = 'invalid_request',
  VALIDATION_ERROR = 'validation_error',
  
  // 资源相关错误
  NOT_FOUND = 'not_found',
  
  // 服务器错误
  INTERNAL_ERROR = 'internal_error'
}

// 错误消息映射
export const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCode.UNKNOWN_ERROR]: '未知错误',
  [ErrorCode.NETWORK_ERROR]: '网络连接失败',
  [ErrorCode.REQUEST_ERROR]: '请求配置错误',
  [ErrorCode.AUTHENTICATION_ERROR]: '认证失败',
  [ErrorCode.AUTHORIZATION_ERROR]: '权限不足',
  [ErrorCode.INVALID_REQUEST]: '请求格式错误',
  [ErrorCode.VALIDATION_ERROR]: '数据验证失败',
  [ErrorCode.NOT_FOUND]: '资源不存在',
  [ErrorCode.INTERNAL_ERROR]: '服务器内部错误'
}

// 创建 API 错误的便捷函数
export const createApiError = (
  code: ErrorCode,
  message?: string,
  statusCode?: number,
  details?: any
): ApiError => {
  return new ApiError(
    code,
    message || ErrorMessages[code],
    statusCode,
    details
  )
}

// 判断错误是否为 API 错误的类型守卫
export const isApiError = (error: any): error is ApiError => {
  return error instanceof ApiError
}

// 处理错误的便捷函数
export const handleError = (error: any): ApiError => {
  if (isApiError(error)) {
    return error
  }
  
  // 如果是其他类型的错误，包装为 ApiError
  if (error instanceof Error) {
    return createApiError(
      ErrorCode.UNKNOWN_ERROR,
      error.message,
      0,
      { originalError: error.name }
    )
  }
  
  return createApiError(
    ErrorCode.UNKNOWN_ERROR,
    '未知错误',
    0,
    { originalError: error }
  )
}