"""
论文参考文献管理API：提供论文参考文献相关的HTTP接口

功能：
- 参考文献更新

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
    BaseResponse, ErrorResponse, ReferencesUpdateRequest
)
from app.auth.decorators import login_required, roles_required
from app.auth.context import get_current_actor
from app.domain.papers.services.metadata import PaperMetadataService
from app.domain.papers.repositories import BasePaperRepository
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.core.typing import ID

# 创建蓝图
public_references_bp = Blueprint('public_references', __name__)
user_references_bp = Blueprint('user_references', __name__)


def _get_service_and_paper_type(paper_type: str):
    """根据论文类型获取服务和仓库"""
    if paper_type == "user":
        from app.domain.papers.repositories import UserPaperRepository
        repository = UserPaperRepository()
    elif paper_type == "public":
        from app.domain.papers.repositories import PublicPaperRepository
        repository = PublicPaperRepository()
    else:
        raise ValidationError("无效的论文类型")

    service = PaperMetadataService(repository)
    return service, repository


def _check_permission(actor, paper_type, paper_id, repository):
    """检查权限"""
    # 获取论文
    paper = repository.find_by_id(ID(paper_id))
    if not paper:
        raise NotFoundError("论文不存在")
    
    # 管理员可以访问所有论文
    if actor.role in [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN]:
        return
    
    if paper_type == "user":
        # 用户只能修改自己的论文
        if str(paper.user_id) != actor.id:
            raise AuthorizationError("无权限修改此论文")
    elif paper_type == "public":
        # 普通用户不能修改公共论文，但管理员可以
        if actor.role not in [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN]:
            raise AuthorizationError("无权限修改公共论文")


@public_references_bp.route('/<paper_id>/references', methods=['PUT'])
@login_required
def update_public_paper_references(paper_id: str):
    """
    修改参考文献接口

    权限:
    - 用户论文: 登录用户（只能修改自己的论文）
    - 公共论文: 管理员

    请求体 (参考文献列表数组):
        [
            {
                "id": "ref_id_1",
                "content": "Smith, J., Johnson, M., & Williams, K. (2020). Deep learning for medical image analysis...",
                "authors": ["Smith, J.", "Johnson, M.", "Williams, K."],
                "title": "Deep learning for medical image analysis: A comprehensive review",
                "year": 2020,
                "doi": "10.1038/s41591-020-01234-5",
                "url": "https://www.nature.com/articles/s41591-020-01234-5"
            },
            {
                "id": "ref_id_2",
                "content": "Zhang, L., Wang, H., & Liu, X. (2021). Artificial intelligence in clinical decision support...",
                "authors": ["Zhang, L.", "Wang, H.", "Liu, X."],
                "title": "Artificial intelligence in clinical decision support: Current status and future challenges",
                "year": 2021,
                "doi": "10.1007/s10916-021-01723-4",
                "url": "https://link.springer.com/article/10.1007/s10916-021-01723-4"
            }
        ]

    响应:
        {
            "success": true,
            "message": "参考文献更新成功",
            "data": [
                {
                    "id": "ref_id_1",
                    "content": "Smith, J., Johnson, M., & Williams, K. (2020). Deep learning for medical image analysis...",
                    "authors": ["Smith, J.", "Johnson, M.", "Williams, K."],
                    "title": "Deep learning for medical image analysis: A comprehensive review",
                    "year": 2020,
                    "doi": "10.1038/s41591-020-01234-5",
                    "url": "https://www.nature.com/articles/s41591-020-01234-5"
                },
                {
                    "id": "ref_id_2",
                    "content": "Zhang, L., Wang, H., & Liu, X. (2021). Artificial intelligence in clinical decision support...",
                    "authors": ["Zhang, L.", "Wang, H.", "Liu, X."],
                    "title": "Artificial intelligence in clinical decision support: Current status and future challenges",
                    "year": 2021,
                    "doi": "10.1007/s10916-021-01723-4",
                    "url": "https://link.springer.com/article/10.1007/s10916-021-01723-4"
                }
            ]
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
        
        # 获取服务和仓库
        service, repository = _get_service_and_paper_type("public")

        # 检查权限
        _check_permission(actor, "public", paper_id, repository)
        
        # 更新参考文献
        result = service.update_references(
            actor=actor,
            paper_id=ID(paper_id),
            references_data=data
        )
        
        return BaseResponse(
            message="参考文献更新成功",
            data=result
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
        logger.error(f"更新参考文献失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新参考文献失败，请稍后重试"
        ).to_dict(), 500


@user_references_bp.route('/<paper_id>/references', methods=['PUT'])
@login_required
def update_user_paper_references(paper_id: str):
    """
    修改用户论文参考文献接口（与update_public_paper_references逻辑相同）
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

        # 获取服务和仓库
        service, repository = _get_service_and_paper_type("user")

        # 检查权限
        _check_permission(actor, "user", paper_id, repository)

        # 更新参考文献
        result = service.update_references(
            actor=actor,
            paper_id=ID(paper_id),
            references_data=data
        )

        return BaseResponse(
            message="参考文献更新成功",
            data=result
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
        logger.error(f"更新用户论文参考文献失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新参考文献失败，请稍后重试"
        ).to_dict(), 500