"""
对象存储模块：提供文件存储抽象和实现

功能：
- 统一的文件存储接口抽象
- 本地存储实现
- 云存储实现（S3/MinIO）
- 文件元数据管理
- 文件操作工具

编码规范：
- 使用StorageClient协议抽象存储操作
- 支持多种存储后端，通过配置切换
- 文件路径按业务逻辑组织（papers/{paperId}/...）
- 所有存储操作要有错误处理
- 文件上传要验证类型和大小限制
"""

from .base import StorageClient, StoredObject
from .local_storage import LocalStorageClient
from .file_tools import FileUploadTool, FileDeletionTool, FileModificationTool

__all__ = [
    "StorageClient",
    "StoredObject",
    "LocalStorageClient",
    "FileUploadTool",
    "FileDeletionTool",
    "FileModificationTool"
]