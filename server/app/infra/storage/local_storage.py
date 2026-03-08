"""
本地文件存储实现

功能：
- 实现StorageClient协议的本地存储
- 支持文件上传、删除、URL生成
- 提供文件管理功能

使用规范：
- 适用于开发和测试环境
- 生产环境建议使用云存储
- 文件路径使用相对路径
- URL生成基于配置的基础URL
"""

import os
import shutil
import urllib.parse
from typing import BinaryIO, Optional, List
from datetime import datetime

from app.core.typing import ISODateTime
from app.core.utils import now_iso, sanitize_filename
from app.core.errors import FileUploadError, FileProcessingError, NotFoundError
from app.config.settings import get_settings
from .base import StorageClient, StoredObject, get_content_type


class LocalStorageClient(StorageClient):
    """本地文件存储客户端"""
    
    def __init__(self, base_path: Optional[str] = None, base_url: Optional[str] = None):
        """
        初始化本地存储客户端
        
        参数:
            base_path: 存储根路径，默认从配置读取
            base_url: 访问URL前缀，默认从配置读取
        """
        settings = get_settings()
        
        self.base_path = base_path or settings.LOCAL_STORAGE_PATH
        self.base_url = base_url or settings.LOCAL_STORAGE_URL
        
        # 确保存储目录存在
        os.makedirs(self.base_path, exist_ok=True)
    
    def _get_full_path(self, key: str) -> str:
        """
        获取文件的完整路径
        
        参数:
            key: 存储键名/路径
            
        返回:
            str: 完整的文件系统路径
        """
        # 规范化路径，防止目录遍历攻击
        key = os.path.normpath(key).lstrip(os.sep)
        if key.startswith('..') or '..' in key:
            raise FileProcessingError(f"无效的文件路径: {key}")
        
        return os.path.join(self.base_path, key)
    
    def _get_file_url(self, key: str) -> str:
        """
        获取文件的访问URL
        
        参数:
            key: 存储键名/路径
            
        返回:
            str: 文件访问URL
        """
        # URL编码路径
        encoded_key = urllib.parse.quote(key)
        return f"{self.base_url.rstrip('/')}/{encoded_key}"
    
    def upload_file(
        self,
        file_obj: BinaryIO,
        key: str,
        content_type: str,
        metadata: Optional[dict] = None
    ) -> StoredObject:
        """
        上传文件到本地存储

        参数:
            file_obj: 文件对象
            key: 存储键名/路径
            content_type: MIME类型
            metadata: 额外的元数据（本地存储忽略）

        返回:
            StoredObject: 已存储对象的元数据

        异常:
            FileUploadError: 当上传失败时抛出
        """
        try:
            # 分离路径和文件名，只清理文件名部分
            if '/' in key:
                path_parts = key.rsplit('/', 1)
                dir_path_key = path_parts[0]
                filename = sanitize_filename(path_parts[1])
                key = f"{dir_path_key}/{filename}"
            else:
                key = sanitize_filename(key)

            # 获取完整路径
            full_path = self._get_full_path(key)

            # 确保目录存在
            dir_path = os.path.dirname(full_path)
            os.makedirs(dir_path, exist_ok=True)

            # 获取文件大小
            current_pos = file_obj.tell()
            file_obj.seek(0, 2)  # 移到文件末尾
            size = file_obj.tell()
            file_obj.seek(current_pos)  # 回到原位置

            # 写入文件
            with open(full_path, 'wb') as f:
                shutil.copyfileobj(file_obj, f)

            # 返回存储对象信息
            return StoredObject(
                key=key,
                url=self._get_file_url(key),
                size=size,
                content_type=content_type,
                uploaded_at=now_iso()
            )

        except Exception as e:
            raise FileUploadError(f"文件上传失败: {e}")
    
    def delete_file(self, key: str) -> bool:
        """
        删除本地文件
        
        参数:
            key: 存储键名/路径
            
        返回:
            bool: 是否删除成功
            
        异常:
            FileProcessingError: 当删除失败时抛出
        """
        try:
            full_path = self._get_full_path(key)
            
            if not os.path.exists(full_path):
                return False
            
            os.remove(full_path)
            
            # 尝试删除空目录
            try:
                parent_dir = os.path.dirname(full_path)
                if parent_dir != self.base_path:
                    os.rmdir(parent_dir)
            except OSError:
                # 目录不为空，忽略错误
                pass
            
            return True
            
        except Exception as e:
            raise FileProcessingError(f"文件删除失败: {e}")
    
    def get_file(self, key: str) -> bytes:
        """
        获取文件内容
        
        参数:
            key: 存储键名/路径
            
        返回:
            bytes: 文件内容
            
        异常:
            NotFoundError: 当文件不存在时抛出
            FileProcessingError: 当读取失败时抛出
        """
        try:
            full_path = self._get_full_path(key)
            
            if not os.path.exists(full_path):
                raise NotFoundError(f"文件不存在: {key}")
            
            with open(full_path, 'rb') as f:
                return f.read()
                
        except Exception as e:
            if isinstance(e, NotFoundError):
                raise
            raise FileProcessingError(f"读取文件失败: {e}")
    
    def get_url(self, key: str, expires_in: Optional[int] = None) -> str:
        """
        获取文件访问URL
        
        参数:
            key: 存储键名/路径
            expires_in: 过期时间（本地存储忽略）
            
        返回:
            str: 文件访问URL
            
        异常:
            NotFoundError: 当文件不存在时抛出
        """
        full_path = self._get_full_path(key)
        
        if not os.path.exists(full_path):
            raise NotFoundError(f"文件不存在: {key}")
        
        return self._get_file_url(key)
    
    def file_exists(self, key: str) -> bool:
        """
        检查文件是否存在
        
        参数:
            key: 存储键名/路径
            
        返回:
            bool: 文件是否存在
        """
        full_path = self._get_full_path(key)
        return os.path.isfile(full_path)
    
    def get_file_info(self, key: str) -> Optional[StoredObject]:
        """
        获取文件信息
        
        参数:
            key: 存储键名/路径
            
        返回:
            Optional[StoredObject]: 文件信息，如果不存在返回None
        """
        try:
            full_path = self._get_full_path(key)
            
            if not os.path.exists(full_path):
                return None
            
            # 获取文件信息
            stat = os.stat(full_path)
            content_type = get_content_type(key)
            
            return StoredObject(
                key=key,
                url=self._get_file_url(key),
                size=stat.st_size,
                content_type=content_type,
                uploaded_at=datetime.fromtimestamp(stat.st_mtime).isoformat() + "Z"
            )
            
        except Exception:
            return None
    
    def copy_file(self, source_key: str, dest_key: str) -> bool:
        """
        复制文件
        
        参数:
            source_key: 源文件键名/路径
            dest_key: 目标文件键名/路径
            
        返回:
            bool: 是否复制成功
        """
        try:
            source_path = self._get_full_path(source_key)
            dest_path = self._get_full_path(dest_key)
            
            if not os.path.exists(source_path):
                return False
            
            # 确保目标目录存在
            os.makedirs(os.path.dirname(dest_path), exist_ok=True)
            
            shutil.copy2(source_path, dest_path)
            return True
            
        except Exception:
            return False
    
    def move_file(self, source_key: str, dest_key: str) -> bool:
        """
        移动文件
        
        参数:
            source_key: 源文件键名/路径
            dest_key: 目标文件键名/路径
            
        返回:
            bool: 是否移动成功
        """
        try:
            source_path = self._get_full_path(source_key)
            dest_path = self._get_full_path(dest_key)
            
            if not os.path.exists(source_path):
                return False
            
            # 确保目标目录存在
            os.makedirs(os.path.dirname(dest_path), exist_ok=True)
            
            shutil.move(source_path, dest_path)
            return True
            
        except Exception:
            return False
    
    def list_files(self, prefix: str, limit: Optional[int] = None) -> List[StoredObject]:
        """
        列出文件
        
        参数:
            prefix: 路径前缀
            limit: 最大返回数量
            
        返回:
            List[StoredObject]: 文件信息列表
        """
        try:
            prefix_path = self._get_full_path(prefix)
            
            if not os.path.exists(prefix_path):
                return []
            
            files = []
            
            for root, dirs, filenames in os.walk(prefix_path):
                for filename in filenames:
                    if limit and len(files) >= limit:
                        break
                    
                    # 计算相对路径
                    full_path = os.path.join(root, filename)
                    rel_path = os.path.relpath(full_path, self.base_path)
                    
                    # 转换为Unix风格的路径
                    key = rel_path.replace(os.sep, '/')
                    
                    # 获取文件信息
                    file_info = self.get_file_info(key)
                    if file_info:
                        files.append(file_info)
                
                if limit and len(files) >= limit:
                    break
            
            return files
            
        except Exception:
            return []