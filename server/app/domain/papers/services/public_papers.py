"""
论文域管理员服务：继承基础服务，实现管理员特有功能

功能：
- 继承BasePaperService的所有功能
- 重写列表查询方法，只返回metadata和可见性信息
- 添加管理员特有的权限控制
- 实现管理员特有的论文操作

使用规范：
- 继承BasePaperService类
- 重写需要差异化的方法
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.core.errors import AuthenticationError, AuthorizationError, DatabaseError, NotFoundError
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PublicPaper, PublicVisibility, PaperContent,
    PaperMetadata, ParseStatus, AttachmentFile, PaperAttachments, BasePaper
)
from app.domain.papers.repositories import PublicPaperRepository
from app.core.id import new_id
from app.core.utils import now_iso

logger = logging.getLogger(__name__)


class PublicPaperService(BasePaperService):
    """公共论文服务类，继承基础服务并添加管理员特有功能"""
    
    def __init__(self, public_paper_repository: PublicPaperRepository = None):
        """
        初始化公共论文服务
        
        参数:
            public_paper_repository: 公共论文仓库实例，如果为None则创建新实例
        """
        # 确保repository不为None
        if public_paper_repository is None:
            public_paper_repository = PublicPaperRepository()
        super().__init__(public_paper_repository)
        self.public_paper_repo = public_paper_repository
    
    def get_published_papers(self, actor: Actor, page: int = 1, per_page: int = 20,
                           sort_by: str = "created_at", sort_order: str = "desc",
                           query: Optional[str] = None,
                           start_year: Optional[int] = None,
                           end_year: Optional[int] = None,
                           tags: Optional[List[str]] = None,
                           article_type: Optional[str] = None,
                           sci_quartile: Optional[str] = None,
                           cas_quartile: Optional[str] = None,
                           ccf_rank: Optional[str] = None,
                           min_impact_factor: Optional[float] = None,
                           max_impact_factor: Optional[float] = None,
                           categories: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        获取已发布的公共论文列表（普通用户版本）- 只返回已发布的论文

        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向
            query: 搜索关键词（可选）
            start_year: 开始年份（可选）
            end_year: 结束年份（可选）
            tags: 标签列表（可选）
            article_type: 论文类型（可选）
            sci_quartile: SCI分区（可选）
            cas_quartile: 中科院分区（可选）
            ccf_rank: CCF等级（可选）
            min_impact_factor: 最小影响因子（可选）
            max_impact_factor: 最大影响因子（可选）
            categories: 领域分类（可选）

        返回:
            Dict[str, Any]: 分页论文列表，只包含metadata和可见性信息

        异常:
            AuthenticationError: 当用户未认证时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：任何认证用户都可以获取已发布论文列表
        if not actor:
            raise AuthenticationError("需要登录才能访问公共论文列表")

        try:
            # 构建过滤条件
            filters = {"visibility": "published"}  # 只返回已发布的论文

            # 添加年份范围过滤
            if start_year or end_year:
                year_filter = {}
                if start_year:
                    year_filter["$gte"] = start_year
                if end_year:
                    year_filter["$lte"] = end_year
                filters["content.metadata.year"] = year_filter

            # 添加标签过滤
            if tags:
                filters["content.metadata.tags"] = {"$in": tags}

            # 添加论文类型过滤
            if article_type:
                filters["content.metadata.article_type"] = article_type

            # 添加SCI分区过滤
            if sci_quartile:
                filters["content.metadata.sci_quartile"] = sci_quartile

            # 添加中科院分区过滤
            if cas_quartile:
                filters["content.metadata.cas_quartile"] = cas_quartile

            # 添加CCF等级过滤
            if ccf_rank:
                filters["content.metadata.ccf_rank"] = ccf_rank

            # 添加影响因子范围过滤
            if min_impact_factor is not None or max_impact_factor is not None:
                impact_filter = {}
                if min_impact_factor is not None:
                    impact_filter["$gte"] = min_impact_factor
                if max_impact_factor is not None:
                    impact_filter["$lte"] = max_impact_factor
                filters["content.metadata.impact_factor"] = impact_filter

            # 添加领域分类过滤
            if categories:
                filters["content.metadata.categories"] = {"$in": categories}
            
            # 根据是否有搜索关键词决定使用哪个方法
            if query:
                result = self.public_paper_repo.search_published_with_pagination(
                    query=query,
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            else:
                result = self.public_paper_repo.find_published_with_pagination(
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            
            # 转换为响应格式，只返回metadata和可见性信息
            return {
                "items": [self._public_paper_to_summary_dict(paper) for paper in result["items"]],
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

    def get_all_papers_for_admin(self, actor: Actor, page: int = 1, per_page: int = 20,
                                sort_by: str = "created_at", sort_order: str = "desc",
                                query: Optional[str] = None,
                                start_year: Optional[int] = None,
                                end_year: Optional[int] = None,
                                tags: Optional[List[str]] = None,
                                visibility: Optional[str] = None,
                                article_type: Optional[str] = None,
                                sci_quartile: Optional[str] = None,
                                cas_quartile: Optional[str] = None,
                                ccf_rank: Optional[str] = None,
                                min_impact_factor: Optional[float] = None,
                                max_impact_factor: Optional[float] = None,
                                categories: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        获取所有公共论文列表（管理员版本）- 包括草稿、未展示的论文

        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向
            query: 搜索关键词（可选）
            start_year: 开始年份（可选）
            end_year: 结束年份（可选）
            tags: 标签列表（可选）
            visibility: 可见性过滤（可选）：draft, published, hidden
            article_type: 论文类型（可选）
            sci_quartile: SCI分区（可选）
            cas_quartile: 中科院分区（可选）
            ccf_rank: CCF等级（可选）
            min_impact_factor: 最小影响因子（可选）
            max_impact_factor: 最大影响因子（可选）
            categories: 领域分类（可选）

        返回:
            Dict[str, Any]: 分页论文列表，包含metadata和可见性信息

        异常:
            AuthenticationError: 当用户未认证时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：只有管理员可以获取所有论文列表
        if not actor:
            raise AuthenticationError("需要登录才能访问公共论文列表")

        if actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以查看所有公共论文")
        
        try:
            # 构建过滤条件
            filters = {}

            # 添加可见性过滤
            if visibility:
                filters["visibility"] = visibility

            # 添加年份范围过滤
            if start_year or end_year:
                year_filter = {}
                if start_year:
                    year_filter["$gte"] = start_year
                if end_year:
                    year_filter["$lte"] = end_year
                filters["content.metadata.year"] = year_filter

            # 添加标签过滤
            if tags:
                filters["content.metadata.tags"] = {"$in": tags}

            # 添加论文类型过滤
            if article_type:
                filters["content.metadata.article_type"] = article_type

            # 添加SCI分区过滤
            if sci_quartile:
                filters["content.metadata.sci_quartile"] = sci_quartile

            # 添加中科院分区过滤
            if cas_quartile:
                filters["content.metadata.cas_quartile"] = cas_quartile

            # 添加CCF等级过滤
            if ccf_rank:
                filters["content.metadata.ccf_rank"] = ccf_rank

            # 添加影响因子范围过滤
            if min_impact_factor is not None or max_impact_factor is not None:
                impact_filter = {}
                if min_impact_factor is not None:
                    impact_filter["$gte"] = min_impact_factor
                if max_impact_factor is not None:
                    impact_filter["$lte"] = max_impact_factor
                filters["content.metadata.impact_factor"] = impact_filter

            # 添加领域分类过滤
            if categories:
                filters["content.metadata.categories"] = {"$in": categories}
            
            # 根据是否有搜索关键词决定使用哪个方法
            if query:
                result = self.public_paper_repo.search_all_with_pagination(
                    query=query,
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            else:
                result = self.public_paper_repo.find_all_with_pagination(
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            
            # 转换为响应格式，包含metadata和可见性信息
            return {
                "items": [self._public_paper_to_summary_dict(paper) for paper in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"获取所有公共论文列表失败: {e}")
            raise DatabaseError(f"获取所有公共论文列表失败: {e}")

    def create_paper_from_pdf(self, actor: Actor, paper_id: Optional[str] = None,
                            title: Optional[str] = None,
                            authors: Optional[List[Dict[str, str]]] = None,
                            visibility: str = PublicVisibility.DRAFT,
                            pdf_file_key: Optional[str] = None,
                            **kwargs) -> PublicPaper:
        """
        从PDF创建公共论文（管理员）

        参数:
            actor: 操作者
            paper_id: 预生成的论文ID（可选，如果不提供则自动生成）
            title: 论文标题
            authors: 作者列表
            visibility: 可见性
            pdf_file_key: PDF文件键（已经上传到正确路径）
            **kwargs: 其他论文元数据
        """
        # 权限检查
        if not actor or getattr(actor, "role", None) not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以创建公共论文")

        # 只构建，不保存
        base_paper = self.build_paper_from_pdf(
            actor=actor,
            paper_id=paper_id,  # 传入预生成的paper_id
            title=title,
            authors=authors,
            pdf_file_key=pdf_file_key,
            **kwargs,
        )

        public_paper = PublicPaper(
            id=base_paper.id,
            content=base_paper.content,
            parse_status=base_paper.parse_status,
            created_at=base_paper.created_at,
            updated_at=base_paper.updated_at,
            created_by_admin_id=actor.id,
            visibility=visibility,
        )

        try:
            paper_id = self.public_paper_repo.insert(public_paper)

            # 如果有 PDF，直接使用已上传的文件（不需要移动）
            if pdf_file_key:
                # 获取文件信息
                from app.infra.storage.storage_factory import StorageFactory
                from app.config.settings import get_settings

                settings = get_settings()
                storage = StorageFactory.create(settings.STORAGE_TYPE)

                # 获取文件URL
                pdf_url = f"https://{settings.QINIU_DOMAIN}/{pdf_file_key}"

                # 更新content中的PDF附件信息
                updated_content = public_paper.content.model_copy()
                updated_content.attachments.pdf = AttachmentFile(
                    url=pdf_url,
                    key=pdf_file_key,
                    size=0,  # 可以后续获取
                    uploaded_at=now_iso(),
                )
                self.public_paper_repo.update(
                    paper_id,
                    {"content": updated_content.model_dump(by_alias=True)},
                )

                # 启动PDF解析
                from app.domain.papers.services.pdf_parse_service import PdfParseService

                pdf_parse_service = PdfParseService()
                parse_status = pdf_parse_service.start_pdf_parsing(paper_id, pdf_file_key, paper_type="public")
                
                # 更新论文的解析状态（包含task_id信息）
                if parse_status:
                    # 将解析状态更新到数据库
                    self.public_paper_repo.update(
                        paper_id,
                        {"parse_status": parse_status.model_dump(by_alias=True)},
                    )
                    logger.info(f"已启动PDF解析: paper_id={paper_id}, task_id={parse_status.mineru_task_id}")
                else:
                    logger.warning(f"PDF解析启动失败，返回状态为空: paper_id={paper_id}")

            logger.info(f"公共论文创建成功: {title} (ID: {paper_id})")
            return self.public_paper_repo.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"创建公共论文失败: {e}")
            raise DatabaseError(f"创建公共论文失败: {e}")



    def get_paper_by_id(self, actor: Actor, paper_id: ID) -> PublicPaper:
        """
        根据ID获取公共论文详情（管理员版本）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            PublicPaper: 公共论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 调用基础方法
        return super().get_paper_by_id(actor, paper_id)
    
    def delete_public_paper(self, actor: Actor, paper_id: ID) -> bool:
        """
        删除公共论文（管理员版本）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：只有管理员可以删除公共论文
        if not actor or actor.role not in ["system-admin", "library-admin"]:
            raise AuthorizationError("只有管理员可以删除公共论文")
        
        # 调用基础方法
        return super().delete_paper(actor, paper_id)
    
    def _public_paper_to_summary_dict(self, paper: PublicPaper) -> Dict[str, Any]:
        """
        将公共论文对象转换为摘要字典（用于列表响应）

        参数:
            paper: 公共论文对象

        返回:
            Dict[str, Any]: 论文摘要字典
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
            "parse_status": paper.parse_status.model_dump(by_alias=True) if paper.parse_status and hasattr(paper.parse_status, 'model_dump') else None,
            "created_at": paper.created_at,
            "updated_at": paper.updated_at
        }
    
    def get_public_paper_by_id(self, paper_id: ID) -> PublicPaper:
        """
        根据ID获取公共论文详情（无需权限检查）
        
        参数:
            paper_id: 论文ID
            
        返回:
            PublicPaper: 公共论文对象
            
        异常:
            NotFoundError: 当论文不存在时
            DatabaseError: 当数据库操作失败时
        """
        try:
            # 直接调用仓库方法
            paper = self.public_paper_repo.find_by_id(paper_id)
            if not paper:
                raise NotFoundError("公共论文不存在")
            return paper
            
        except Exception as e:
            logger.error(f"获取公共论文详情失败: {e}")
            raise DatabaseError(f"获取公共论文详情失败: {e}")
    
    def _public_paper_to_dict(self, paper: PublicPaper) -> Dict[str, Any]:
        """
        将公共论文对象转换为字典（用于详情响应）
        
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
            "parse_status": paper.parse_status.model_dump(by_alias=True) if paper.parse_status and hasattr(paper.parse_status, 'model_dump') else {
                "status": paper.parse_status.status if paper.parse_status else "none",
                "progress": paper.parse_status.progress if paper.parse_status else None,
                "message": paper.parse_status.message if paper.parse_status else None
            },
            "created_at": paper.created_at,
            "updated_at": paper.updated_at
        }
    
    def _check_paper_permission(self, actor: Actor, paper: BasePaper) -> bool:
        """
        检查公共论文权限
        管理员可以访问所有公共论文
        """
        if not actor:
            return False
        
        # 管理员可以访问所有公共论文
        if getattr(actor, "role", None) in ["system-admin", "library-admin"]:
            return True
        
        # 默认拒绝访问
        return False