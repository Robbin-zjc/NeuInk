"""
论文数据访问层：定义公共论文和用户论文的数据访问接口

功能：
- 基础论文Repository实现
- 公共论文Repository实现
- 用户论文Repository实现
- 支持分页查询和搜索过滤

使用规范：
- 继承BaseRepository基类
- 实现_to_domain和_to_doc方法进行数据转换
- 提供业务相关的查询方法
"""

from sqlite3 import DatabaseError
from typing import Dict, Any, List, Optional
from datetime import datetime
from venv import logger

from app.core.typing import ID
from app.infra.db.base_repository import BaseRepository
from app.domain.papers.models import (
    BasePaper, PublicPaper, UserPaper, PaperContent,
    PaperMetadata, ParseStatus, Section, Block,
    AttachmentFile, PaperAttachments, Author
)


class BasePaperRepository(BaseRepository):
    """基础论文仓库抽象类"""
    
    # 子类必须定义集合名称（使用大驼峰格式）
    collection_name: str
    
    def _to_domain(self, doc: Dict[str, Any]) -> BasePaper:
        """将数据库文档转换为领域对象"""
        raise NotImplementedError("子类必须实现_to_domain方法")
    
    def _to_doc(self, entity: BasePaper) -> Dict[str, Any]:
        """将领域对象转换为数据库文档"""
        raise NotImplementedError("子类必须实现_to_doc方法")
    
    def search_papers(
        self,
        query: str,
        search_fields: List[str] = None,
        filter_dict: Optional[Dict[str, Any]] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        搜索论文（通用方法）
        
        参数:
            query: 搜索关键词
            search_fields: 搜索字段列表
            filter_dict: 额外的过滤条件
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        if search_fields is None:
            search_fields = ["content.metadata.title", "content.metadata.authors.name"]
        
        # 构建搜索条件
        search_conditions = []
        for field in search_fields:
            search_conditions.append({field: {"$regex": query, "$options": "i"}})
        
        base_filter = dict(filter_dict or {})
        filter_dict = {
            "$and": [
                base_filter,
                {"$or": search_conditions}
            ]
        }
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )
    
    def filter_papers_by_tags(
        self,
        tags: List[str],
        filter_dict: Optional[Dict[str, Any]] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按标签过滤论文（通用方法）
        
        参数:
            tags: 标签列表
            filter_dict: 额外的过滤条件
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        if filter_dict is None:
            filter_dict = {}
        
        filter_dict["content.metadata.tags"] = {"$in": tags}
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )
    
    def filter_papers_by_year_range(
        self,
        start_year: Optional[int] = None,
        end_year: Optional[int] = None,
        filter_dict: Optional[Dict[str, Any]] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按发表年份范围过滤论文（通用方法）
        
        参数:
            start_year: 开始年份
            end_year: 结束年份
            filter_dict: 额外的过滤条件
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        if filter_dict is None:
            filter_dict = {}
        
        if start_year is not None or end_year is not None:
            year_filter = {}
            if start_year is not None:
                year_filter["$gte"] = start_year
            if end_year is not None:
                year_filter["$lte"] = end_year
            filter_dict["content.metadata.year"] = year_filter
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )


