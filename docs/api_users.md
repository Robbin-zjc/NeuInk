# Neuink API 文档 - 用户管理

## 概述

本文档描述了 Neuink 系统中用户管理相关的 API 接口。这些接口提供了用户登录、创建、查询、更新、删除等功能。

## 基础信息

- **API 版本**: v1
- **基础路径**: `/api/v1/users`
- **认证方式**: JWT Bearer Token
- **数据格式**: JSON
- **字符编码**: UTF-8

## 通用响应格式

所有 API 响应都遵循统一的格式：

### 成功响应
```json
{
  "success": true,
  "message": "操作成功（可选）",
  "data": {
    // 具体数据内容
  }
}
```

### 错误响应
```json
{
  "success": false,
  "error": "错误代码",
  "message": "错误描述",
  "details": {
    // 详细错误信息（可选）
  }
}
```

## 认证说明

大部分 API 需要在请求头中包含 JWT Token：

```
Authorization: Bearer <your_jwt_token>
```

## API 接口详情

### 1. 用户登录

用户通过用户名和密码进行登录，获取访问令牌。

**接口地址**: `POST /api/v1/users/login`

**请求参数**:
```json
{
  "username": "用户名",
  "password": "密码"
}
```

**参数说明**:
- `username` (string, 必填): 用户名，长度3-50字符
- `password` (string, 必填): 密码，长度6-100字符

**响应示例**:
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "bearer",
    "expires_in": 7200,
    "user_id": "用户ID",
    "role": "用户角色"
  }
}
```

**错误码**:
- `400`: 请求体不能为空或验证失败
- `401`: 用户名或密码错误
- `500`: 服务器内部错误

---

### 2. 创建用户（管理员）

管理员创建新用户账号。

**接口地址**: `POST /api/v1/users/create`

**权限要求**: 仅系统管理员

**请求参数**:
```json
{
  "username": "用户名",
  "password": "密码",
  "nickname": "昵称",
  "email": "邮箱地址（可选）",
  "phone": "电话（可选）",
  "organization": "机构（可选）",
  "role": "角色"
}
```

**参数说明**:
- `username` (string, 必填): 用户名，长度3-50字符
- `password` (string, 必填): 密码，长度6-100字符
- `nickname` (string, 必填): 昵称，长度1-50字符
- `email` (string, 可选): 邮箱地址
- `phone` (string, 可选): 电话，最大20字符
- `organization` (string, 可选): 机构，最大100字符
- `role` (string, 必填): 用户角色

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": "用户ID",
    "username": "用户名",
    "email": "邮箱",
    "phone": "电话",
    "role": "角色",
    "status": "状态",
    "profile": {
      "nickname": "昵称",
      "organization": "机构",
      "research_areas": [],
      "homepage_url": null,
      "avatar_url": null,
      "bio": null
    },
    "stats": {
      "total_papers_read": 0,
      "total_reading_time_sec": 0,
      "total_notes_count": 0,
      "last_active_at": null
    },
    "created_at": "创建时间",
    "updated_at": "更新时间",
    "last_login_at": null
  }
}
```

**错误码**:
- `400`: 请求体不能为空或验证失败
- `403`: 权限不足
- `500`: 服务器内部错误

---

### 3. 获取用户列表（管理员）

管理员获取系统中的用户列表，支持分页和过滤。

**接口地址**: `GET /api/v1/users/list`

**权限要求**: 仅系统管理员

**查询参数**:
- `page` (int, 可选): 页码，默认1
- `per_page` (int, 可选): 每页数量，默认20，最大100
- `role` (string, 可选): 角色过滤
- `status` (string, 可选): 状态过滤
- `sort_by` (string, 可选): 排序字段，默认createdAt
- `sort_order` (string, 可选): 排序方向，默认desc

**响应示例**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "用户ID",
        "username": "用户名",
        "email": "邮箱",
        "phone": "电话",
        "role": "角色",
        "status": "状态",
        "profile": {
          "nickname": "昵称",
          "organization": "机构",
          "research_areas": [],
          "homepage_url": null,
          "avatar_url": null,
          "bio": null
        },
        "stats": {
          "total_papers_read": 0,
          "total_reading_time_sec": 0,
          "total_notes_count": 0,
          "last_active_at": null
        },
        "created_at": "创建时间",
        "updated_at": "更新时间",
        "last_login_at": "最后登录时间"
      }
    ],
    "total": 总数量,
    "page": 当前页码,
    "per_page": 每页数量,
    "pages": 总页数,
    "has_prev": 是否有上一页,
    "has_next": 是否有下一页
  }
}
```

**错误码**:
- `403`: 权限不足
- `500`: 服务器内部错误

---

### 4. 获取用户详情

获取指定用户的详细信息。

**接口地址**: `GET /api/v1/users/{user_id}`

**权限要求**: 登录用户可查看自己的详情，管理员可查看所有用户

**路径参数**:
- `user_id` (string, 必填): 用户ID

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": "用户ID",
    "username": "用户名",
    "email": "邮箱",
    "phone": "电话",
    "role": "角色",
    "status": "状态",
    "profile": {
      "nickname": "昵称",
      "organization": "机构",
      "research_areas": [],
      "homepage_url": null,
      "avatar_url": null,
      "bio": null
    },
    "stats": {
      "total_papers_read": 0,
      "total_reading_time_sec": 0,
      "total_notes_count": 0,
      "last_active_at": null
    },
    "created_at": "创建时间",
    "updated_at": "更新时间",
    "last_login_at": "最后登录时间"
  }
}
```

