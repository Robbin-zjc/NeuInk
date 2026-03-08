"""
文件工具：基于存储客户端的文件操作工具

功能：
- 文件上传处理
- 文件类型验证
- 文件大小检查
- 文件删除和修改

使用规范：
- 基于StorageClient协议实现
- 与存储层协作
- 完整的错误处理和日志记录
"""

import os
import uuid
import hashlib
import json
import time
from typing import Optional, Dict, Any, BinaryIO, List
import logging
from pathlib import Path

from .base import StorageClient, StoredObject, get_content_type
from .local_storage import LocalStorageClient
from app.domain.files.models import FileMetadata
from app.core.errors import ValidationError, DatabaseError

logger = logging.getLogger(__name__)


class FileUploadTool:
    """文件上传工具类"""

    def __init__(self, storage: StorageClient = None):
        """
        初始化文件上传工具

        参数:
            storage: 存储实例，如果为None则使用配置中的存储类型
        """
        if storage is None:
            from app.config.settings import get_settings
            from .storage_factory import StorageFactory
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)

        self.storage = storage
        
        # 支持的文件类型配置
        self.supported_types = {
            "pdf": {
                "mime_types": ["application/pdf"],
                "max_size": 50 * 1024 * 1024,  # 50MB
                "extensions": [".pdf"]
            },
            "image": {
                "mime_types": ["image/jpeg", "image/png", "image/gif", "image/webp"],
                "max_size": 10 * 1024 * 1024,  # 10MB
                "extensions": [".jpg", ".jpeg", ".png", ".gif", ".webp"]
            },
            "markdown": {
                "mime_types": ["text/markdown", "text/plain"],
                "max_size": 5 * 1024 * 1024,  # 5MB
                "extensions": [".md", ".markdown", ".txt"]
            },
            "content_list": {
                "mime_types": ["application/json"],
                "max_size": 10 * 1024 * 1024,  # 10MB
                "extensions": [".json"]
            },
            "model": {
                "mime_types": ["application/octet-stream", "application/json"],
                "max_size": 100 * 1024 * 1024,  # 100MB
                "extensions": [".json", ".bin", ".pkl"]
            },
            "layout": {
                "mime_types": ["application/json", "text/plain"],
                "max_size": 10 * 1024 * 1024,  # 10MB
                "extensions": [".json", ".txt"]
            }
        }
    
    def upload_file(self, file_data: BinaryIO, filename: str,
                   file_type: str, paper_id: Optional[str] = None,
                   block_id: Optional[str] = None,
                   description: Optional[str] = None) -> FileMetadata:
        """
        上传文件
        
        参数:
            file_data: 文件数据流
            filename: 原始文件名
            file_type: 文件类型
            paper_id: 论文ID（可选）
            block_id: 块ID（仅图片需要）
            description: 文件描述（可选）
           
        返回:
            FileMetadata: 文件元数据对象
           
        异常:
            ValidationError: 当文件无效时
            DatabaseError: 当上传失败时
        """
        try:
            # 验证文件类型
            self._validate_file_type(file_type)
           
            # 读取文件数据
            file_content = file_data.read()
            file_size = len(file_content)
           
            # 验证文件大小
            self._validate_file_size(file_type, file_size)
           
            # 验证文件扩展名
            self._validate_file_extension(filename, file_type)
           
            # 生成文件键
            file_key = self._generate_file_key(file_type, paper_id, block_id, filename)
           
            # 上传文件到存储
            from io import BytesIO
            stored_object = self.storage.upload_file(
                BytesIO(file_content),
                file_key,
                get_content_type(filename)
            )
           
            # 创建文件元数据
            file_metadata = FileMetadata(
                key=file_key,
                filename=filename,
                size=stored_object.size,
                content_type=stored_object.content_type,
                uploaded_at=stored_object.uploaded_at,
                url=stored_object.url
            )
           
            logger.info(f"文件上传成功: {file_key}")
            return file_metadata
           
        except Exception as e:
            logger.error(f"文件上传失败: {e}")
            raise DatabaseError(f"文件上传失败: {e}")
    
    def upload_file_with_deduplication(self, file_data: BinaryIO, filename: str,
                                   file_type: str, paper_id: Optional[str] = None,
                                   block_id: Optional[str] = None,
                                   description: Optional[str] = None) -> FileMetadata:
        """
        上传文件（带去重功能）
        
        参数:
            file_data: 文件数据流
            filename: 原始文件名
            file_type: 文件类型
            paper_id: 论文ID（可选）
            block_id: 块ID（仅图片需要）
            description: 文件描述（可选）
           
        返回:
            FileMetadata: 文件元数据对象
           
        异常:
            ValidationError: 当文件无效时
            DatabaseError: 当上传失败时
        """
        try:
            # 验证文件类型
            self._validate_file_type(file_type)
           
            # 读取文件数据
            file_content = file_data.read()
            file_size = len(file_content)
           
            # 验证文件大小
            self._validate_file_size(file_type, file_size)
           
            # 验证文件扩展名
            self._validate_file_extension(filename, file_type)
           
            # 计算文件哈希用于去重
            import hashlib
            file_hash = hashlib.md5(file_content).hexdigest()
            
            # 基于哈希生成文件键，确保相同内容有相同键
            hash_based_key = self._generate_hash_based_file_key(
                file_type, paper_id, block_id, filename, file_hash
            )
            
            # 检查文件是否已存在
            if self.storage.file_exists(hash_based_key):
                logger.info(f"文件已存在，跳过上传: {hash_based_key}")
                file_info = self.storage.get_file_info(hash_based_key)
                return FileMetadata(
                    key=hash_based_key,
                    filename=filename,
                    size=file_info.size if hasattr(file_info, 'size') else file_size,
                    content_type=file_info.content_type if hasattr(file_info, 'content_type') else get_content_type(filename),
                    uploaded_at=file_info.uploaded_at if hasattr(file_info, 'uploaded_at') else None,
                    url=file_info.url if hasattr(file_info, 'url') else self._build_url(hash_based_key)
                )
            
            # 文件不存在，执行上传
            from io import BytesIO
            stored_object = self.storage.upload_file(
                BytesIO(file_content),
                hash_based_key,
                get_content_type(filename)
            )
           
            # 创建文件元数据
            file_metadata = FileMetadata(
                key=hash_based_key,
                filename=filename,
                size=stored_object.size,
                content_type=stored_object.content_type,
                uploaded_at=stored_object.uploaded_at,
                url=stored_object.url
            )
           
            logger.info(f"文件上传成功（去重模式）: {hash_based_key}")
            return file_metadata
           
        except Exception as e:
            logger.error(f"文件上传失败（去重模式）: {e}")
            raise DatabaseError(f"文件上传失败: {e}")
    
    def _validate_file_type(self, file_type: str):
        """
        验证文件类型
        
        参数:
            file_type: 文件类型
            
        异常:
            ValidationError: 当文件类型不支持时
        """
        if file_type not in self.supported_types:
            raise ValidationError(f"不支持的文件类型: {file_type}")
    
    def _validate_file_size(self, file_type: str, file_size: int):
        """
        验证文件大小
        
        参数:
            file_type: 文件类型
            file_size: 文件大小
            
        异常:
            ValidationError: 当文件大小超出限制时
        """
        max_size = self.supported_types[file_type]["max_size"]
        if file_size > max_size:
            raise ValidationError(f"文件大小超出限制: {file_size} > {max_size}")
    
    def _validate_file_extension(self, filename: str, file_type: str):
        """
        验证文件扩展名
        
        参数:
            filename: 文件名
            file_type: 文件类型
            
        异常:
            ValidationError: 当文件扩展名不支持时
        """
        file_ext = Path(filename).suffix.lower()
        allowed_extensions = self.supported_types[file_type]["extensions"]
        
        if file_ext not in allowed_extensions:
            raise ValidationError(f"不支持的文件扩展名: {file_ext}")
    
    def _generate_file_key(self, file_type: str, paper_id: Optional[str],
                         block_id: Optional[str], filename: str) -> str:
        """
        生成文件键

        参数:
            file_type: 文件类型 (pdf, image, etc.)
            paper_id: 论文ID (必需)
            block_id: 块ID (未使用)
            filename: 文件名

        返回:
            str: 文件键 (七牛云存储路径)

        路径格式:
            - PDF: neuink/{paper_id}/pdf/{filename}
            - 图片: neuink/{paper_id}/block_images/{filename}
        """
        # 验证paper_id是否存在
        if not paper_id:
            raise ValidationError("paper_id是必需的，不能为空")
        
        # 为通用图片名（如image.png, image.jpg）添加时间戳避免冲突
        if file_type == 'image':
            file_ext = Path(filename).suffix.lower()
            base_name = Path(filename).stem.lower()
            
            # 检查是否是通用图片名
            common_names = ['image', 'img', 'picture', 'pic', 'photo']
            if base_name in common_names:
                # 添加时间戳
                timestamp = int(time.time())
                filename = f"{base_name}_{timestamp}{file_ext}"

        # 使用neuink/paper_id作为文件夹
        if file_type == 'pdf':
            # PDF: neuink/{paper_id}/pdf/{filename}
            return f"neuink/{paper_id}/pdf/{filename}"
        elif file_type == 'image':
            # 图片: neuink/{paper_id}/block_images/{filename}
            return f"neuink/{paper_id}/block_images/{filename}"
        else:
            # 其他类型: neuink/{paper_id}/{file_type}/{filename}
            return f"neuink/{paper_id}/{file_type}/{filename}"
    
    def _generate_hash_based_file_key(self, file_type: str, paper_id: Optional[str],
                                   block_id: Optional[str], filename: str, file_hash: str) -> str:
        """
        基于哈希生成文件键，确保相同内容有相同键

        参数:
            file_type: 文件类型 (pdf, image, etc.)
            paper_id: 论文ID (必需)
            block_id: 块ID (未使用)
            filename: 文件名
            file_hash: 文件MD5哈希

        返回:
            str: 文件键 (七牛云存储路径)
        """
        # 验证paper_id是否存在
        if not paper_id:
            raise ValidationError("paper_id是必需的，不能为空")
            
        # 获取文件扩展名
        file_ext = Path(filename).suffix.lower()
        
        # 使用哈希作为文件名的一部分
        if file_type == 'pdf':
            # PDF: neuink/{paper_id}/pdf/{hash}.pdf
            return f"neuink/{paper_id}/pdf/{file_hash}{file_ext}"
        elif file_type == 'image':
            # 图片: neuink/{paper_id}/block_images/{hash}.jpg
            return f"neuink/{paper_id}/block_images/{file_hash}{file_ext}"
        else:
            # 其他类型: neuink/{paper_id}/{file_type}/{hash}.ext
            return f"neuink/{paper_id}/{file_type}/{file_hash}{file_ext}"
    
    def _build_url(self, file_key: str) -> str:
        """
        构建文件URL
        
        参数:
            file_key: 文件键
            
        返回:
            str: 文件URL
        """
        from app.config.settings import get_settings
        settings = get_settings()
        return f"https://{settings.QINIU_DOMAIN}/{file_key}"


