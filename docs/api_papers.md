# 论文API接口文档

## 概述

论文API提供了公共论文和用户论文的完整管理功能，包括创建、查询、更新和删除等操作。系统采用分层架构，包含元数据管理、内容管理、章节管理、内容块管理和参考文献管理等子模块。

## 基础信息

- 基础路径: `/api/v1/public-papers` (公共论文) 和 `/api/v1/user-papers` (用户论文)
- 认证方式: JWT Token
- 响应格式: JSON
- 内容类型: application/json (普通请求) 或 multipart/form-data (文件上传)

## 通用响应格式

### 成功响应
```json
{
    "success": true,
    "message": "操作成功消息（可选）",
    "data": {
        // 响应数据
    }
}
```

### 错误响应
```json
{
    "success": false,
    "error": "错误类型",
    "message": "错误描述",
    "details": {
        // 详细错误信息（可选）
    }
}
```

## 数据模型说明

### 基础对象类型

#### ID类型
所有ID字段使用字符串类型，格式为UUID v4。

#### 时间类型
所有时间字段使用ISO 8601格式字符串，如：`2023-12-06T12:00:00Z`。

#### 多语言文本
```json
{
    "en": [{"type": "text", "content": "English content"}],
    "zh": [{"type": "text", "content": "中文内容"}]
}
```

#### 作者信息 (Author)
```json
{
    "name": "作者姓名",
    "affiliation": "机构名称（可选）",
    "email": "邮箱地址（可选）"
}
```

#### 论文元数据 (PaperMetadata)
```json
{
    "title": "论文标题",
    "title_zh": "中文标题（可选）",
    "authors": [作者信息数组],
    "publication": "期刊/会议名称（可选）",
    "year": 2023,
    "date": "2023-12-01（可选）",
    "doi": "DOI号（可选）",
    "article_type": "journal/conference/preprint/book/thesis（可选）",
    "sci_quartile": "Q1/Q2/Q3/Q4（可选）",
    "cas_quartile": "1区/2区/3区/4区（可选）",
    "ccf_rank": "A/B/C（可选）",
    "impact_factor": 5.2,
    "language": "en/zh（可选）",
    "page_count": 10,
    "arxiv_id": "arXiv ID（可选）",
    "issn_isbn": "ISSN/ISBN（可选）",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL（可选）",
    "tags": ["标签1", "标签2"],
    "extra": {}
}
```

#### 解析状态 (ParseStatus)
```json
{
    "status": "none/pending/running/awaiting-user/completed/failed",
    "progress": 50,
    "message": "解析状态描述",
    "pdf": {
        "stage": "idle/uploading/waiting-mineru/mineru-processing/mineru-done/image-fixing/section-editing/block-selecting/content-built/translation-pending/translation-running/completed/failed",
        "mineru_task_id": "Mineru任务ID（可选）",
        "mineru_state": "pending/running/converting/done/failed（可选）",
        "mineru_progress": {
            "extracted_pages": 10,
            "total_pages": 20
        },
        "artifacts": {
            "markdown_url": "Markdown文件URL（可选）",
            "content_list_json_url": "内容列表JSON URL（可选）",
            "raw_zip_url": "原始压缩包URL（可选）",
            "other_files": {}
        },
        "translation": {
            "enabled": false,
            "status": "none/pending/running/completed/failed",
            "current_section_index": 1,
            "current_block_index": 2,
            "total_sections": 10,
            "total_blocks": 100,
            "last_error_message": "错误信息（可选）"
        }
    },
    "extra": {}
}
```

### 内容块类型

#### 标题块 (HeadingBlock)
```json
{
    "id": "块ID",
    "type": "heading",
    "level": 1,
    "content": {
        "en": [{"type": "text", "content": "Heading content"}],
        "zh": [{"type": "text", "content": "标题内容"}]
    },
    "number": "1.1（可选）"
}
```

#### 段落块 (ParagraphBlock)
```json
{
    "id": "块ID",
    "type": "paragraph",
    "content": {
        "en": [{"type": "text", "content": "Paragraph content"}],
        "zh": [{"type": "text", "content": "段落内容"}]
    },
    "align": "left/center/right/justify（可选，默认left）"
}
```

#### 图片块 (FigureBlock)
```json
{
    "id": "块ID",
    "type": "figure",
    "src": "图片URL",
    "alt": "图片描述（可选）",
    "number": 1,
    "caption": {
        "en": [{"type": "text", "content": "Figure caption"}],
        "zh": [{"type": "text", "content": "图片标题"}]
    },
    "description": {
        "en": [{"type": "text", "content": "Figure description"}],
        "zh": [{"type": "text", "content": "图片描述"}]
    },
    "width": "100%（可选）",
    "height": "auto（可选）",
    "uploaded_filename": "原始文件名（可选）",
    "file_size": 1024
}
```

#### 表格块 (TableBlock)
```json
{
    "id": "块ID",
    "type": "table",
    "number": 1,
    "caption": {
        "en": [{"type": "text", "content": "Table caption"}],
        "zh": [{"type": "text", "content": "表格标题"}]
    },
    "content": "<table>...</table>",
    "description": {
        "en": [{"type": "text", "content": "Table description"}],
        "zh": [{"type": "text", "content": "表格描述"}]
    }
}
```

#### 数学公式块 (MathBlock)
```json
{
    "id": "块ID",
    "type": "math",
    "latex": "E = mc^2",
    "label": "eq1（可选）",
    "number": 1
}
```