**错误码**:
- `403`: 权限不足
- `404`: 用户不存在
- `500`: 服务器内部错误

---

### 5. 更新用户信息

更新用户的基本信息。

**接口地址**: `PUT /api/v1/users/{user_id}`

**权限要求**: 登录用户可更新自己的基本信息，管理员可更新任何用户

**路径参数**:
- `user_id` (string, 必填): 用户ID

**请求参数**:
```json
{
  "nickname": "昵称（可选）",
  "avatar_url": "头像URL（可选）",
  "bio": "个人简介（可选）",
  "organization": "机构（可选）",
  "research_areas": ["研究领域列表（可选）"],
  "homepage_url": "个人主页（可选）",
  "role": "角色（仅管理员）",
  "status": "状态（仅管理员）"
}
```

**参数说明**:
- `nickname` (string, 可选): 昵称，长度1-50字符
- `avatar_url` (string, 可选): 头像URL，最大500字符
- `bio` (string, 可选): 个人简介，最大1000字符
- `organization` (string, 可选): 机构，最大100字符
- `research_areas` (array, 可选): 研究领域列表，最多10项
- `homepage_url` (string, 可选): 个人主页，最大500字符
- `role` (string, 可选): 角色，仅管理员可修改
- `status` (string, 可选): 状态，仅管理员可修改

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": "用户ID",
    "username": "用户名",
    "email": "邮箱",
    "phone": "电话",
    "role": "角色",
    "status": "状态",
    "profile": {
      "nickname": "昵称",
      "organization": "机构",
      "research_areas": [],
      "homepage_url": null,
      "avatar_url": null,
      "bio": null
    },
    "stats": {
      "total_papers_read": 0,
      "total_reading_time_sec": 0,
      "total_notes_count": 0,
      "last_active_at": null
    },
    "created_at": "创建时间",
    "updated_at": "更新时间",
    "last_login_at": "最后登录时间"
  }
}
```

**错误码**:
- `400`: 请求体不能为空或验证失败
- `403`: 权限不足
- `404`: 用户不存在
- `500`: 服务器内部错误

---

### 6. 修改用户角色（管理员）

管理员修改指定用户的角色。

**接口地址**: `PUT /api/v1/users/{user_id}/role`

**权限要求**: 仅系统管理员

**路径参数**:
- `user_id` (string, 必填): 用户ID

**请求参数**:
```json
{
  "role": "新角色"
}
```

**参数说明**:
- `role` (string, 必填): 新的用户角色

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": "用户ID",
    "username": "用户名",
    "email": "邮箱",
    "phone": "电话",
    "role": "新角色",
    "status": "状态",
    "profile": {
      "nickname": "昵称",
      "organization": "机构",
      "research_areas": [],
      "homepage_url": null,
      "avatar_url": null,
      "bio": null
    },
    "stats": {
      "total_papers_read": 0,
      "total_reading_time_sec": 0,
      "total_notes_count": 0,
      "last_active_at": null
    },
    "created_at": "创建时间",
    "updated_at": "更新时间",
    "last_login_at": "最后登录时间"
  }
}
```

**错误码**:
- `400`: 请求体不能为空或缺少role字段
- `403`: 权限不足
- `404`: 用户不存在
- `500`: 服务器内部错误

---

### 7. 删除用户（管理员）

管理员删除指定的用户账号。

**接口地址**: `DELETE /api/v1/users/{user_id}`

**权限要求**: 仅系统管理员

**路径参数**:
- `user_id` (string, 必填): 用户ID

**响应示例**:
```json
{
  "success": true,
  "message": "用户删除成功"
}
```

**错误码**:
- `403`: 权限不足
- `404`: 用户不存在
- `500`: 服务器内部错误

---

## 数据模型

### 用户角色

系统支持以下用户角色：
- `SYSTEM_ADMIN`: 系统管理员
- `ADMIN`: 管理员
- `USER`: 普通用户

### 用户状态

用户可能的状态包括：
- `active`: 活跃
- `inactive`: 非活跃
- `suspended`: 暂停
- `deleted`: 已删除

## 错误代码说明

| 错误代码 | HTTP状态码 | 说明 |
|---------|-----------|------|
| `invalid_request` | 400 | 请求格式错误或缺少必要参数 |
| `validation_error` | 400 | 请求参数验证失败 |
| `authentication_error` | 401 | 认证失败，如用户名密码错误 |
| `authorization_error` | 403 | 权限不足 |
| `not_found` | 404 | 资源不存在 |
| `internal_error` | 500 | 服务器内部错误 |

## 使用示例

### 使用 curl 进行用户登录

```bash
curl -X POST http://localhost:5000/api/v1/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

### 使用 curl 获取用户列表

```bash
curl -X GET http://localhost:5000/api/v1/users/list \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json"
```

## 注意事项

1. 所有需要认证的接口都需要在请求头中包含有效的 JWT Token
2. 管理员专用接口需要用户具有 `SYSTEM_ADMIN` 角色
3. 密码在传输过程中应该使用 HTTPS 加密
4. JWT Token 的有效期为 2 小时（7200 秒）
5. 分页查询的最大每页数量为 100