class PublicPaperRepository(BasePaperRepository):
    """公共论文仓库"""

    collection_name = "PublicPaper"

    def _to_domain(self, doc):
        """将数据库文档转换为 PublicPaper 领域对象"""
        if not doc:
            return None

        return PublicPaper.model_validate(doc)

    def _to_doc(self, entity):
        return entity.model_dump(by_alias=True)

    
    def find_by_visibility(self, visibility: str) -> List[PublicPaper]:
        """
        根据可见性查找论文
        
        参数:
            visibility: 可见性 (draft, published, hidden)
            
        返回:
            List[PublicPaper]: 论文列表
        """
        return self.find_all({"visibility": visibility})
    
    def find_published_with_pagination(
        self,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        分页查找已发布的论文
        
        参数:
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = {"visibility": "published"}
        if filters:
            filter_dict.update(filters)
        
        return super().find_with_pagination(
            filter_dict=filter_dict,
            sort_field=sort_by,
            sort_order=sort_order,
            page=page,
            per_page=per_page
        )
    
    def search_published_with_pagination(
        self,
        query: str,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        搜索已发布的论文
        
        参数:
            query: 搜索关键词
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return super().search_papers(
            query=query,
            search_fields=["content.metadata.title", "content.metadata.title_zh", "content.metadata.authors.name", "content.abstract.en", "content.abstract.zh"],
            filter_dict={"visibility": "published", **(filters or {})},
            page=page,
            per_page=per_page
        )
    
    def search_published(
        self,
        query: str,
        search_fields: List[str] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        搜索已发布的论文
        
        参数:
            query: 搜索关键词
            search_fields: 搜索字段列表，默认为title和content.metadata.title
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.search_papers(
            query=query,
            search_fields=search_fields,
            filter_dict={"visibility": "published"},
            page=page,
            per_page=per_page
        )
    
    def filter_by_year_range(
        self,
        start_year: Optional[int] = None,
        end_year: Optional[int] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按发表年份范围过滤论文
        
        参数:
            start_year: 开始年份
            end_year: 结束年份
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.filter_papers_by_year_range(
            start_year=start_year,
            end_year=end_year,
            filter_dict={"visibility": "published"},
            page=page,
            per_page=per_page
        )
    
    def filter_by_tags(
        self,
        tags: List[str],
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按标签过滤论文
        
        参数:
            tags: 标签列表
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.filter_papers_by_tags(
            tags=tags,
            filter_dict={"visibility": "published"},
            page=page,
            per_page=per_page
        )
    
    def find_all_with_pagination(
        self,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        分页查找所有论文（管理员专用）
        
        参数:
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = filters or {}
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            sort_field=sort_by,
            sort_order=sort_order,
            page=page,
            per_page=per_page
        )
    
    def search_all_with_pagination(
        self,
        query: str,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        搜索所有论文（管理员专用）
        
        参数:
            query: 搜索关键词
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.search_papers(
            query=query,
            search_fields=["content.metadata.title", "content.metadata.title_zh", "content.metadata.authors.name", "content.abstract.en", "content.abstract.zh"],
            filter_dict=filters or {},
            page=page,
            per_page=per_page
        )


class UserPaperRepository(BasePaperRepository):
    """用户论文仓库"""

    collection_name = "UserPaper"

    def _to_domain(self, doc: Dict[str, Any]) -> UserPaper:
        """将数据库文档转换为领域对象"""
        if not doc:
            return None

        return UserPaper(**doc)

    def _to_doc(self, entity: UserPaper) -> Dict[str, Any]:
        """将领域对象转换为数据库文档"""
        return entity.model_dump()
    
    def find_by_user_id(self, user_id: ID) -> List[UserPaper]:
        """
        根据用户ID查找论文
        
        参数:
            user_id: 用户ID
            
        返回:
            List[UserPaper]: 论文列表
        """
        return self.find_all({"user_id": str(user_id)})
    
    def find_by_user_id_with_pagination(
        self,
        user_id: ID,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        分页查找用户的论文
        
        参数:
            user_id: 用户ID
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = {"user_id": str(user_id)}
        if filters:
            filter_dict.update(filters)
        
        return self.find_with_pagination(
            filter_dict=filter_dict,
            sort_field=sort_by,
            sort_order=sort_order,
            page=page,
            per_page=per_page
        )
    
    def search_with_pagination(
        self,
        user_id: ID,
        query: str,
        page: int = 1,
        per_page: int = 20,
        sort_by: str = "created_at",
        sort_order: int = -1,
        filters: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        搜索用户的论文
        
        参数:
            user_id: 用户ID
            query: 搜索关键词
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向 (1升序，-1降序)
            filters: 额外的过滤条件
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        filter_dict = {"user_id": str(user_id)}
        if filters:
            filter_dict.update(filters)
        
        return self.search_papers(
            query=query,
            search_fields=["content.metadata.title", "content.metadata.title_zh", "content.metadata.authors.name", "custom_tags"],
            filter_dict=filter_dict,
            page=page,
            per_page=per_page
        )
    
    def search_by_user_id(
        self,
        user_id: ID,
        query: str,
        search_fields: List[str] = None,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        搜索用户的论文
        
        参数:
            user_id: 用户ID
            query: 搜索关键词
            search_fields: 搜索字段列表，默认为title和content.metadata.title
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.search_papers(
            query=query,
            search_fields=search_fields,
            filter_dict={"user_id": str(user_id)},
            page=page,
            per_page=per_page
        )
    
    def filter_by_reading_status(
        self,
        user_id: ID,
        reading_status: str,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按阅读状态过滤用户的论文
        
        参数:
            user_id: 用户ID
            reading_status: 阅读状态 (unread, reading, finished)
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.find_with_pagination(
            filter_dict={
                "user_id": str(user_id),
                "reading_status": reading_status
            },
            page=page,
            per_page=per_page
        )
    
    def filter_by_priority(
        self,
        user_id: ID,
        priority: str,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按优先级过滤用户的论文
        
        参数:
            user_id: 用户ID
            priority: 优先级 (high, medium, low)
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.find_with_pagination(
            filter_dict={
                "user_id": str(user_id),
                "priority": priority
            },
            page=page,
            per_page=per_page
        )
    
    def filter_by_tags(
        self,
        user_id: ID,
        tags: List[str],
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        按标签过滤用户的论文
        
        参数:
            user_id: 用户ID
            tags: 标签列表
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.find_with_pagination(
            filter_dict={
                "user_id": str(user_id),
                "$or": [
                    {"content.metadata.tags": {"$in": tags}},
                    {"custom_tags": {"$in": tags}}
                ]
            },
            page=page,
            per_page=per_page
        )
    
    def find_favorites(
        self,
        user_id: ID,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        查找用户的收藏论文
        
        参数:
            user_id: 用户ID
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        return self.find_with_pagination(
            filter_dict={
                "user_id": str(user_id),
                "is_favorite": True
            },
            page=page,
            per_page=per_page
        )
    
    def find_by_user_id_and_public_paper_id(self, user_id: ID, source_public_paper_id: ID) -> Optional[UserPaper]:
        """
        根据用户ID和公共论文ID查找论文
        
        参数:
            user_id: 用户ID
            source_public_paper_id: 公共论文ID
            
        返回:
            Optional[UserPaper]: 找到的论文，如果不存在返回None
        """
        doc = self.collection.find_one({
            "user_id": str(user_id),
            "source_public_paper_id": str(source_public_paper_id),
            "deletedAt": {"$exists": False}
        })
        
        return self._to_domain(doc) if doc else None
    
    def find_by_request_id(self, request_id: str) -> Optional[UserPaper]:
        """
        根据请求ID查找论文
        
        参数:
            request_id: 请求ID
            
        返回:
            Optional[UserPaper]: 找到的论文，如果不存在返回None
        """
        doc = self.collection.find_one({
            "request_id": request_id,
            "deletedAt": {"$exists": False}
        })
        
        return self._to_domain(doc) if doc else None
    


    def insert_with_request_id(self, entity: UserPaper, request_id: Optional[str] = None) -> ID:
        """
        插入用户论文（带请求ID）
        - 必须确保写入字段 `id` 是业务ID（32位）
        - request_id 用于幂等去重
        - 返回业务ID，不要返回Mongo的 _id(ObjectId)
        """
        try:
            doc = entity.model_dump(by_alias=True)

            # ✅ 强制写入 request_id（如果有）
            if request_id:
                doc["request_id"] = request_id

            # ✅ 强制确保 doc 里有业务 id（避免被覆盖或缺失）
            doc["id"] = str(entity.id)

            # 这里用你项目已有的 insert_one/insert 方式
            # 假设 BaseRepository 有 self.collection
            self.collection.insert_one(doc)

            return entity.id  # ✅ 返回业务ID
        except Exception as e:
            logger.error(f"insert_with_request_id 失败: {e}")
            raise DatabaseError(f"insert_with_request_id 失败: {e}")