#### 代码块 (CodeBlock)
```json
{
    "id": "块ID",
    "type": "code",
    "language": "python",
    "code": "print('Hello, World!')",
    "caption": {
        "en": [{"type": "text", "content": "Code caption"}],
        "zh": [{"type": "text", "content": "代码标题"}]
    },
    "show_line_numbers": false
}
```

#### 有序列表块 (OrderedListBlock)
```json
{
    "id": "块ID",
    "type": "ordered-list",
    "items": [
        {
            "content": {
                "en": [{"type": "text", "content": "First item"}],
                "zh": [{"type": "text", "content": "第一项"}]
            }
        }
    ],
    "start": 1
}
```

#### 无序列表块 (UnorderedListBlock)
```json
{
    "id": "块ID",
    "type": "unordered-list",
    "items": [
        {
            "content": {
                "en": [{"type": "text", "content": "First item"}],
                "zh": [{"type": "text", "content": "第一项"}]
            }
        }
    ]
}
```

#### 引用块 (QuoteBlock)
```json
{
    "id": "块ID",
    "type": "quote",
    "content": {
        "en": [{"type": "text", "content": "Quote content"}],
        "zh": [{"type": "text", "content": "引用内容"}]
    },
    "author": "引用作者（可选）"
}
```

#### 分割线块 (DividerBlock)
```json
{
    "id": "块ID",
    "type": "divider"
}
```

#### 解析块 (ParseBlock)
```json
{
    "id": "块ID",
    "type": "parse-block",
    "source_text": "待解析的原始文本",
    "status": "pending/running/awaiting-choice/applied/failed",
    "message": "状态描述（可选）",
    "candidate_blocks": [候选块数组],
    "created_at": "2023-12-06T12:00:00Z",
    "updated_at": "2023-12-06T12:00:00Z",
    "extra": {}
}
```

### 章节类型 (Section)
```json
{
    "id": "章节ID",
    "number": "1.1（可选）",
    "title": "章节标题",
    "title_zh": "中文章节标题（可选）",
    "blocks": [内容块数组]
}
```

### 参考文献类型

#### 原始参考文献条目 (RawReferenceEntry)
```json
{
    "content": "参考文献内容"
}
```

#### 结构化参考文献 (StructuredReference)
```json
{
    "id": "参考文献ID",
    "raw": "原始参考文献",
    "authors": ["作者1", "作者2"],
    "title": "论文标题",
    "year": 2023,
    "doi": "DOI号",
    "url": "链接地址"
}
```

#### 论文参考文献 (PaperReferences)
```json
{
    "raw": [原始参考文献条目数组],
    "structured": [结构化参考文献数组]
}
```

## 公共论文API

### 1. 创建公共论文

**接口**: `POST /api/v1/public-papers`

**权限**: 系统管理员、图书管理员

