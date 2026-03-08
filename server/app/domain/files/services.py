"""
文件域服务：专门处理文件获取和访问

功能：
- 文件获取和访问控制
- 文件元数据管理
- 文件类型支持检查
- 文件访问权限验证

使用规范：
- 不处理文件上传，只处理文件获取
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
- 与存储层和仓库层协作
"""

from typing import Optional, List, Dict, Any
import logging
import os
import mimetypes
from pathlib import Path

from app.core.typing import ID, Actor
from app.domain.files.models import (
    FileMetadata, FileAccessRequest, FileAccessResponse,
    FileTypeSupport
)
from app.infra.storage.base import StorageClient
from app.infra.storage.local_storage import LocalStorageClient
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError,
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class FileService:
    """文件服务类，专注文件获取和访问"""
    
    def __init__(self, storage: StorageClient = None):
        """
        初始化文件服务
        
        参数:
            storage: 存储实例，如果为None则使用本地存储
        """
        self.storage = storage or LocalStorageClient()
    
    def get_file_metadata(self, actor: Actor, file_key: str) -> FileMetadata:
        """
        获取文件元数据
        
        参数:
            actor: 当前操作者
            file_key: 文件键
            
        返回:
            FileMetadata: 文件元数据对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当文件不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：需要认证用户
        if not actor or not actor.is_authenticated:
            raise AuthenticationError("用户未认证")
        
        try:
            # 使用存储客户端获取文件信息
            file_info = self.storage.get_file_info(file_key)
            if not file_info:
                raise NotFoundError(f"文件不存在: {file_key}")
            
            # 创建文件元数据对象
            file_metadata = FileMetadata(
                key=file_key,
                filename=os.path.basename(file_key),
                size=file_info.size,
                content_type=file_info.content_type,
                uploaded_at=file_info.uploaded_at,
                url=file_info.url
            )
            
            logger.info(f"获取文件元数据成功: {file_key}")
            return file_metadata
            
        except Exception as e:
            logger.error(f"获取文件元数据失败: {e}")
            raise DatabaseError(f"获取文件元数据失败: {e}")
    
    def get_file(self, actor: Actor, request: FileAccessRequest) -> FileAccessResponse:
        """
        获取文件内容
        
        参数:
            actor: 当前操作者
            request: 文件访问请求
            
        返回:
            FileAccessResponse: 文件访问响应
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当文件不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当请求无效时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：需要认证用户
        if not actor or not actor.is_authenticated:
            raise AuthenticationError("用户未认证")
        
        # 验证请求
        self._validate_access_request(request)
        
        try:
            # 使用存储客户端获取文件信息
            file_info = self.storage.get_file_info(request.file_key)
            if not file_info:
                raise NotFoundError(f"文件信息不存在: {request.file_key}")
            
            # 获取文件内容
            file_content = self.storage.get_file(request.file_key)
            
            # 创建响应
            response = FileAccessResponse(
                success=True,
                file_key=request.file_key,
                filename=os.path.basename(request.file_key),
                content_type=file_info.content_type,
                size=file_info.size,
                content=file_content,
                url=file_info.url
            )
            
            logger.info(f"获取文件成功: {request.file_key}")
            return response
            
        except Exception as e:
            logger.error(f"获取文件失败: {e}")
            error_response = FileAccessResponse(
                success=False,
                error=str(e)
            )
            return error_response
    
    def get_file_url(self, actor: Actor, file_key: str,
                     expires_in: Optional[int] = None) -> str:
        """
        获取文件访问URL

        参数:
            actor: 当前操作者
            file_key: 文件键
            expires_in: 过期时间（秒）

        返回:
            str: 文件访问URL

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当文件不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：需要认证用户
        if not actor or not actor.is_authenticated:
            raise AuthenticationError("用户未认证")

        try:
            # 使用存储客户端生成访问URL
            url = self.storage.get_url(file_key, expires_in)

            logger.info(f"获取文件URL成功: {file_key}")
            return url

        except Exception as e:
            logger.error(f"获取文件URL失败: {e}")
            raise DatabaseError(f"获取文件URL失败: {e}")

    def get_file_by_key(self, actor: Actor, file_key: str) -> Dict[str, Any]:
        """
        根据文件键获取文件信息（用于API路由）

        参数:
            actor: 当前操作者
            file_key: 文件键（相对路径，如 papers/{paper_id}/pdf/xxx.pdf）

        返回:
            Dict[str, Any]: 文件信息字典

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当文件不存在时
        """
        # 权限检查：需要认证用户
        if not actor or not actor.is_authenticated:
            raise AuthenticationError("用户未认证")

        try:
            # 获取文件信息
            file_info = self.storage.get_file_info(file_key)
            if not file_info:
                raise NotFoundError(f"文件不存在: {file_key}")

            # 获取完整路径
            full_path = self.storage._get_full_path(file_key)

            # 返回文件信息
            return {
                'key': file_key,
                'path': full_path,
                'filename': os.path.basename(file_key),
                'content_type': file_info.content_type,
                'size': file_info.size,
                'url': file_info.url
            }

        except Exception as e:
            if isinstance(e, (NotFoundError, AuthenticationError)):
                raise
            logger.error(f"获取文件失败: {e}")
            raise DatabaseError(f"获取文件失败: {e}")
    
    def list_files(self, actor: Actor, prefix: str = "", 
                   limit: int = 100, offset: int = 0) -> List[FileMetadata]:
        """
        列出文件
        
        参数:
            actor: 当前操作者
            prefix: 文件前缀过滤
            limit: 返回数量限制
            offset: 偏移量
            
        返回:
            List[FileMetadata]: 文件元数据列表
            
        异常:
            AuthenticationError: 当用户未认证时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：需要管理员权限
        if not actor or not actor.is_authenticated or actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以列出文件")
        
        try:
            # 使用存储客户端列出文件
            files = self.storage.list_files(prefix, limit)
            
            # 转换为文件元数据对象
            file_metadata_list = []
            for file_info in files:
                file_metadata = FileMetadata(
                    key=file_info.key,
                    filename=os.path.basename(file_info.key),
                    size=file_info.size,
                    content_type=file_info.content_type,
                    uploaded_at=file_info.uploaded_at,
                    url=file_info.url
                )
                file_metadata_list.append(file_metadata)
            
            logger.info(f"列出文件成功: {len(file_metadata_list)} 个文件")
            return file_metadata_list
            
        except Exception as e:
            logger.error(f"列出文件失败: {e}")
            raise DatabaseError(f"列出文件失败: {e}")
    
    def check_file_support(self, file_type: str) -> FileTypeSupport:
        """
        检查文件类型支持
        
        参数:
            file_type: 文件类型
            
        返回:
            FileTypeSupport: 文件类型支持信息
            
        异常:
            ValidationError: 当文件类型无效时
        """
        # 支持的文件类型
        supported_types = {
            "pdf": FileTypeSupport(
                file_type="pdf",
                supported=True,
                max_size=50 * 1024 * 1024,  # 50MB
                description="PDF文档",
                mime_types=["application/pdf"]
            ),
            "image": FileTypeSupport(
                file_type="image",
                supported=True,
                max_size=10 * 1024 * 1024,  # 10MB
                description="图片文件",
                mime_types=["image/jpeg", "image/png", "image/gif", "image/webp"]
            ),
            "markdown": FileTypeSupport(
                file_type="markdown",
                supported=True,
                max_size=5 * 1024 * 1024,  # 5MB
                description="Markdown文档",
                mime_types=["text/markdown", "text/plain"]
            ),
            "content_list": FileTypeSupport(
                file_type="content_list",
                supported=True,
                max_size=10 * 1024 * 1024,  # 10MB
                description="内容列表JSON文件",
                mime_types=["application/json"]
            ),
            "model": FileTypeSupport(
                file_type="model",
                supported=True,
                max_size=100 * 1024 * 1024,  # 100MB
                description="模型文件",
                mime_types=["application/octet-stream", "application/json"]
            ),
            "layout": FileTypeSupport(
                file_type="layout",
                supported=True,
                max_size=10 * 1024 * 1024,  # 10MB
                description="布局文件",
                mime_types=["application/json", "text/plain"]
            )
        }
        
        # 获取文件类型支持信息
        file_type_support = supported_types.get(file_type.lower())
        if not file_type_support:
            return FileTypeSupport(
                file_type=file_type,
                supported=False,
                max_size=0,
                description="不支持的文件类型",
                mime_types=[]
            )
        
        return file_type_support
    
    def _validate_access_request(self, request: FileAccessRequest):
        """
        验证文件访问请求
        
        参数:
            request: 文件访问请求
            
        异常:
            ValidationError: 当请求无效时
        """
        if not request.file_key:
            raise ValidationError("文件键不能为空")
    
    def _guess_content_type(self, file_key: str) -> str:
        """
        猜测文件内容类型
        
        参数:
            file_key: 文件键
            
        返回:
            str: 内容类型
        """
        content_type, _ = mimetypes.guess_type(file_key)
        return content_type or "application/octet-stream"
    