"""
用户论文内容块管理API：提供用户论文内容块相关的HTTP接口

功能：
- 内容块创建（支持文件上传）
- 内容块更新（支持文件更新）
- 内容块删除

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
"""

from flask import Blueprint, request, jsonify
from werkzeug.datastructures import FileStorage
from typing import Dict, Any
import logging
import json

logger = logging.getLogger(__name__)

from app.api.v1.schemas import (
    BaseResponse, ErrorResponse, BlockCreateRequest, BlockUpdateRequest
)
from app.auth.decorators import login_required, roles_required
from app.auth.context import get_current_actor
from app.domain.papers.services.blocks import PaperBlockService
from app.domain.papers.repositories import UserPaperRepository
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.core.typing import ID

# 创建蓝图
user_blocks_bp = Blueprint('user_blocks', __name__)


def _convert_block_to_dict(block):
    """将块对象转换为字典"""
    block_dict = {
        "id": str(block.id),
        "type": block.type
    }
    
    # 根据块类型添加特定字段
    if hasattr(block, 'content') and block.content:
        block_dict["content"] = block.content.model_dump() if hasattr(block.content, 'model_dump') else block.content
    
    if hasattr(block, 'align'):
        block_dict["align"] = block.align
    
    if hasattr(block, 'level'):
        block_dict["level"] = block.level
    
    if hasattr(block, 'number'):
        block_dict["number"] = block.number
    
    if hasattr(block, 'src'):
        block_dict["src"] = block.src
    
    if hasattr(block, 'alt'):
        block_dict["alt"] = block.alt
    
    if hasattr(block, 'caption') and block.caption:
        block_dict["caption"] = block.caption.model_dump() if hasattr(block.caption, 'model_dump') else block.caption
    
    if hasattr(block, 'width'):
        block_dict["width"] = block.width
    
    if hasattr(block, 'height'):
        block_dict["height"] = block.height
    
    if hasattr(block, 'uploaded_filename'):
        block_dict["uploaded_filename"] = block.uploaded_filename
    
    if hasattr(block, 'file_size'):
        block_dict["file_size"] = block.file_size
    
    if hasattr(block, 'latex'):
        block_dict["latex"] = block.latex
    
    if hasattr(block, 'label'):
        block_dict["label"] = block.label
    
    if hasattr(block, 'language'):
        block_dict["language"] = block.language
    
    if hasattr(block, 'code'):
        block_dict["code"] = block.code
    
    if hasattr(block, 'show_line_numbers'):
        block_dict["show_line_numbers"] = block.show_line_numbers
    
    if hasattr(block, 'items'):
        block_dict["items"] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in block.items]
    
    if hasattr(block, 'start'):
        block_dict["start"] = block.start
    
    if hasattr(block, 'author'):
        block_dict["author"] = block.author
    
    return block_dict


def _parse_block_data_from_request():
    """从请求中解析块数据"""
    # 检查是否为multipart/form-data格式
    if request.content_type and 'multipart/form-data' in request.content_type:
        # 处理文件上传
        block_data_str = request.form.get('block_data')
        if not block_data_str:
            raise ValidationError("缺少block_data字段")
        
        try:
            block_data = json.loads(block_data_str)
        except json.JSONDecodeError:
            raise ValidationError("block_data格式无效")
        
        file = request.files.get('file')
        return block_data, file
    else:
        # 处理普通JSON请求
        data = request.get_json()
        if not data:
            raise ValidationError("请求体不能为空")
        return data, None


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


