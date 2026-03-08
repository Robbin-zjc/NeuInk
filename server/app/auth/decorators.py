"""
认证授权装饰器模块

功能：
- 登录必需装饰器
- 角色权限装饰器
- 分享访问装饰器
- 权限检查装饰器

使用规范：
- 使用装饰器简化权限控制
- 提供清晰的错误响应
- 支持多角色检查
- 支持自定义权限检查
"""

from functools import wraps
from typing import List, Callable, Any

from flask import request, jsonify, g

from app.auth.context import get_current_actor
from app.core.errors import AuthenticationError, AuthorizationError


def login_required(f: Callable = None) -> Callable:
    """
    登录必需装饰器
    
    使用:
        @login_required
        def my_view():
            return "Hello, authenticated user!"
    """
    if f is None:
        return lambda func: login_required(func)
    
    @wraps(f)
    def decorated_function(*args, **kwargs):
        actor = get_current_actor()
        
        if not actor or actor.id is None:
            return jsonify({
                "error": "authentication_required",
                "message": "需要登录才能访问此资源"
            }), 401
        
        if actor.status and actor.status != "active":
            return jsonify({
                "error": "account_disabled",
                "message": "账户已被禁用"
            }), 403
        
        return f(*args, **kwargs)
    
    return decorated_function


