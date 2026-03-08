import { initializeHttpClient } from '@/api/httpClient'

// API 基础配置
export const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || '/api/v1',
  timeout: 10000
}

// 获取认证 token 的函数
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token')
    // 如果token是字符串"undefined"，返回null
    if (token === 'undefined' || token === 'null') {
      localStorage.removeItem('auth_token')
      return null
    }
    return token
  }
  return null
}

// 保存认证 token 的函数
export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    if (!token || token === 'undefined' || token === 'null') {
      localStorage.removeItem('auth_token')
    } else {
      localStorage.setItem('auth_token', token)
    }
  }
}

// 清除认证 token 的函数
export const clearAuthToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token')
  }
}

// 初始化 HTTP 客户端
export const initializeApiClient = () => {
  initializeHttpClient(API_CONFIG, getAuthToken)
}