class FileDeletionTool:
    """文件删除工具类"""
    
    def __init__(self, storage: StorageClient = None):
        """
        初始化文件删除工具
        
        参数:
            storage: 存储实例，如果为None则使用配置中的存储类型
        """
        if storage is None:
            from app.config.settings import get_settings
            from .storage_factory import StorageFactory
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        self.storage = storage
    
    def delete_file(self, file_key: str, 
                    force: bool = False) -> Dict[str, Any]:
        """
        删除文件
        
        参数:
            file_key: 文件键
            force: 是否强制删除
            
        返回:
            Dict[str, Any]: 删除结果
            
        异常:
            ValidationError: 当参数无效时
            DatabaseError: 当删除失败时
        """
        try:
            # 检查文件是否存在
            if not self.storage.file_exists(file_key):
                raise ValidationError(f"文件不存在: {file_key}")
            
            # 检查文件是否被引用（在实际实现中应该检查数据库）
            # 这里只是示例，实际应该检查文件是否被论文或其他实体引用
            if not force and self._is_file_referenced(file_key):
                raise ValidationError(f"文件被引用，无法删除: {file_key}")
            
            # 删除文件
            success = self.storage.delete_file(file_key)
            
            if success:
                logger.info(f"删除文件成功: {file_key}")
                return {
                    "success": True,
                    "file_key": file_key,
                    "message": "文件删除成功"
                }
            else:
                logger.error(f"删除文件失败: {file_key}")
                return {
                    "success": False,
                    "file_key": file_key,
                    "error": "存储层删除失败"
                }
                
        except Exception as e:
            logger.error(f"删除文件失败: {e}")
            raise DatabaseError(f"删除文件失败: {e}")
    
    def _is_file_referenced(self, file_key: str) -> bool:
        """
        检查文件是否被引用
        
        参数:
            file_key: 文件键
            
        返回:
            bool: 是否被引用
        """
        # 在实际实现中，应该检查数据库中哪些文件被引用
        # 这里只是示例，假设所有文件都不被引用
        return False


