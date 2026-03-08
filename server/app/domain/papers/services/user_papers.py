"""
论文域用户服务：继承基础服务，实现用户特有功能

功能：
- 继承BasePaperService的所有功能
- 重写列表查询方法，只返回metadata和可见性信息
- 添加用户特有的权限控制
- 实现用户特有的论文操作（如从公共库复制）

使用规范：
- 继承BasePaperService类
- 重写需要差异化的方法
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.core.id import new_id
from app.core.utils import now_iso
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    UserPaper, PublicPaper, ReadingStatus, Priority, PaperContent,
    PaperMetadata, ParseStatus, AttachmentFile, PaperAttachments, BasePaper
)
from app.domain.papers.repositories import UserPaperRepository, PublicPaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError, 
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class UserPaperService(BasePaperService):
    """用户论文服务类，继承基础服务并添加用户特有功能"""
    
    def __init__(self, user_paper_repository: UserPaperRepository = None,
                 public_paper_repository: PublicPaperRepository = None):
        """
        初始化用户论文服务
        
        参数:
            user_paper_repository: 用户论文仓库实例，如果为None则创建新实例
            public_paper_repository: 公共论文仓库实例，如果为None则创建新实例
        """
        super().__init__(user_paper_repository)
        self.user_paper_repo = user_paper_repository or UserPaperRepository()
        self.public_paper_repo = public_paper_repository or PublicPaperRepository()
    
    def get_user_papers(self, actor: Actor, page: int = 1, per_page: int = 20,
                       sort_by: str = "createdAt", sort_order: str = "desc",
                       query: Optional[str] = None,
                       reading_status: Optional[str] = None,
                       priority: Optional[str] = None,
                       tags: Optional[List[str]] = None,
                       is_favorite: Optional[bool] = None) -> Dict[str, Any]:
        """
        获取用户论文列表（用户版本）- 通用查询接口
        
        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            sort_by: 排序字段
            sort_order: 排序方向
            query: 搜索关键词（可选）
            reading_status: 阅读状态过滤
            priority: 优先级过滤
            tags: 标签过滤
            is_favorite: 是否收藏过滤
            
        返回:
            Dict[str, Any]: 分页论文列表，只包含metadata和可见性信息
            
        异常:
            AuthenticationError: 当用户未认证时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：只有认证用户可以获取自己的论文列表
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")
        
        try:
            # 构建过滤条件
            filters: Dict[str, Any] = {}
            
            # 添加阅读状态过滤
            if reading_status:
                filters["reading_status"] = reading_status
            
            # 添加优先级过滤
            if priority:
                filters["priority"] = priority
            
            # 添加标签过滤
            if tags:
                filters["custom_tags"] = {"$in": tags}
            
            # 添加收藏过滤
            if is_favorite is not None:
                filters["is_favorite"] = is_favorite
            
            # 根据是否有搜索关键词决定使用哪个方法
            if query:
                result = self.user_paper_repo.search_with_pagination(
                    user_id=actor.id,
                    query=query,
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            else:
                result = self.user_paper_repo.find_by_user_id_with_pagination(
                    user_id=actor.id,
                    page=page,
                    per_page=per_page,
                    sort_by=sort_by,
                    sort_order=1 if sort_order == "asc" else -1,
                    filters=filters
                )
            
            # 转换为响应格式，只返回metadata和用户特有信息
            return {
                "items": [self._user_paper_to_summary_dict(paper) for paper in result["items"]],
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
    
    def get_user_paper_by_id(self, actor: Actor, paper_id: ID) -> UserPaper:
        """
        根据ID获取用户论文详情（用户版本）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            UserPaper: 用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 调用基础方法
        return super().get_paper_by_id(actor, paper_id)
    
    def create_user_paper(self, actor: Actor, **kwargs) -> UserPaper:
        """
        创建用户论文（用户版本）
        """
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")

        if "pdf_file_key" in kwargs:
            return self.create_paper_from_pdf(actor, **kwargs)
        elif "text_content" in kwargs:
            return self.create_paper_from_text(actor, **kwargs)
        else:
            raise ValidationError("必须提供pdf_file_key或text_content参数")

    
    def delete_user_paper(self, actor: Actor, paper_id: ID) -> bool:
        """
        删除用户论文（用户版本）
        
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
        # 权限检查：用户只能删除自己的论文
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")
        
        # 调用基础方法
        return super().delete_paper(actor, paper_id)
    
    def copy_from_public_paper(self, actor: Actor, public_paper_id: ID,
                              custom_tags: Optional[List[str]] = None,
                              remarks: Optional[str] = None) -> UserPaper:
        """
        从公共论文复制到用户论文库

        参数:
            actor: 当前操作者
            public_paper_id: 公共论文ID
            custom_tags: 自定义标签
            remarks: 备注

        返回:
            UserPaper: 复制后的用户论文对象

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当公共论文不存在时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：只有认证用户可以复制论文
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")

        try:
            # 获取公共论文
            public_paper = self.public_paper_repo.find_by_id(public_paper_id)
            if not public_paper:
                raise NotFoundError(f"公共论文不存在: {public_paper_id}")

            # 检查公共论文是否已发布
            if public_paper.visibility != "published":
                raise ValidationError("只能复制已发布的公共论文")

            # 创建新用户论文ID
            user_paper_id = ID(new_id())

            # 创建用户论文（只复制数据，不复制文件）
            # 用户修改时会自动上传到新的paper_id文件夹
            user_paper = UserPaper(
                id=user_paper_id,
                user_id=actor.id,
                source_public_paper_id=public_paper_id,
                content=public_paper.content.model_copy(deep=True),  # 深拷贝内容
                custom_tags=custom_tags or [],
                reading_status=ReadingStatus.UNREAD,
                priority=Priority.MEDIUM,
                remarks=remarks,
                parse_status=public_paper.parse_status.model_copy(deep=True) if public_paper.parse_status else None,
                created_at=now_iso(),
                updated_at=now_iso()
            )

            # 保存到数据库
            paper_id = self.user_paper_repo.insert(user_paper)

            logger.info(f"用户 {actor.id} 从公共论文 {public_paper_id} 添加到个人库成功 (ID: {paper_id})")
            return self.user_paper_repo.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"从公共论文添加到个人库失败: {e}")
            raise DatabaseError(f"从公共论文添加到个人库失败: {e}")
    
    def update_reading_status(self, actor: Actor, paper_id: ID, 
                             status: str) -> UserPaper:
        """
        更新论文阅读状态
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            status: 阅读状态
            
        返回:
            UserPaper: 更新后的用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当状态无效时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：用户只能更新自己的论文状态
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")
        
        # 验证状态
        if status not in [ReadingStatus.UNREAD, ReadingStatus.READING, ReadingStatus.FINISHED]:
            raise ValidationError(f"无效的阅读状态: {status}")
        
        # 调用基础方法更新
        return super().update_paper_metadata(actor, paper_id, reading_status=status)
    
    def update_reading_position(self, actor: Actor, paper_id: ID, 
                               block_id: Optional[ID] = None,
                               total_reading_time_sec: Optional[int] = None) -> UserPaper:
        """
        更新阅读位置和阅读时间
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            block_id: 当前阅读的块ID
            total_reading_time_sec: 总阅读时间（秒）
            
        返回:
            UserPaper: 更新后的用户论文对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查：用户只能更新自己的论文
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")

        # 构建更新数据
        update_data = {"last_read_time": now_iso()}
        if block_id:
            update_data["reading_position_block_id"] = block_id
        if total_reading_time_sec is not None:
            update_data["total_reading_time_sec"] = total_reading_time_sec

        # 调用基础方法更新
        return super().update_paper_metadata(actor, paper_id, **update_data)
    
    def _user_paper_to_summary_dict(self, paper: UserPaper) -> Dict[str, Any]:
        """
        将用户论文对象转换为摘要字典（用于列表响应）

        参数:
            paper: 用户论文对象

        返回:
            Dict[str, Any]: 论文摘要字典
        """
        return {
            "id": paper.id,
            "user_id": paper.user_id,
            "source_public_paper_id": paper.source_public_paper_id,
            "reading_status": paper.reading_status,
            "priority": paper.priority,
            "reading_position_block_id": paper.reading_position_block_id,
            "total_reading_time_sec": paper.total_reading_time_sec,
            "last_read_time": paper.last_read_time,
            "remarks": paper.remarks,
            "is_favorite": paper.is_favorite,
            "rating": paper.rating,
            "note_count": paper.note_count,
            "custom_tags": paper.custom_tags,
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
    
    def _user_paper_to_dict(self, paper: UserPaper) -> Dict[str, Any]:
        """
        将用户论文对象转换为字典（用于详情响应）
        包含完整内容：sections、references、attachments 等

        参数:
            paper: 用户论文对象

        返回:
            Dict[str, Any]: 论文字典
        """
        result = {
            "id": paper.id,
            "user_id": paper.user_id,
            "source_public_paper_id": paper.source_public_paper_id,
            "reading_status": paper.reading_status,
            "priority": paper.priority,
            "reading_position_block_id": paper.reading_position_block_id,
            "total_reading_time_sec": paper.total_reading_time_sec,
            "last_read_time": paper.last_read_time,
            "remarks": paper.remarks,
            "is_favorite": paper.is_favorite,
            "rating": paper.rating,
            "note_count": paper.note_count,
            "custom_tags": paper.custom_tags,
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
        }

        # 添加 sections（正文章节）
        if paper.content.sections:
            result["sections"] = [
                section.model_dump() if hasattr(section, 'model_dump') else section
                for section in paper.content.sections
            ]
        else:
            result["sections"] = []

        # 添加 appendix_sections（附录章节）
        if paper.content.appendix_sections:
            result["appendix_sections"] = [
                section.model_dump() if hasattr(section, 'model_dump') else section
                for section in paper.content.appendix_sections
            ]
        else:
            result["appendix_sections"] = []

        # 添加 references（参考文献）
        if paper.content.references:
            result["references"] = [
                ref.model_dump() if hasattr(ref, 'model_dump') else ref
                for ref in paper.content.references
            ]
        else:
            result["references"] = []

        # 添加 attachments（附件）
        if paper.content.attachments:
            # 确保 attachments 不为 None
            attachments_dict = {}
            
            # 处理 PDF 附件
            if paper.content.attachments.pdf:
                attachments_dict["pdf"] = paper.content.attachments.pdf.model_dump() if hasattr(paper.content.attachments.pdf, 'model_dump') else paper.content.attachments.pdf
            
            # 处理 markdown 附件
            if paper.content.attachments.markdown:
                attachments_dict["markdown"] = paper.content.attachments.markdown.model_dump() if hasattr(paper.content.attachments.markdown, 'model_dump') else paper.content.attachments.markdown
            
            # 处理 content_list 附件
            if paper.content.attachments.content_list:
                attachments_dict["content_list"] = paper.content.attachments.content_list.model_dump() if hasattr(paper.content.attachments.content_list, 'model_dump') else paper.content.attachments.content_list
            
            # 处理 model 附件
            if paper.content.attachments.model:
                attachments_dict["model"] = paper.content.attachments.model.model_dump() if hasattr(paper.content.attachments.model, 'model_dump') else paper.content.attachments.model
            
            # 处理 layout 附件
            if paper.content.attachments.layout:
                attachments_dict["layout"] = paper.content.attachments.layout.model_dump() if hasattr(paper.content.attachments.layout, 'model_dump') else paper.content.attachments.layout
            
            # 处理 extra 附件
            if paper.content.attachments.extra:
                extra_dict = {}
                for key, value in paper.content.attachments.extra.items():
                    extra_dict[key] = value.model_dump() if hasattr(value, 'model_dump') else value
                attachments_dict["extra"] = extra_dict
            
            result["attachments"] = attachments_dict
        else:
            result["attachments"] = {}

        # 添加 parse_status（完整信息）
        if paper.parse_status:
            result["parse_status"] = paper.parse_status.model_dump(by_alias=True) if hasattr(paper.parse_status, 'model_dump') else {
                "status": paper.parse_status.status,
                "progress": paper.parse_status.progress,
                "message": paper.parse_status.message
            }
        else:
            result["parse_status"] = None

        # 添加时间戳
        result["created_at"] = paper.created_at
        result["updated_at"] = paper.updated_at

        return result
    
    def _create_user_paper(self, actor: Actor, content: PaperContent,
                         paper_id: Optional[str] = None,
                         custom_tags: Optional[List[str]] = None,
                         reading_status: str = ReadingStatus.UNREAD,
                         priority: str = Priority.MEDIUM,
                         remarks: Optional[str] = None,
                         **kwargs) -> UserPaper:
        """
        创建用户论文对象的内部方法

        参数:
            actor: 当前操作者
            content: 论文内容
            paper_id: 预生成的论文ID（可选）
            custom_tags: 自定义标签
            reading_status: 阅读状态
            priority: 优先级
            remarks: 备注
            **kwargs: 其他参数

        返回:
            UserPaper: 用户论文对象
        """
        # 创建用户论文对象
        paper = UserPaper(
            id=ID(paper_id) if paper_id else ID(new_id()),
            user_id=actor.id,
            content=content,
            custom_tags=custom_tags or [],
            reading_status=reading_status,
            priority=priority,
            remarks=remarks,
            parse_status=ParseStatus(),
            created_at=now_iso(),
            updated_at=now_iso()
        )

        return paper
    
    def create_paper_from_pdf(self, actor: Actor, paper_id: Optional[str] = None,
                        title: Optional[str] = None,
                        authors: Optional[List[Dict[str, str]]] = None,
                        pdf_file_key: Optional[str] = None,
                        custom_tags: Optional[List[str]] = None,
                        remarks: Optional[str] = None,
                        **kwargs) -> UserPaper:
        """
        从PDF创建用户论文

        参数:
            actor: 操作者
            paper_id: 预生成的论文ID（可选）
            title: 论文标题
            authors: 作者列表
            pdf_file_key: PDF文件键（已经上传到正确路径）
            custom_tags: 自定义标签
            remarks: 备注
            **kwargs: 其他参数
        """
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")

        # 只构建，不保存
        base_paper = self.build_paper_from_pdf(
            actor=actor,
            paper_id=paper_id,  # 传入预生成的paper_id
            title=title,
            authors=authors,
            pdf_file_key=pdf_file_key,
            **kwargs,
        )

        user_paper = self._create_user_paper(
            actor=actor,
            paper_id=base_paper.id,  # 使用base_paper的ID
            content=base_paper.content,
            custom_tags=custom_tags,
            remarks=remarks,
        )

        try:
            paper_id = self.user_paper_repo.insert(user_paper)

            # 如果有 PDF，直接使用已上传的文件（不需要移动）
            if pdf_file_key:
                # 获取文件信息
                from app.infra.storage.storage_factory import StorageFactory
                from app.config.settings import get_settings

                settings = get_settings()
                storage = StorageFactory.create(settings.STORAGE_TYPE)

                # 获取文件URL
                pdf_url = f"https://{settings.QINIU_DOMAIN}/{pdf_file_key}"

                # 确保 attachments 存在（防止 None）
                if not user_paper.content.attachments:
                    user_paper.content.attachments = PaperAttachments()

                # 更新content中的PDF附件信息
                updated_content = user_paper.content.model_copy()
                updated_content.attachments.pdf = AttachmentFile(
                    url=pdf_url,
                    key=pdf_file_key,
                    size=0,  # 可以后续获取
                    uploaded_at=now_iso(),
                )
                update_result = self.user_paper_repo.update(
                    paper_id,
                    {"content": updated_content.model_dump(by_alias=True)},
                )
                if not update_result:
                    raise NotFoundError(f"未找到ID为{paper_id}的实体")

                # 启动PDF解析
                from app.domain.papers.services.pdf_parse_service import PdfParseService

                pdf_parse_service = PdfParseService()
                pdf_parse_service.start_pdf_parsing(paper_id, pdf_file_key, paper_type="user")
                logger.info(f"已启动PDF解析: paper_id={paper_id}")

            logger.info(f"用户论文创建成功: {title} (ID: {paper_id})")
            return self.user_paper_repo.find_by_id(paper_id)

        except Exception as e:
            logger.error(f"创建用户论文失败: {e}")
            raise DatabaseError(f"创建用户论文失败: {e}")
        
    def create_paper_from_pdf_with_idempotency(
        self,
        actor: Actor,
        paper_id: Optional[str] = None,
        request_id: Optional[str] = None,
        title: Optional[str] = None,
        authors: Optional[List[Dict[str, str]]] = None,
        pdf_file_key: Optional[str] = None,
        custom_tags: Optional[List[str]] = None,
        remarks: Optional[str] = None,
        **kwargs
    ) -> UserPaper:
        """
        从PDF创建用户论文（带幂等性）
        """
        if not actor or not actor.id:
            raise AuthenticationError("用户未认证")

        # 幂等：如果同 request_id 已存在，直接返回
        if request_id:
            existing_paper = self.user_paper_repo.find_by_request_id(request_id)
            if existing_paper:
                logger.info(
                    f"检测到重复请求，返回已存在的论文: request_id={request_id}, paper_id={existing_paper.id}"
                )
                return existing_paper

        # 只构建，不保存
        base_paper = self.build_paper_from_pdf(
            actor=actor,
            paper_id=paper_id,
            title=title,
            authors=authors,
            pdf_file_key=pdf_file_key,
            **kwargs,
        )

        user_paper = self._create_user_paper(
            actor=actor,
            paper_id=base_paper.id,  # 使用业务id（new_id 生成）
            content=base_paper.content,
            custom_tags=custom_tags,
            remarks=remarks,
        )

        # ✅ 关键：后面所有 update/find_by_id 都用业务id
        business_paper_id = str(user_paper.id)

        try:
            # ✅ 插入：insert_with_request_id 即使返回 Mongo _id，也不再影响后续逻辑
            self.user_paper_repo.insert_with_request_id(user_paper, request_id)

            # 如果有 PDF，直接使用已上传的文件（不需要移动）
            if pdf_file_key:
                from app.config.settings import get_settings

                settings = get_settings()
                pdf_url = f"https://{settings.QINIU_DOMAIN}/{pdf_file_key}"

                # 更新content中的PDF附件信息
                updated_content = user_paper.content.model_copy()
                # 确保 attachments 存在（防止 None）
                if not updated_content.attachments:
                    updated_content.attachments = PaperAttachments()

                updated_content.attachments.pdf = AttachmentFile(
                    url=pdf_url,
                    key=pdf_file_key,
                    size=0,
                    uploaded_at=now_iso(),
                )

                # ✅ 用业务id更新
                self.user_paper_repo.update(
                    business_paper_id,
                    {"content": updated_content.model_dump(by_alias=True)},
                )

                # 启动PDF解析（带幂等性检查）
                from app.domain.papers.services.pdf_parse_service import PdfParseService

                pdf_parse_service = PdfParseService()
                pdf_parse_service.start_pdf_parsing_with_idempotency(
                    business_paper_id,
                    pdf_file_key,
                    paper_type="user",
                    request_id=request_id,
                )
                logger.info(
                    f"已启动PDF解析（幂等性）: paper_id={business_paper_id}, request_id={request_id}"
                )

            logger.info(
                f"用户论文创建成功（幂等性）: {title} (ID: {business_paper_id}, request_id={request_id})"
            )
            return self.user_paper_repo.find_by_id(business_paper_id)

        except Exception as e:
            logger.error(f"创建用户论文失败（幂等性）: {e}")
            raise DatabaseError(f"创建用户论文失败: {e}")



    def _check_paper_permission(self, actor: Actor, paper: BasePaper) -> bool:
        """
        检查用户论文权限
        用户只能访问自己的论文；管理员可以访问所有论文
        """
        if not actor:
            return False

        # 管理员可以访问所有论文
        role = getattr(actor, "role", None)
        if role in ["system-admin", "library-admin"]:
            return True

        # 检查是否为用户论文
        if hasattr(paper, "user_id"):
            return getattr(paper, "user_id", None) == actor.id

        # 默认拒绝访问
        return False