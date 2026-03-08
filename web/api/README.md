# HTTP 客户端使用文档

## 概述

本项目提供了一个统一的 HTTP 客户端，基于 axios 实现，支持自动认证、错误处理和类型安全。

## 核心特性

- **统一 HTTP 客户端**：所有 API 请求通过统一的 `httpClient` 发送
- **自动认证**：自动添加 JWT Token 到请求头
- **错误处理**：统一的错误处理机制，支持错误分类和用户友好消息
- **类型安全**：完整的 TypeScript 类型支持
- **领域驱动设计**：按业务领域组织 API 调用

## 基础使用

### 1. 初始化

在应用启动时，HTTP 客户端会自动初始化。配置在 `@/config/api.ts` 中：

```typescript
import { initializeApiClient } from '@/config/api'

// 应用启动时初始化
initializeApiClient()
```

### 2. 在领域模块中使用

在 `domain/*/infrastructure` 中创建具体的 API 调用：

```typescript
// web/domain/users/infrastructure/userApi.ts
import { getHttpClient } from '@/api/httpClient'

export class UserApi {
  private readonly httpClient = getHttpClient()
  private readonly basePath = '/users'

  async getUserList(params?: GetUserListRequest) {
    return this.httpClient.get(`${this.basePath}/list`, { params })
  }
}

export const userApi = new UserApi()
```

### 3. 在应用层中使用 React Query

```typescript
// web/domain/users/application/useUserListQuery.ts
import { useQuery } from '@tanstack/react-query'
import { userApi } from '../infrastructure/userApi'

export const useUserListQuery = (params?: GetUserListRequest) => {
  return useQuery({
    queryKey: ['users', 'list', params],
    queryFn: async () => {
      const response = await userApi.getUserList(params)
      return response.data
    }
  })
}
```

### 4. 在页面组件中使用

```typescript
// web/app/admin/users/page.tsx
import { useUserListQuery } from '@/domain/users'

export default function UsersPage() {
  const { data, error, isLoading } = useUserListQuery({ page: 1, perPage: 20 })

  if (isLoading) return <div>加载中...</div>
  if (error) return <div>错误: {error.message}</div>

  return (
    <div>
      {data?.items.map(user => (
        <div key={user.id}>{user.username}</div>
      ))}
    </div>
  )
}
```

## 错误处理

### API 错误类型

```typescript
import { ApiError, ErrorCode } from '@/api/apiError'

try {
  await userApi.getUserDetail(userId)
} catch (error) {
  if (error instanceof ApiError) {
    // 判断错误类型
    if (error.isAuthenticationError()) {
      // 处理认证错误
    }
    
    if (error.isValidationError()) {
      // 处理验证错误
    }
    
    // 获取用户友好的错误消息
    const userMessage = error.getUserFriendlyMessage()
  }
}
```

### 在 React Query 中处理错误

```typescript
export const useUserDetailQuery = (userId: string) => {
  return useQuery({
    queryKey: ['users', 'detail', userId],
    queryFn: () => userApi.getUserDetail(userId),
    onError: (error: ApiError) => {
      // 全局错误处理
      if (error.isAuthenticationError()) {
        // 跳转到登录页
        router.push('/auth/login')
      }
    }
  })
}
```

## 认证管理

### 保存认证 Token

```typescript
import { setAuthToken } from '@/config/api'

// 登录成功后保存 token
setAuthToken(token)
```

### 清除认证 Token

```typescript
import { clearAuthToken } from '@/config/api'

// 登出时清除 token
clearAuthToken()
```

## 架构约束

根据架构约束文档，以下规则必须遵守：

1. **唯一 HTTP 客户端**：所有请求必须通过 `httpClient`
2. **依赖方向**：`app → domain → api/components/hooks/lib/config/types`
3. **领域隔离**：`api/` 目录不包含任何具体业务概念
4. **类型策略**：业务类型放在对应模块的 `domain/` 目录下

## 文件结构

```
web/
  api/                    # 跨领域共享：HTTP 客户端、API 错误处理
    httpClient.ts         # 核心 HTTP 客户端
    apiError.ts          # API 错误处理
    README.md            # 使用文档
  
  types/                 # 跨领域共享：通用类型定义
    apiResponse.ts       # API 响应格式
  
  config/                # 跨领域共享：配置文件、常量
    api.ts              # API 配置和初始化
  
  domain/               # 领域模块（DDD）
    users/
      domain/
        userModels.ts    # 用户相关类型定义
      infrastructure/
        userApi.ts      # 用户 API 调用
      application/
        useLoginMutation.ts
        useUserListQuery.ts
        useUserDetailQuery.ts
      index.ts          # 模块导出
```

## 最佳实践

1. **命名规范**：
   - API 类：`<领域>Api`（如 `UserApi`）
   - API 方法：`<动作><对象>`（如 `getUserList`）
   - Query Hooks：`use<对象><操作>Query`（如 `useUserListQuery`）
   - Mutation Hooks：`use<动作><对象>`（如 `useCreateUser`）

2. **错误处理**：
   - 在 infrastructure 层抛出 ApiError
   - 在 application 层处理特定业务逻辑错误
   - 在 UI 层显示用户友好的错误消息

3. **类型安全**：
   - 优先使用后端 DTO 类型
   - 只在必要时定义前端特定类型
   - 避免重复定义相似类型

4. **性能优化**：
   - 合理设置 React Query 的 staleTime
   - 使用适当的缓存策略
   - 避免不必要的重新请求