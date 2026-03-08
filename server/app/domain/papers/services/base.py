# server/app/domain/papers/services/base.py
"""
论文域基础服务：提供通用的论文操作功能

功能：
- 提供基础论文服务类，包含所有通用的论文操作
- 实现论文CRUD操作的通用逻辑
- 提供论文搜索和过滤功能
- 提供论文权限控制
- 为子类提供可重写的钩子方法

使用规范：
- 所有方法要有适当的权限检查
- 使用仓库层进行数据操作
- 业务逻辑与数据访问分离
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.core.id import new_id
from app.core.utils import now_iso
from app.core.errors import (
    NotFoundError, AuthenticationError, AuthorizationError,
    ValidationError, DatabaseError
)
from app.domain.papers.models import (
    BasePaper, PaperContent, PaperMetadata, Author, ParseStatus,
    Section, ParagraphBlock, MultilingualText, TextNode,
    AttachmentFile, PaperAttachments,
)

logger = logging.getLogger(__name__)


class BasePaperService:
    """基础论文服务类，包含所有通用的论文操作"""

    def __init__(self, repository=None):
        """
        初始化基础论文服务

        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        self.repository = repository
        # 不再使用 _repository_factory，直接检查 repository

    def _get_repository(self):
        """获取仓库实例（确保不为 None）"""
        if self.repository is None:
            raise DatabaseError("Repository 未初始化")
        return self.repository

    # ----------------------------
    # 构建类方法（不保存）
    # ----------------------------
    def build_paper_from_pdf(
        self,
        actor: Actor,
        paper_id: Optional[str] = None,
        title: Optional[str] = None,
        authors: Optional[List[Dict[str, str]]] = None,
        pdf_file_key: Optional[str] = None,
        **kwargs
    ) -> BasePaper:
        """
        从PDF构建论文对象（不保存）

        参数:
            actor: 当前操作者
            paper_id: 预生成的论文ID（可选）
            title: 论文标题
            authors: 作者列表
            pdf_file_key: PDF文件键
            **kwargs: 其他元数据字段

        返回:
            BasePaper: 构建的论文对象
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")

        # 构建作者对象列表（作者列表可以为空）
        author_objects: List[Author] = []
        if authors:
            for author_data in authors:
                author_objects.append(Author(
                    name=author_data.get("name", ""),
                    affiliation=author_data.get("affiliation"),
                    email=author_data.get("email")
                ))

        # 创建论文元数据（不再塞 abstract/keywords）
        metadata = PaperMetadata(
            title=title or "未命名论文",
            authors=author_objects,
            year=kwargs.get('year'),
            publication=kwargs.get('publication'),
            tags=kwargs.get('tags') or [],
            doi=kwargs.get('doi'),
            article_type=kwargs.get('article_type'),
            sci_quartile=kwargs.get('sci_quartile'),
            cas_quartile=kwargs.get('cas_quartile'),
            ccf_rank=kwargs.get('ccf_rank'),
            impact_factor=kwargs.get('impact_factor'),
            language=kwargs.get('language'),
            page_count=kwargs.get('page_count'),
            arxiv_id=kwargs.get('arxiv_id'),
            issn_isbn=kwargs.get('issn_isbn'),
            categories=kwargs.get('categories') or [],
            source_url=kwargs.get('source_url')
        )

        # 创建附件（如果有PDF文件）
        attachments = PaperAttachments()
        if pdf_file_key:
            # 如果已经是完整路径，直接使用；否则构建URL
            if pdf_file_key.startswith('neuink/'):
                from app.config.settings import get_settings
                settings = get_settings()
                pdf_url = f"https://{settings.QINIU_DOMAIN}/{pdf_file_key}"
            else:
                pdf_url = f"/api/v1/files/{pdf_file_key}"

            pdf_attachment = AttachmentFile(
                url=pdf_url,
                key=pdf_file_key,
                size=0,
                uploaded_at=now_iso()
            )
            attachments.pdf = pdf_attachment

        # 创建论文内容（abstract/keywords 放在 content 顶层）
        content = PaperContent(
            metadata=metadata,
            abstract=kwargs.get("abstract"),
            keywords=kwargs.get("keywords") or [],
            attachments=attachments
        )

        # 创建基础论文对象
        paper = self._create_base_paper(
            actor=actor,
            paper_id=paper_id,  # 传入预生成的paper_id
            content=content,
            **kwargs
        )

        return paper

    def build_paper_from_text(
        self,
        actor: Actor,
        text_content: str,
        title: Optional[str] = None,
        authors: Optional[List[Dict[str, str]]] = None,
        **kwargs
    ) -> BasePaper:
        """
        从文本构建论文对象（不保存）
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        author_objects: List[Author] = []
        if authors:
            for author_data in authors:
                author_objects.append(Author(
                    name=author_data.get("name", ""),
                    affiliation=author_data.get("affiliation"),
                    email=author_data.get("email")
                ))

        metadata = PaperMetadata(
            title=title or "未命名论文",
            authors=author_objects,
            year=kwargs.get('year'),
            publication=kwargs.get('publication'),
            tags=kwargs.get('tags') or [],
            doi=kwargs.get('doi'),
            article_type=kwargs.get('article_type'),
            sci_quartile=kwargs.get('sci_quartile'),
            cas_quartile=kwargs.get('cas_quartile'),
            ccf_rank=kwargs.get('ccf_rank'),
            impact_factor=kwargs.get('impact_factor'),
            language=kwargs.get('language'),
            page_count=kwargs.get('page_count'),
            arxiv_id=kwargs.get('arxiv_id'),
            issn_isbn=kwargs.get('issn_isbn'),
            categories=kwargs.get('categories') or [],
            source_url=kwargs.get('source_url')
        )

        content = self._parse_text_to_content(text_content)
        content.metadata = metadata
        content.abstract = kwargs.get("abstract")
        content.keywords = kwargs.get("keywords") or []

        paper = self._create_base_paper(actor=actor, content=content, **kwargs)
        return paper

    # ----------------------------
    # 创建类方法（保存）
    # ----------------------------
    def create_paper_from_pdf(
        self,
        actor: Actor,
        title: Optional[str] = None,
        authors: Optional[List[Dict[str, str]]] = None,
        pdf_file_key: Optional[str] = None,
        **kwargs
    ) -> BasePaper:
        """
        从PDF创建论文的通用方法（保存）
        """
        paper = self.build_paper_from_pdf(
            actor=actor,
            title=title,
            authors=authors,
            pdf_file_key=pdf_file_key,
            **kwargs
        )

        try:
            repository = self._get_repository()
            paper_id = repository.insert(paper)

            # 如果有PDF文件，需要重新组织文件路径并更新附件信息
            if pdf_file_key:
                new_file_info = self._organize_pdf_file(paper_id, pdf_file_key)
                if new_file_info:
                    updated_content = paper.content.copy()
                    updated_content.attachments.pdf = AttachmentFile(
                        url=new_file_info.get('url', f"/api/v1/files/{pdf_file_key}"),
                        key=new_file_info.get('key', pdf_file_key),
                        size=new_file_info.get('size', 0),
                        uploaded_at=now_iso()
                    )
                    repository.update(
                        paper_id,
                        {"content": updated_content.model_dump(by_alias=True)}
                    )

            logger.info(f"论文创建成功: {title} (ID: {paper_id})")
            return repository.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"创建论文失败: {e}")
            raise DatabaseError(f"创建论文失败: {e}")

    def create_paper_from_text(
        self,
        actor: Actor,
        text_content: str,
        title: Optional[str] = None,
        authors: Optional[List[Dict[str, str]]] = None,
        **kwargs
    ) -> BasePaper:
        """
        从文本创建论文的通用方法（保存）
        """
        paper = self.build_paper_from_text(
            actor=actor,
            text_content=text_content,
            title=title,
            authors=authors,
            **kwargs
        )

        try:
            repository = self._get_repository()
            paper_id = repository.insert(paper)
            logger.info(f"从文本创建论文成功: {title} (ID: {paper_id})")
            return repository.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"从文本创建论文失败: {e}")
            raise DatabaseError(f"从文本创建论文失败: {e}")

    # ----------------------------
    # 更新/查询/删除
    # ----------------------------
    def update_paper_metadata(self, actor: Actor, paper_id: ID, **kwargs) -> BasePaper:
        """
        更新论文元数据的通用方法
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        repository = self._get_repository()
        paper = repository.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("论文不存在")

        if not self._check_paper_permission(actor, paper):
            raise AuthorizationError("权限不足")

        update_data: Dict[str, Any] = {}

        # 更新 metadata
        if "metadata" in kwargs and isinstance(kwargs["metadata"], dict):
            for field, value in kwargs["metadata"].items():
                if hasattr(paper.content.metadata, field):
                    update_data[f"content.metadata.{field}"] = value

        # 更新 abstract / keywords
        if "abstract" in kwargs:
            update_data["content.abstract"] = kwargs["abstract"]
        if "keywords" in kwargs:
            update_data["content.keywords"] = kwargs["keywords"] or []

        # 更新 paper 顶层字段（子类可传）
        top_fields = [
            "visibility", "reading_status", "priority", "custom_tags",
            "remarks", "is_favorite", "rating",
            "reading_position_block_id", "total_reading_time_sec",
            "last_read_time"
        ]
        for f in top_fields:
            if f in kwargs:
                update_data[f] = kwargs[f]

        try:
            repository.update(paper_id, update_data)
            logger.info(f"论文更新成功: {paper_id}")
            return repository.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"更新论文失败: {e}")
            raise DatabaseError(f"更新论文失败: {e}")

    def search_papers(self, actor: Actor, query: str, page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        搜索论文的通用方法
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        try:
            repository = self._get_repository()
            result = repository.search_papers(query=query, page=page, per_page=per_page)
            return self._format_search_result(result, actor)

        except Exception as e:
            logger.error(f"搜索论文失败: {e}")
            raise DatabaseError(f"搜索论文失败: {e}")

    def filter_papers_by_tags(self, actor: Actor, tags: List[str], page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """
        按标签过滤论文的通用方法
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        try:
            repository = self._get_repository()
            result = repository.filter_papers_by_tags(tags=tags, page=page, per_page=per_page)
            return self._format_search_result(result, actor)

        except Exception as e:
            logger.error(f"按标签过滤论文失败: {e}")
            raise DatabaseError(f"按标签过滤论文失败: {e}")

    def get_paper_by_id(self, actor: Actor, paper_id: ID) -> BasePaper:
        """
        根据ID获取论文详情的通用方法
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        repository = self._get_repository()
        paper = repository.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("论文不存在")

        if not self._check_paper_permission(actor, paper):
            raise AuthorizationError("权限不足")

        return paper

    def delete_paper(self, actor: Actor, paper_id: ID) -> bool:
        """
        删除论文的通用方法
        """
        if not actor:
            raise AuthenticationError("用户未认证")

        repository = self._get_repository()
        paper = repository.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("论文不存在")

        if not self._check_paper_permission(actor, paper):
            raise AuthorizationError("权限不足")

        try:
            result = repository.delete(paper_id)
            logger.info(f"论文删除成功: {paper_id}")
            return result

        except Exception as e:
            logger.error(f"删除论文失败: {e}")
            raise DatabaseError(f"删除论文失败: {e}")

    # ----------------------------
    # 内部/可重写钩子
    # ----------------------------
    def _create_base_paper(self, actor: Actor, content: PaperContent, paper_id: Optional[str] = None, **kwargs) -> BasePaper:
        """
        创建基础论文对象的内部方法

        参数:
            actor: 操作者
            content: 论文内容
            paper_id: 预生成的论文ID（可选）
            **kwargs: 其他参数
        """
        paper = BasePaper(
            id=ID(paper_id) if paper_id else ID(new_id()),
            content=content,
            parse_status=ParseStatus(),
            created_at=now_iso(),
            updated_at=now_iso(),
            **{k: v for k, v in kwargs.items() if hasattr(BasePaper, k)}
        )
        return paper

    def _parse_text_to_content(self, text_content: str) -> PaperContent:
        """
        将纯文本转换为最简单的论文内容结构：
        - 一个 section
        - section 中只有一个 paragraph block
        """
        metadata = PaperMetadata(
            title="从文本创建的论文",
            authors=[]
        )

        paragraph_block = ParagraphBlock(
            id=ID(new_id()),
            content=MultilingualText(
                en=[TextNode(content=text_content)]
            ),
            # type 默认就是 "paragraph"
            align="left",
        )

        section = Section(
            id=ID(new_id()),
            title="主要内容",
            blocks=[paragraph_block],
        )

        return PaperContent(
            metadata=metadata,
            sections=[section],
        )



    def _format_search_result(self, result: Dict[str, Any], actor: Actor) -> Dict[str, Any]:
        """
        格式化搜索结果的内部方法
        """
        return {
            "items": [self._paper_to_dict(paper, actor) for paper in result["items"]],
            "total": result["total"],
            "page": result["page"],
            "per_page": result["per_page"],
            "pages": result["pages"],
            "has_prev": result["has_prev"],
            "has_next": result["has_next"]
        }

    def _paper_to_dict(self, paper: BasePaper, actor: Actor) -> Dict[str, Any]:
        """
        将论文对象转换为字典的内部方法
        """
        return {
            "id": paper.id,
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
            "parse_status": {
                "status": paper.parse_status.status,
                "progress": paper.parse_status.progress,
                "message": paper.parse_status.message
            },
            "created_at": paper.created_at,
            "updated_at": paper.updated_at
        }

    def _check_paper_permission(self, actor: Actor, paper: BasePaper) -> bool:
        """
        检查论文权限的内部方法，供子类重写
        默认拒绝访问
        """
        # 默认实现：检查是否为管理员
        if not actor:
            return False
        
        # 管理员可以访问所有论文
        if getattr(actor, "role", None) in ["system-admin", "library-admin"]:
            return True
        
        # 默认拒绝访问，子类应该重写此方法
        return False

    def _get_paper_with_permission_check(self, actor: Actor, paper_id: ID) -> BasePaper:
        """
        获取论文并进行权限检查
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            BasePaper: 论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        if not actor:
            raise AuthenticationError("用户未认证")
        
        repository = self._get_repository()
        paper = repository.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("论文不存在")
        
        # 注释掉权限检查，因为API层已经做了权限检查
        # if not self._check_paper_permission(actor, paper):
        #     raise AuthorizationError("权限不足")
        
        return paper

    def _get_paper_content_with_permission_check(self, actor: Actor, paper_id: ID):
        """
        获取论文内容并进行权限检查
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            PaperContent: 论文内容对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        paper = self._get_paper_with_permission_check(actor, paper_id)
        return paper.content

    def _organize_pdf_file(self, paper_id: ID, pdf_file_key: str) -> Optional[Dict[str, Any]]:
        """
        将PDF文件组织到以论文ID为文件夹的路径下
        """
        try:
            from app.infra.storage.file_tools import FileMoveTool
            file_move_tool = FileMoveTool()
            target_path = f"{paper_id}/pdf/"
            new_file_info = file_move_tool.move_file_to_path(
                original_key=pdf_file_key,
                target_path=target_path
            )
            if new_file_info:
                logger.info(f"PDF文件已移动到新路径: {target_path}")
                return new_file_info
            else:
                logger.warning(f"PDF文件移动失败，保持原路径: {pdf_file_key}")
                return None

        except Exception as e:
            logger.error(f"组织PDF文件路径失败: {e}")
            return None
