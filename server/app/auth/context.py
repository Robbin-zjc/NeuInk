"""
认证上下文管理模块

功能：
- 当前用户上下文管理
- Actor信息存储和获取
- 请求级别的用户状态

使用规范：
- 使用Flask的g对象存储上下文
- 在请求开始时设置上下文
- 在请求结束时清理上下文
- 提供便捷的上下文访问函数
"""

from typing import Optional
from flask import g

from app.core.typing import Actor


def set_current_actor(actor: Optional[Actor]):
    """
    设置当前操作者上下文
    
    参数:
        actor: 当前操作者信息，可以为None（匿名访问）
    """
    g.current_actor = actor


def get_current_actor() -> Optional[Actor]:
    """
    获取当前操作者上下文
    
    返回:
        Optional[Actor]: 当前操作者信息，如果未设置返回None
    """
    return getattr(g, 'current_actor', None)


def get_current_user_id() -> Optional[str]:
    """
    获取当前用户ID
    
    返回:
        Optional[str]: 当前用户ID，如果未登录返回None
    """
    actor = get_current_actor()
    return actor.id if actor else None


def get_current_user_role() -> Optional[str]:
    """
    获取当前用户角色
    
    返回:
        Optional[str]: 当前用户角色，如果未登录返回None
    """
    actor = get_current_actor()
    return actor.role if actor else None


def is_authenticated() -> bool:
    """
    检查当前是否已认证
    
    返回:
        bool: 是否已认证
    """
    actor = get_current_actor()
    return actor is not None and actor.id is not None


def is_anonymous() -> bool:
    """
    检查当前是否为匿名访问
    
    返回:
        bool: 是否为匿名访问
    """
    actor = get_current_actor()
    return actor is None or actor.role == "anonymous"


def is_share_guest() -> bool:
    """
    检查当前是否为分享访客
    
    返回:
        bool: 是否为分享访客
    """
    actor = get_current_actor()
    return actor is not None and actor.role == "share-guest"


def has_role(role: str) -> bool:
    """
    检查当前用户是否具有指定角色
    
    参数:
        role: 要检查的角色
        
    返回:
        bool: 是否具有指定角色
    """
    actor = get_current_actor()
    return actor is not None and actor.role == role


def has_any_role(*roles: str) -> bool:
    """
    检查当前用户是否具有任一指定角色
    
    参数:
        *roles: 要检查的角色列表
        
    返回:
        bool: 是否具有任一指定角色
    """
    actor = get_current_actor()
    return actor is not None and actor.role in roles


def is_admin() -> bool:
    """
    检查当前用户是否为管理员
    
    返回:
        bool: 是否为管理员
    """
    return has_any_role("system-admin", "library-admin")


def is_system_admin() -> bool:
    """
    检查当前用户是否为系统管理员
    
    返回:
        bool: 是否为系统管理员
    """
    return has_role("system-admin")


def is_library_admin() -> bool:
    """
    检查当前用户是否为库管理员
    
    返回:
        bool: 是否为库管理员
    """
    return has_role("library-admin")


def is_regular_user() -> bool:
    """
    检查当前用户是否为普通用户
    
    返回:
        bool: 是否为普通用户
    """
    return has_role("user")


def is_active_user() -> bool:
    """
    检查当前用户是否为活跃状态
    
    返回:
        bool: 是否为活跃状态
    """
    actor = get_current_actor()
    return actor is not None and actor.status == "active"


def has_permission(permission: str) -> bool:
    """
    检查当前用户是否具有指定权限
    
    参数:
        permission: 要检查的权限
        
    返回:
        bool: 是否具有指定权限
    """
    actor = get_current_actor()
    if actor is None or actor.permissions is None:
        return False
    
    return permission in actor.permissions


def has_any_permission(*permissions: str) -> bool:
    """
    检查当前用户是否具有任一指定权限
    
    参数:
        *permissions: 要检查的权限列表
        
    返回:
        bool: 是否具有任一指定权限
    """
    actor = get_current_actor()
    if actor is None or actor.permissions is None:
        return False
    
    return any(perm in actor.permissions for perm in permissions)


def get_share_context() -> Optional[dict]:
    """
    获取分享上下文
    
    返回:
        Optional[dict]: 分享上下文信息，如果不存在返回None
    """
    actor = get_current_actor()
    if actor is None or actor.share is None:
        return None
    
    return {
        "share_id": actor.share.shareId,
        "share_token": actor.share.shareToken,
        "target_type": actor.share.targetType,
        "target_id": actor.share.targetId
    }


def clear_context():
    """
    清理当前上下文
    """
    if hasattr(g, 'current_actor'):
        delattr(g, 'current_actor')