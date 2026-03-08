"""
笔记API接口

功能：
- 块级笔记CRUD
- 全局笔记CRUD
- 按论文查询笔记

使用规范：
- 需要登录权限
- 只能操作自己的笔记
- 统一响应格式
"""

from flask import Blueprint, request, jsonify
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)

from app.api.v1.schemas import BaseResponse, ErrorResponse
from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.core.errors import NotFoundError, AuthorizationError, ValidationError
from app.core.typing import ID
from app.domain.notes.services import NotesService
from app.api.v1.schemas import NoteCreateRequest, NoteUpdateRequest, NoteResponse

bp = Blueprint('notes', __name__)
notes_service = NotesService()


# ========== BlockNote 相关接口 ==========

@bp.route('/user-papers/<paper_id>/blocks/<block_id>/notes', methods=['POST'])
@login_required
def create_block_note(paper_id: str, block_id: str):
    """
    创建块级笔记
    
    权限: 登录用户
    
    请求体:
        {
            "content": [{"type": "text", "text": "笔记内容"}]
        }
    
    返回:
        {
            "status": "success",
            "data": NoteResponse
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
        
        req = NoteCreateRequest(**data)
        
        # 创建笔记
        note = notes_service.create_block_note(
            user_id=ID(actor.id),
            user_paper_id=ID(paper_id),
            block_id=ID(block_id),
            content=req.content
        )
        
        # 转换为响应格式
        note_data = NoteResponse(
            id=str(note.id),
            user_paper_id=str(note.user_paper_id),
            block_id=str(note.block_id),
            title=None,
            content=[node.model_dump() for node in note.content],
            created_at=note.created_at,
            updated_at=note.updated_at
        ).model_dump()
        
        return BaseResponse(
            data=note_data
        ).to_dict(), 201
        
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        logger.error(f"创建笔记失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建笔记失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/user-papers/<paper_id>/blocks/<block_id>/notes', methods=['GET'])
@login_required
def get_block_note(paper_id: str, block_id: str):
    """
    获取块级笔记
    
    权限: 登录用户
    
    返回:
        {
            "status": "success",
            "data": NoteResponse | null
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        note = notes_service.get_block_note(
            block_id=ID(block_id),
            user_id=ID(actor.id)
        )
        
        if not note:
            return BaseResponse(
                data=None
            ).to_dict()
        
        # 转换为响应格式
        note_data = NoteResponse(
            id=str(note.id),
            user_paper_id=str(note.user_paper_id),
            block_id=str(note.block_id),
            title=None,
            content=[node.model_dump() for node in note.content],
            created_at=note.created_at,
            updated_at=note.updated_at
        ).model_dump()
        
        return BaseResponse(
            data=note_data
        ).to_dict()
        
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"获取笔记失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取笔记失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/note/<note_id>', methods=['PUT'])
@login_required
def update_block_note(note_id: str):
    """
    更新笔记（块级或全局）

    权限: 登录用户（笔记所有者）

    请求体:
        {
            "content": [{"type": "text", "text": "更新后的内容"}]
        }

    返回:
        {
            "status": "success",
            "data": NoteResponse
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        logger.info(f"更新笔记请求: note_id={note_id}, user_id={actor.id}")

        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400

        req = NoteUpdateRequest(**data)

        logger.debug(f"更新笔记: content={req.content}, title={req.title}")

        # 尝试作为块级笔记更新
        try:
            note = notes_service.update_block_note(
                note_id=ID(note_id),
                user_id=ID(actor.id),
                content=req.content
            )
            logger.info(f"块级笔记更新成功: {note_id}")
        except NotFoundError:
            # 尝试作为全局笔记更新
            logger.debug(f"块级笔记未找到，尝试作为全局笔记更新")
            note = notes_service.update_global_note(
                note_id=ID(note_id),
                user_id=ID(actor.id),
                content=req.content,
                title=req.title
            )
            logger.info(f"全局笔记更新成功: {note_id}")

        # 转换为响应格式
        note_data = NoteResponse(
            id=str(note.id),
            user_paper_id=str(note.user_paper_id),
            block_id=str(note.block_id) if hasattr(note, 'block_id') and note.block_id else None,
            title=note.title if hasattr(note, 'title') else None,
            content=[node.model_dump() for node in note.content],
            created_at=note.created_at,
            updated_at=note.updated_at
        ).model_dump()

        return BaseResponse(
            data=note_data
        ).to_dict()

    except AuthorizationError as e:
        logger.warning(f"更新笔记权限不足: {e}")
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except ValidationError as e:
        logger.warning(f"更新笔记验证失败: {e}")
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except NotFoundError as e:
        logger.warning(f"更新笔记失败，笔记不存在: {e}")
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except Exception as e:
        logger.error(f"更新笔记失败: {e}", exc_info=True)
        return ErrorResponse(
            error="internal_error",
            message="更新笔记失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/note/<note_id>', methods=['DELETE'])
@login_required
def delete_note(note_id: str):
    """
    删除笔记（块级或全局）

    权限: 登录用户（笔记所有者）

    返回:
        {
            "status": "success",
            "message": "笔记已删除"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        logger.info(f"尝试删除笔记: note_id={note_id}, user_id={actor.id}")

        # 尝试作为块级笔记删除
        try:
            notes_service.delete_block_note(
                note_id=ID(note_id),
                user_id=ID(actor.id)
            )
            logger.info(f"块级笔记删除成功: {note_id}")
            return BaseResponse(
                message="笔记已删除"
            ).to_dict()
        except NotFoundError as e1:
            logger.debug(f"作为块级笔记未找到: {e1}, 尝试作为全局笔记删除")
            # 尝试作为全局笔记删除
            try:
                notes_service.delete_global_note(
                    note_id=ID(note_id),
                    user_id=ID(actor.id)
                )
                logger.info(f"全局笔记删除成功: {note_id}")
                return BaseResponse(
                    message="笔记已删除"
                ).to_dict()
            except NotFoundError as e2:
                logger.warning(f"笔记不存在: {note_id}")
                raise NotFoundError("笔记不存在")

    except AuthorizationError as e:
        logger.warning(f"删除笔记权限不足: {e}")
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except NotFoundError as e:
        logger.warning(f"笔记未找到: {e}")
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except Exception as e:
        logger.error(f"删除笔记失败: {e}", exc_info=True)
        return ErrorResponse(
            error="internal_error",
            message="删除笔记失败，请稍后重试"
        ).to_dict(), 500


# ========== GlobalNote 相关接口 ==========

@bp.route('/user-papers/<paper_id>/global-notes', methods=['POST'])
@login_required
def create_global_note(paper_id: str):
    """
    创建全局笔记

    权限: 登录用户

    请求体:
        {
            "title": "笔记标题",
            "content": [{"type": "text", "text": "笔记内容"}]
        }

    返回:
        {
            "status": "success",
            "data": NoteResponse
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        logger.info(f"创建全局笔记: 用户={actor.id}, 论文={paper_id}")

        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400

        logger.info(f"请求数据: {data}")
        req = NoteCreateRequest(**data)

        note = notes_service.create_global_note(
            user_id=ID(actor.id),
            user_paper_id=ID(paper_id),
            content=req.content,
            title=req.title
        )

        logger.info(f"全局笔记创建成功: ID={note.id}")

        # 转换为响应格式
        note_data = NoteResponse(
            id=str(note.id),
            user_paper_id=str(note.user_paper_id),
            block_id=None,
            title=note.title,
            content=[node.model_dump() for node in note.content],
            created_at=note.created_at,
            updated_at=note.updated_at
        ).model_dump()

        return BaseResponse(
            data=note_data
        ).to_dict(), 201

    except ValidationError as e:
        logger.error(f"验证错误: {e}")
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        logger.error(f"创建笔记失败: {e}", exc_info=True)
        return ErrorResponse(
            error="internal_error",
            message="创建笔记失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/user-papers/<paper_id>/global-notes', methods=['GET'])
@login_required
def get_global_notes(paper_id: str):
    """
    获取论文的所有全局笔记

    权限: 登录用户

    返回:
        {
            "status": "success",
            "data": {
                "items": [NoteResponse],
                "total": 总数
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        notes = notes_service.get_paper_global_notes(
            user_paper_id=ID(paper_id),
            user_id=ID(actor.id)
        )

        # 转换为响应格式
        notes_data = [
            NoteResponse(
                id=str(note.id),
                user_paper_id=str(note.user_paper_id),
                block_id=None,
                title=note.title,
                content=[node.model_dump() for node in note.content],
                created_at=note.created_at,
                updated_at=note.updated_at
            ).model_dump()
            for note in notes
        ]

        return BaseResponse(
            data={
                "items": notes_data,
                "total": len(notes_data)
            }
        ).to_dict()

    except Exception as e:
        logger.error(f"获取笔记失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取笔记失败，请稍后重试"
        ).to_dict(), 500


@bp.route('/user-papers/<paper_id>/block-notes', methods=['GET'])
@login_required
def get_block_notes(paper_id: str):
    """
    获取论文的所有块级笔记

    权限: 登录用户

    返回:
        {
            "status": "success",
            "data": {
                "items": [NoteResponse],
                "total": 总数
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        notes = notes_service.get_paper_block_notes(
            user_paper_id=ID(paper_id),
            user_id=ID(actor.id)
        )

        # 转换为响应格式
        notes_data = [
            NoteResponse(
                id=str(note.id),
                user_paper_id=str(note.user_paper_id),
                block_id=str(note.block_id),
                title=None,
                content=[node.model_dump() for node in note.content],
                created_at=note.created_at,
                updated_at=note.updated_at
            ).model_dump()
            for note in notes
        ]

        return BaseResponse(
            data={
                "items": notes_data,
                "total": len(notes_data)
            }
        ).to_dict()

    except Exception as e:
        logger.error(f"获取笔记失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取笔记失败，请稍后重试"
        ).to_dict(), 500