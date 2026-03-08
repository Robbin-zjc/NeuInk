import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { ApiError } from './apiError'
import { toast } from 'sonner'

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

// HTTP 客户端配置
export interface HttpClientConfig {
  baseURL: string
  timeout?: number
  headers?: Record<string, string>
}

// 获取认证 token 的函数类型
export type GetAuthTokenFn = () => string | null

class HttpClient {
  private axiosInstance: AxiosInstance
  private getAuthToken: GetAuthTokenFn

  constructor(config: HttpClientConfig, getAuthToken: GetAuthTokenFn = () => null) {
    this.getAuthToken = getAuthToken
    
    this.axiosInstance = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers
      }
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    // 请求拦截器 - 自动添加认证头
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken()
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // 响应拦截器 - 统一处理错误
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        return response
      },
      (error) => {

        if (error.response) {
          // 服务器返回了错误状态码
          const { status, data } = error.response

          // 如果响应数据为空，尝试从状态码推断错误
          if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {

            let errorMessage = `HTTP ${status} Error`
            if (status === 404) {
              errorMessage = '请求的资源不存在'
            } else if (status === 403) {
              errorMessage = '权限不足，无法访问此资源'
            } else if (status === 500) {
              errorMessage = '服务器内部错误'
            }

            throw new ApiError(
              'http_error',
              errorMessage,
              status
            )
          }

          // 对于认证错误，使用 sonner 显示友好的错误信息
          if (status === 401) {
            const errorMessage = data?.message || '需要登录才能访问此资源'
            toast.error(errorMessage)
            throw new ApiError(
              'authentication_required',
              errorMessage,
              status,
              data?.details
            )
          }

          throw new ApiError(
            data?.error || 'unknown_error',
            data?.message || `HTTP ${status} Error`,
            status,
            data?.details
          )
        } else if (error.request) {
          // 请求已发出但没有收到响应
          throw new ApiError(
            'network_error',
            '网络请求失败，请检查网络连接',
            0
          )
        } else {
          // 请求配置出错
          throw new ApiError(
            'request_error',
            error.message || '请求配置错误',
            0
          )
        }
      }
    )
  }

  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.axiosInstance.get<ApiResponse<T>>(url, config)
    return response.data
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.axiosInstance.post<ApiResponse<T>>(url, data, config)
    return response.data
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.axiosInstance.put<ApiResponse<T>>(url, data, config)
    return response.data
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.axiosInstance.patch<ApiResponse<T>>(url, data, config)
    return response.data
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.axiosInstance.delete<ApiResponse<T>>(url, config)
    return response.data
  }
}

// 创建默认的 HTTP 客户端实例
let defaultHttpClient: HttpClient | null = null

export const createHttpClient = (
  config: HttpClientConfig,
  getAuthToken?: GetAuthTokenFn
): HttpClient => {
  return new HttpClient(config, getAuthToken)
}

export const setDefaultHttpClient = (client: HttpClient): void => {
  defaultHttpClient = client
}

export const getHttpClient = (): HttpClient => {
  if (!defaultHttpClient) {
    throw new Error('HTTP 客户端未初始化，请先调用 setDefaultHttpClient 或 createHttpClient')
  }
  return defaultHttpClient
}

// 导出 HttpClient 类以便其他模块使用
export { HttpClient };

// 初始化默认客户端的便捷函数
export const initializeHttpClient = (
  config: HttpClientConfig,
  getAuthToken?: GetAuthTokenFn
): HttpClient => {
  const client = createHttpClient(config, getAuthToken)
  setDefaultHttpClient(client)
  return client
}