class FileModificationTool:
    """文件修改工具类"""
    
    def __init__(self, storage: StorageClient = None):
        """
        初始化文件修改工具
        
        参数:
            storage: 存储实例，如果为None则使用配置中的存储类型
        """
        if storage is None:
            from app.config.settings import get_settings
            from .storage_factory import StorageFactory
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        self.storage = storage
    
    def modify_json_file(self, file_key: str, modifications: Dict[str, Any]) -> FileMetadata:
        """
        修改JSON文件内容
        
        参数:
            file_key: 文件键
            modifications: 修改内容
            
        返回:
            FileMetadata: 更新后的文件元数据对象
            
        异常:
            ValidationError: 当参数无效时
            DatabaseError: 当修改失败时
        """
        try:
            # 检查文件是否存在
            if not self.storage.file_exists(file_key):
                raise ValidationError(f"文件不存在: {file_key}")
            
            # 获取原文件信息
            original_info = self.storage.get_file_info(file_key)
            if not original_info:
                raise ValidationError(f"文件信息不存在: {file_key}")
            
            # 读取原文件内容
            original_content = self.storage.get_file(file_key)
            if not original_content:
                raise ValidationError(f"无法读取文件内容: {file_key}")
            
            # 解析JSON
            try:
                json_data = json.loads(original_content.decode('utf-8'))
            except json.JSONDecodeError as e:
                raise ValidationError(f"文件不是有效的JSON格式: {e}")
            
            # 应用修改
            self._apply_json_modifications(json_data, modifications)
            
            # 转换回JSON字符串
            updated_content = json.dumps(json_data, ensure_ascii=False, indent=2)
            updated_bytes = updated_content.encode('utf-8')
            
            # 更新文件内容 - 注意：这里需要实现文件的更新功能
            # 当前StorageClient协议没有update_file方法，我们可能需要扩展协议
            # 暂时使用删除后重新上传的方式
            self.storage.delete_file(file_key)
            from io import BytesIO
            stored_object = self.storage.upload_file(
                BytesIO(updated_bytes),
                file_key,
                "application/json"
            )
            
            # 创建文件元数据对象
            file_metadata = FileMetadata(
                key=file_key,
                filename=original_info.key.split('/')[-1],
                size=stored_object.size,
                content_type=stored_object.content_type,
                uploaded_at=stored_object.uploaded_at,
                url=stored_object.url
            )
            
            logger.info(f"修改JSON文件成功: {file_key}")
            return file_metadata
            
        except Exception as e:
            logger.error(f"修改JSON文件失败: {e}")
            raise DatabaseError(f"修改JSON文件失败: {e}")
    
    def _apply_json_modifications(self, json_data: Dict[str, Any], 
                               modifications: Dict[str, Any]):
        """
        应用JSON修改
        
        参数:
            json_data: 原JSON数据
            modifications: 修改内容
        """
        for key, value in modifications.items():
            if "." in key:
                # 处理嵌套键
                keys = key.split(".")
                current = json_data
                for k in keys[:-1]:
                    if k not in current:
                        current[k] = {}
                    current = current[k]
                current[keys[-1]] = value
            else:
                # 处理简单键
                json_data[key] = value


