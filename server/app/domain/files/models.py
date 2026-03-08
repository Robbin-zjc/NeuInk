"""
文件域模型：定义文件存储和获取的数据模型

功能：
- 文件存储相关模型定义
- 文件获取API模型定义
- 文件元数据管理

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 文件路径使用相对路径
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, field_validator

from app.core.typing import ISODateTime


class FileMetadata(BaseModel):
    """文件元数据"""
    url: str
    key: str
    size: int
    content_type: str
    uploaded_at: ISODateTime
    filename: Optional[str] = None
    description: Optional[str] = None

    @field_validator('url', 'key')
    @classmethod
    def validate_required_fields(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('URL和Key字段不能为空')
        return v.strip()

    @field_validator('size')
    @classmethod
    def validate_size(cls, v):
        if v < 0:
            raise ValueError('文件大小不能为负数')
        return v

    @field_validator('content_type')
    @classmethod
    def validate_content_type(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('内容类型不能为空')
        return v.strip()

    @field_validator('filename', 'description')
    @classmethod
    def validate_optional_fields(cls, v):
        if v and len(v.strip()) == 0:
            return None
        return v.strip() if v else None


class FileAccessRequest(BaseModel):
    """文件访问请求"""
    file_key: str
    permission_check: bool = True

    @field_validator('file_key')
    @classmethod
    def validate_file_key(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('文件Key不能为空')
        return v.strip()


class FileAccessResponse(BaseModel):
    """文件访问响应"""
    success: bool
    file: Optional[FileMetadata] = None
    error: Optional[str] = None

    @field_validator('error')
    @classmethod
    def validate_error(cls, v, info):
        if 'success' in info.data:
            success = info.data['success']
            if success and v:
                raise ValueError('成功时不能有错误信息')
            if not success and not v:
                raise ValueError('失败时必须有错误信息')
        return v


class FileTypeSupport(BaseModel):
    """文件类型支持"""
    pdf: bool = True
    image: bool = True
    markdown: bool = True
    text: bool = True

    @classmethod
    def get_supported_types(cls):
        """获取支持的文件类型列表"""
        types = []
        if cls.pdf:
            types.append('pdf')
        if cls.image:
            types.extend(['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'])
        if cls.markdown:
            types.append('md')
        if cls.text:
            types.extend(['txt', 'csv'])
        if cls.structured:
            types.extend(['json', 'yaml', 'yml', 'xml'])
        return types