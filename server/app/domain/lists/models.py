"""
清单与分享域模型：定义PaperList和Share的数据模型

功能：
- 清单（PaperList）定义
- 清单项（PaperListItem）定义
- 分享（Share）定义
- 用户论文分享（UserPaperShare）定义

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 分享权限使用枚举值
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, validator

from app.core.typing import ID, ISODateTime


class ListVisibility:
    """清单可见性常量"""
    PRIVATE = "private"
    FRIENDS = "friends"
    PUBLIC = "public"


class ShareAccessMode:
    """分享访问模式常量"""
    VIEW = "view"
    COPY = "copy"


class ShareIncludeNotesMode:
    """分享包含笔记模式常量"""
    NONE = "none"
    OWNER_NOTES = "owner-notes"


class PaperList(BaseModel):
    """论文清单"""
    id: ID
    owner_user_id: ID
    name: str
    description: Optional[str] = None
    visibility: str = ListVisibility.PRIVATE
    cover_image_url: Optional[str] = None
    tags: List[str] = []
    is_pinned: Optional[bool] = False
    created_at: ISODateTime
    updated_at: ISODateTime
    deleted_at: Optional[ISODateTime] = None
    paper_count: Optional[int] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('name')
    def validate_name(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('清单名称不能为空')
        if len(v) > 100:
            raise ValueError('清单名称长度不能超过100个字符')
        return v.strip()

    @validator('visibility')
    def validate_visibility(cls, v):
        allowed = [ListVisibility.PRIVATE, ListVisibility.FRIENDS, ListVisibility.PUBLIC]
        if v not in allowed:
            raise ValueError(f'可见性必须是以下值之一: {allowed}')
        return v

    @validator('description')
    def validate_description(cls, v):
        if v and len(v) > 500:
            raise ValueError('清单描述长度不能超过500个字符')
        return v.strip() if v else None

    @validator('tags')
    def validate_tags(cls, v):
        if v and len(v) > 20:
            raise ValueError('标签数量不能超过20个')
        for tag in v:
            if len(tag) > 50:
                raise ValueError('标签长度不能超过50个字符')
        return v


class PaperListItemShareSettings(BaseModel):
    """清单项分享设置"""
    allow_view: bool = True
    allow_copy: bool = True
    include_notes: bool = False
    extra: Optional[Dict[str, Any]] = None


class PaperListItem(BaseModel):
    """清单项"""
    id: ID
    list_id: ID
    user_paper_id: ID
    added_at: ISODateTime
    order: Optional[int] = None
    share_settings: PaperListItemShareSettings = PaperListItemShareSettings()
    extra: Optional[Dict[str, Any]] = None

    @validator('order')
    def validate_order(cls, v):
        if v is not None and v < 0:
            raise ValueError('排序值不能为负数')
        return v


class ShareTargetType:
    """分享目标类型常量"""
    USER_PAPER = "user-paper"
    PAPER_LIST = "paper-list"


class ShareTargetRef(BaseModel):
    """分享目标引用"""
    type: str
    id: ID

    @validator('type')
    def validate_type(cls, v):
        allowed = [ShareTargetType.USER_PAPER, ShareTargetType.PAPER_LIST]
        if v not in allowed:
            raise ValueError(f'目标类型必须是以下值之一: {allowed}')
        return v


class ShareOptions(BaseModel):
    """分享选项（预留）"""
    password_enabled: Optional[bool] = False
    password_hint: Optional[str] = None
    max_view_count: Optional[int] = None
    valid_from: Optional[ISODateTime] = None
    valid_to: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('max_view_count')
    def validate_max_view_count(cls, v):
        if v is not None and v <= 0:
            raise ValueError('最大查看次数必须大于0')
        return v

    @validator('password_hint')
    def validate_password_hint(cls, v):
        if v and len(v) > 100:
            raise ValueError('密码提示长度不能超过100个字符')
        return v


class Share(BaseModel):
    """分享（清单等通用分享）"""
    id: ID
    owner_user_id: ID
    target: ShareTargetRef
    access_mode: str = ShareAccessMode.VIEW
    include_notes: str = ShareIncludeNotesMode.NONE
    share_token: str
    created_at: ISODateTime
    expired_at: Optional[ISODateTime] = None
    revoked_at: Optional[ISODateTime] = None
    view_count: Optional[int] = 0
    copy_count: Optional[int] = 0
    options: Optional[ShareOptions] = ShareOptions()
    extra: Optional[Dict[str, Any]] = None

    @validator('access_mode')
    def validate_access_mode(cls, v):
        allowed = [ShareAccessMode.VIEW, ShareAccessMode.COPY]
        if v not in allowed:
            raise ValueError(f'访问模式必须是以下值之一: {allowed}')
        return v

    @validator('include_notes')
    def validate_include_notes(cls, v):
        allowed = [ShareIncludeNotesMode.NONE, ShareIncludeNotesMode.OWNER_NOTES]
        if v not in allowed:
            raise ValueError(f'包含笔记模式必须是以下值之一: {allowed}')
        return v

    @validator('share_token')
    def validate_share_token(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('分享令牌不能为空')
        return v.strip()

    @validator('view_count', 'copy_count')
    def validate_counts(cls, v):
        if v is not None and v < 0:
            raise ValueError('统计计数不能为负数')
        return v


class UserPaperShare(BaseModel):
    """用户论文单独分享"""
    id: ID
    owner_user_id: ID
    user_paper_id: ID
    access_mode: str = ShareAccessMode.VIEW
    include_notes: str = ShareIncludeNotesMode.NONE
    allow_copy: bool = True
    allow_download: bool = True
    allow_print: bool = True
    share_token: str
    view_count: int = 0
    copy_count: int = 0
    created_at: ISODateTime
    expired_at: Optional[ISODateTime] = None
    revoked_at: Optional[ISODateTime] = None
    options: Optional[ShareOptions] = ShareOptions()
    extra: Optional[Dict[str, Any]] = None

    @validator('access_mode')
    def validate_access_mode(cls, v):
        allowed = [ShareAccessMode.VIEW, ShareAccessMode.COPY]
        if v not in allowed:
            raise ValueError(f'访问模式必须是以下值之一: {allowed}')
        return v

    @validator('include_notes')
    def validate_include_notes(cls, v):
        allowed = [ShareIncludeNotesMode.NONE, ShareIncludeNotesMode.OWNER_NOTES]
        if v not in allowed:
            raise ValueError(f'包含笔记模式必须是以下值之一: {allowed}')
        return v

    @validator('share_token')
    def validate_share_token(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('分享令牌不能为空')
        return v.strip()

    @validator('view_count', 'copy_count')
    def validate_counts(cls, v):
        if v < 0:
            raise ValueError('统计计数不能为负数')
        return v


class ShareStatistics(BaseModel):
    """分享统计"""
    share_id: ID
    view_count: int
    copy_count: int
    last_viewed_at: Optional[ISODateTime] = None
    last_copied_at: Optional[ISODateTime] = None

    @validator('view_count', 'copy_count')
    def validate_counts(cls, v):
        if v < 0:
            raise ValueError('统计计数不能为负数')
        return v