def roles_required(*allowed_roles: str) -> Callable:
    """
    角色权限装饰器
    
    参数:
        *allowed_roles: 允许的角色列表
        
    使用:
        @roles_required("admin", "moderator")
        def admin_view():
            return "Hello, admin!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            actor = get_current_actor()
            
            if not actor or actor.id is None:
                return jsonify({
                    "error": "authentication_required",
                    "message": "需要登录才能访问此资源"
                }), 401
            
            if actor.status and actor.status != "active":
                return jsonify({
                    "error": "account_disabled",
                    "message": "账户已被禁用"
                }), 403
            
            if actor.role not in allowed_roles:
                return jsonify({
                    "error": "insufficient_permissions",
                    "message": f"需要以下角色之一: {', '.join(allowed_roles)}"
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def permissions_required(*required_permissions: str) -> Callable:
    """
    权限检查装饰器
    
    参数:
        *required_permissions: 需要的权限列表
        
    使用:
        @permissions_required("user:manage", "content:edit")
        def privileged_view():
            return "Hello, privileged user!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            actor = get_current_actor()
            
            if not actor or actor.id is None:
                return jsonify({
                    "error": "authentication_required",
                    "message": "需要登录才能访问此资源"
                }), 401
            
            if actor.status and actor.status != "active":
                return jsonify({
                    "error": "account_disabled",
                    "message": "账户已被禁用"
                }), 403
            
            if not actor.permissions:
                return jsonify({
                    "error": "insufficient_permissions",
                    "message": "用户未分配权限"
                }), 403
            
            # 检查是否具有所有必需权限
            has_all_permissions = all(
                perm in actor.permissions for perm in required_permissions
            )
            
            if not has_all_permissions:
                return jsonify({
                    "error": "insufficient_permissions",
                    "message": f"需要以下权限: {', '.join(required_permissions)}"
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def any_permission_required(*required_permissions: str) -> Callable:
    """
    任一权限检查装饰器
    
    参数:
        *required_permissions: 需要的权限列表
        
    使用:
        @any_permission_required("user:view", "content:view")
        def view_view():
            return "Hello, user with view permission!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            actor = get_current_actor()
            
            if not actor or actor.id is None:
                return jsonify({
                    "error": "authentication_required",
                    "message": "需要登录才能访问此资源"
                }), 401
            
            if actor.status and actor.status != "active":
                return jsonify({
                    "error": "account_disabled",
                    "message": "账户已被禁用"
                }), 403
            
            if not actor.permissions:
                return jsonify({
                    "error": "insufficient_permissions",
                    "message": "用户未分配权限"
                }), 403
            
            # 检查是否具有任一必需权限
            has_any_permission = any(
                perm in actor.permissions for perm in required_permissions
            )
            
            if not has_any_permission:
                return jsonify({
                    "error": "insufficient_permissions",
                    "message": f"需要以下权限之一: {', '.join(required_permissions)}"
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def share_access_required(target_type: str) -> Callable:
    """
    分享访问装饰器
    
    参数:
        target_type: 目标类型（user-paper, paper-list）
        
    使用:
        @share_access_required("user-paper")
        def shared_paper_view():
            return "Hello, shared paper viewer!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            actor = get_current_actor()
            
            if not actor or not actor.share:
                return jsonify({
                    "error": "share_token_required",
                    "message": "需要分享令牌才能访问此资源"
                }), 401
            
            if actor.share.targetType != target_type:
                return jsonify({
                    "error": "share_token_target_mismatch",
                    "message": f"分享令牌目标类型不匹配，期望: {target_type}"
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def owner_or_admin_required(resource_id_param: str = "id") -> Callable:
    """
    资源所有者或管理员装饰器
    
    参数:
        resource_id_param: 资源ID参数名
        
    使用:
        @owner_or_admin_required("paper_id")
        def paper_edit_view():
            return "Hello, paper owner or admin!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            actor = get_current_actor()
            
            if not actor or actor.id is None:
                return jsonify({
                    "error": "authentication_required",
                    "message": "需要登录才能访问此资源"
                }), 401
            
            if actor.status and actor.status != "active":
                return jsonify({
                    "error": "account_disabled",
                    "message": "账户已被禁用"
                }), 403
            
            # 管理员直接通过
            if actor.role in ["system-admin", "library-admin"]:
                return f(*args, **kwargs)
            
            # 获取资源ID（从路径参数、查询参数或请求体）
            resource_id = None
            if resource_id_param in kwargs:
                resource_id = kwargs[resource_id_param]
            else:
                resource_id = request.view_args.get(resource_id_param) or \
                           request.args.get(resource_id_param) or \
                           request.json.get(resource_id_param) if request.is_json else None
            
            if not resource_id:
                return jsonify({
                    "error": "invalid_request",
                    "message": "缺少资源ID"
                }), 400
            
            # 这里应该调用相应的服务来检查所有权
            # 简化示例，实际实现中应该注入服务依赖
            # if not resource_service.is_owner(resource_id, actor.id):
            #     return jsonify({
            #         "error": "access_denied",
            #         "message": "只有资源所有者可以访问此资源"
            #     }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def rate_limit(max_requests: int = 100, window_seconds: int = 3600) -> Callable:
    """
    速率限制装饰器
    
    参数:
        max_requests: 最大请求数
        window_seconds: 时间窗口（秒）
        
    使用:
        @rate_limit(max_requests=10, window_seconds=60)
        def limited_api():
            return "Hello, rate limited API!"
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # 这里应该实现实际的速率限制逻辑
            # 简化示例，实际实现中应该使用Redis等存储
            # client_ip = request.remote_addr
            # key = f"rate_limit:{client_ip}"
            # current_count = redis.get(key) or 0
            # 
            # if current_count >= max_requests:
            #     return jsonify({
            #         "error": "rate_limit_exceeded",
            #         "message": f"请求频率过高，每{window_seconds}秒最多{max_requests}次请求"
            #     }), 429
            # 
            # redis.setex(key, window_seconds, current_count + 1)
            
            return f(*args, **kwargs)
        
        return decorated_function
    
    return decorator


def optional_auth(f: Callable = None) -> Callable:
    """
    可选认证装饰器（不强制要求登录）
    
    使用:
        @optional_auth
        def public_view():
            actor = get_current_actor()
            if actor:
                return f"Hello, {actor.id}!"
            else:
                return "Hello, anonymous!"
    """
    if f is None:
        return lambda func: optional_auth(func)
    
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # 不进行认证检查，只是设置上下文
        return f(*args, **kwargs)
    
    return decorated_function