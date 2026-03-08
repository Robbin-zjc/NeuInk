"""
七牛云存储适配器：实现StorageClient协议

功能：
- 文件上传
- 文件删除
- 文件查询
- 文件列表
"""

import logging
from typing import Optional, BinaryIO, List, Dict, Any
from datetime import datetime
from io import BytesIO

from .base import StorageClient, StoredObject
from .qiniu_storage import QiniuStorage
from app.config.settings import get_settings

logger = logging.getLogger(__name__)


class QiniuStorageAdapter(StorageClient):
    """七牛云存储适配器，实现StorageClient协议"""

    def __init__(self):
        """初始化七牛云存储适配器"""
        self.qiniu = QiniuStorage()
        settings = get_settings()
        self.domain = settings.QINIU_DOMAIN

    def upload_file(
        self,
        file_data: BinaryIO,
        key: str,
        content_type: str = 'application/octet-stream'
    ) -> StoredObject:
        """
        上传文件到七牛云
        
        参数:
            file_data: 文件流
            key: 文件存储键
            content_type: 文件MIME类型
            
        返回:
            StoredObject: 存储对象
        """
        try:
            # 获取文件大小
            current_pos = file_data.tell()
            file_data.seek(0, 2)  # 移到末尾
            size = file_data.tell()
            file_data.seek(current_pos)  # 恢复到原始位置
            
            result = self.qiniu.upload_file(
                file_data=file_data,
                filename=key,  # 使用完整的key作为filename，保持路径结构
                file_type='pdf' if '.pdf' in key else 'other',
                description=f'Paper file: {key}'
            )
            
            # 构建完整路径
            full_key = result['key']
            url = result['url']
            
            return StoredObject(
                key=full_key,
                url=url,
                size=size,
                content_type=content_type,
                uploaded_at=datetime.utcnow().isoformat() + 'Z'
            )
            
        except Exception as e:
            logger.error(f"七牛云上传失败: {e}", exc_info=True)
            raise

    def delete_file(self, key: str) -> bool:
        """
        删除文件
        
        参数:
            key: 文件键
            
        返回:
            bool: 是否成功
        """
        try:
            return self.qiniu.delete_file(key)
        except Exception as e:
            logger.error(f"删除文件失败: {e}", exc_info=True)
            return False

    def file_exists(self, key: str) -> bool:
        """
        检查文件是否存在
        
        参数:
            key: 文件键
            
        返回:
            bool: 是否存在
        """
        try:
            # 列出文件检查是否存在
            files = self.qiniu.list_files(prefix=key, limit=1)
            return len(files) > 0
        except Exception as e:
            logger.error(f"检查文件失败: {e}", exc_info=True)
            return False

    def get_file(self, key: str) -> Optional[bytes]:
        """
        获取文件内容
        
        参数:
            key: 文件键
            
        返回:
            bytes: 文件内容
        """
        try:
            url = self.qiniu.get_file_url(key)
            import requests
            response = requests.get(url, timeout=30)
            if response.status_code == 200:
                return response.content
            return None
        except Exception as e:
            logger.error(f"获取文件内容失败: {e}", exc_info=True)
            return None

    def get_file_info(self, key: str) -> Optional[StoredObject]:
        """
        获取文件信息
        
        参数:
            key: 文件键
            
        返回:
            StoredObject: 文件信息对象
        """
        try:
            if not self.file_exists(key):
                return None
            
            url = self.qiniu.get_file_url(key)
            # 由于七牛云API限制，这里返回基本信息
            return StoredObject(
                key=key,
                url=url,
                size=0,  # 七牛云API不直接返回大小，需要通过stat接口
                content_type='application/octet-stream',
                uploaded_at=datetime.utcnow()
            )
        except Exception as e:
            logger.error(f"获取文件信息失败: {e}", exc_info=True)
            return None

    def list_files(self, prefix: str = '', limit: int = 100) -> List[Dict[str, Any]]:
        """
        列出文件
        
        参数:
            prefix: 前缀
            limit: 限制数量
            
        返回:
            List: 文件列表
        """
        try:
            return self.qiniu.list_files(prefix=prefix, limit=limit)
        except Exception as e:
            logger.error(f"列出文件失败: {e}", exc_info=True)
            return []

    def move_file(self, old_key: str, new_key: str) -> bool:
        """
        移动文件
        
        参数:
            old_key: 原始键
            new_key: 新键
            
        返回:
            bool: 是否成功
        """
        try:
            return self.qiniu.move_file(old_key, new_key)
        except Exception as e:
            logger.error(f"移动文件失败: {e}", exc_info=True)
            return False

    def upload_file_from_bytes(
        self,
        file_data: bytes,
        key: str,
        content_type: str = 'application/octet-stream'
    ) -> StoredObject:
        """
        直接从字节数据上传文件到七牛云
        
        参数:
            file_data: 文件字节数据
            key: 文件存储键
            content_type: 文件MIME类型
            
        返回:
            StoredObject: 存储对象
        """
        try:
            result = self.qiniu.upload_file_from_bytes(
                file_data=file_data,
                filename=key,  # 使用完整的key作为filename，保持路径结构
                file_type='pdf' if '.pdf' in key else 'image' if any(key.lower().endswith(ext) for ext in ['.jpg', '.jpeg', '.png', '.gif', '.webp']) else 'other',
                description=f'Paper file: {key}'
            )
            
            # 构建完整路径
            full_key = result['key']
            url = result['url']
            
            return StoredObject(
                key=full_key,
                url=url,
                size=len(file_data),
                content_type=content_type,
                uploaded_at=datetime.utcnow().isoformat() + 'Z'
            )
            
        except Exception as e:
            logger.error(f"七牛云上传失败: {e}", exc_info=True)
            raise

    def batch_upload_files(
        self,
        files_data: List[Dict[str, Any]],
        default_content_type: str = 'application/octet-stream'
    ) -> List[StoredObject]:
        """
        批量上传文件到七牛云
        
        参数:
            files_data: 文件数据列表，每个元素包含 {'data': bytes, 'key': str, 'content_type': str}
            default_content_type: 默认MIME类型
            
        返回:
            List[StoredObject]: 存储对象列表
        """
        results = []
        
        for file_info in files_data:
            try:
                content_type = file_info.get('content_type', default_content_type)
                stored_object = self.upload_file_from_bytes(
                    file_data=file_info['data'],
                    key=file_info['key'],
                    content_type=content_type
                )
                results.append(stored_object)
                logger.info(f"批量上传文件成功: {file_info['key']}")
            except Exception as e:
                logger.error(f"批量上传文件失败: {file_info['key']}, 错误: {e}")
                # 继续处理其他文件，不中断整个批量上传过程
                # 创建一个错误标记的对象
                error_object = StoredObject(
                    key=file_info['key'],
                    url='',
                    size=0,
                    content_type=content_type,
                    uploaded_at=datetime.utcnow().isoformat() + 'Z'
                )
                results.append(error_object)
        
        return results

