"""
注释域模型：定义块级笔记和全局笔记的数据模型

功能：
- 块级笔记（BlockNote）定义
- 全局笔记（GlobalNote）定义

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 笔记内容使用富文本结构
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator

from app.core.typing import ID, ISODateTime
from app.domain.papers.models import InlineNode


class BlockNote(BaseModel):
    """块级笔记"""
    id: ID
    user_id: ID
    user_paper_id: ID
    block_id: ID
    content: List[InlineNode] = []
    created_at: ISODateTime
    updated_at: ISODateTime
    deleted_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None

    @field_validator('content')
    @classmethod
    def validate_content(cls, v):
        if not v:
            raise ValueError('笔记内容不能为空')
        return v

    @field_validator('user_id', 'user_paper_id', 'block_id')
    @classmethod
    def validate_ids(cls, v):
        if not v:
            raise ValueError('ID字段不能为空')
        return v


class GlobalNote(BaseModel):
    """全局笔记"""
    id: ID
    user_id: ID
    user_paper_id: ID
    title: Optional[str] = None
    content: List[InlineNode] = []
    created_at: ISODateTime
    updated_at: ISODateTime
    deleted_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None

    @field_validator('content')
    @classmethod
    def validate_content(cls, v):
        if not v:
            raise ValueError('笔记内容不能为空')
        return v

    @field_validator('title')
    @classmethod
    def validate_title(cls, v):
        if v and len(v) > 200:
            raise ValueError('笔记标题长度不能超过200个字符')
        return v.strip() if v else None

    @field_validator('user_id', 'user_paper_id')
    @classmethod
    def validate_ids(cls, v):
        if not v:
            raise ValueError('ID字段不能为空')
        return v