**请求体**:
```json
{
    "title": "论文标题",
    "authors": [
        {
            "name": "作者名",
            "affiliation": "机构（可选）",
            "email": "邮箱（可选）"
        }
    ],
    "year": 2023,
    "publication": "期刊/会议名称（可选）",
    "tags": ["标签1", "标签2"],
    "visibility": "draft",
    "abstract": {"en": "英文摘要", "zh": "中文摘要"},
    "keywords": ["关键词1", "关键词2"],
    "doi": "DOI（可选）",
    "article_type": "journal/conference/preprint（可选）",
    "sci_quartile": "Q1/Q2/Q3/Q4（可选）",
    "cas_quartile": "1区/2区/3区/4区（可选）",
    "ccf_rank": "A/B/C（可选）",
    "impact_factor": 5.2,
    "language": "en/zh",
    "page_count": 10,
    "arxiv_id": "arXiv ID（可选）",
    "issn_isbn": "ISSN/ISBN（可选）",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL（可选）",
    "file_key": "PDF文件键（可选）"
}
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "论文ID",
        "created_by_admin_id": "创建者ID",
        "visibility": "可见性",
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 2. 获取公共论文详情

**接口**: `GET /api/v1/public-papers/{paper_id}`

**权限**:
- 已发布论文：所有用户可访问
- 草稿/隐藏论文：仅管理员可访问

**功能**: 获取论文完整内容（PaperContent），包括元数据、摘要、关键词、章节、参考文献和附件

**响应**:
```json
{
    "success": true,
    "data": {
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "doi": "DOI号",
            "article_type": "journal/conference/preprint",
            "sci_quartile": "Q1/Q2/Q3/Q4",
            "cas_quartile": "1区/2区/3区/4区",
            "ccf_rank": "A/B/C",
            "impact_factor": 5.2,
            "language": "en/zh",
            "page_count": 10,
            "arxiv_id": "arXiv ID",
            "issn_isbn": "ISSN/ISBN",
            "categories": ["类别1", "类别2"],
            "source_url": "来源URL",
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "sections": [
            {
                "id": "章节ID",
                "number": "1.1",
                "title": "章节标题",
                "title_zh": "中文章节标题",
                "blocks": [
                    // 内容块数组
                ]
            }
        ],
        "appendix_sections": [
            // 附录章节数组
        ],
        "references": {
            "raw": [
                {"content": "原始参考文献条目1"}
            ],
            "structured": [
                {
                    "id": "ref_id_1",
                    "raw": "原始参考文献",
                    "authors": ["作者1", "作者2"],
                    "title": "论文标题",
                    "year": 2023,
                    "doi": "DOI号",
                    "url": "链接地址"
                }
            ]
        },
        "attachments": {
            "pdf": {
                "url": "PDF文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "markdown": {
                "url": "Markdown文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "content_list": {
                "url": "内容列表JSON URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "model": {
                "url": "模型文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "layout": {
                "url": "布局文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            }
        },
        "parse_status": {
            "status": "解析状态",
            "progress": 50,
            "message": "解析消息"
        },
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 3. 获取公共论文管理员详情

**接口**: `GET /api/v1/public-papers/admin/{paper_id}`

**权限**: 系统管理员、图书管理员

**功能**: 获取论文完整内容，包括所有管理属性（如可见性状态等）

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "论文ID",
        "created_by_admin_id": "创建者ID",
        "visibility": "可见性（draft/published/hidden）",
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "sections": [
            {
                "id": "章节ID",
                "number": "1.1",
                "title": "章节标题",
                "title_zh": "中文章节标题",
                "blocks": [
                    // 内容块数组
                ]
            }
        ],
        "appendix_sections": [
            // 附录章节数组
        ],
        "references": {
            "raw": [
                {"content": "原始参考文献条目1"}
            ],
            "structured": [
                {
                    "id": "ref_id_1",
                    "raw": "原始参考文献",
                    "authors": ["作者1", "作者2"],
                    "title": "论文标题",
                    "year": 2023,
                    "doi": "DOI号",
                    "url": "链接地址"
                }
            ]
        },
        "attachments": {
            "pdf": {
                "url": "PDF文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "markdown": {
                "url": "Markdown文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "content_list": {
                "url": "内容列表JSON URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "model": {
                "url": "模型文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "layout": {
                "url": "布局文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            }
        },
        "parse_status": {
            "status": "解析状态",
            "progress": 50,
            "message": "解析消息"
        },
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 4. 获取已发布的公共论文列表

**接口**: `GET /api/v1/public-papers`

**权限**: 无需认证，所有用户可访问

**查询参数**:
- `query`: 搜索关键词（可选）
- `start_year`: 开始年份（可选）
- `end_year`: 结束年份（可选）
- `tags`: 标签列表，逗号分隔（可选）
- `page`: 页码（默认1）
- `per_page`: 每页数量（默认20，最大100）
- `sort_by`: 排序字段（默认createdAt）
- `sort_order`: 排序方向（默认desc）

**响应**:
```json
{
    "success": true,
    "data": {
        "items": [论文对象列表],
        "total": 总数量,
        "page": 当前页码,
        "per_page": 每页数量,
        "pages": 总页数,
        "has_prev": 是否有上一页,
        "has_next": 是否有下一页
    }
}
```

### 5. 更新公共论文元数据（不含摘要和关键词）

**接口**: `PUT /api/v1/public-papers/<paper_id>/metadata`

**权限**:
- 公共论文：系统管理员、图书管理员
- 用户论文：论文所有者或管理员

**请求体**:
```json
{
    "title": "论文标题",
    "title_zh": "中文标题",
    "authors": [
        {
            "name": "作者名",
            "affiliation": "机构",
            "email": "邮箱"
        }
    ],
    "year": 2023,
    "publication": "期刊/会议名称",
    "doi": "DOI号",
    "article_type": "journal/conference/preprint",
    "sci_quartile": "Q1/Q2/Q3/Q4",
    "cas_quartile": "1区/2区/3区/4区",
    "ccf_rank": "A/B/C",
    "impact_factor": 5.2,
    "language": "en/zh",
    "page_count": 10,
    "arxiv_id": "arXiv ID",
    "issn_isbn": "ISSN/ISBN",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL",
    "tags": ["标签1", "标签2"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "元数据更新成功",
    "data": {
        "metadata": {
            // 更新后的完整元数据
        }
    }
}
```

### 6. 更新公共论文摘要和关键词

**接口**: `PUT /api/v1/public-papers/<paper_id>/abstract-keywords`

**权限**:
- 公共论文：系统管理员、图书管理员
- 用户论文：论文所有者或管理员

**请求体**:
```json
{
    "abstract": {
        "en": "英文摘要",
        "zh": "中文摘要"
    },
    "keywords": ["关键词1", "关键词2", "关键词3"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "摘要和关键词更新成功",
    "data": {
        "abstract": {
            "en": "英文摘要",
            "zh": "中文摘要"
        },
        "keywords": ["关键词1", "关键词2", "关键词3"]
    }
}
```

### 7. 删除公共论文

**接口**: `DELETE /api/v1/public-papers/{paper_id}`

**权限**: 系统管理员、图书管理员

**响应**:
```json
{
    "success": true,
    "message": "公共论文删除成功"
}
```

## 用户论文API

### 1. 创建用户论文

**接口**: `POST /api/v1/user-papers`

**权限**: 登录用户

**请求体**:
```json
{
    "title": "论文标题",
    "authors": [
        {
            "name": "作者名",
            "affiliation": "机构（可选）",
            "email": "邮箱（可选）"
        }
    ],
    "year": 2023,
    "publication": "期刊/会议名称（可选）",
    "tags": ["标签1", "标签2"],
    "custom_tags": ["自定义标签1", "自定义标签2"],
    "remarks": "备注（可选）",
    "abstract": {"en": "英文摘要", "zh": "中文摘要"},
    "keywords": ["关键词1", "关键词2"],
    "doi": "DOI（可选）",
    "article_type": "journal/conference/preprint（可选）",
    "sci_quartile": "Q1/Q2/Q3/Q4（可选）",
    "cas_quartile": "1区/2区/3区/4区（可选）",
    "ccf_rank": "A/B/C（可选）",
    "impact_factor": 5.2,
    "language": "en/zh",
    "page_count": 10,
    "arxiv_id": "arXiv ID（可选）",
    "issn_isbn": "ISSN/ISBN（可选）",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL（可选）",
    "file_key": "PDF文件键（可选）"
}
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "论文ID",
        "user_id": "用户ID",
        "source_public_paper_id": null,
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "custom_tags": ["自定义标签1", "自定义标签2"],
        "reading_status": "阅读状态",
        "priority": "优先级",
        "remarks": "备注",
        "is_favorite": false,
        "rating": null,
        "note_count": null,
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 2. 从公共论文创建用户论文

**接口**: `POST /api/v1/user-papers/from-public/{public_paper_id}`

**权限**: 登录用户

**请求体**:
```json
{
    "custom_tags": ["自定义标签1", "自定义标签2"],
    "remarks": "备注（可选）"
}
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "论文ID",
        "user_id": "用户ID",
        "source_public_paper_id": "公共论文ID",
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "custom_tags": ["自定义标签1", "自定义标签2"],
        "reading_status": "阅读状态",
        "priority": "优先级",
        "remarks": "备注",
        "is_favorite": false,
        "rating": null,
        "note_count": null,
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 3. 获取用户论文详情

**接口**: `GET /api/v1/user-papers/{paper_id}`

**权限**: 登录用户（只能查看自己的论文）

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "论文ID",
        "user_id": "用户ID",
        "source_public_paper_id": "公共论文ID",
        "metadata": {
            "title": "标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "publication": "期刊/会议",
            "year": 2023,
            "tags": ["标签1", "标签2"]
        },
        "abstract": {"en": "英文摘要", "zh": "中文摘要"},
        "keywords": ["关键词1", "关键词2"],
        "custom_tags": ["自定义标签1", "自定义标签2"],
        "reading_status": "阅读状态",
        "priority": "优先级",
        "reading_position_block_id": "阅读位置块ID",
        "total_reading_time_sec": 0,
        "last_read_time": "最后阅读时间",
        "remarks": "备注",
        "is_favorite": false,
        "rating": null,
        "note_count": null,
        "parse_status": {
            "status": "解析状态",
            "progress": 50,
            "message": "解析消息"
        },
        "created_at": "创建时间",
        "updated_at": "更新时间"
    }
}
```

### 4. 获取用户论文列表

**接口**: `GET /api/v1/user-papers`

**权限**: 登录用户（只能查看自己的论文）

**查询参数**:
- `query`: 搜索关键词（可选）
- `reading_status`: 阅读状态过滤（unread/reading/finished，可选）
- `priority`: 优先级过滤（high/medium/low，可选）
- `tags`: 标签列表，逗号分隔（可选）
- `is_favorite`: 是否收藏过滤（true/false，可选）
- `page`: 页码（默认1）
- `per_page`: 每页数量（默认20，最大100）
- `sort_by`: 排序字段（默认createdAt）
- `sort_order`: 排序方向（默认desc）

**响应**:
```json
{
    "success": true,
    "data": {
        "items": [论文对象列表],
        "total": 总数量,
        "page": 当前页码,
        "per_page": 每页数量,
        "pages": 总页数,
        "has_prev": 是否有上一页,
        "has_next": 是否有下一页
    }
}
```

### 5. 更新用户论文元数据（不含摘要和关键词）

**接口**: `PUT /api/v1/user-papers/<paper_id>/metadata`

**权限**: 登录用户（只能修改自己的论文）或管理员

**请求体**:
```json
{
    "title": "论文标题",
    "title_zh": "中文标题",
    "authors": [
        {
            "name": "作者名",
            "affiliation": "机构",
            "email": "邮箱"
        }
    ],
    "year": 2023,
    "publication": "期刊/会议名称",
    "doi": "DOI号",
    "article_type": "journal/conference/preprint",
    "sci_quartile": "Q1/Q2/Q3/Q4",
    "cas_quartile": "1区/2区/3区/4区",
    "ccf_rank": "A/B/C",
    "impact_factor": 5.2,
    "language": "en/zh",
    "page_count": 10,
    "arxiv_id": "arXiv ID",
    "issn_isbn": "ISSN/ISBN",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL",
    "tags": ["标签1", "标签2"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "元数据更新成功",
    "data": {
        "metadata": {
            // 更新后的完整元数据
        }
    }
}
```

### 6. 更新用户论文摘要和关键词

**接口**: `PUT /api/v1/user-papers/<paper_id>/abstract-keywords`

**权限**: 登录用户（只能修改自己的论文）或管理员

**请求体**:
```json
{
    "abstract": {
        "en": "英文摘要",
        "zh": "中文摘要"
    },
    "keywords": ["关键词1", "关键词2", "关键词3"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "摘要和关键词更新成功",
    "data": {
        "abstract": {
            "en": "英文摘要",
            "zh": "中文摘要"
        },
        "keywords": ["关键词1", "关键词2", "关键词3"]
    }
}
```

### 7. 删除用户论文

**接口**: `DELETE /api/v1/user-papers/{paper_id}`

**权限**: 登录用户（只能删除自己的论文）

**响应**:
```json
{
    "success": true,
    "message": "用户论文删除成功"
}
```

## 错误码说明

| 错误码 | HTTP状态码 | 说明 |
|--------|------------|------|
| `invalid_request` | 400 | 请求体格式错误或为空 |
| `validation_error` | 400 | 请求参数验证失败 |
| `authentication_error` | 401 | 用户未认证或认证失败 |
| `authorization_error` | 403 | 权限不足 |
| `not_found` | 404 | 资源不存在 |
| `delete_failed` | 500 | 删除操作失败 |
| `internal_error` | 500 | 服务器内部错误 |

## 数据模型说明

### 阅读状态 (ReadingStatus)
- `unread`: 未读
- `reading`: 阅读中
- `finished`: 已读完

### 优先级 (Priority)
- `high`: 高
- `medium`: 中
- `low`: 低

### 可见性 (PublicVisibility)
- `draft`: 草稿
- `published`: 已发布
- `hidden`: 隐藏

### 文章类型 (ArticleType)
- `journal`: 期刊文章
- `conference`: 会议文章
- `preprint`: 预印本
- `book`: 书籍
- `thesis`: 学位论文

### SCI分区 (SciQuartile)
- `Q1`: 一区
- `Q2`: 二区
- `Q3`: 三区
- `Q4`: 四区

### CAS分区 (CasQuartile)
- `1区`: 一区
- `2区`: 二区
- `3区`: 三区
- `4区`: 四区

### CCF评级 (CcfRank)
- `A`: A类
- `B`: B类
- `C`: C类

## 内容管理API

### 1. 获取用户论文内容

**接口**: `GET /api/v1/user-papers/{paper_id}/content`

**权限**: 登录用户（只能查看自己的论文）

**说明**:
- 获取用户论文的完整内容，包括元数据、摘要、关键词、章节、内容块、参考文献和附件
- 这是一个复合接口，返回论文的所有详细信息

**响应**:
```json
{
    "success": true,
    "data": {
        "metadata": {
            // 论文元数据对象
        },
        "abstract": {
            "en": "英文摘要",
            "zh": "中文摘要"
        },
        "keywords": ["关键词1", "关键词2"],
        "sections": [
            {
                "id": "章节ID",
                "number": "1.1",
                "title": "章节标题",
                "title_zh": "中文章节标题",
                "blocks": [
                    // 内容块对象数组
                ]
            }
        ],
        "appendix_sections": [
            // 附录章节数组
        ],
        "references": {
            "raw": [
                {
                    "content": "原始参考文献条目1"
                }
            ],
            "structured": [
                {
                    "id": "ref_id_1",
                    "raw": "原始参考文献",
                    "authors": ["作者1", "作者2"],
                    "title": "论文标题",
                    "year": 2023,
                    "doi": "DOI号",
                    "url": "链接地址"
                }
            ]
        },
        "attachments": {
            "pdf": {
                "url": "PDF文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "markdown": {
                "url": "Markdown文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "content_list": {
                "url": "内容列表JSON URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "model": {
                "url": "模型文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "layout": {
                "url": "布局文件URL",
                "key": "文件键",
                "size": 1024,
                "uploaded_at": "2023-12-06T12:00:00Z"
            },
            "extra": {}
        },
        "extra": {}
    }
}
```

### 2. 更新用户论文内容

**接口**: `PUT /api/v1/user-papers/{paper_id}/content`

**权限**: 登录用户（只能更新自己的论文）

**请求体**:
```json
{
    "abstract": {
        "en": "更新的英文摘要",
        "zh": "更新的中文摘要"
    },
    "keywords": ["更新的关键词1", "更新的关键词2"],
    "sections": [
        // 更新的章节数组
    ],
    "appendix_sections": [
        // 更新的附录章节数组
    ]
}
```

**响应**:
```json
{
    "success": true,
    "message": "论文内容更新成功",
    "data": {
        // 更新后的完整论文内容对象
    }
}
```

## 元数据管理API

### 1. 更新用户论文元数据（不包括摘要和关键词）

**接口**: `PUT /api/v1/user-papers/{paper_id}/metadata`

**权限**: 登录用户（只能更新自己的论文）

**请求体**:
```json
{
    "title": "论文标题",
    "title_zh": "中文标题",
    "authors": [
        {
            "name": "作者名",
            "affiliation": "机构",
            "email": "邮箱"
        }
    ],
    "year": 2023,
    "publication": "期刊/会议名称",
    "doi": "DOI号",
    "article_type": "journal/conference/preprint",
    "sci_quartile": "Q1/Q2/Q3/Q4",
    "cas_quartile": "1区/2区/3区/4区",
    "ccf_rank": "A/B/C",
    "impact_factor": 5.2,
    "language": "en/zh",
    "page_count": 10,
    "arxiv_id": "arXiv ID",
    "issn_isbn": "ISSN/ISBN",
    "categories": ["类别1", "类别2"],
    "source_url": "来源URL",
    "tags": ["标签1", "标签2"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "元数据更新成功",
    "data": {
        "metadata": {
            // 更新后的完整元数据对象
        }
    }
}
```

### 2. 更新用户论文摘要和关键词

**接口**: `PUT /api/v1/user-papers/{paper_id}/abstract-keywords`

**权限**: 登录用户（只能更新自己的论文）

**请求体**:
```json
{
    "abstract": {
        "en": "英文摘要",
        "zh": "中文摘要"
    },
    "keywords": ["关键词1", "关键词2", "关键词3"]
}
```

**响应**:
```json
{
    "success": true,
    "message": "摘要和关键词更新成功",
    "data": {
        "abstract": {
            "en": "英文摘要",
            "zh": "中文摘要"
        },
        "keywords": ["关键词1", "关键词2", "关键词3"]
    }
}
```

## 章节管理API

### 1. 创建用户论文章节

**接口**: `POST /api/v1/user-papers/{paper_id}/sections`

**权限**: 登录用户（只能修改自己的论文）

**请求体**:
```json
{
    "id": "前端生成的UUID",
    "number": "1.1",
    "title": "章节标题",
    "title_zh": "中文章节标题",
    "position": 2,
    "is_appendix": false
}
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "前端生成的UUID",
        "number": "1.1",
        "title": "章节标题",
        "title_zh": "中文章节标题",
        "blocks": []
    }
}
```

### 2. 更新用户论文章节

**接口**: `PUT /api/v1/user-papers/{paper_id}/sections/{section_id}`

**权限**: 登录用户（只能修改自己的论文）

**请求体**:
```json
{
    "title": "更新后的章节标题",
    "title_zh": "更新后的中文章节标题",
    "number": "1.2"
}
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "section_id",
        "title": "更新后的章节标题",
        "title_zh": "更新后的中文章节标题",
        "number": "1.2",
        "blocks": []
    }
}
```

### 3. 删除用户论文章节

**接口**: `DELETE /api/v1/user-papers/{paper_id}/sections/{section_id}`

**权限**: 登录用户（只能修改自己的论文）

**响应**:
```json
{
    "success": true,
    "message": "章节删除成功"
}
```

## 内容块管理API

### 1. 创建用户论文内容块

**接口**: `POST /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks`

**权限**: 登录用户（只能修改自己的论文）

**请求体（JSON格式）**:
```json
{
    "id": "前端生成的UUID",
    "type": "paragraph/heading/figure/table/math/code/ordered-list/unordered-list/quote/divider",
    "position": 3,
    "content": {
        // 根据不同类型的块，包含不同的字段
    }
}
```

**请求体（multipart/form-data格式，用于图片块）**:
```
block_data: {
    "id": "前端生成的UUID",
    "type": "figure",
    "alt": "图片描述",
    "caption": {
        "en": [{"type": "text", "content": "Figure caption"}],
        "zh": [{"type": "text", "content": "图片标题"}]
    },
    "width": "100%",
    "height": "auto",
    "position": 3
}
file: [图片文件]
```

**响应**:
```json
{
    "success": true,
    "message": "内容块创建成功",
    "data": {
        "id": "前端生成的UUID",
        "type": "paragraph",
        // 其他块属性
    }
}
```

### 2. 更新用户论文内容块

**接口**: `PUT /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`

**权限**: 登录用户（只能修改自己的论文）

**请求体（JSON格式）**:
```json
{
    // 根据块类型，包含需要更新的字段
}
```

**请求体（multipart/form-data格式，用于图片块）**:
```
block_data: {
    "alt": "更新的图片描述",
    "caption": {
        "en": [{"type": "text", "content": "Updated Figure caption"}],
        "zh": [{"type": "text", "content": "更新的图片标题"}]
    },
    "width": "80%",
    "height": "auto"
}
file: [新的图片文件，可选]
```

**响应**:
```json
{
    "success": true,
    "data": {
        "id": "block_id",
        "type": "paragraph",
        // 更新后的块属性
    }
}
```

### 3. 删除用户论文内容块

**接口**: `DELETE /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`

**权限**: 登录用户（只能修改自己的论文）

**响应**:
```json
{
    "success": true,
    "message": "内容块删除成功"
}
```

## 参考文献管理API

### 1. 更新用户论文参考文献

**接口**: `PUT /api/v1/references/user/{paper_id}/references`

**权限**: 登录用户（只能修改自己的论文）

**请求体**:
```json
{
    "raw": [
        {
            "content": "原始参考文献条目1"
        },
        {
            "content": "原始参考文献条目2"
        }
    ],
    "structured": [
        {
            "id": "ref_id_1",
            "raw": "原始参考文献",
            "authors": ["作者1", "作者2"],
            "title": "论文标题",
            "year": 2023,
            "doi": "DOI号",
            "url": "链接地址"
        }
    ]
}
```

**响应**:
```json
{
    "success": true,
    "message": "参考文献更新成功",
    "data": {
        "raw": [
            {
                "content": "原始参考文献条目1"
            }
        ],
        "structured": [
            {
                "id": "ref_id_1",
                "raw": "原始参考文献",
                "authors": ["作者1", "作者2"],
                "title": "论文标题",
                "year": 2023,
                "doi": "DOI号",
                "url": "链接地址"
            }
        ]
    }
}
```

## 测试用例

### 测试公共论文示例

以下是一个完整的测试用公共论文示例，包含所有必要属性：

```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "created_by_admin_id": "admin123",
    "visibility": "published",
    "metadata": {
        "title": "Deep Learning for Natural Language Processing: Advances and Applications",
        "title_zh": "自然语言处理的深度学习：进展与应用",
        "authors": [
            {
                "name": "张三",
                "affiliation": "清华大学计算机科学与技术系",
                "email": "zhangsan@tsinghua.edu.cn"
            },
            {
                "name": "李四",
                "affiliation": "北京大学信息科学技术学院",
                "email": "lisi@pku.edu.cn"
            },
            {
                "name": "John Smith",
                "affiliation": "MIT Computer Science and Artificial Intelligence Laboratory",
                "email": "johnsmith@mit.edu"
            }
        ],
        "publication": "Nature Machine Intelligence",
        "year": 2023,
        "date": "2023-06-15",
        "doi": "10.1038/s42256-023-00678-9",
        "article_type": "journal",
        "sci_quartile": "Q1",
        "cas_quartile": "1区",
        "ccf_rank": "A",
        "impact_factor": 25.8,
        "language": "en",
        "page_count": 18,
        "arxiv_id": "2306.12345",
        "issn_isbn": "2522-5839",
        "categories": ["人工智能", "自然语言处理", "深度学习"],
        "source_url": "https://www.nature.com/articles/s42256-023-00678-9",
        "tags": ["深度学习", "自然语言处理", "Transformer", "BERT", "GPT"],
        "extra": {
            "citation_count": 156,
            "download_count": 2340,
            "research_funding": "国家自然科学基金"
        }
    },
    "abstract": {
        "en": [
            {
                "type": "text",
                "content": "This paper presents a comprehensive review of recent advances in deep learning for natural language processing (NLP). We systematically analyze the evolution from traditional neural networks to transformer-based architectures, including BERT, GPT, and their variants. The paper covers major applications such as machine translation, sentiment analysis, question answering, and text generation. We also discuss current challenges and future research directions in the field, including multimodal learning, few-shot learning, and ethical considerations in large language models."
            }
        ],
        "zh": [
            {
                "type": "text",
                "content": "本文全面综述了深度学习在自然语言处理领域的最新进展。我们系统分析了从传统神经网络到基于Transformer架构的演进过程，包括BERT、GPT及其变体。论文涵盖了机器翻译、情感分析、问答系统和文本生成等主要应用。我们还讨论了该领域当前的挑战和未来的研究方向，包括多模态学习、少样本学习和大型语言模型中的伦理考虑。"
            }
        ]
    },
    "keywords": [
        "Deep Learning",
        "Natural Language Processing",
        "Transformer",
        "BERT",
        "GPT",
        "Machine Translation",
        "Sentiment Analysis"
    ],
    "parse_status": {
        "status": "completed",
        "progress": 100,
        "message": "论文解析完成",
        "pdf": {
            "stage": "completed",
            "mineru_task_id": "mineru_task_12345",
            "mineru_state": "done",
            "mineru_progress": {
                "extracted_pages": 18,
                "total_pages": 18
            },
            "artifacts": {
                "markdown_url": "https://storage.example.com/papers/550e8400-e29b-41d4-a716-446655440000/content.md",
                "content_list_json_url": "https://storage.example.com/papers/550e8400-e29b-41d4-a716-446655440000/content.json",
                "raw_zip_url": "https://storage.example.com/papers/550e8400-e29b-41d4-a716-446655440000/raw.zip"
            },
            "translation": {
                "enabled": true,
                "status": "completed",
                "current_section_index": 8,
                "current_block_index": 45,
                "total_sections": 8,
                "total_blocks": 45
            }
        },
        "extra": {}
    },
    "attachments": {},
    "created_at": "2023-12-06T10:30:00Z",
    "updated_at": "2023-12-06T15:45:00Z"
}
```

### 创建测试公共论文的API调用示例

```bash
curl -X POST http://localhost:8000/api/v1/public-papers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "title": "Deep Learning for Natural Language Processing: Advances and Applications",
    "title_zh": "自然语言处理的深度学习：进展与应用",
    "authors": [
        {
            "name": "张三",
            "affiliation": "清华大学计算机科学与技术系",
            "email": "zhangsan@tsinghua.edu.cn"
        },
        {
            "name": "李四",
            "affiliation": "北京大学信息科学技术学院",
            "email": "lisi@pku.edu.cn"
        },
        {
            "name": "John Smith",
            "affiliation": "MIT Computer Science and Artificial Intelligence Laboratory",
            "email": "johnsmith@mit.edu"
        }
        
        
        ## 公共论文章节管理API
        
        ### 1. 创建公共论文章节
        
        **接口**: `POST /api/v1/public-papers/{paper_id}/sections`
        
        **权限**: 系统管理员、图书管理员
        
        **请求体**:
        ```json
        {
            "id": "前端生成的UUID",
            "number": "1.1",
            "title": "章节标题",
            "title_zh": "中文章节标题",
            "position": 2,
            "is_appendix": false
        }
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "前端生成的UUID",
                "number": "1.1",
                "title": "章节标题",
                "title_zh": "中文章节标题",
                "blocks": []
            }
        }
        ```
        
        ### 2. 更新公共论文章节
        
        **接口**: `PUT /api/v1/public-papers/{paper_id}/sections/{section_id}`
        
        **权限**: 系统管理员、图书管理员
        
        **请求体**:
        ```json
        {
            "title": "更新后的章节标题",
            "title_zh": "更新后的中文章节标题",
            "number": "1.2"
        }
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "section_id",
                "title": "更新后的章节标题",
                "title_zh": "更新后的中文章节标题",
                "number": "1.2",
                "blocks": []
            }
        }
        ```
        
        ### 3. 删除公共论文章节
        
        **接口**: `DELETE /api/v1/public-papers/{paper_id}/sections/{section_id}`
        
        **权限**: 系统管理员、图书管理员
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "公共论文章节删除成功"
        }
        ```
        
        ## 公共论文内容块管理API
        
        ### 1. 创建公共论文内容块
        
        **接口**: `POST /api/v1/public-papers/{paper_id}/sections/{section_id}/blocks`
        
        **权限**: 系统管理员、图书管理员
        
        **请求体（JSON格式）**:
        ```json
        {
            "id": "前端生成的UUID",
            "type": "paragraph/heading/figure/table/math/code/ordered-list/unordered-list/quote/divider",
            "position": 3,
            "content": {
                // 根据不同类型的块，包含不同的字段
            }
        }
        ```
        
        **请求体（multipart/form-data格式，用于图片块）**:
        ```
        block_data: {
            "id": "前端生成的UUID",
            "type": "figure",
            "alt": "图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Figure caption"}],
                "zh": [{"type": "text", "content": "图片标题"}]
            },
            "width": "100%",
            "height": "auto",
            "position": 3
        }
        file: [图片文件]
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "公共论文内容块创建成功",
            "data": {
                "id": "前端生成的UUID",
                "type": "paragraph",
                // 其他块属性
            }
        }
        ```
        
        ### 2. 更新公共论文内容块
        
        **接口**: `PUT /api/v1/public-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`
        
        **权限**: 系统管理员、图书管理员
        
        **请求体（JSON格式）**:
        ```json
        {
            // 根据块类型，包含需要更新的字段
        }
        ```
        
        **请求体（multipart/form-data格式，用于图片块）**:
        ```
        block_data: {
            "alt": "更新的图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Updated Figure caption"}],
                "zh": [{"type": "text", "content": "更新的图片标题"}]
            },
            "width": "80%",
            "height": "auto"
        }
        file: [新的图片文件，可选]
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "block_id",
                "type": "paragraph",
                // 更新后的块属性
            }
        }
        ```
        
        ### 3. 删除公共论文内容块
        
        **接口**: `DELETE /api/v1/public-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`
        
        **权限**: 系统管理员、图书管理员
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "公共论文内容块删除成功"
        }
        ```
        
        ## 用户论文章节管理API
        
        ### 1. 创建用户论文章节
        
        **接口**: `POST /api/v1/user-papers/{paper_id}/sections`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **请求体**:
        ```json
        {
            "id": "前端生成的UUID",
            "number": "1.1",
            "title": "章节标题",
            "title_zh": "中文章节标题",
            "position": 2,
            "is_appendix": false
        }
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "前端生成的UUID",
                "number": "1.1",
                "title": "章节标题",
                "title_zh": "中文章节标题",
                "blocks": []
            }
        }
        ```
        
        ### 2. 更新用户论文章节
        
        **接口**: `PUT /api/v1/user-papers/{paper_id}/sections/{section_id}`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **请求体**:
        ```json
        {
            "title": "更新后的章节标题",
            "title_zh": "更新后的中文章节标题",
            "number": "1.2"
        }
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "section_id",
                "title": "更新后的章节标题",
                "title_zh": "更新后的中文章节标题",
                "number": "1.2",
                "blocks": []
            }
        }
        ```
        
        ### 3. 删除用户论文章节
        
        **接口**: `DELETE /api/v1/user-papers/{paper_id}/sections/{section_id}`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "用户论文章节删除成功"
        }
        ```
        
        ## 用户论文内容块管理API
        
        ### 1. 创建用户论文内容块
        
        **接口**: `POST /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **请求体（JSON格式）**:
        ```json
        {
            "id": "前端生成的UUID",
            "type": "paragraph/heading/figure/table/math/code/ordered-list/unordered-list/quote/divider",
            "position": 3,
            "content": {
                // 根据不同类型的块，包含不同的字段
            }
        }
        ```
        
        **请求体（multipart/form-data格式，用于图片块）**:
        ```
        block_data: {
            "id": "前端生成的UUID",
            "type": "figure",
            "alt": "图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Figure caption"}],
                "zh": [{"type": "text", "content": "图片标题"}]
            },
            "width": "100%",
            "height": "auto",
            "position": 3
        }
        file: [图片文件]
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "用户论文内容块创建成功",
            "data": {
                "id": "前端生成的UUID",
                "type": "paragraph",
                // 其他块属性
            }
        }
        ```
        
        ### 2. 更新用户论文内容块
        
        **接口**: `PUT /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **请求体（JSON格式）**:
        ```json
        {
            // 根据块类型，包含需要更新的字段
        }
        ```
        
        **请求体（multipart/form-data格式，用于图片块）**:
        ```
        block_data: {
            "alt": "更新的图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Updated Figure caption"}],
                "zh": [{"type": "text", "content": "更新的图片标题"}]
            },
            "width": "80%",
            "height": "auto"
        }
        file: [新的图片文件，可选]
        ```
        
        **响应**:
        ```json
        {
            "success": true,
            "data": {
                "id": "block_id",
                "type": "paragraph",
                // 更新后的块属性
            }
        }
        ```
        
        ### 3. 删除用户论文内容块
        
        **接口**: `DELETE /api/v1/user-papers/{paper_id}/sections/{section_id}/blocks/{block_id}`
        
        **权限**: 登录用户（只能修改自己的论文）
        
        **响应**:
        ```json
        {
            "success": true,
            "message": "用户论文内容块删除成功"
        }
        ```
    ],
    "year": 2023,
    "publication": "Nature Machine Intelligence",
    "date": "2023-06-15",
    "doi": "10.1038/s42256-023-00678-9",
    "article_type": "journal",
    "sci_quartile": "Q1",
    "cas_quartile": "1区",
    "ccf_rank": "A",
    "impact_factor": 25.8,
    "language": "en",
    "page_count": 18,
    "arxiv_id": "2306.12345",
    "issn_isbn": "2522-5839",
    "categories": ["人工智能", "自然语言处理", "深度学习"],
    "source_url": "https://www.nature.com/articles/s42256-023-00678-9",
    "tags": ["深度学习", "自然语言处理", "Transformer", "BERT", "GPT"],
    "visibility": "published",
    "abstract": {
        "en": "This paper presents a comprehensive review of recent advances in deep learning for natural language processing (NLP). We systematically analyze the evolution from traditional neural networks to transformer-based architectures, including BERT, GPT, and their variants.",
        "zh": "本文全面综述了深度学习在自然语言处理领域的最新进展。我们系统分析了从传统神经网络到基于Transformer架构的演进过程，包括BERT、GPT及其变体。"
    },
    "keywords": [
        "Deep Learning",
        "Natural Language Processing",
        "Transformer",
        "BERT",
        "GPT"
    ]
}'
```