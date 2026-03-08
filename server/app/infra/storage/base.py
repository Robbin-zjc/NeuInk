"""
存储客户端抽象接口

功能：
- 定义统一的文件存储操作接口
- 支持多种存储后端的实现
- 提供文件元数据结构

使用规范：
- 所有存储实现必须实现StorageClient协议
- 文件路径使用相对路径，不包含协议和域名
- 文件上传要返回可访问的URL
- 支持文件删除和URL生成
"""

from typing import Protocol, BinaryIO, NamedTuple, Optional
from datetime import datetime

from app.core.typing import ISODateTime


class StoredObject(NamedTuple):
    """已存储对象的元数据"""
    key: str                    # 存储键名/路径
    url: str                    # 访问URL
    size: int                   # 文件大小（字节）
    content_type: str           # MIME类型
    uploaded_at: ISODateTime     # 上传时间


class StorageClient(Protocol):
    """存储客户端协议接口"""
    
    def upload_file(
        self, 
        file_obj: BinaryIO, 
        key: str, 
        content_type: str,
        metadata: Optional[dict] = None
    ) -> StoredObject:
        """
        上传文件
        
        参数:
            file_obj: 文件对象
            key: 存储键名/路径
            content_type: MIME类型
            metadata: 额外的元数据
            
        返回:
            StoredObject: 已存储对象的元数据
            
        异常:
            FileUploadError: 当上传失败时抛出
        """
        ...
    
    def delete_file(self, key: str) -> bool:
        """
        删除文件
        
        参数:
            key: 存储键名/路径
            
        返回:
            bool: 是否删除成功
            
        异常:
            FileProcessingError: 当删除失败时抛出
        """
        ...
    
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
        ...
    
    def get_url(self, key: str, expires_in: Optional[int] = None) -> str:
        """
        获取文件访问URL
        
        参数:
            key: 存储键名/路径
            expires_in: 过期时间（秒），None表示永久URL
            
        返回:
            str: 文件访问URL
            
        异常:
            NotFoundError: 当文件不存在时抛出
        """
        ...
    
    def file_exists(self, key: str) -> bool:
        """
        检查文件是否存在
        
        参数:
            key: 存储键名/路径
            
        返回:
            bool: 文件是否存在
        """
        ...
    
    def get_file_info(self, key: str) -> Optional[StoredObject]:
        """
        获取文件信息
        
        参数:
            key: 存储键名/路径
            
        返回:
            Optional[StoredObject]: 文件信息，如果不存在返回None
        """
        ...
    
    def copy_file(self, source_key: str, dest_key: str) -> bool:
        """
        复制文件
        
        参数:
            source_key: 源文件键名/路径
            dest_key: 目标文件键名/路径
            
        返回:
            bool: 是否复制成功
        """
        ...
    
    def move_file(self, source_key: str, dest_key: str) -> bool:
        """
        移动文件
        
        参数:
            source_key: 源文件键名/路径
            dest_key: 目标文件键名/路径
            
        返回:
            bool: 是否移动成功
        """
        ...
    
    def list_files(self, prefix: str, limit: Optional[int] = None) -> list:
        """
        列出文件
        
        参数:
            prefix: 路径前缀
            limit: 最大返回数量
            
        返回:
            list: 文件信息列表
        """
        ...


def generate_paper_file_path(paper_id: str, file_type: str, filename: str) -> str:
    """
    生成论文文件路径

    参数:
        paper_id: 论文ID
        file_type: 文件类型（pdf, image, markdown等）
        filename: 文件名

    返回:
        str: 文件路径

    示例:
        >>> generate_paper_file_path("abc123", "pdf", "paper.pdf")
        'abc123/pdf/paper.pdf'
    """
    return f"{paper_id}/{file_type}/{filename}"


def generate_paper_image_path(paper_id: str, block_id: str, filename: str) -> str:
    """
    生成论文图片路径

    参数:
        paper_id: 论文ID
        block_id: 块ID
        filename: 文件名

    返回:
        str: 图片路径

    示例:
        >>> generate_paper_image_path("abc123", "block456", "figure.png")
        'abc123/block_images/block456/figure.png'
    """
    return f"{paper_id}/block_images/{block_id}/{filename}"


def generate_mineru_file_path(paper_id: str, file_type: str, filename: str) -> str:
    """
    生成Mineru解析文件路径

    参数:
        paper_id: 论文ID
        file_type: 文件类型（markdown, content_list等）
        filename: 文件名

    返回:
        str: 文件路径
    """
    return f"{paper_id}/mineru/{file_type}/{filename}"


def get_file_extension(filename: str) -> str:
    """
    获取文件扩展名
    
    参数:
        filename: 文件名
        
    返回:
        str: 文件扩展名（包含点号）
    """
    return f".{filename.split('.')[-1].lower()}" if '.' in filename else ""


def get_content_type(filename: str) -> str:
    """
    根据文件名获取MIME类型
    
    参数:
        filename: 文件名
        
    返回:
        str: MIME类型
    """
    extension = get_file_extension(filename).lower()
    
    content_types = {
        '.pdf': 'application/pdf',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.txt': 'text/plain',
        '.md': 'text/markdown',
        '.json': 'application/json',
        '.zip': 'application/zip',
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.xls': 'application/vnd.ms-excel',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
    
    return content_types.get(extension, 'application/octet-stream')