"""
公共论文章节管理API：提供公共论文章节相关的HTTP接口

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
from app.domain.papers.repositories import PublicPaperRepository
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.core.typing import ID

# 创建蓝图
public_sections_bp = Blueprint('public_sections', __name__)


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


@public_sections_bp.route('/<paper_id>/sections', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def create_section(paper_id: str):
    """
    新增公共论文章节接口
    
    权限: 系统管理员、图书管理员
    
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
        repository = PublicPaperRepository()
        service = PaperSectionService(repository)
        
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
        logger.error(f"创建公共论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建公共论文章节失败，请稍后重试"
        ).to_dict(), 500


@public_sections_bp.route('/<paper_id>/sections/<section_id>', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def update_section(paper_id: str, section_id: str):
    """
    修改公共论文章节接口
    
    权限: 系统管理员、图书管理员
    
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
        repository = PublicPaperRepository()
        service = PaperSectionService(repository)
        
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
        logger.error(f"更新公共论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新公共论文章节失败，请稍后重试"
        ).to_dict(), 500


@public_sections_bp.route('/<paper_id>/sections/<section_id>', methods=['DELETE'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def delete_section(paper_id: str, section_id: str):
    """
    删除公共论文章节接口
    
    权限: 系统管理员、图书管理员
    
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
        repository = PublicPaperRepository()
        service = PaperSectionService(repository)
        
        # 删除章节
        result = service.delete_section(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id)
        )
        
        if result:
            return BaseResponse(
                message="公共论文章节删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="公共论文章节删除失败"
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
        logger.error(f"删除公共论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="删除公共论文章节失败，请稍后重试"
        ).to_dict(), 500


@public_sections_bp.route('/<paper_id>/sections/<section_id>/move-up', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def move_section_up(paper_id: str, section_id: str):
    """
    向上移动公共论文章节

    权限: 系统管理员、图书管理员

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
        repository = PublicPaperRepository()
        service = PaperSectionService(repository)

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
                message="公共论文章节已向上移动"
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
        logger.error(f"向上移动公共论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向上移动公共论文章节失败，请稍后重试"
        ).to_dict(), 500


@public_sections_bp.route('/<paper_id>/sections/<section_id>/move-down', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def move_section_down(paper_id: str, section_id: str):
    """
    向下移动公共论文章节

    权限: 系统管理员、图书管理员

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
        repository = PublicPaperRepository()
        service = PaperSectionService(repository)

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
                message="公共论文章节已向下移动"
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
        logger.error(f"向下移动公共论文章节失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向下移动公共论文章节失败，请稍后重试"
        ).to_dict(), 500