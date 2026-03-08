"""
存储工厂类：根据配置创建相应的存储实例

支持的存储类型：
- local: 本地存储
- qiniu: 七牛云存储
- s3: AWS S3
- minio: MinIO
"""

import logging
from typing import Union

logger = logging.getLogger(__name__)


class StorageFactory:
    """存储工厂类"""

    @staticmethod
    def create(storage_type: str = 'qiniu') -> 'StorageClient':
        """
        根据存储类型创建存储实例
        
        参数:
            storage_type: 存储类型（local, qiniu, s3, minio）
            
        返回:
            StorageClient: 存储实例
            
        异常:
            ValueError: 当存储类型不支持时
        """
        storage_type = storage_type.lower()
        
        if storage_type == 'qiniu':
            from .qiniu_storage_adapter import QiniuStorageAdapter
            return QiniuStorageAdapter()
        elif storage_type == 'local':
            from .local_storage import LocalStorageClient
            return LocalStorageClient()
        elif storage_type == 's3':
            from .s3_storage import S3StorageClient
            return S3StorageClient()
        elif storage_type == 'minio':
            from .minio_storage import MinIOStorageClient
            return MinIOStorageClient()
        else:
            raise ValueError(f"不支持的存储类型: {storage_type}")