class FileMoveTool:
    """文件移动工具类"""

    def __init__(self, storage: StorageClient = None):
        """
        初始化文件移动工具
        
        参数:
            storage: 存储实例，如果为None则使用配置中的存储类型
        """
        if storage is None:
            from app.config.settings import get_settings
            from .storage_factory import StorageFactory
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        self.storage = storage

    def copy_paper_directory(self, source_paper_id: str, target_paper_id: str) -> bool:
        """
        复制整个论文目录（包括所有子目录和文件）

        参数:
            source_paper_id: 源论文ID（公共论文）
            target_paper_id: 目标论文ID（用户论文）

        返回:
            bool: 是否复制成功

        说明:
            复制以下目录结构：
            - papers/{source_paper_id}/pdf/ -> papers/{target_paper_id}/pdf/
            - papers/{source_paper_id}/mineru/ -> papers/{target_paper_id}/mineru/
            - papers/{source_paper_id}/block_images/ -> papers/{target_paper_id}/block_images/
            - papers/{source_paper_id}/images/ -> papers/{target_paper_id}/images/
        """
        try:
            source_prefix = f"neuink/{source_paper_id}/"
            target_prefix = f"neuink/{target_paper_id}/"

            # 列出源论文目录下的所有文件
            all_files = self.storage.list_files(source_prefix)

            if not all_files:
                logger.warning(f"源论文目录为空: {source_prefix}")
                return True  # 目录为空不算失败

            success_count = 0
            failed_files = []

            # 逐个复制文件
            for file_obj in all_files:
                try:
                    # 获取相对路径（去掉 papers/source_paper_id/ 前缀）
                    source_key = file_obj.key if hasattr(file_obj, 'key') else str(file_obj['key'])
                    relative_path = source_key.replace(source_prefix, '')
                    target_key = f"{target_prefix}{relative_path}"

                    # 复制单个文件
                    if self._copy_single_file(source_key, target_key):
                        success_count += 1
                    else:
                        failed_files.append(source_key)
                except Exception as e:
                    source_key = file_obj.key if hasattr(file_obj, 'key') else str(file_obj.get('key', 'unknown'))
                    logger.error(f"复制文件失败: {source_key} -> {e}")
                    failed_files.append(source_key)

            if failed_files:
                logger.warning(f"部分文件复制失败: {failed_files}")
                # 即使部分失败，如果复制了主要文件也返回True
                return success_count > 0

            logger.info(f"论文目录复制成功: {source_paper_id} -> {target_paper_id}, 共复制 {success_count} 个文件")
            return True

        except Exception as e:
            logger.error(f"复制论文目录失败: {e}")
            return False

    def _copy_single_file(self, source_key: str, target_key: str) -> bool:
        """
        复制单个文件

        参数:
            source_key: 源文件key
            target_key: 目标文件key

        返回:
            bool: 是否复制成功
        """
        try:
            # 检查源文件是否存在
            if not self.storage.file_exists(source_key):
                logger.error(f"源文件不存在: {source_key}")
                return False

            # 获取源文件信息
            source_info = self.storage.get_file_info(source_key)
            if not source_info:
                logger.error(f"无法获取源文件信息: {source_key}")
                return False

            # 读取源文件内容
            source_content = self.storage.get_file(source_key)
            if source_content is None:
                logger.error(f"无法读取源文件内容: {source_key}")
                return False

            # 上传到目标位置
            from io import BytesIO
            self.storage.upload_file(
                BytesIO(source_content),
                target_key,
                source_info.content_type
            )

            logger.debug(f"文件复制成功: {source_key} -> {target_key}")
            return True

        except Exception as e:
            logger.error(f"复制文件失败 {source_key}: {e}")
            return False

    def copy_file_to_path(self, original_key: str, target_path: str) -> Optional[Dict[str, Any]]:
        """
        将文件复制到新路径（不删除原文件）

        参数:
            original_key: 原始文件键
            target_path: 目标路径（如：papers/{paper_id}/pdf/）

        返回:
            Dict[str, Any]: 新的文件信息，包含url、key、size等
        """
        try:
            # 检查原文件是否存在
            if not self.storage.file_exists(original_key):
                logger.error(f"原文件不存在: {original_key}")
                return None

            # 获取原文件信息
            original_info = self.storage.get_file_info(original_key)
            if not original_info:
                logger.error(f"无法获取原文件信息: {original_key}")
                return None

            # 读取原文件内容
            original_content = self.storage.get_file(original_key)
            if not original_content:
                logger.error(f"无法读取原文件内容: {original_key}")
                return None

            # 从原文件键中提取文件名
            original_filename = original_key.split('/')[-1]

            # 构建新的文件键
            new_file_key = f"{target_path.rstrip('/')}/{original_filename}"

            # 上传文件到新位置（复制，不删除原文件）
            from io import BytesIO
            new_stored_object = self.storage.upload_file(
                BytesIO(original_content),
                new_file_key,
                original_info.content_type
            )

            # 返回新文件信息
            new_file_info = {
                'key': new_file_key,
                'url': new_stored_object.url,
                'size': new_stored_object.size,
                'content_type': new_stored_object.content_type,
                'uploaded_at': new_stored_object.uploaded_at
            }

            logger.info(f"文件复制成功: {original_key} -> {new_file_key}")
            return new_file_info

        except Exception as e:
            logger.error(f"复制文件失败: {e}")
            return None

    def move_file_to_path(self, original_key: str, target_path: str) -> Optional[Dict[str, Any]]:
        """
        将文件移动到新路径
        
        参数:
            original_key: 原始文件键
            target_path: 目标路径（如：papers/{paper_id}/pdf/）
            
        返回:
            Dict[str, Any]: 新的文件信息，包含url、key、size等
        """
        try:
            # 检查原文件是否存在
            if not self.storage.file_exists(original_key):
                logger.error(f"原文件不存在: {original_key}")
                return None
            
            # 获取原文件信息
            original_info = self.storage.get_file_info(original_key)
            if not original_info:
                logger.error(f"无法获取原文件信息: {original_key}")
                return None
            
            # 读取原文件内容
            original_content = self.storage.get_file(original_key)
            if not original_content:
                logger.error(f"无法读取原文件内容: {original_key}")
                return None
            
            # 从原文件键中提取文件名
            original_filename = original_key.split('/')[-1]
            
            # 构建新的文件键
            new_file_key = f"{target_path.rstrip('/')}/{original_filename}"
            
            # 上传文件到新位置
            from io import BytesIO
            new_stored_object = self.storage.upload_file(
                BytesIO(original_content),
                new_file_key,
                original_info.content_type
            )
            
            # 删除原文件
            self.storage.delete_file(original_key)
            
            # 返回新文件信息
            new_file_info = {
                'key': new_file_key,
                'url': new_stored_object.url,
                'size': new_stored_object.size,
                'content_type': new_stored_object.content_type,
                'uploaded_at': new_stored_object.uploaded_at
            }
            
            logger.info(f"文件移动成功: {original_key} -> {new_file_key}")
            return new_file_info
            
        except Exception as e:
            logger.error(f"移动文件失败: {e}")
            return None