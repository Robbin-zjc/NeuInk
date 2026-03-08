"""
文件访问API：提供论文相关文件的访问

功能：
- 提供Mineru解析结果文件的访问
- 提供图片文件的访问
- 支持静态文件服务

使用规范：
- 权限检查：登录用户
- 只能访问自己的用户论文文件或已发布的公共论文文件
"""

from flask import Blueprint, send_from_directory, request, redirect
from pathlib import Path
import logging
import requests

from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.domain.papers.repositories import UserPaperRepository, PublicPaperRepository
from app.api.v1.schemas import ErrorResponse
from app.config.settings import get_settings
from app.infra.storage.storage_factory import StorageFactory

logger = logging.getLogger(__name__)

# 创建蓝图
files_bp = Blueprint('paper_files', __name__)


@files_bp.route('/papers/<paper_id>/files/<path:file_path>', methods=['GET'])
@login_required
def get_paper_file(paper_id: str, file_path: str):
    """
    获取论文相关文件
    
    权限: 登录用户
    
    路径参数:
        - paper_id: 论文ID
        - file_path: 文件相对路径（如：content_list.json, images/xxx.jpg）
    
    查询参数:
        - paper_type: 论文类型 ('user' 或 'public'), 默认 'user'
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401
        
        paper_type = request.args.get('paper_type', 'user')
        
        # 权限检查
        if paper_type == 'user':
            repo = UserPaperRepository()
            paper = repo.find_by_id(paper_id)
            if not paper or paper.user_id != actor.id:
                return ErrorResponse(error="forbidden", message="无权限访问").to_dict(), 403
        elif paper_type == 'public':
            repo = PublicPaperRepository()
            paper = repo.find_by_id(paper_id)
            if not paper:
                return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404
            # 公共论文的可见性检查
            if paper.visibility != 'published' and actor.role not in ['system-admin', 'library-admin']:
                return ErrorResponse(error="forbidden", message="论文未发布").to_dict(), 403
        else:
            return ErrorResponse(error="invalid_request", message="无效的论文类型").to_dict(), 400
        
        # 构建文件路径
        settings = get_settings()
        
        # 检查存储类型
        if settings.STORAGE_TYPE == "qiniu":
            # 从七牛云获取文件
            return _serve_file_from_qiniu(paper_id, file_path)
        else:
            # 从本地存储获取文件（兼容性处理）
            storage_base = Path(settings.LOCAL_STORAGE_PATH or "./storage")
            file_full_path = storage_base / "papers" / paper_id / file_path
            
            # 安全检查：确保文件在预期目录内
            paper_dir = storage_base / "papers" / paper_id
            try:
                file_full_path.resolve().relative_to(paper_dir.resolve())
            except ValueError:
                return ErrorResponse(error="forbidden", message="非法的文件路径").to_dict(), 403
            
            # 检查文件是否存在
            if not file_full_path.exists() or not file_full_path.is_file():
                return ErrorResponse(error="not_found", message="文件不存在").to_dict(), 404
            
            # 返回文件
            directory = str(file_full_path.parent)
            filename = file_full_path.name
            return send_from_directory(directory, filename)
        
    except Exception as e:
        logger.error(f"获取论文文件失败: {e}")
        return ErrorResponse(error="internal_error", message="获取文件失败").to_dict(), 500


@files_bp.route('/papers/<paper_id>/content-list', methods=['GET'])
@login_required
def get_content_list(paper_id: str):
    """
    获取论文的content_list.json内容（JSON格式返回）
    
    权限: 登录用户
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401
        
        paper_type = request.args.get('paper_type', 'user')
        
        # 权限检查（同上）
        if paper_type == 'user':
            repo = UserPaperRepository()
            paper = repo.find_by_id(paper_id)
            if not paper or paper.user_id != actor.id:
                return ErrorResponse(error="forbidden", message="无权限访问").to_dict(), 403
        
        # 获取content_list.json
        settings = get_settings()
        
        # 检查存储类型
        if settings.STORAGE_TYPE == "qiniu":
            # 从七牛云获取content_list.json
            return _get_content_list_from_qiniu(paper_id)
        else:
            # 从本地存储获取content_list.json（兼容性处理）
            storage_base = Path(settings.LOCAL_STORAGE_PATH or "./storage")
            
            # 查找content_list.json文件
            paper_dir = storage_base / "papers" / paper_id
            content_list_files = list(paper_dir.glob("*_content_list.json"))
            
            if not content_list_files:
                return ErrorResponse(error="not_found", message="content_list.json文件不存在").to_dict(), 404
            
            # 读取并返回JSON
            import json
            with open(content_list_files[0], 'r', encoding='utf-8') as f:
                content_list = json.load(f)
            
            from app.api.v1.schemas import BaseResponse
            return BaseResponse(data=content_list).to_dict()
        
    except Exception as e:
        logger.error(f"获取content_list失败: {e}")
        return ErrorResponse(error="internal_error", message="获取content_list失败").to_dict(), 500


def _serve_file_from_qiniu(paper_id: str, file_path: str):
    """
    从七牛云获取文件并返回
    
    参数:
        paper_id: 论文ID
        file_path: 文件路径
    """
    try:
        settings = get_settings()
        
        # 构建七牛云文件键
        qiniu_key = f"neuink/{paper_id}/{file_path}"
        
        # 获取七牛云存储实例
        storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        # 获取文件内容
        file_content = storage.get_file(qiniu_key)
        if not file_content:
            return ErrorResponse(error="not_found", message="文件不存在").to_dict(), 404
        
        # 获取文件信息
        file_info = storage.get_file_info(qiniu_key)
        content_type = file_info.content_type if file_info else 'application/octet-stream'
        
        # 直接返回文件内容
        from flask import Response
        return Response(file_content, mimetype=content_type)
        
    except Exception as e:
        logger.error(f"从七牛云获取文件失败: {e}")
        return ErrorResponse(error="internal_error", message="获取文件失败").to_dict(), 500


def _get_content_list_from_qiniu(paper_id: str):
    """
    从七牛云获取content_list.json并返回
    
    参数:
        paper_id: 论文ID
    """
    try:
        settings = get_settings()
        
        # 获取七牛云存储实例
        storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        # 列出论文目录下的所有文件
        files = storage.list_files(f"neuink/{paper_id}/")
        
        # 查找content_list.json文件
        content_list_file = None
        for file_info in files:
            if isinstance(file_info, dict) and 'key' in file_info:
                if file_info['key'].endswith('_content_list.json'):
                    content_list_file = file_info
                    break
        
        if not content_list_file:
            return ErrorResponse(error="not_found", message="content_list.json文件不存在").to_dict(), 404
        
        # 获取文件内容
        file_content = storage.get_file(content_list_file['key'])
        if not file_content:
            return ErrorResponse(error="not_found", message="content_list.json文件不存在").to_dict(), 404
        
        # 解析JSON
        import json
        content_list = json.loads(file_content.decode('utf-8'))
        
        from app.api.v1.schemas import BaseResponse
        return BaseResponse(data=content_list).to_dict()
        
    except Exception as e:
        logger.error(f"从七牛云获取content_list失败: {e}")
        return ErrorResponse(error="internal_error", message="获取content_list失败").to_dict(), 500

