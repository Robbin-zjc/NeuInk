# 论文API模块重构说明

## 概述

本模块包含论文相关的HTTP接口，已从单一的 `papers_api.py` 文件重构为更易维护的模块化结构。

## 文件结构

```
papers/
├── __init__.py                 # 模块入口，导出蓝图
├── public_papers_api.py        # 公共论文API接口
├── user_papers_api.py          # 用户论文API接口
├── public_sections_api.py      # 公共论文章节API
├── user_sections_api.py        # 用户论文章节API
├── public_blocks_api.py        # 公共论文内容块API
├── user_blocks_api.py          # 用户论文内容块API
├── references_api.py           # 参考文献API
├── paper_files_api.py          # 论文文件访问API
└── README.md                   # 本说明文档
```

## API接口

### 公共论文API (`public_papers_api.py`)

#### 基础CRUD
- `POST /api/v1/public-papers` - 创建公共论文（仅管理员）
- `GET /api/v1/public-papers/<paper_id>` - 获取公共论文详情
- `GET /api/v1/public-papers` - 获取已发布的公共论文列表
- `PUT /api/v1/public-papers/<paper_id>` - 更新公共论文（仅管理员）
- `DELETE /api/v1/public-papers/<paper_id>` - 删除公共论文（仅管理员）

#### PDF上传与解析
- `POST /api/v1/public-papers/from-pdf` - 通过PDF创建公共论文（仅管理员）
- `GET /api/v1/public-papers/<paper_id>/parse-status` - 获取解析进度
- `POST /api/v1/public-papers/<paper_id>/poll-mineru` - 触发Mineru状态轮询

### 用户论文API (`user_papers_api.py`)

#### 基础CRUD
- `POST /api/v1/user-papers` - 创建用户论文
- `POST /api/v1/user-papers/from-public/<public_paper_id>` - 从公共论文创建用户论文
- `GET /api/v1/user-papers/<paper_id>` - 获取用户论文详情
- `GET /api/v1/user-papers` - 获取用户论文列表
- `PUT /api/v1/user-papers/<paper_id>` - 更新用户论文
- `DELETE /api/v1/user-papers/<paper_id>` - 删除用户论文
- `POST /api/v1/user-papers/<paper_id>/reading-time` - 更新阅读时长

#### PDF上传与解析
- `POST /api/v1/user-papers/from-pdf` - 通过PDF创建用户论文
- `GET /api/v1/user-papers/<paper_id>/parse-status` - 获取解析进度
- `POST /api/v1/user-papers/<paper_id>/poll-mineru` - 触发Mineru状态轮询

## PDF文件处理

### 文件组织结构

所有PDF文件现在都保存在以论文ID为文件夹的路径下：

```
papers/
├── {paper_id}/
│   └── pdf/
│       └── {original_filename}
```

### 处理流程（新）

1. **PDF上传**: 用户通过 `/from-pdf` 接口直接上传PDF文件
2. **论文创建**: 接口自动创建论文记录并触发解析
3. **文件组织**: 服务层自动将PDF文件移动到 `papers/{paper_id}/pdf/` 路径下
4. **附件更新**: 更新论文的 `attachments.pdf` 字段，保存新的文件路径
5. **解析轮询**: 前端通过 `/parse-status` 和 `/poll-mineru` 接口跟踪解析进度

### 旧流程（已废弃）

~~1. **文件上传**: 用户通过文件上传API上传PDF文件，获得临时的 `file_key`~~
~~2. **论文创建**: 创建论文时传入 `file_key` 参数~~
~~3. **独立接口**: 使用 `/papers/upload-pdf` 接口（已删除）~~
1. **文件上传**: 用户通过文件上传API上传PDF文件，获得临时的 `file_key`
2. **论文创建**: 创建论文时传入 `file_key` 参数
3. **文件组织**: 服务层自动将PDF文件移动到 `papers/{paper_id}/pdf/` 路径下
4. **附件更新**: 更新论文的 `attachments.pdf` 字段，保存新的文件路径

### 代码实现

- **服务层**: `BasePaperService.create_paper_from_pdf()` 方法处理PDF文件组织
- **文件工具**: `FileMoveTool.move_file_to_path()` 方法实现文件移动
- **附件保存**: 自动更新 `AttachmentFile` 对象并保存到论文的 `attachments` 字段

## 服务层对应关系

API层与服务层的对应关系：

- `public.py` → `PublicPaperService` (公共论文服务)
- `user.py` → `UserPaperService` (用户论文服务)

服务层文件已重命名：
- `admin.py` → `public_papers.py`
- `user.py` → `user_papers.py`

## 权限控制

### 公共论文
- 创建、更新、删除：仅系统管理员和图书管理员
- 查看：所有用户

### 用户论文
- 创建、更新、删除：仅论文所有者
- 查看：仅论文所有者

## 请求/响应格式

所有API使用统一的响应格式：

```json
{
  "success": true,
  "data": {
    // 响应数据
  },
  "message": "操作成功"
}
```

错误响应格式：

```json
{
  "success": false,
  "error": "error_code",
  "message": "错误描述"
}
```

## 使用示例

### 通过PDF创建用户论文（新方式）

```bash
POST /api/v1/user-papers/from-pdf
Content-Type: multipart/form-data

file: [PDF文件]
title: "论文标题"
authors: '[{"name": "作者名"}]'
custom_tags: '["标签1", "标签2"]'
remarks: "备注"
```

响应：
```json
{
  "success": true,
  "data": {
    "paper_id": "paper_123",
    "file_key": "papers/paper_123/pdf/example.pdf",
    "parse_status": {
      "status": "pending",
      "pdf": {
        "stage": "waiting-mineru"
      }
    }
  }
}
```

### 通过PDF创建公共论文（新方式）

```bash
POST /api/v1/public-papers/from-pdf
Content-Type: multipart/form-data

file: [PDF文件]
title: "论文标题"
authors: '[{"name": "作者名"}]'
visibility: "draft"
```

### 创建带PDF的用户论文（旧方式，已废弃）

~~```json
POST /api/v1/user-papers
{
  "title": "论文标题",
  "authors": [
    {
      "name": "作者名",
      "affiliation": "机构",
      "email": "email@example.com"
    }
  ],
  "year": 2023,
  "tags": ["标签1", "标签2"],
  "file_key": "temp_pdf_file_key"
}
```~~

### 从公共论文复制

```json
POST /api/v1/user-papers/from-public/{public_paper_id}
{
  "custom_tags": ["自定义标签1"],
  "remarks": "备注"
}
```

## 注意事项

1. **接口统一**: PDF上传功能已合并到各自的论文API中，使用 `/from-pdf` 路径
2. **文件路径**: PDF文件会自动组织到 `papers/{paper_id}/pdf/` 路径下
3. **附件信息**: 文件路径会自动保存到论文的 `attachments.pdf` 字段
4. **权限检查**: 所有API都有适当的权限控制
5. **错误处理**: 完整的错误处理和日志记录
6. **解析跟踪**: 使用 `/parse-status` 和 `/poll-mineru` 接口跟踪PDF解析进度

## 重构优势

1. **模块化**: 将单一文件拆分为多个专门模块
2. **可维护性**: 每个模块职责单一，易于维护
3. **可扩展性**: 新功能可以独立添加到相应模块
4. **代码复用**: 公共逻辑在服务层实现
5. **文件组织**: PDF文件按论文ID组织，便于管理
6. **接口一致性**: PDF上传功能归属到各自的论文类型API中，路径更清晰
