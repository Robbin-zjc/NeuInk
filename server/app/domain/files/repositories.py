"""
文件数据访问层：定义文件存储的数据访问接口

功能：
- 文件元数据Repository实现
- 文件访问记录Repository实现
- 支持文件查询和过滤
- 文件使用统计

使用规范：
- 继承BaseRepository基类
- 实现_to_domain和_to_doc方法进行数据转换
- 提供文件相关的查询方法
"""

from typing import Dict, Any, List, Optional
from datetime import datetime

from app.core.typing import ID
from app.infra.db.base_repository import BaseRepository
from app.domain.files.models import (
    FileMetadata, FileAccessRequest, FileAccessResponse,
    FileTypeSupport
)


class FileMetadataRepository(BaseRepository[FileMetadata]):
    """文件元数据仓库"""
    
    collection_name = "FileMetadata"
    
    def _to_domain(self, doc: Dict[str, Any]) -> FileMetadata:
        """将数据库文档转换为领域对象"""
        return FileMetadata(**doc)
    
    def _to_doc(self, entity: FileMetadata) -> Dict[str, Any]:
        """将领域对象转换为数据库文档"""
        return entity.model_dump()
    
    def find_by_key(self, file_key: str) -> Optional[FileMetadata]:
        """
        根据文件键查找文件元数据
        
        参数:
            file_key: 文件键
            
        返回:
            Optional[FileMetadata]: 文件元数据对象，如果不存在返回None
        """
        doc = self.collection.find_one({"key": file_key})
        return self._to_domain(doc) if doc else None
    
    def find_by_filename(self, filename: str) -> List[FileMetadata]:
        """
        根据文件名查找文件元数据
        
        参数:
            filename: 文件名
            
        返回:
            List[FileMetadata]: 文件元数据列表
        """
        docs = self.collection.find({"filename": {"$regex": filename, "$options": "i"}})
        return [self._to_domain(doc) for doc in docs]
    
    def find_by_content_type(self, content_type: str) -> List[FileMetadata]:
        """
        根据内容类型查找文件元数据
        
        参数:
            content_type: 内容类型
            
        返回:
            List[FileMetadata]: 文件元数据列表
        """
        docs = self.collection.find({"content_type": content_type})
        return [self._to_domain(doc) for doc in docs]
    
    def find_by_date_range(
        self,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        根据日期范围查找文件元数据
        
        参数:
            start_date: 开始日期
            end_date: 结束日期
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = {}
        
        if start_date or end_date:
            date_filter = {}
            if start_date:
                date_filter["$gte"] = start_date
            if end_date:
                date_filter["$lte"] = end_date
            filter_dict["created_at"] = date_filter
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )
    
    def find_by_size_range(
        self,
        min_size: Optional[int] = None,
        max_size: Optional[int] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        根据大小范围查找文件元数据
        
        参数:
            min_size: 最小大小
            max_size: 最大大小
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = {}
        
        if min_size or max_size:
            size_filter = {}
            if min_size:
                size_filter["$gte"] = min_size
            if max_size:
                size_filter["$lte"] = max_size
            filter_dict["size"] = size_filter
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )
    
    def find_orphaned_files(self, older_than_days: int = 30) -> List[FileMetadata]:
        """
        查找孤立文件（未被引用的文件）
        
        参数:
            older_than_days: 多少天前的文件被认为是孤立的
            
        返回:
            List[FileMetadata]: 孤立文件列表
        """
        from datetime import timedelta
        
        cutoff_date = datetime.utcnow() - timedelta(days=older_than_days)
        
        # 在实际实现中，这里应该检查哪些文件没有被任何论文或其他实体引用
        # 这里只是示例，假设所有旧文件都是孤立的
        docs = self.collection.find({
            "created_at": {"$lte": cutoff_date}
        })
        
        return [self._to_domain(doc) for doc in docs]
    
    def get_storage_statistics(self) -> Dict[str, Any]:
        """
        获取存储统计信息
        
        返回:
            Dict[str, Any]: 存储统计信息
        """
        pipeline = [
            {
                "$group": {
                    "_id": "$content_type",
                    "count": {"$sum": 1},
                    "total_size": {"$sum": "$size"}
                }
            },
            {
                "$group": {
                    "_id": None,
                    "total_files": {"$sum": "$count"},
                    "total_size": {"$sum": "$total_size"},
                    "types": {
                        "$push": {
                            "type": "$_id",
                            "count": "$count",
                            "size": "$total_size"
                        }
                    }
                }
            }
        ]
        
        result = list(self.collection.aggregate(pipeline))
        
        if result:
            stats = result[0]
            return {
                "total_files": stats.get("total_files", 0),
                "total_size": stats.get("total_size", 0),
                "file_types": stats.get("types", [])
            }
        
        return {
            "total_files": 0,
            "total_size": 0,
            "file_types": []
        }
    
    def delete_by_key(self, file_key: str) -> bool:
        """
        根据文件键删除文件元数据
        
        参数:
            file_key: 文件键
            
        返回:
            bool: 是否删除成功
        """
        result = self.collection.delete_one({"key": file_key})
        return result.deleted_count > 0
    
    def delete_older_than(self, days: int) -> int:
        """
        删除指定天数前的文件元数据
        
        参数:
            days: 天数
            
        返回:
            int: 删除的文件数量
        """
        from datetime import timedelta
        
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        result = self.collection.delete_many({
            "created_at": {"$lte": cutoff_date}
        })
        
        return result.deleted_count


class FileAccessLogRepository(BaseRepository):
    """文件访问日志仓库"""
    
    collection_name = "FileAccessLogs"
    
    def _to_domain(self, doc: Dict[str, Any]):
        """将数据库文档转换为领域对象"""
        # 这里可以定义FileAccessLog模型，暂时返回原始文档
        return doc
    
    def _to_doc(self, entity):
        """将领域对象转换为数据库文档"""
        # 这里可以定义FileAccessLog模型，暂时返回原始实体
        return entity
    
    def log_access(self, file_key: str, user_id: ID, access_type: str):
        """
        记录文件访问日志
        
        参数:
            file_key: 文件键
            user_id: 用户ID
            access_type: 访问类型
        """
        log_entry = {
            "file_key": file_key,
            "user_id": str(user_id),
            "access_type": access_type,
            "accessed_at": datetime.utcnow()
        }
        
        self.collection.insert_one(log_entry)
    
    def get_access_stats(
        self,
        file_key: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        获取文件访问统计
        
        参数:
            file_key: 文件键（可选）
            start_date: 开始日期（可选）
            end_date: 结束日期（可选）
            
        返回:
            Dict[str, Any]: 访问统计信息
        """
        filter_dict = {}
        
        if file_key:
            filter_dict["file_key"] = file_key
        
        if start_date or end_date:
            date_filter = {}
            if start_date:
                date_filter["$gte"] = start_date
            if end_date:
                date_filter["$lte"] = end_date
            filter_dict["accessed_at"] = date_filter
        
        pipeline = [
            {"$match": filter_dict},
            {
                "$group": {
                    "_id": "$access_type",
                    "count": {"$sum": 1}
                }
            },
            {
                "$group": {
                    "_id": None,
                    "total_accesses": {"$sum": "$count"},
                    "access_types": {
                        "$push": {
                            "type": "$_id",
                            "count": "$count"
                        }
                    }
                }
            }
        ]
        
        result = list(self.collection.aggregate(pipeline))
        
        if result:
            stats = result[0]
            return {
                "total_accesses": stats.get("total_accesses", 0),
                "access_types": stats.get("access_types", [])
            }
        
        return {
            "total_accesses": 0,
            "access_types": []
        }