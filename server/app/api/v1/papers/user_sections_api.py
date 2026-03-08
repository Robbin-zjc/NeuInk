"""
用户论文章节管理API：提供用户论文章节相关的HTTP接口

功能：
- 章节创建
- 章节更新
- 章节删除

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
"""

from flask import Blueprint, request, jsonify
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)

from app.api.v1.schemas import (
    BaseResponse, ErrorResponse, SectionCreateRequest, SectionUpdateRequest
)
from app.auth.decorators import login_required, roles_required
from app.auth.context import get_current_actor
from app.domain.papers.services.sections import PaperSectionService
from app.domain.papers.repositories import UserPaperRepository
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.core.typing import ID

# 创建蓝图
user_sections_bp = Blueprint('user_sections', __name__)


def _convert_section_to_dict(section):
    """将章节对象转换为字典"""
    section_dict = {
        "id": str(section.id),
        "number": section.number,
        "title": section.title,
        "title_zh": section.title_zh,
        "blocks": []
    }
    
    return section_dict


def _check_permission(actor, paper_id, repository):
    """检查权限"""
    # 获取论文
    paper = repository.find_by_id(ID(paper_id))
    if not paper:
        raise NotFoundError("论文不存在")
    
    # 管理员可以访问所有论文
    if actor.role in [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN]:
        return
    
    # 用户只能修改自己的论文
    if str(paper.user_id) != actor.id:
        raise AuthorizationError("无权限修改此论文")


@user_sections_bp.route('/<paper_id>/sections', methods=['POST'])
@login_required
def create_section(paper_id: str):
    """
    新增用户论文章节接口
    
    权限: 登录用户（只能修改自己的论文）
    
    请求体:
        {
            "id": "前端生成的UUID",
            "number": "1.1",
            "title": "章节标题",
            "title_zh": "中文章节标题",
            "position": 2,
            "is_appendix": false
        }
    
    响应:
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
        
        # 验证必需字段
        if not data.get("id"):
            return ErrorResponse(
                error="validation_error",
                message="章节ID不能为空"
            ).to_dict(), 400
        
        if not data.get("title"):
            return ErrorResponse(
                error="validation_error",
                message="章节标题不能为空"
            ).to_dict(), 400
        
        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperSectionService(repository)
        
        # 检查权限
        _check_permission(actor, paper_id, repository)
        
        # 创建章节
        section = service.create_section_with_position(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=data["id"],
            section_data=data,
            position=data.get("position"),
            is_appendix=data.get("is_appendix", False)
        )
        
        # 转换为响应格式
        section_dict = _convert_section_to_dict(section)
        
        return BaseResponse(
            data=section_dict
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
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
        logger.error(f"创建用户论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建用户论文章节失败，请稍后重试"
        ).to_dict(), 500


@user_sections_bp.route('/<paper_id>/sections/<section_id>', methods=['PUT'])
@login_required
def update_section(paper_id: str, section_id: str):
    """
    修改用户论文章节接口
    
    权限: 登录用户（只能修改自己的论文）
    
    请求体:
        {
            "title": "更新后的章节标题",
            "title_zh": "更新后的中文章节标题",
            "number": "1.2"
        }
    
    响应:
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
        
        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperSectionService(repository)
        
        # 检查权限
        _check_permission(actor, paper_id, repository)
        
        # 更新章节
        section = service.update_section(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            section_updates=data
        )
        
        # 转换为响应格式
        section_dict = _convert_section_to_dict(section)
        
        return BaseResponse(
            data=section_dict
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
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
        logger.error(f"更新用户论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新用户论文章节失败，请稍后重试"
        ).to_dict(), 500


@user_sections_bp.route('/<paper_id>/sections/<section_id>', methods=['DELETE'])
@login_required
def delete_section(paper_id: str, section_id: str):
    """
    删除用户论文章节接口
    
    权限: 登录用户（只能修改自己的论文）
    
    响应:
        {
            "success": true,
            "message": "章节删除成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperSectionService(repository)
        
        # 检查权限
        _check_permission(actor, paper_id, repository)
        
        # 删除章节
        result = service.delete_section(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id)
        )
        
        if result:
            return BaseResponse(
                message="用户论文章节删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="用户论文章节删除失败"
            ).to_dict(), 500
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"删除用户论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="删除用户论文章节失败，请稍后重试"
        ).to_dict(), 500


@user_sections_bp.route('/<paper_id>/sections/<section_id>/move-up', methods=['PUT'])
@login_required
def move_section_up(paper_id: str, section_id: str):
    """
    向上移动用户论文章节

    权限: 登录用户（只能修改自己的论文）

    响应:
        {
            "success": true,
            "message": "章节已向上移动"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperSectionService(repository)

        # 检查权限
        _check_permission(actor, paper_id, repository)

        # 向上移动章节
        result = service.move_section(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            direction='up',
            is_appendix=False
        )

        if result:
            return BaseResponse(
                message="用户论文章节已向上移动"
            ).to_dict()
        else:
            return ErrorResponse(
                error="move_failed",
                message="无法向上移动章节"
            ).to_dict(), 400

    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"向上移动用户论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向上移动用户论文章节失败，请稍后重试"
        ).to_dict(), 500


@user_sections_bp.route('/<paper_id>/sections/<section_id>/move-down', methods=['PUT'])
@login_required
def move_section_down(paper_id: str, section_id: str):
    """
    向下移动用户论文章节

    权限: 登录用户（只能修改自己的论文）

    响应:
        {
            "success": true,
            "message": "章节已向下移动"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperSectionService(repository)

        # 检查权限
        _check_permission(actor, paper_id, repository)

        # 向下移动章节
        result = service.move_section(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            direction='down',
            is_appendix=False
        )

        if result:
            return BaseResponse(
                message="用户论文章节已向下移动"
            ).to_dict()
        else:
            return ErrorResponse(
                error="move_failed",
                message="无法向下移动章节"
            ).to_dict(), 400

    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"向下移动用户论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向下移动用户论文章节失败，请稍后重试"
        ).to_dict(), 500