@user_blocks_bp.route('/<paper_id>/sections/<section_id>/blocks', methods=['POST'])
@login_required
def create_block(paper_id: str, section_id: str):
    """
    新增用户论文内容块接口
    
    权限: 登录用户（只能修改自己的论文）
    
    请求体（JSON格式）:
        {
            "id": "前端生成的UUID",
            "type": "paragraph/heading/figure/table/math/code/ordered-list/unordered-list/quote/divider",
            "position": 3,
            "content": {
                // 根据不同类型的块，包含不同的字段
            }
        }
    
    请求体（multipart/form-data格式，用于图片块）:
        block_data: {
            "id": "前端生成的UUID",
            "type": "figure",
            "alt": "图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Figure caption"}],
                "zh": [{"type": "text", "content": "图片标题"}]
            },
            "width": "100%",
            "height": "auto",
            "position": 3
        }
        file: [图片文件]
    
    响应:
        {
            "success": true,
            "message": "内容块创建成功",
            "data": {
                "id": "前端生成的UUID",
                "type": "paragraph",
                // 其他块属性
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求数据
        block_data, file = _parse_block_data_from_request()
        
        # 验证必需字段
        if not block_data.get("id"):
            return ErrorResponse(
                error="validation_error",
                message="块ID不能为空"
            ).to_dict(), 400
        
        if not block_data.get("type"):
            return ErrorResponse(
                error="validation_error",
                message="块类型不能为空"
            ).to_dict(), 400
        
        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperBlockService(repository)
        
        # 检查权限
        _check_permission(actor, paper_id, repository)
        
        # 创建内容块
        block = service.create_block_with_position_and_file(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            block_data=block_data,
            position=block_data.get("position"),
            file=file
        )
        
        # 转换为响应格式
        block_dict = _convert_block_to_dict(block)
        
        message = "用户论文内容块创建成功"
        if block_data.get("type") == "figure":
            message = "用户论文图片块创建成功"
        
        return BaseResponse(
            message=message,
            data=block_dict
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
        logger.error(f"创建用户论文内容块失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建用户论文内容块失败，请稍后重试"
        ).to_dict(), 500


@user_blocks_bp.route('/<paper_id>/sections/<section_id>/blocks/<block_id>', methods=['PUT'])
@login_required
def update_block(paper_id: str, section_id: str, block_id: str):
    """
    修改用户论文内容块接口
    
    权限: 登录用户（只能修改自己的论文）
    
    请求体（JSON格式）:
        {
            // 根据块类型，包含需要更新的字段
        }
    
    请求体（multipart/form-data格式，用于图片块）:
        block_data: {
            "alt": "更新的图片描述",
            "caption": {
                "en": [{"type": "text", "content": "Updated Figure caption"}],
                "zh": [{"type": "text", "content": "更新的图片标题"}]
            },
            "width": "80%",
            "height": "auto"
        }
        file: [新的图片文件，可选]
    
    响应:
        {
            "success": true,
            "data": {
                "id": "block_id",
                "type": "paragraph",
                // 更新后的块属性
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求数据
        block_updates, file = _parse_block_data_from_request()
        
        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperBlockService(repository)
        
        # 检查权限
        _check_permission(actor, paper_id, repository)
        
        # 更新内容块
        block = service.update_block_with_file(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            block_id=ID(block_id),
            block_updates=block_updates,
            file=file
        )
        
        # 转换为响应格式
        block_dict = _convert_block_to_dict(block)
        
        message = "用户论文内容块更新成功"
        if file or (block_updates and block_updates.get("type") == "figure"):
            message = "用户论文图片块更新成功"
        
        return BaseResponse(
            message=message,
            data=block_dict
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
        logger.error(f"更新用户论文内容块失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新用户论文内容块失败，请稍后重试"
        ).to_dict(), 500


@user_blocks_bp.route('/<paper_id>/sections/<section_id>/blocks/<block_id>', methods=['DELETE'])
@login_required
def delete_block(paper_id: str, section_id: str, block_id: str):
    """
    删除用户论文内容块接口

    权限: 登录用户（只能修改自己的论文）

    响应:
        {
            "success": true,
            "message": "内容块删除成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperBlockService(repository)

        # 检查权限
        _check_permission(actor, paper_id, repository)

        # 删除内容块
        result = service.delete_block(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            block_id=ID(block_id)
        )

        if result:
            return BaseResponse(
                message="用户论文内容块删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="用户论文内容块删除失败"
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
        logger.error(f"删除用户论文内容块失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="删除用户论文内容块失败，请稍后重试"
        ).to_dict(), 500


@user_blocks_bp.route('/<paper_id>/sections/<section_id>/blocks/<block_id>/move-up', methods=['PUT'])
@login_required
def move_block_up(paper_id: str, section_id: str, block_id: str):
    """
    向上移动用户论文内容块

    权限: 登录用户（只能修改自己的论文）

    响应:
        {
            "success": true,
            "message": "内容块已向上移动"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperBlockService(repository)

        # 检查权限
        _check_permission(actor, paper_id, repository)

        # 向上移动内容块
        result = service.move_block_direction(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            block_id=ID(block_id),
            direction='up'
        )

        if result:
            return BaseResponse(
                message="用户论文内容块已向上移动"
            ).to_dict()
        else:
            return ErrorResponse(
                error="move_failed",
                message="无法向上移动内容块"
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
        logger.error(f"向上移动用户论文内容块失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向上移动用户论文内容块失败，请稍后重试"
        ).to_dict(), 500


@user_blocks_bp.route('/<paper_id>/sections/<section_id>/blocks/<block_id>/move-down', methods=['PUT'])
@login_required
def move_block_down(paper_id: str, section_id: str, block_id: str):
    """
    向下移动用户论文内容块

    权限: 登录用户（只能修改自己的论文）

    响应:
        {
            "success": true,
            "message": "内容块已向下移动"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建服务和仓库
        repository = UserPaperRepository()
        service = PaperBlockService(repository)

        # 检查权限
        _check_permission(actor, paper_id, repository)

        # 向下移动内容块
        result = service.move_block_direction(
            actor=actor,
            paper_id=ID(paper_id),
            section_id=ID(section_id),
            block_id=ID(block_id),
            direction='down'
        )

        if result:
            return BaseResponse(
                message="用户论文内容块已向下移动"
            ).to_dict()
        else:
            return ErrorResponse(
                error="move_failed",
                message="无法向下移动内容块"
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
        logger.error(f"向下移动用户论文内容块失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="向下移动用户论文内容块失败，请稍后重试"
        ).to_dict(), 500