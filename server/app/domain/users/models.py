"""
用户域模型：定义用户账号、个人信息与统计的数据模型

功能：
- 用户（User）定义
- 用户资料（UserProfile）定义
- 用户统计（UserStats）定义
- 勋章（Badge）和用户勋章（UserBadge）定义
- 用户关系（UserRelation）定义

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 敏感信息（如密码哈希）要有适当处理
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, validator, EmailStr

from app.core.typing import ID, ISODateTime


class UserRole:
    """用户角色常量"""
    SYSTEM_ADMIN = "system-admin"
    LIBRARY_ADMIN = "library-admin"
    USER = "user"


class UserStatus:
    """用户状态常量"""
    ACTIVE = "active"
    DISABLED = "disabled"
    PENDING = "pending"
    DELETED = "deleted"


class UserProfile(BaseModel):
    """用户资料"""
    nickname: str
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    organization: Optional[str] = None
    research_areas: List[str] = []
    homepage_url: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('nickname')
    def validate_nickname(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('昵称不能为空')
        if len(v) > 50:
            raise ValueError('昵称长度不能超过50个字符')
        return v.strip()

    @validator('avatar_url')
    def validate_avatar_url(cls, v):
        if v and len(v) > 500:
            raise ValueError('头像URL长度不能超过500个字符')
        return v

    @validator('bio')
    def validate_bio(cls, v):
        if v and len(v) > 1000:
            raise ValueError('个人简介长度不能超过1000个字符')
        return v

    @validator('homepage_url')
    def validate_homepage_url(cls, v):
        if v and len(v) > 500:
            raise ValueError('个人主页URL长度不能超过500个字符')
        return v


class UserStats(BaseModel):
    """用户统计信息"""
    total_papers_read: int = 0
    total_reading_time_sec: int = 0
    total_notes_count: int = 0
    last_active_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('total_papers_read', 'total_reading_time_sec', 'total_notes_count')
    def validate_non_negative(cls, v):
        if v < 0:
            raise ValueError('统计值不能为负数')
        return v


class User(BaseModel):
    """用户"""
    id: ID
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    password_hash: Optional[str] = None
    password_salt: Optional[str] = None
    role: str = UserRole.USER
    status: str = UserStatus.ACTIVE
    profile: UserProfile
    stats: UserStats = UserStats()
    created_at: ISODateTime
    updated_at: ISODateTime
    last_login_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('username')
    def validate_username(cls, v):
        if v:
            v = v.strip()
            if len(v) < 3 or len(v) > 30:
                raise ValueError('用户名长度必须在3-30个字符之间')
            if not v.replace('_', '').replace('-', '').isalnum():
                raise ValueError('用户名只能包含字母、数字、下划线和连字符')
        return v

    @validator('phone')
    def validate_phone(cls, v):
        if v and len(v) > 20:
            raise ValueError('电话号码长度不能超过20个字符')
        return v

    @validator('role')
    def validate_role(cls, v):
        allowed = [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN, UserRole.USER]
        # 向后兼容：支持旧的 'admin' 值，自动转换为 'library-admin'
        if v == 'admin':
            return UserRole.LIBRARY_ADMIN
        if v not in allowed:
            raise ValueError(f'角色必须是以下值之一: {allowed}')
        return v

    @validator('status')
    def validate_status(cls, v):
        allowed = [UserStatus.ACTIVE, UserStatus.DISABLED, UserStatus.PENDING, UserStatus.DELETED]
        if v not in allowed:
            raise ValueError(f'状态必须是以下值之一: {allowed}')
        return v


class Badge(BaseModel):
    """勋章"""
    id: ID
    code: str  # e.g. 'READ_10_PAPERS'
    name: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None

    @validator('code')
    def validate_code(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('勋章代码不能为空')
        if len(v) > 50:
            raise ValueError('勋章代码长度不能超过50个字符')
        return v.strip().upper()

    @validator('name')
    def validate_name(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('勋章名称不能为空')
        if len(v) > 100:
            raise ValueError('勋章名称长度不能超过100个字符')
        return v.strip()


class UserBadge(BaseModel):
    """用户勋章"""
    id: ID
    user_id: ID
    badge_id: ID
    granted_at: ISODateTime
    extra: Optional[Dict[str, Any]] = None


class UserRelation(BaseModel):
    """用户关系（预留）"""
    id: ID
    from_user_id: ID
    to_user_id: ID
    type: str  # 未来可定义 'follow' | 'friend' 等
    created_at: ISODateTime
    extra: Optional[Dict[str, Any]] = None

    @validator('type')
    def validate_type(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('关系类型不能为空')
        if len(v) > 50:
            raise ValueError('关系类型长度不能超过50个字符')
        return v.strip()