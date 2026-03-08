"""
七牛云存储工具

功能：
- 文件上传到七牛云
- 获取文件URL
- 删除文件
- 列出文件
"""

import os
import logging
from typing import Optional, BinaryIO, Dict, Any, List
from qiniu import Auth, BucketManager, put_stream
from app.config.settings import get_settings

logger = logging.getLogger(__name__)


class QiniuStorage:
    """七牛云存储客户端"""

    def __init__(self):
        settings = get_settings()
        self.access_key = settings.QINIU_ACCESS_KEY
        self.secret_key = settings.QINIU_SECRET_KEY
        self.bucket_name = settings.QINIU_BUCKET_NAME
        self.domain = settings.QINIU_DOMAIN
        
        # 初始化认证对象
        self.auth = Auth(self.access_key, self.secret_key)
        self.bucket_manager = BucketManager(self.auth)

    def upload_file(
        self,
        file_data: BinaryIO,
        filename: str,
        file_type: str = 'pdf',
        description: str = ''
    ) -> Dict[str, str]:
        """
        上传文件到七牛云

        参数:
            file_data: 文件流
            filename: 文件名
            file_type: 文件类型 ('pdf', 'image', etc.)
            description: 文件描述

        返回:
            {'key': '文件key', 'url': '完整URL', 'filename': '文件名'}
        """
        try:
            # 生成上传token
            token = self.auth.upload_token(self.bucket_name)

            # key 直接使用传入的filename (由调用方决定路径)
            key = filename

            # 获取文件大小
            current_pos = file_data.tell()
            file_data.seek(0, 2)  # 移到末尾
            file_size = file_data.tell()
            file_data.seek(current_pos)  # 恢复到原始位置
            
            # 上传文件
            ret, info = put_stream(token, key, file_data, filename, data_size=file_size)

            if info.status_code != 200:
                logger.error(f"七牛云上传失败: {info}")
                raise Exception(f"七牛云上传失败: {info.error}")

            # 构建完整URL
            file_url = self._build_url(key)

            logger.info(f"文件上传成功: key={key}, url={file_url}")

            return {
                'key': key,
                'url': file_url,
                'filename': filename.split('/')[-1]  # 提取最后的文件名
            }

        except Exception as e:
            logger.error(f"上传文件失败: {e}", exc_info=True)
            raise

    def move_file(self, old_key: str, new_key: str) -> bool:
        """
        移动/重命名文件
        
        参数:
            old_key: 原始key
            new_key: 新key
            
        返回:
            bool: 是否成功
        """
        try:
            resp, info = self.bucket_manager.move(
                self.bucket_name,
                old_key,
                self.bucket_name,
                new_key
            )
            
            if info.status_code == 200:
                logger.info(f"文件移动成功: {old_key} -> {new_key}")
                return True
            else:
                logger.error(f"文件移动失败: {info}")
                return False
                
        except Exception as e:
            logger.error(f"移动文件失败: {e}", exc_info=True)
            return False

    def delete_file(self, key: str) -> bool:
        """
        删除文件
        
        参数:
            key: 文件key
            
        返回:
            bool: 是否成功
        """
        try:
            resp, info = self.bucket_manager.delete(self.bucket_name, key)
            
            if info.status_code == 204:
                logger.info(f"文件删除成功: {key}")
                return True
            else:
                logger.error(f"文件删除失败: {info}")
                return False
                
        except Exception as e:
            logger.error(f"删除文件失败: {e}", exc_info=True)
            return False

    def get_file_url(self, key: str) -> str:
        """
        获取文件URL
        
        参数:
            key: 文件key
            
        返回:
            str: 完整URL
        """
        return self._build_url(key)

    def _build_url(self, key: str) -> str:
        """
        构建完整的文件URL
        
        参数:
            key: 文件key
            
        返回:
            str: 完整URL
        """
        return f"https://{self.domain}/{key}"

    def list_files(self, prefix: str = '', limit: int = 100) -> list:
        """
        列出文件
        
        参数:
            prefix: 前缀
            limit: 限制数量
            
        返回:
            list: 文件列表
        """
        try:
            ret, info = self.bucket_manager.list(
                self.bucket_name,
                prefix=prefix,
                limit=limit
            )
            
            if info.status_code == 200:
                return ret.get('items', [])
            else:
                logger.error(f"列出文件失败: {info}")
                return []
                
        except Exception as e:
            logger.error(f"列出文件失败: {e}", exc_info=True)
            return []

    def upload_file_from_bytes(
        self,
        file_data: bytes,
        filename: str,
        file_type: str = 'pdf',
        description: str = ''
    ) -> Dict[str, str]:
        """
        直接从字节数据上传文件到七牛云

        参数:
            file_data: 文件字节数据
            filename: 文件名
            file_type: 文件类型 ('pdf', 'image', etc.)
            description: 文件描述

        返回:
            {'key': '文件key', 'url': '完整URL', 'filename': '文件名'}
        """
        try:
            from io import BytesIO
            
            # 生成上传token
            token = self.auth.upload_token(self.bucket_name)

            # key 直接使用传入的filename (由调用方决定路径)
            key = filename

            # 创建文件流
            file_stream = BytesIO(file_data)

            # 上传文件
            ret, info = put_stream(token, key, file_stream, filename, data_size=len(file_data))

            if info.status_code != 200:
                logger.error(f"七牛云上传失败: {info}")
                raise Exception(f"七牛云上传失败: {info.error}")

            # 构建完整URL
            file_url = self._build_url(key)

            logger.info(f"文件上传成功: key={key}, url={file_url}")

            return {
                'key': key,
                'url': file_url,
                'filename': filename.split('/')[-1]  # 提取最后的文件名
            }

        except Exception as e:
            logger.error(f"上传文件失败: {e}", exc_info=True)
            raise

    def batch_upload_files(
        self,
        files_data: List[Dict[str, Any]],
        file_type: str = 'pdf'
    ) -> List[Dict[str, str]]:
        """
        批量上传文件到七牛云

        参数:
            files_data: 文件数据列表，每个元素包含 {'data': bytes, 'filename': str, 'description': str}
            file_type: 文件类型 ('pdf', 'image', etc.)

        返回:
            [{'key': '文件key', 'url': '完整URL', 'filename': '文件名'}, ...]
        """
        results = []
        
        for file_info in files_data:
            try:
                result = self.upload_file_from_bytes(
                    file_data=file_info['data'],
                    filename=file_info['filename'],
                    file_type=file_type,
                    description=file_info.get('description', '')
                )
                results.append(result)
                logger.info(f"批量上传文件成功: {file_info['filename']}")
            except Exception as e:
                logger.error(f"批量上传文件失败: {file_info['filename']}, 错误: {e}")
                # 继续处理其他文件，不中断整个批量上传过程
                results.append({
                    'key': file_info['filename'],
                    'url': '',
                    'filename': file_info['filename'].split('/')[-1],
                    'error': str(e)
                })
        
        return results

