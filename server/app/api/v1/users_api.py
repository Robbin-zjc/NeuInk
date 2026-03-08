"""
用户管理API模块：提供用户相关的HTTP接口

功能：
- 管理员创建用户接口
- 用户登录接口
- 用户列表查询接口（仅管理员）
- 用户详情查询接口
- 用户更新接口
- 用户删除接口（仅管理员）
- 用户角色切换接口（仅管理员）

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
"""

from flask import Blueprint, request, jsonify
from typing import Dict, Any

from app.api.v1.schemas import (
    BaseResponse, ErrorResponse, PaginationParams, PaginationResponse,
    LoginRequest, LoginResponse, UserProfileUpdateRequest,
    UserCreateRequest
)
from app.auth.decorators import login_required, roles_required
from app.auth.context import get_current_actor
from app.auth.jwt import create_user_token
from app.domain.users.services import UserService
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError

# 创建蓝图
bp = Blueprint('users', __name__)


@bp.route('/login', methods=['POST'])
def login():
    """
    用户登录
    
    请求体:
        {
            "username": "用户名",
            "password": "密码"
        }
    
    响应:
        {
            "success": true,
            "data": {
                "access_token": "JWT令牌",
                "token_type": "bearer",
                "expires_in": 7200,
                "user_id": "用户ID",
                "role": "用户角色"
            }
        }
    """
    try:
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 验证请求数据
        login_req = LoginRequest(**data)
        
        # 创建用户服务
        user_service = UserService()
        
        # 用户认证
        user = user_service.authenticate_user(
            username=login_req.username,
            password=login_req.password
        )
        
        # 生成访问令牌
        access_token = create_user_token(
            user_id=user.id,
            role=user.role
        )
        
        # 构建响应
        login_response = LoginResponse(
            access_token=access_token,
            expires_in=7200,  # 2小时
            user_id=user.id,
            role=user.role
        )
        
        return BaseResponse(
            data=login_response.dict()
        ).to_dict()
        
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="登录失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/create', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN)
def create_user():
    """
    管理员创建用户
    
    权限: 仅系统管理员
    
    请求体:
        {
            "username": "用户名",
            "password": "密码",
            "nickname": "昵称",
            "email": "邮箱（可选）",
            "phone": "电话（可选）",
            "organization": "机构（可选）",
            "role": "角色"
        }
    
    响应:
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
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 验证请求数据
        create_req = UserCreateRequest(**data)
        
        # 创建用户服务
        user_service = UserService()
        
        # 创建用户
        user = user_service.create_user(
            actor=actor,
            username=create_req.username,
            password=create_req.password,
            nickname=create_req.nickname,
            email=create_req.email,
            phone=create_req.phone,
            organization=create_req.organization,
            role=create_req.role
        )
        
        # 转换为响应格式
        user_data = user_service._user_to_dict(user)
        
        return BaseResponse(
            data=user_data
        ).to_dict()
        
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="创建用户失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/list', methods=['GET'])
@roles_required(UserRole.SYSTEM_ADMIN)
def list_users():
    """
    获取用户列表（仅管理员）
    
    权限: 仅系统管理员
    
    查询参数:
        page: 页码（默认1）
        per_page: 每页数量（默认20，最大100）
        role: 角色过滤（可选）
        status: 状态过滤（可选）
        sort_by: 排序字段（默认createdAt）
        sort_order: 排序方向（默认desc）
    
    响应:
        {
            "success": true,
            "data": {
                "items": [用户对象列表],
                "total": 总数量,
                "page": 当前页码,
                "per_page": 每页数量,
                "pages": 总页数,
                "has_prev": 是否有上一页,
                "has_next": 是否有下一页
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析查询参数
        page = int(request.args.get('page', 1))
        per_page = min(int(request.args.get('per_page', 20)), 100)
        role = request.args.get('role')
        status = request.args.get('status')
        sort_by = request.args.get('sort_by', 'createdAt')
        sort_order = request.args.get('sort_order', 'desc')
        
        # 创建用户服务
        user_service = UserService()
        
        # 获取用户列表
        result = user_service.get_users_list(
            actor=actor,
            page=page,
            per_page=per_page,
            role=role,
            status=status,
            sort_by=sort_by,
            sort_order=sort_order
        )
        
        return BaseResponse(
            data=result
        ).to_dict()
        
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="获取用户列表失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/<user_id>', methods=['GET'])
@login_required
def get_user(user_id: str):
    """
    获取用户详情
    
    权限: 登录用户可查看自己的详情，管理员可查看所有用户
    
    响应:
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
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建用户服务
        user_service = UserService()
        
        # 获取用户详情
        user = user_service.get_user_by_id(actor, user_id)
        
        # 转换为响应格式
        user_data = user_service._user_to_dict(user)
        
        return BaseResponse(
            data=user_data
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="获取用户详情失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/<user_id>', methods=['PUT'])
@login_required
def update_user(user_id: str):
    """
    更新用户信息
    
    权限: 登录用户可更新自己的基本信息，管理员可更新任何用户
    
    请求体:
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
    
    响应:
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
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 创建用户服务
        user_service = UserService()
        
        # 更新用户
        user = user_service.update_user(actor, user_id, **data)
        
        # 转换为响应格式
        user_data = user_service._user_to_dict(user)
        
        return BaseResponse(
            data=user_data
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="更新用户失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/<user_id>/role', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN)
def change_user_role(user_id: str):
    """
    修改用户角色（仅管理员）
    
    权限: 仅系统管理员
    
    请求体:
        {
            "role": "新角色"
        }
    
    响应:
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
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data or 'role' not in data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空或缺少role字段"
            ).to_dict(), 400
        
        new_role = data['role']
        
        # 创建用户服务
        user_service = UserService()
        
        # 修改用户角色
        user = user_service.change_user_role(actor, user_id, new_role)
        
        # 转换为响应格式
        user_data = user_service._user_to_dict(user)
        
        return BaseResponse(
            data=user_data
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="修改用户角色失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/<user_id>/reset-password', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN)
def reset_user_password(user_id: str):
    """
    重置用户密码（仅管理员）
    
    权限: 仅系统管理员
    
    请求体:
        {
            "new_password": "新密码"
        }
    
    响应:
        {
            "success": true,
            "message": "密码重置成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data or 'new_password' not in data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空或缺少new_password字段"
            ).to_dict(), 400
        
        new_password = data['new_password']
        
        # 创建用户服务
        user_service = UserService()
        
        # 重置用户密码
        user_service.reset_user_password(actor, user_id, new_password)
        
        return BaseResponse(
            message="密码重置成功"
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="重置密码失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/<user_id>', methods=['DELETE'])
@roles_required(UserRole.SYSTEM_ADMIN)
def delete_user(user_id: str):
    """
    删除用户（仅管理员）
    
    权限: 仅系统管理员
    
    响应:
        {
            "success": true,
            "message": "用户删除成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建用户服务
        user_service = UserService()
        
        # 删除用户
        result = user_service.delete_user(actor, user_id)
        
        if result:
            return BaseResponse(
                message="用户删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="用户删除失败"
            ).to_dict(), 500
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="删除用户失败，请稍后重试"
        ).to_dict(), 500