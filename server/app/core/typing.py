"""
类型定义模块

功能：
- 定义应用程序中使用的通用类型
- 提供类型别名以提高代码可读性
- 定义共享的数据结构

使用规范：
- 所有函数参数和返回值必须有类型注解
- 使用定义的类型别名而不是原始类型
- 时间统一使用ISODateTime格式
- ID统一使用ID类型别名
"""

from typing import NewType, NamedTuple, Optional, Set, Dict, Any, List
from datetime import datetime

# 基础类型别名
ID = NewType("ID", str)  # 实体ID，32位十六进制字符串
ISODateTime = str  # ISO格式时间字符串，如 "2023-10-01T12:00:00Z"

# Actor相关类型
class ShareContext(NamedTuple):
    """分享上下文信息"""
    shareId: str
    shareToken: str
    targetType: str  # 'user-paper' | 'paper-list'
    targetId: str


class Actor(NamedTuple):
    """当前操作者信息"""
    id: Optional[str]  # 登录用户id，匿名/分享访客为None
    role: str  # 'anonymous' | 'user' | 'library-admin' | 'system-admin' | 'share-guest'
    status: Optional[str] = None  # 用户状态：active/disabled/deleted/pending
    permissions: Optional[Set[str]] = None  # 未来可拓展PermissionKey
    share: Optional[ShareContext] = None  # 若通过分享访问，填这里


# 分页相关类型
class PaginationParams(NamedTuple):
    """分页参数"""
    page: int = 1
    per_page: int = 20
    sort_by: Optional[str] = None
    sort_order: str = "desc"  # "asc" | "desc"


class PaginationResult(NamedTuple):
    """分页结果"""
    items: List[Dict[str, Any]]
    total: int
    page: int
    per_page: int
    pages: int


# 文件相关类型
class FileMetadata(NamedTuple):
    """文件元数据"""
    url: str
    key: str
    size: int
    content_type: str
    uploaded_at: ISODateTime


# 错误相关类型
class ErrorDetail(NamedTuple):
    """错误详情"""
    code: str
    message: str
    field: Optional[str] = None


# 常用字典类型
JsonDict = Dict[str, Any]
MetadataDict = Dict[str, Any]