"""
文件管理API模块：提供文件获取的HTTP接口

功能：
- 文件获取接口
- 文件下载接口

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 统一的响应格式
"""

from flask import Blueprint, request, jsonify, send_file
from typing import Dict, Any

from app.api.v1.schemas import BaseResponse, ErrorResponse
from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.domain.files.services import FileService
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError

# 创建蓝图
files_bp = Blueprint('files', __name__)


@files_bp.route('/<path:file_key>', methods=['GET'])
@login_required
def get_file(file_key: str):
    """
    获取文件（支持路径参数）

    权限: 登录用户

    URL示例:
        /api/v1/files/papers/{paper_id}/pdf/xxx.pdf
        /api/v1/files/papers/{paper_id}/block_images/xxx.png

    响应:
        文件内容或文件下载
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 创建文件服务
        file_service = FileService()

        # 获取文件
        file_info = file_service.get_file_by_key(actor, file_key)

        # 检查是否为下载请求
        download = request.args.get('download', 'false').lower() == 'true'

        if download:
            # 返回文件下载
            return send_file(
                file_info['path'],
                as_attachment=True,
                download_name=file_info['filename'],
                mimetype=file_info['content_type']
            )
        else:
            # 直接返回文件内容（用于图片、PDF预览等）
            return send_file(
                file_info['path'],
                mimetype=file_info['content_type']
            )

    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        return ErrorResponse(
            error="internal_error",
            message="获取文件失败，请稍后重试"
        ).to_dict(), 500