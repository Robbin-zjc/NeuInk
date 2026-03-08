"""
论文域服务层：论文业务逻辑实现

功能：
- 实现公共论文CRUD操作逻辑
- 实现用户论文CRUD操作逻辑
- 实现论文搜索和过滤逻辑
- 提供论文业务规则验证
- 处理论文权限控制

使用规范：
- 所有方法要有适当的权限检查
- 使用仓库层进行数据操作
- 业务逻辑与数据访问分离
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor, ISODateTime
from app.core.id import new_id
from app.core.utils import now_iso
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError, DatabaseError
from app.domain.papers.models import Author, PaperContent, PaperMetadata, PublicPaper, UserPaper, PublicVisibility, ReadingStatus, Priority, ParseStatus
from app.domain.papers.repositories import PublicPaperRepository, UserPaperRepository

logger = logging.getLogger(__name__)


class PublicPaperService:
    """公共论文服务类"""
    
    def __init__(self, public_paper_repository: PublicPaperRepository = None):
        """
        初始化公共论文服务
        
        参数:
            public_paper_repository: 公共论文仓库实例，如果为None则创建新实例
        """
        self.public_paper_repo = public_paper_repository or PublicPaperRepository()
    
    def create_public_paper(self, actor: Actor, title: str, authors: List[Dict[str, str]], 
                           year: Optional[int] = None, publication: Optional[str] = None,
                           tags: Optional[List[str]] = None, visibility: str = PublicVisibility.DRAFT,
                           **kwargs) -> PublicPaper:
        """
        创建公共论文（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            title: 论文标题
            authors: 作者列表 [{"name": "作者名", "affiliation": "机构", "email": "邮箱"}]
            year: 发表年份
            publication: 发表期刊/会议
            tags: 标签列表
            visibility: 可见性
            **kwargs: 其他元数据字段
            
        返回:
            PublicPaper: 创建的公共论文对象
            
        异常:
            AuthorizationError: 当非管理员尝试创建公共论文时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查
        if not actor or actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以创建公共论文")
        
        # 验证可见性
        if visibility not in [PublicVisibility.DRAFT, PublicVisibility.PUBLISHED, PublicVisibility.HIDDEN]:
            raise ValidationError(f"无效的可见性: {visibility}")
        
        # 构建作者对象列表
        author_objects = []
        for author_data in authors:
            author_objects.append(Author(
                name=author_data.get("name", ""),
                affiliation=author_data.get("affiliation"),
                email=author_data.get("email")
            ))
        
        # 创建论文元数据
        metadata = PaperMetadata(
            title=title,
            authors=author_objects,
            year=year,
            publication=publication,
            tags=tags or [],
            **{k: v for k, v in kwargs.items() if k in PaperMetadata.model_fields}
        )
        
        # 创建论文内容
        content = PaperContent(metadata=metadata)
        
        # 创建公共论文对象
        public_paper = PublicPaper(
            id=ID(new_id()),
            created_by_admin_id=ID(actor.id),
            visibility=visibility,
            content=content,
            parse_status=ParseStatus(),
            created_at=now_iso(),
            updated_at=now_iso()
        )
        
        # 保存论文
        try:
            paper_id = self.public_paper_repo.insert(public_paper)
            logger.info(f"公共论文创建成功: {title} (ID: {paper_id})")
            return self.public_paper_repo.find_by_id(paper_id)
            
        except Exception as e:
            logger.error(f"创建公共论文失败: {e}")
            raise DatabaseError(f"创建公共论文失败: {e}")
    
    def get_public_paper_by_id(self, paper_id: ID) -> PublicPaper:
        """
        根据ID获取公共论文详情
        
        参数:
            paper_id: 论文ID
            
        返回:
            PublicPaper: 公共论文对象
            
        异常:
            NotFoundError: 当论文不存在时
        """
        paper = self.public_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("公共论文不存在")
        
        # 如果是草稿状态，需要检查权限
        if paper.visibility == PublicVisibility.DRAFT:
            # 这里可以添加权限检查逻辑，暂时返回
            pass
        
        return paper
    
    def get_published_papers(self, page: int = 1, per_page: int = 20,
                             sort_by: str = "createdAt", sort_order: str = "desc") -> Dict[str, Any]:
        """
        获取已发布的公共论文列表
        
        参数:
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向
            
        返回:
            Dict[str, Any]: 分页论文列表
        """
        try:
            result = self.public_paper_repo.find_published_with_pagination(
                page=page,
                per_page=per_page,
                sort_by=sort_by,
                sort_order=1 if sort_order == "asc" else -1
            )
            
            # 转换为响应格式
            return {
                "items": [self._public_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"获取已发布公共论文列表失败: {e}")
            raise DatabaseError(f"获取已发布公共论文列表失败: {e}")
    
    def search_published_papers(self, query: str, page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        搜索已发布的公共论文
        
        参数:
            query: 搜索关键词
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页搜索结果
        """
        try:
            result = self.public_paper_repo.search_published(
                query=query,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._public_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"搜索公共论文失败: {e}")
            raise DatabaseError(f"搜索公共论文失败: {e}")
    
    def filter_papers_by_year_range(self, start_year: Optional[int] = None, 
                                   end_year: Optional[int] = None,
                                   page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按发表年份范围过滤公共论文
        
        参数:
            start_year: 开始年份
            end_year: 结束年份
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页过滤结果
        """
        try:
            result = self.public_paper_repo.filter_by_year_range(
                start_year=start_year,
                end_year=end_year,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._public_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"按年份过滤公共论文失败: {e}")
            raise DatabaseError(f"按年份过滤公共论文失败: {e}")
    
    def filter_papers_by_tags(self, tags: List[str], page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按标签过滤公共论文
        
        参数:
            tags: 标签列表
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页过滤结果
        """
        try:
            result = self.public_paper_repo.filter_by_tags(
                tags=tags,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._public_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"按标签过滤公共论文失败: {e}")
            raise DatabaseError(f"按标签过滤公共论文失败: {e}")
    
    def update_public_paper(self, actor: Actor, paper_id: ID, **kwargs) -> PublicPaper:
        """
        更新公共论文（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            **kwargs: 更新字段
            
        返回:
            PublicPaper: 更新后的公共论文对象
            
        异常:
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
        """
        # 权限检查
        if not actor or actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以更新公共论文")
        
        # 获取现有论文
        paper = self.public_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("公共论文不存在")
        
        # 构建更新数据
        update_data = {}
        
        # 更新可见性
        if "visibility" in kwargs:
            visibility = kwargs["visibility"]
            if visibility not in [PublicVisibility.DRAFT, PublicVisibility.PUBLISHED, PublicVisibility.HIDDEN]:
                raise ValidationError(f"无效的可见性: {visibility}")
            update_data["visibility"] = visibility
        
        # 更新元数据
        if "metadata" in kwargs:
            metadata_update = kwargs["metadata"]
            for field, value in metadata_update.items():
                if field in paper.content.metadata.model_fields:
                    update_data[f"content.metadata.{field}"] = value
        
        # 更新内容
        if "content" in kwargs:
            content_update = kwargs["content"]
            for field, value in content_update.items():
                if field in paper.content.model_fields and field != "metadata":
                    update_data[f"content.{field}"] = value
        
        # 执行更新
        try:
            self.public_paper_repo.update(paper_id, update_data)
            logger.info(f"公共论文更新成功: {paper_id}")
            return self.public_paper_repo.find_by_id(paper_id)
            
        except Exception as e:
            logger.error(f"更新公共论文失败: {e}")
            raise DatabaseError(f"更新公共论文失败: {e}")
    
    def delete_public_paper(self, actor: Actor, paper_id: ID) -> bool:
        """
        删除公共论文（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
        """
        # 权限检查
        if not actor or actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以删除公共论文")
        
        # 获取论文
        paper = self.public_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("公共论文不存在")
        
        # 执行软删除
        try:
            result = self.public_paper_repo.delete(paper_id)
            logger.info(f"公共论文删除成功: {paper_id}")
            return result
            
        except Exception as e:
            logger.error(f"删除公共论文失败: {e}")
            raise DatabaseError(f"删除公共论文失败: {e}")
    
    def _public_paper_to_dict(self, paper: PublicPaper) -> Dict[str, Any]:
        """
        将公共论文对象转换为字典（用于API响应）
        
        参数:
            paper: 公共论文对象
            
        返回:
            Dict[str, Any]: 论文字典
        """
        return {
            "id": paper.id,
            "created_by_admin_id": paper.created_by_admin_id,
            "visibility": paper.visibility,
            "metadata": {
                "title": paper.content.metadata.title,
                "title_zh": paper.content.metadata.title_zh,
                "authors": [
                    {
                        "name": author.name,
                        "affiliation": author.affiliation,
                        "email": author.email
                    } for author in paper.content.metadata.authors
                ],
                "publication": paper.content.metadata.publication,
                "year": paper.content.metadata.year,
                "date": paper.content.metadata.date,
                "doi": paper.content.metadata.doi,
                "article_type": paper.content.metadata.article_type,
                "sci_quartile": paper.content.metadata.sci_quartile,
                "cas_quartile": paper.content.metadata.cas_quartile,
                "ccf_rank": paper.content.metadata.ccf_rank,
                "impact_factor": paper.content.metadata.impact_factor,
                "language": paper.content.metadata.language,
                "page_count": paper.content.metadata.page_count,
                "arxiv_id": paper.content.metadata.arxiv_id,
                "issn_isbn": paper.content.metadata.issn_isbn,
                "categories": paper.content.metadata.categories,
                "source_url": paper.content.metadata.source_url,
                "tags": paper.content.metadata.tags
            },
            "abstract": paper.content.abstract,
            "keywords": paper.content.keywords,
            "parse_status": paper.parse_status.model_dump(by_alias=True) if paper.parse_status else None,

            "created_at": paper.created_at,
            "updated_at": paper.updated_at
        }


    def _check_paper_permission(self, actor: Actor, paper: PublicPaper) -> bool:
        """
        管理员可以访问所有公共论文
        """
        if not actor:
            return False
        return getattr(actor, "role", None) in ["system-admin", "library-admin"]

class UserPaperService:
    """用户论文服务类"""
    
    def __init__(self, user_paper_repository: UserPaperRepository = None,
                 public_paper_repository: PublicPaperRepository = None):
        """
        初始化用户论文服务
        
        参数:
            user_paper_repository: 用户论文仓库实例，如果为None则创建新实例
            public_paper_repository: 公共论文仓库实例，如果为None则创建新实例
        """
        self.user_paper_repo = user_paper_repository or UserPaperRepository()
        self.public_paper_repo = public_paper_repository or PublicPaperRepository()
    
    def create_user_paper(self, actor: Actor, title: str, authors: List[Dict[str, str]], 
                         year: Optional[int] = None, publication: Optional[str] = None,
                         tags: Optional[List[str]] = None, custom_tags: Optional[List[str]] = None,
                         remarks: Optional[str] = None, **kwargs) -> UserPaper:
        """
        创建用户论文
        
        参数:
            actor: 当前操作者
            title: 论文标题
            authors: 作者列表 [{"name": "作者名", "affiliation": "机构", "email": "邮箱"}]
            year: 发表年份
            publication: 发表期刊/会议
            tags: 标签列表
            custom_tags: 自定义标签列表
            remarks: 备注
            **kwargs: 其他元数据字段
            
        返回:
            UserPaper: 创建的用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 构建作者对象列表
        author_objects = []
        for author_data in authors:
            author_objects.append(Author(
                name=author_data.get("name", ""),
                affiliation=author_data.get("affiliation"),
                email=author_data.get("email")
            ))
        
        # 创建论文元数据
        metadata = PaperMetadata(
            title=title,
            authors=author_objects,
            year=year,
            publication=publication,
            tags=tags or [],
            **{k: v for k, v in kwargs.items() if k in PaperMetadata.model_fields}
        )
        
        # 创建论文内容
        content = PaperContent(metadata=metadata)
        
        # 创建用户论文对象
        user_paper = UserPaper(
            id=ID(new_id()),
            user_id=ID(actor.id),
            content=content,
            custom_tags=custom_tags or [],
            reading_status=ReadingStatus.UNREAD,
            priority=Priority.MEDIUM,
            total_reading_time_sec=0,
            remarks=remarks,
            is_favorite=False,
            rating=None,
            parse_status=ParseStatus(),
            created_at=now_iso(),
            updated_at=now_iso()
        )
        
        # 保存论文
        try:
            paper_id = self.user_paper_repo.insert(user_paper)
            logger.info(f"用户论文创建成功: {title} (ID: {paper_id})")
            return self.user_paper_repo.find_by_id(paper_id)
            
        except Exception as e:
            logger.error(f"创建用户论文失败: {e}")
            raise DatabaseError(f"创建用户论文失败: {e}")

    def _check_paper_permission(self, actor: Actor, paper: UserPaper) -> bool:
        """
        用户只能访问自己的论文；管理员可以访问所有论文
        """
        if not actor:
            return False

        role = getattr(actor, "role", None)
        if role in ["system-admin", "library-admin"]:
            return True

        return getattr(paper, "user_id", None) == actor.id


    def create_user_paper_from_public(self, actor: Actor, public_paper_id: ID,
                                    custom_tags: Optional[List[str]] = None,
                                    remarks: Optional[str] = None) -> UserPaper:
        """
        从公共论文创建用户论文
        
        参数:
            actor: 当前操作者
            public_paper_id: 公共论文ID
            custom_tags: 自定义标签列表
            remarks: 备注
            
        返回:
            UserPaper: 创建的用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当公共论文不存在时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 获取公共论文
        public_paper = self.public_paper_repo.find_by_id(public_paper_id)
        if not public_paper:
            raise NotFoundError("公共论文不存在")
        
        # 检查是否已经添加过
        existing_paper = self.user_paper_repo.find_by_user_id_and_public_paper_id(
            user_id=ID(actor.id),
            source_public_paper_id=public_paper_id
        )
        if existing_paper:
            raise ValidationError("该公共论文已添加到个人库")
        
        # 创建用户论文对象
        user_paper = UserPaper(
            id=ID(new_id()),
            user_id=ID(actor.id),
            source_public_paper_id=public_paper_id,
            content=public_paper.content,
            custom_tags=custom_tags or [],
            reading_status=ReadingStatus.UNREAD,
            priority=Priority.MEDIUM,
            total_reading_time_sec=0,
            remarks=remarks,
            is_favorite=False,
            rating=None,
            parse_status=public_paper.parse_status,
            created_at=now_iso(),
            updated_at=now_iso()
        )
        
        # 保存论文
        try:
            paper_id = self.user_paper_repo.insert(user_paper)
            logger.info(f"从公共论文创建用户论文成功: {public_paper_id} -> {paper_id}")
            return self.user_paper_repo.find_by_id(paper_id)
            
        except Exception as e:
            logger.error(f"从公共论文创建用户论文失败: {e}")
            raise DatabaseError(f"从公共论文创建用户论文失败: {e}")
    
    def get_user_paper_by_id(self, actor: Actor, paper_id: ID) -> UserPaper:
        """
        根据ID获取用户论文详情
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            UserPaper: 用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        paper = self.user_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("用户论文不存在")
        
        # 检查权限：用户只能查看自己的论文
        if paper.user_id != ID(actor.id):
            raise AuthorizationError("权限不足")
        
        return paper
    
    def get_user_papers(self, actor: Actor, page: int = 1, per_page: int = 20,
                       sort_by: str = "createdAt", sort_order: str = "desc") -> Dict[str, Any]:
        """
        获取用户论文列表
        
        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向
            
        返回:
            Dict[str, Any]: 分页论文列表
            
        异常:
            AuthenticationError: 当用户未认证时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        try:
            result = self.user_paper_repo.find_by_user_id_with_pagination(
                user_id=ID(actor.id),
                page=page,
                per_page=per_page,
                sort_by=sort_by,
                sort_order=1 if sort_order == "asc" else -1
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"获取用户论文列表失败: {e}")
            raise DatabaseError(f"获取用户论文列表失败: {e}")
    
    def search_user_papers(self, actor: Actor, query: str, page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        搜索用户论文
        
        参数:
            actor: 当前操作者
            query: 搜索关键词
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页搜索结果
            
        异常:
            AuthenticationError: 当用户未认证时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        try:
            result = self.user_paper_repo.search_by_user_id(
                user_id=ID(actor.id),
                query=query,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"搜索用户论文失败: {e}")
            raise DatabaseError(f"搜索用户论文失败: {e}")
    
    def filter_user_papers_by_reading_status(self, actor: Actor, reading_status: str,
                                           page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按阅读状态过滤用户论文
        
        参数:
            actor: 当前操作者
            reading_status: 阅读状态
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页过滤结果
            
        异常:
            AuthenticationError: 当用户未认证时
            ValidationError: 当阅读状态无效时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 验证阅读状态
        if reading_status not in [ReadingStatus.UNREAD, ReadingStatus.READING, ReadingStatus.FINISHED]:
            raise ValidationError(f"无效的阅读状态: {reading_status}")
        
        try:
            result = self.user_paper_repo.filter_by_reading_status(
                user_id=ID(actor.id),
                reading_status=reading_status,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"按阅读状态过滤用户论文失败: {e}")
            raise DatabaseError(f"按阅读状态过滤用户论文失败: {e}")
    
    def filter_user_papers_by_priority(self, actor: Actor, priority: str,
                                     page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按优先级过滤用户论文
        
        参数:
            actor: 当前操作者
            priority: 优先级
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页过滤结果
            
        异常:
            AuthenticationError: 当用户未认证时
            ValidationError: 当优先级无效时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 验证优先级
        if priority not in [Priority.HIGH, Priority.MEDIUM, Priority.LOW]:
            raise ValidationError(f"无效的优先级: {priority}")
        
        try:
            result = self.user_paper_repo.filter_by_priority(
                user_id=ID(actor.id),
                priority=priority,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"按优先级过滤用户论文失败: {e}")
            raise DatabaseError(f"按优先级过滤用户论文失败: {e}")
    
    def filter_user_papers_by_tags(self, actor: Actor, tags: List[str],
                                 page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按标签过滤用户论文
        
        参数:
            actor: 当前操作者
            tags: 标签列表
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页过滤结果
            
        异常:
            AuthenticationError: 当用户未认证时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        try:
            result = self.user_paper_repo.filter_by_tags(
                user_id=ID(actor.id),
                tags=tags,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"按标签过滤用户论文失败: {e}")
            raise DatabaseError(f"按标签过滤用户论文失败: {e}")
    
    def get_favorite_papers(self, actor: Actor, page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        获取用户收藏的论文
        
        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 分页收藏论文列表
            
        异常:
            AuthenticationError: 当用户未认证时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        try:
            result = self.user_paper_repo.find_favorites(
                user_id=ID(actor.id),
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_paper_to_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"获取用户收藏论文失败: {e}")
            raise DatabaseError(f"获取用户收藏论文失败: {e}")
    
    def update_user_paper(self, actor: Actor, paper_id: ID, **kwargs) -> UserPaper:
        """
        更新用户论文
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            **kwargs: 更新字段
            
        返回:
            UserPaper: 更新后的用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 获取现有论文
        paper = self.user_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("用户论文不存在")
        
        # 检查权限：用户只能更新自己的论文
        if paper.user_id != ID(actor.id):
            raise AuthorizationError("权限不足")
        
        # 构建更新数据
        update_data = {}
        
        # 更新阅读状态
        if "reading_status" in kwargs:
            reading_status = kwargs["reading_status"]
            if reading_status not in [ReadingStatus.UNREAD, ReadingStatus.READING, ReadingStatus.FINISHED]:
                raise ValidationError(f"无效的阅读状态: {reading_status}")
            update_data["reading_status"] = reading_status
        
        # 更新优先级
        if "priority" in kwargs:
            priority = kwargs["priority"]
            if priority not in [Priority.HIGH, Priority.MEDIUM, Priority.LOW]:
                raise ValidationError(f"无效的优先级: {priority}")
            update_data["priority"] = priority
        
        # 更新其他字段
        updatable_fields = [
            "custom_tags", "reading_position_block_id", "total_reading_time_sec",
            "last_read_time", "remarks", "is_favorite", "rating", "note_count"
        ]
        
        for field in updatable_fields:
            if field in kwargs:
                update_data[field] = kwargs[field]
        
        # 更新元数据
        if "metadata" in kwargs:
            metadata_update = kwargs["metadata"]
            for field, value in metadata_update.items():
                if field in paper.content.metadata.model_fields:
                    update_data[f"content.metadata.{field}"] = value
        
        # 更新内容
        if "content" in kwargs:
            content_update = kwargs["content"]
            for field, value in content_update.items():
                if field in paper.content.model_fields and field != "metadata":
                    update_data[f"content.{field}"] = value
        
        # 执行更新
        try:
            self.user_paper_repo.update(paper_id, update_data)
            logger.info(f"用户论文更新成功: {paper_id}")
            return self.user_paper_repo.find_by_id(paper_id)
            
        except Exception as e:
            logger.error(f"更新用户论文失败: {e}")
            raise DatabaseError(f"更新用户论文失败: {e}")
    
    def delete_user_paper(self, actor: Actor, paper_id: ID) -> bool:
        """
        删除用户论文
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")
        
        # 获取论文
        paper = self.user_paper_repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("用户论文不存在")
        
        # 检查权限：用户只能删除自己的论文
        if paper.user_id != ID(actor.id):
            raise AuthorizationError("权限不足")
        
        # 执行软删除
        try:
            result = self.user_paper_repo.delete(paper_id)
            logger.info(f"用户论文删除成功: {paper_id}")
            return result
            
        except Exception as e:
            logger.error(f"删除用户论文失败: {e}")
            raise DatabaseError(f"删除用户论文失败: {e}")
    
    def _user_paper_to_dict(self, paper: UserPaper) -> Dict[str, Any]:
        """
        将用户论文对象转换为字典（用于API响应）
        
        参数:
            paper: 用户论文对象
            
        返回:
            Dict[str, Any]: 论文字典
        """
        return {
            "id": paper.id,
            "user_id": paper.user_id,
            "source_public_paper_id": paper.source_public_paper_id,
            "metadata": {
                "title": paper.content.metadata.title,
                "title_zh": paper.content.metadata.title_zh,
                "authors": [
                    {
                        "name": author.name,
                        "affiliation": author.affiliation,
                        "email": author.email
                    } for author in paper.content.metadata.authors
                ],
                "publication": paper.content.metadata.publication,
                "year": paper.content.metadata.year,
                "date": paper.content.metadata.date,
                "doi": paper.content.metadata.doi,
                "article_type": paper.content.metadata.article_type,
                "sci_quartile": paper.content.metadata.sci_quartile,
                "cas_quartile": paper.content.metadata.cas_quartile,
                "ccf_rank": paper.content.metadata.ccf_rank,
                "impact_factor": paper.content.metadata.impact_factor,
                "language": paper.content.metadata.language,
                "page_count": paper.content.metadata.page_count,
                "arxiv_id": paper.content.metadata.arxiv_id,
                "issn_isbn": paper.content.metadata.issn_isbn,
                "categories": paper.content.metadata.categories,
                "source_url": paper.content.metadata.source_url,
                "tags": paper.content.metadata.tags
            },
            "abstract": paper.content.abstract,
            "keywords": paper.content.keywords,
            "custom_tags": paper.custom_tags,
            "reading_status": paper.reading_status,
            "priority": paper.priority,
            "reading_position_block_id": paper.reading_position_block_id,
            "total_reading_time_sec": paper.total_reading_time_sec,
            "last_read_time": paper.last_read_time,
            "remarks": paper.remarks,
            "is_favorite": paper.is_favorite,
            "rating": paper.rating,
            "note_count": paper.note_count,
            "parse_status": paper.parse_status.model_dump(by_alias=True) if paper.parse_status else None,

            "created_at": paper.created_at,
            "updated_at": paper.updated_at
        }