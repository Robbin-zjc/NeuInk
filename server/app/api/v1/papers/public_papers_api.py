"""
公共论文API：提供公共论文相关的HTTP接口

功能：
- 公共论文CRUD接口
- 公共论文搜索和过滤接口
- 公共论文分页查询接口

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
"""

from flask import Blueprint, request, jsonify
from typing import Dict, Any
from werkzeug.utils import secure_filename
import json
import logging

logger = logging.getLogger(__name__)

from app.api.v1.schemas import (
    BaseResponse, ErrorResponse, PaginationParams, PaginationResponse,
    PaperCreateRequest, PaperUpdateRequest, PaperResponse, SearchParams, DateRangeParams
)
from app.auth.decorators import login_required, roles_required
from app.auth.context import get_current_actor
from app.domain.papers.services.public_papers import PublicPaperService
from app.domain.papers.models import PublicVisibility, ReadingStatus, Priority, ParseStatus
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.infra.storage.file_tools import FileUploadTool

# 创建蓝图
public_bp = Blueprint('public_papers', __name__)


def _convert_content_to_dict(content):
    """将内容对象转换为字典"""
    return content.model_dump()


def _convert_block_to_dict(block):
    """将块对象转换为字典"""
    block_dict = {
        "id": str(block.id),
        "type": block.type
    }
    
    # 根据块类型添加特定字段
    if hasattr(block, 'content') and block.content:
        block_dict["content"] = block.content.model_dump() if hasattr(block.content, 'model_dump') else block.content
    
    if hasattr(block, 'align'):
        block_dict["align"] = block.align
    
    if hasattr(block, 'level'):
        block_dict["level"] = block.level
    
    if hasattr(block, 'number'):
        block_dict["number"] = block.number
    
    if hasattr(block, 'src'):
        block_dict["src"] = block.src
    
    if hasattr(block, 'alt'):
        block_dict["alt"] = block.alt
    
    if hasattr(block, 'caption') and block.caption:
        block_dict["caption"] = block.caption.model_dump() if hasattr(block.caption, 'model_dump') else block.caption
    
    if hasattr(block, 'width'):
        block_dict["width"] = block.width
    
    if hasattr(block, 'height'):
        block_dict["height"] = block.height
    
    if hasattr(block, 'uploaded_filename'):
        block_dict["uploaded_filename"] = block.uploaded_filename
    
    if hasattr(block, 'file_size'):
        block_dict["file_size"] = block.file_size
    
    if hasattr(block, 'latex'):
        block_dict["latex"] = block.latex
    
    if hasattr(block, 'label'):
        block_dict["label"] = block.label
    
    if hasattr(block, 'language'):
        block_dict["language"] = block.language
    
    if hasattr(block, 'code'):
        block_dict["code"] = block.code
    
    if hasattr(block, 'show_line_numbers'):
        block_dict["show_line_numbers"] = block.show_line_numbers
    
    if hasattr(block, 'items'):
        block_dict["items"] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in block.items]
    
    if hasattr(block, 'start'):
        block_dict["start"] = block.start
    
    if hasattr(block, 'author'):
        block_dict["author"] = block.author
    
    return block_dict


@public_bp.route('/from-pdf', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def create_public_paper_from_pdf():
    """
    通过PDF创建公共论文（仅管理员）

    权限: 系统管理员、图书管理员

    请求体: multipart/form-data
        - file: PDF文件
        - title: 论文标题（可选，默认使用文件名）
        - authors: 作者列表（可选，JSON字符串）
        - year: 年份（可选）
        - publication: 期刊/会议名称（可选）
        - tags: 标签（可选，JSON字符串）
        - visibility: 可见性（可选，默认draft）
        - abstract: 摘要（可选，JSON字符串）
        - keywords: 关键词（可选，JSON字符串）
        - doi: DOI（可选）
        - article_type: 文章类型（可选）
        - sci_quartile: SCI分区（可选）
        - cas_quartile: CAS分区（可选）
        - ccf_rank: CCF等级（可选）
        - impact_factor: 影响因子（可选）
        - language: 语言（可选）
        - page_count: 页数（可选）
        - arxiv_id: arXiv ID（可选）
        - issn_isbn: ISSN/ISBN（可选）
        - categories: 类别（可选，JSON字符串）
        - source_url: 来源URL（可选）

    响应:
        {
            "success": true,
            "data": {
                "paper_id": "论文ID",
                "file_key": "文件键",
                "parse_status": { ... }
            }
        }
    """
    try:
        actor = get_current_actor()

        # 获取上传的文件
        if 'file' not in request.files:
            return ErrorResponse(error="validation_error", message="未找到文件").to_dict(), 400

        file = request.files['file']
        if not file or file.filename == '':
            return ErrorResponse(error="validation_error", message="文件不能为空").to_dict(), 400

        # 验证文件类型
        if not file.filename.lower().endswith('.pdf'):
            return ErrorResponse(error="validation_error", message="只支持PDF文件").to_dict(), 400

        # 预生成paper_id
        from app.core.id import new_id
        paper_id = new_id()

        # 直接上传到目标路径
        file_upload_tool = FileUploadTool()
        file_metadata = file_upload_tool.upload_file(
            file_data=file.stream,
            filename=secure_filename(file.filename),
            file_type='pdf',
            paper_id=paper_id,
            description='论文PDF'
        )

        # 获取参数
        title = request.form.get('title') or file.filename
        authors_str = request.form.get('authors')
        try:
            authors = json.loads(authors_str) if authors_str else [{"name": "Unknown"}]
        except (json.JSONDecodeError, TypeError):
            authors = [{"name": "Unknown"}]

        # 创建论文
        paper_service = PublicPaperService()
        paper = paper_service.create_paper_from_pdf(
            actor=actor,
            paper_id=paper_id,
            title=title,
            authors=authors,
            year=request.form.get('year'),
            publication=request.form.get('publication'),
            tags=json.loads(request.form.get('tags')) if request.form.get('tags') else None,
            visibility=request.form.get('visibility', PublicVisibility.DRAFT),
            abstract=json.loads(request.form.get('abstract')) if request.form.get('abstract') else None,
            keywords=json.loads(request.form.get('keywords')) if request.form.get('keywords') else None,
            doi=request.form.get('doi'),
            article_type=request.form.get('article_type'),
            sci_quartile=request.form.get('sci_quartile'),
            cas_quartile=request.form.get('cas_quartile'),
            ccf_rank=request.form.get('ccf_rank'),
            impact_factor=request.form.get('impact_factor'),
            language=request.form.get('language'),
            page_count=request.form.get('page_count'),
            arxiv_id=request.form.get('arxiv_id'),
            issn_isbn=request.form.get('issn_isbn'),
            categories=json.loads(request.form.get('categories')) if request.form.get('categories') else None,
            source_url=request.form.get('source_url'),
            pdf_file_key=file_metadata.key
        )

        logger.info(f"PDF上传成功并创建公共论文: paper_id={paper.id}")

        return BaseResponse(data={
            "paper_id": paper.id,
            "file_key": file_metadata.key,
            "file_url": file_metadata.url,
            "parse_status": paper.parse_status.model_dump(by_alias=True)
        }).to_dict()

    except ValidationError as e:
        return ErrorResponse(error="validation_error", message=str(e)).to_dict(), 400
    except AuthorizationError as e:
        return ErrorResponse(error="forbidden", message=str(e)).to_dict(), 403
    except Exception as e:
        logger.error(f"上传PDF失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="上传PDF失败").to_dict(), 500


@public_bp.route('', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def create_public_paper():
    """
    创建公共论文（仅管理员）
    
    权限: 系统管理员、图书管理员
    
    请求体:
        {
            "title": "论文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构（可选）",
                    "email": "邮箱（可选）"
                }
            ], // 可选，可以为空数组或不传此字段
            "year": 2023,
            "publication": "期刊/会议名称（可选）",
            "tags": ["标签1", "标签2"],
            "visibility": "draft",
            "abstract": {"en": "英文摘要", "zh": "中文摘要"},
            "keywords": ["关键词1", "关键词2"],
            "doi": "DOI（可选）",
            "article_type": "journal/conference/preprint（可选）",
            "sci_quartile": "Q1/Q2/Q3/Q4（可选）",
            "cas_quartile": "1区/2区/3区/4区（可选）",
            "ccf_rank": "A/B/C（可选）",
            "impact_factor": 5.2,
            "language": "en/zh",
            "page_count": 10,
            "arxiv_id": "arXiv ID（可选）",
            "issn_isbn": "ISSN/ISBN（可选）",
            "categories": ["类别1", "类别2"],
            "source_url": "来源URL（可选）",
            "file_key": "PDF文件键（可选）"
        }
    
    响应:
        {
            "success": true,
            "data": {
                "id": "论文ID",
                "created_by_admin_id": "创建者ID",
                "visibility": "可见性",
                "metadata": {
                    "title": "标题",
                    "title_zh": "中文标题",
                    "authors": [
                        {
                            "name": "作者名",
                            "affiliation": "机构",
                            "email": "邮箱"
                        }
                    ],
                    "publication": "期刊/会议",
                    "year": 2023,
                    "tags": ["标签1", "标签2"],
                    ...
                },
                "abstract": {"en": "英文摘要", "zh": "中文摘要"},
                "keywords": ["关键词1", "关键词2"],
                "created_at": "创建时间",
                "updated_at": "更新时间"
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 提取必需字段
        title = data.get('title')
        authors = data.get('authors', [])
        
        if not title:
            return ErrorResponse(
                error="validation_error",
                message="标题不能为空"
            ).to_dict(), 400
        
        # 作者列表可以为空，所以移除此验证
        
        # 创建公共论文服务
        paper_service = PublicPaperService()
        
        # 处理PDF文件键
        pdf_file_key = data.get('file_key')
        
        # 创建公共论文
        paper = paper_service.create_paper_from_pdf(
            actor=actor,
            title=title,
            authors=authors,
            year=data.get('year'),
            publication=data.get('publication'),
            tags=data.get('tags'),
            visibility=data.get('visibility', PublicVisibility.DRAFT),
            abstract=data.get('abstract'),
            keywords=data.get('keywords'),
            doi=data.get('doi'),
            article_type=data.get('article_type'),
            sci_quartile=data.get('sci_quartile'),
            cas_quartile=data.get('cas_quartile'),
            ccf_rank=data.get('ccf_rank'),
            impact_factor=data.get('impact_factor'),
            language=data.get('language'),
            page_count=data.get('page_count'),
            arxiv_id=data.get('arxiv_id'),
            issn_isbn=data.get('issn_isbn'),
            categories=data.get('categories'),
            source_url=data.get('source_url'),
            pdf_file_key=pdf_file_key
        )
        
        # PDF文件键已经在服务层处理
        
        # 转换为响应格式
        paper_data = paper_service._public_paper_to_dict(paper)
        
        return BaseResponse(
            data=paper_data
        ).to_dict()
        
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except Exception as e:
        logger.error(f"创建公共论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建公共论文失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>', methods=['GET'])
def get_public_paper(paper_id: str):
    """
    获取公共论文完整内容（包括章节、内容块、参考文献和附件）
    
    权限: 根据用户角色和论文可见性自动控制
    - 普通用户/未登录用户：只能访问已发布的论文
    - 管理员：可以访问所有论文（草稿、已发布、隐藏）
    
    响应:
        {
            "success": true,
            "data": {
                "id": "论文ID",
                "created_by_admin_id": "创建者ID",
                "visibility": "published",
                "metadata": {
                    "title": "标题",
                    "title_zh": "中文标题",
                    "authors": [
                        {
                            "name": "作者名",
                            "affiliation": "机构",
                            "email": "邮箱"
                        }
                    ],
                    "publication": "期刊/会议",
                    "year": 2023,
                    "tags": ["标签1", "标签2"],
                    ...
                },
                "abstract": {"en": "英文摘要", "zh": "中文摘要"},
                "keywords": ["关键词1", "关键词2"],
                "sections": [
                    {
                        "id": "章节ID",
                        "number": "1.1",
                        "title": "章节标题",
                        "title_zh": "中文章节标题",
                        "blocks": [
                            // 内容块数组
                        ]
                    }
                ],
                "appendix_sections": [
                    // 附录章节数组
                ],
                "references": {
                    "raw": [
                        {"content": "原始参考文献条目1"}
                    ],
                    "structured": [
                        {
                            "id": "ref_id_1",
                            "raw": "原始参考文献",
                            "authors": ["作者1", "作者2"],
                            "title": "论文标题",
                            "year": 2023,
                            "doi": "DOI号",
                            "url": "链接地址"
                        }
                    ]
                },
                "attachments": {
                    "pdf": {
                        "url": "PDF文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "markdown": {
                        "url": "Markdown文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "content_list": {
                        "url": "内容列表JSON URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "model": {
                        "url": "模型文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "layout": {
                        "url": "布局文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    }
                },
                "parse_status": {
                    "status": "解析状态",
                    "progress": 50,
                    "message": "解析消息",
                    ...
                },
                "created_at": "创建时间",
                "updated_at": "更新时间"
            }
        }
    """
    try:
        # 导入内容服务
        from app.domain.papers.services.content import PaperContentService
        from app.domain.papers.repositories import PublicPaperRepository
        
        # 创建服务和仓库
        public_paper_repo = PublicPaperRepository()
        content_service = PaperContentService(public_paper_repo)
        
        # 获取当前操作者（可能为匿名用户）
        actor = get_current_actor()
        
        # 先获取论文对象以检查权限
        paper = public_paper_repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404
        
        # 权限检查：根据用户角色和论文可见性决定是否允许访问
        if paper.visibility != PublicVisibility.PUBLISHED:
            # 未发布的论文需要管理员权限
            if not actor or actor.role not in [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN]:
                return ErrorResponse(
                    error="authorization_error",
                    message="您没有权限访问此论文"
                ).to_dict(), 403
        
        # 获取论文完整内容
        content = content_service.get_paper_content(actor, paper_id)

        # 转换为响应格式
        content_dict = _convert_content_to_dict(content)

        # 添加 parse_status
        content_dict["parse_status"] = paper.parse_status.model_dump() if hasattr(paper.parse_status, 'model_dump') else paper.parse_status

        return BaseResponse(
            data=content_dict
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"获取公共论文内容失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取公共论文内容失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/admin/<paper_id>', methods=['GET'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def get_public_paper_admin(paper_id: str):
    """
    获取公共论文管理员详情（包含所有管理属性）
    
    权限: 系统管理员、图书管理员
    
    响应:
        {
            "success": true,
            "data": {
                "id": "论文ID",
                "created_by_admin_id": "创建者ID",
                "visibility": "可见性（draft/published/hidden）",
                "metadata": {
                    "title": "标题",
                    "title_zh": "中文标题",
                    "authors": [
                        {
                            "name": "作者名",
                            "affiliation": "机构",
                            "email": "邮箱"
                        }
                    ],
                    "publication": "期刊/会议",
                    "year": 2023,
                    "tags": ["标签1", "标签2"],
                    ...
                },
                "abstract": {"en": "英文摘要", "zh": "中文摘要"},
                "keywords": ["关键词1", "关键词2"],
                "sections": [
                    {
                        "id": "章节ID",
                        "number": "1.1",
                        "title": "章节标题",
                        "title_zh": "中文章节标题",
                        "blocks": [
                            // 内容块数组
                        ]
                    }
                ],
                "appendix_sections": [
                    // 附录章节数组
                ],
                "references": {
                    "raw": [
                        {"content": "原始参考文献条目1"}
                    ],
                    "structured": [
                        {
                            "id": "ref_id_1",
                            "raw": "原始参考文献",
                            "authors": ["作者1", "作者2"],
                            "title": "论文标题",
                            "year": 2023,
                            "doi": "DOI号",
                            "url": "链接地址"
                        }
                    ]
                },
                "attachments": {
                    "pdf": {
                        "url": "PDF文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "markdown": {
                        "url": "Markdown文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "content_list": {
                        "url": "内容列表JSON URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "model": {
                        "url": "模型文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "layout": {
                        "url": "布局文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    }
                },
                "parse_status": {
                    "status": "解析状态",
                    "progress": 50,
                    "message": "解析消息",
                    ...
                },
                "created_at": "创建时间",
                "updated_at": "更新时间"
            }
        }
    """
    try:
        # 导入内容服务
        from app.domain.papers.services.content import PaperContentService
        from app.domain.papers.repositories import PublicPaperRepository
        
        # 创建服务和仓库
        public_paper_repo = PublicPaperRepository()
        content_service = PaperContentService(public_paper_repo)
        
        # 获取当前操作者（管理员）
        actor = get_current_actor()
        
        # 获取论文完整内容
        content = content_service.get_paper_content(actor, paper_id)
        
        # 获取完整的论文对象以包含 parse_status
        paper = public_paper_repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404
        
        # 转换为响应格式
        content_dict = _convert_content_to_dict(content)

        # 添加论文级别的元数据字段
        content_dict["id"] = str(paper.id)
        content_dict["created_by_admin_id"] = str(paper.created_by_admin_id)
        content_dict["visibility"] = paper.visibility
        content_dict["created_at"] = paper.created_at
        content_dict["updated_at"] = paper.updated_at

        # 添加 parse_status
        content_dict["parse_status"] = paper.parse_status.model_dump() if hasattr(paper.parse_status, 'model_dump') else paper.parse_status

        return BaseResponse(
            data=content_dict
        ).to_dict()
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"获取公共论文管理员详情失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取公共论文管理员详情失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('', methods=['GET'])
def list_published_papers():
    """
    获取公共论文列表 - 根据用户权限自动返回不同内容
    
    权限控制:
    - 普通用户/未登录用户：只能看到已发布的论文
    - 管理员：可以通过 /admin 端点看到所有论文
    
    查询参数:
        query: 搜索关键词 - 搜索标题、摘要、作者（可选）
        start_year: 开始年份（可选）
        end_year: 结束年份（可选）
        tags: 标签列表，逗号分隔（可选）
        article_type: 论文类型 - journal, conference, preprint, book, thesis（可选）
        sci_quartile: SCI分区 - Q1, Q2, Q3, Q4（可选）
        cas_quartile: 中科院分区 - 1区, 2区, 3区, 4区（可选）
        ccf_rank: CCF等级 - A, B, C（可选）
        min_impact_factor: 最小影响因子（可选）
        max_impact_factor: 最大影响因子（可选）
        categories: 领域分类，逗号分隔（可选）
        page: 页码（默认1）
        per_page: 每页数量（默认20，最大100）
        sort_by: 排序字段（默认createdAt）
        sort_order: 排序方向（默认desc）
    
    响应:
        {
            "success": true,
            "data": {
                "items": [论文对象列表],
                "total": 总数量,
                "page": 当前页码,
                "per_page": 每页数量,
                "pages": 总页数,
                "has_prev": 是否有上一页,
                "has_next": 是否有下一页
            }
        }
    """
    try:
        # 解析查询参数
        query = request.args.get('query')
        start_year = None
        end_year = None
        tags = None
        article_type = request.args.get('article_type')
        sci_quartile = request.args.get('sci_quartile')
        cas_quartile = request.args.get('cas_quartile')
        ccf_rank = request.args.get('ccf_rank')
        min_impact_factor = None
        max_impact_factor = None
        categories = None

        if request.args.get('start_year'):
            start_year = int(request.args.get('start_year'))

        if request.args.get('end_year'):
            end_year = int(request.args.get('end_year'))

        if request.args.get('tags'):
            tags_str = request.args.get('tags')
            tags = [tag.strip() for tag in tags_str.split(',') if tag.strip()]

        if request.args.get('min_impact_factor'):
            min_impact_factor = float(request.args.get('min_impact_factor'))

        if request.args.get('max_impact_factor'):
            max_impact_factor = float(request.args.get('max_impact_factor'))

        if request.args.get('categories'):
            categories_str = request.args.get('categories')
            categories = [cat.strip() for cat in categories_str.split(',') if cat.strip()]

        page = int(request.args.get('page', 1))
        per_page = min(int(request.args.get('per_page', 20)), 100)
        sort_by = request.args.get('sort_by', 'created_at')
        # 字段名映射：将前端的驼峰命名转换为数据库字段名
        sort_by_field_mapping = {
            'createdAt': 'created_at',
            'updatedAt': 'updated_at'
        }
        sort_by = sort_by_field_mapping.get(sort_by, sort_by)
        sort_order = request.args.get('sort_order', 'desc')

        # 创建公共论文服务
        paper_service = PublicPaperService()

        # 获取当前操作者
        actor = get_current_actor()

        # 普通用户只能获取已发布的论文
        result = paper_service.get_published_papers(
            actor=actor,
            page=page,
            per_page=per_page,
            sort_by=sort_by,
            sort_order=sort_order,
            query=query,
            start_year=start_year,
            end_year=end_year,
            tags=tags,
            article_type=article_type,
            sci_quartile=sci_quartile,
            cas_quartile=cas_quartile,
            ccf_rank=ccf_rank,
            min_impact_factor=min_impact_factor,
            max_impact_factor=max_impact_factor,
            categories=categories
        )
        
        return BaseResponse(
            data=result
        ).to_dict()
        
    except ValueError as e:
        return ErrorResponse(
            error="validation_error",
            message="参数格式无效"
        ).to_dict(), 400
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"获取公共论文列表失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取公共论文列表失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/admin', methods=['GET'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def list_all_papers_for_admin():
    """
    获取所有公共论文列表（管理员专用）- 包括草稿、未展示的论文
    
    权限: 系统管理员、图书管理员
    
    查询参数:
        query: 搜索关键词 - 搜索标题、摘要、作者（可选）
        start_year: 开始年份（可选）
        end_year: 结束年份（可选）
        tags: 标签列表，逗号分隔（可选）
        article_type: 论文类型 - journal, conference, preprint, book, thesis（可选）
        sci_quartile: SCI分区 - Q1, Q2, Q3, Q4（可选）
        cas_quartile: 中科院分区 - 1区, 2区, 3区, 4区（可选）
        ccf_rank: CCF等级 - A, B, C（可选）
        min_impact_factor: 最小影响因子（可选）
        max_impact_factor: 最大影响因子（可选）
        categories: 领域分类，逗号分隔（可选）
        visibility: 可见性过滤（可选）：draft, published, hidden
        page: 页码（默认1）
        per_page: 每页数量（默认20，最大100）
        sort_by: 排序字段（默认createdAt）
        sort_order: 排序方向（默认desc）
    
    响应:
        {
            "success": true,
            "data": {
                "items": [论文对象列表],
                "total": 总数量,
                "page": 当前页码,
                "per_page": 每页数量,
                "pages": 总页数,
                "has_prev": 是否有上一页,
                "has_next": 是否有下一页
            }
        }
    """
    try:
        # 解析查询参数
        query = request.args.get('query')
        start_year = None
        end_year = None
        tags = None
        visibility = None
        article_type = request.args.get('article_type')
        sci_quartile = request.args.get('sci_quartile')
        cas_quartile = request.args.get('cas_quartile')
        ccf_rank = request.args.get('ccf_rank')
        min_impact_factor = None
        max_impact_factor = None
        categories = None

        if request.args.get('start_year'):
            start_year = int(request.args.get('start_year'))

        if request.args.get('end_year'):
            end_year = int(request.args.get('end_year'))

        if request.args.get('tags'):
            tags_str = request.args.get('tags')
            tags = [tag.strip() for tag in tags_str.split(',') if tag.strip()]

        if request.args.get('visibility'):
            visibility = request.args.get('visibility')

        if request.args.get('min_impact_factor'):
            min_impact_factor = float(request.args.get('min_impact_factor'))

        if request.args.get('max_impact_factor'):
            max_impact_factor = float(request.args.get('max_impact_factor'))

        if request.args.get('categories'):
            categories_str = request.args.get('categories')
            categories = [cat.strip() for cat in categories_str.split(',') if cat.strip()]

        page = int(request.args.get('page', 1))
        per_page = min(int(request.args.get('per_page', 20)), 100)
        sort_by = request.args.get('sort_by', 'created_at')
        # 字段名映射：将前端的驼峰命名转换为数据库字段名
        sort_by_field_mapping = {
            'createdAt': 'created_at',
            'updatedAt': 'updated_at'
        }
        sort_by = sort_by_field_mapping.get(sort_by, sort_by)
        sort_order = request.args.get('sort_order', 'desc')

        # 创建公共论文服务
        paper_service = PublicPaperService()

        # 获取当前操作者（管理员）
        actor = get_current_actor()

        # 获取所有论文列表（管理员专用）
        result = paper_service.get_all_papers_for_admin(
            actor=actor,
            page=page,
            per_page=per_page,
            sort_by=sort_by,
            sort_order=sort_order,
            query=query,
            start_year=start_year,
            end_year=end_year,
            tags=tags,
            visibility=visibility,
            article_type=article_type,
            sci_quartile=sci_quartile,
            cas_quartile=cas_quartile,
            ccf_rank=ccf_rank,
            min_impact_factor=min_impact_factor,
            max_impact_factor=max_impact_factor,
            categories=categories
        )
        
        return BaseResponse(
            data=result
        ).to_dict()
        
    except ValueError as e:
        return ErrorResponse(
            error="validation_error",
            message="参数格式无效"
        ).to_dict(), 400
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"获取所有公共论文列表失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取所有公共论文列表失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>', methods=['DELETE'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def delete_public_paper(paper_id: str):
    """
    删除公共论文（仅管理员）
    
    权限: 系统管理员、图书管理员
    
    响应:
        {
            "success": true,
            "message": "公共论文删除成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建公共论文服务
        paper_service = PublicPaperService()
        
        # 删除公共论文
        result = paper_service.delete_public_paper(actor, paper_id)
        
        if result:
            return BaseResponse(
                message="公共论文删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="公共论文删除失败"
            ).to_dict(), 500
        
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"删除公共论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="删除公共论文失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>/metadata', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def update_public_paper_metadata(paper_id: str):
    """
    更新公共论文元数据（不含摘要和关键词）
    
    权限: 系统管理员、图书管理员
    
    请求体:
        {
            "title": "论文标题",
            "title_zh": "中文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构",
                    "email": "邮箱"
                }
            ],
            "year": 2023,
            "publication": "期刊/会议名称",
            "doi": "DOI号",
            "article_type": "journal/conference/preprint",
            "sci_quartile": "Q1/Q2/Q3/Q4",
            "cas_quartile": "1区/2区/3区/4区",
            "ccf_rank": "A/B/C",
            "impact_factor": 5.2,
            "language": "en/zh",
            "page_count": 10,
            "arxiv_id": "arXiv ID",
            "issn_isbn": "ISSN/ISBN",
            "categories": ["类别1", "类别2"],
            "source_url": "来源URL",
            "tags": ["标签1", "标签2"]
        }
    
    响应:
        {
            "success": true,
            "message": "元数据更新成功",
            "data": {
                "metadata": {
                    // 更新后的完整元数据
                }
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 导入元数据服务
        from app.domain.papers.services.metadata import PaperMetadataService
        from app.domain.papers.repositories import PublicPaperRepository
        
        # 创建服务和仓库
        public_paper_repo = PublicPaperRepository()
        metadata_service = PaperMetadataService(public_paper_repo)
        
        # 更新元数据
        metadata = metadata_service.update_metadata_excluding_abstract_keywords(
            actor=actor,
            paper_id=paper_id,
            metadata_updates=data
        )
        
        # 转换为响应格式
        metadata_dict = metadata.model_dump()
        
        return BaseResponse(
            message="元数据更新成功",
            data={"metadata": metadata_dict}
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"更新公共论文元数据失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新公共论文元数据失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>/abstract-keywords', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def update_public_paper_abstract_keywords(paper_id: str):
    """
    更新公共论文摘要和关键词
    
    权限: 系统管理员、图书管理员
    
    请求体:
        {
            "abstract": {
                "en": "英文摘要",
                "zh": "中文摘要"
            },
            "keywords": ["关键词1", "关键词2", "关键词3"]
        }
    
    响应:
        {
            "success": true,
            "message": "摘要和关键词更新成功",
            "data": {
                "abstract": {
                    "en": "英文摘要",
                    "zh": "中文摘要"
                },
                "keywords": ["关键词1", "关键词2", "关键词3"]
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json()
        if not data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体不能为空"
            ).to_dict(), 400
        
        # 导入元数据服务
        from app.domain.papers.services.metadata import PaperMetadataService
        from app.domain.papers.repositories import PublicPaperRepository
        
        # 创建服务和仓库
        public_paper_repo = PublicPaperRepository()
        metadata_service = PaperMetadataService(public_paper_repo)
        
        # 更新摘要和关键词
        result = metadata_service.update_abstract_and_keywords(
            actor=actor,
            paper_id=paper_id,
            abstract=data.get("abstract"),
            keywords=data.get("keywords")
        )
        
        return BaseResponse(
            message="摘要和关键词更新成功",
            data=result
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except Exception as e:
        logger.error(f"更新公共论文摘要和关键词失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新公共论文摘要和关键词失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>/visibility', methods=['PUT'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def update_public_paper_visibility(paper_id: str):
    """
    更新公共论文可见性

    权限: 系统管理员、图书管理员

    请求体:
        {
            "visibility": "draft" | "published" | "hidden"
        }

    响应:
        {
            "success": true,
            "message": "可见性更新成功",
            "data": {
                "visibility": "published"
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()

        # 解析请求体
        data = request.get_json()
        if not data or 'visibility' not in data:
            return ErrorResponse(
                error="invalid_request",
                message="请求体必须包含 visibility 字段"
            ).to_dict(), 400

        visibility = data['visibility']

        # 验证可见性值
        if visibility not in [PublicVisibility.DRAFT, PublicVisibility.PUBLISHED, PublicVisibility.HIDDEN]:
            return ErrorResponse(
                error="validation_error",
                message=f"无效的可见性值: {visibility}，必须是 draft、published 或 hidden"
            ).to_dict(), 400

        # 导入服务
        from app.domain.papers.repositories import PublicPaperRepository

        # 创建仓库
        public_paper_repo = PublicPaperRepository()

        # 检查论文是否存在
        paper = public_paper_repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404

        # 更新可见性
        public_paper_repo.update(paper_id, {"visibility": visibility})

        return BaseResponse(
            message="可见性更新成功",
            data={"visibility": visibility}
        ).to_dict()

    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except AuthorizationError as e:
        return ErrorResponse(
            error="authorization_error",
            message=str(e)
        ).to_dict(), 403
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
    except Exception as e:
        logger.error(f"更新公共论文可见性失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新公共论文可见性失败，请稍后重试"
        ).to_dict(), 500


@public_bp.route('/<paper_id>/parse-status', methods=['GET'])
@login_required
def get_public_paper_parse_status(paper_id: str):
    """
    获取公共论文的解析进度

    权限: 登录用户

    响应:
        {
            "success": true,
            "data": {
                "status": "pending/running/parse-review/completed/failed",
                "pdf": { ... },
                "progress": 0.5
            }
        }
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        paper_service = PublicPaperService()
        paper = paper_service.get_paper(actor, paper_id)

        return BaseResponse(data=paper.parse_status.model_dump(by_alias=True)).to_dict()

    except NotFoundError as e:
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except Exception as e:
        logger.error(f"获取解析状态失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="获取解析状态失败").to_dict(), 500


@public_bp.route('/<paper_id>/check-parse-progress', methods=['GET'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def check_public_paper_parse_progress(paper_id: str):
    """
    检查公共论文解析进度

    权限: 系统管理员、图书管理员

    响应:
        {
            "success": true,
            "data": {
                "status": "pending/running/parse-review/awaiting-user/completed/failed",
                "progress": 50,
                "message": "解析消息",
                "pdf": {
                    "stage": "mineru-done",
                    "mineru_state": "done",
                    "mineru_progress": {
                        "extracted_pages": 10,
                        "total_pages": 20
                    }
                }
            }
        }
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 检查并处理解析进度
        from app.domain.papers.services.pdf_parse_service import PdfParseService
        pdf_parse_service = PdfParseService()
        
        parse_status = pdf_parse_service.check_and_process_parse_progress(paper_id, "public")

        return BaseResponse(data=parse_status.model_dump(by_alias=True)).to_dict()

    except NotFoundError as e:
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except ValidationError as e:
        return ErrorResponse(error="validation_error", message=str(e)).to_dict(), 400
    except Exception as e:
        logger.error(f"检查解析进度失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="检查解析进度失败").to_dict(), 500


@public_bp.route('/<paper_id>/update-layout', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def update_public_paper_layout(paper_id: str):
    """
    更新公共论文布局（更新content_list.json）

    权限: 系统管理员、图书管理员

    请求体: multipart/form-data
        - content_list: 更新后的content_list.json（JSON字符串）
        - images: 图片文件列表（可选，multipart）

    响应:
        {
            "success": true,
            "data": {
                "paper_id": "论文ID",
                "message": "布局已更新"
            }
        }
    """
    try:
        from app.domain.papers.repositories import PublicPaperRepository
        from app.infra.storage.file_tools import FileUploadTool
        from app.core.id import new_id
        import os

        # 获取论文
        repo = PublicPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 获取content_list数据
        content_list_str = request.form.get('content_list')
        if not content_list_str:
            return ErrorResponse(error="validation_error", message="缺少content_list字段").to_dict(), 400

        try:
            content_list = json.loads(content_list_str)
        except json.JSONDecodeError:
            return ErrorResponse(error="validation_error", message="content_list格式无效").to_dict(), 400

        # 初始化存储
        from app.config.settings import get_settings
        from app.infra.storage.storage_factory import StorageFactory

        settings = get_settings()
        storage = StorageFactory.create(settings.STORAGE_TYPE)

        # 处理上传的图片文件
        files = request.files.getlist('images')

        logger.info(f"📦 接收到 {len(files)} 个图片文件")
        logger.info(f"📝 content_list 包含 {len(content_list)} 个块")

        # 构建图片路径映射（前端发送的路径 -> 实际存储路径）
        path_mapping = {}
        has_changes = False  # 标记是否有实际修改

        if files:
            has_changes = True  # 有新图片上传
            for file in files:
                if not file or file.filename == '':
                    logger.warning(f"⚠️ 跳过空文件: {file.filename}")
                    continue

                logger.info(f"📤 上传文件: {file.filename}")

                # 获取文件扩展名
                file_ext = os.path.splitext(file.filename)[1] if file.filename else '.jpg'
                if not file_ext:
                    file_ext = '.jpg'

                # 生成新的文件名（使用 new_id 确保唯一性）
                new_filename = f"image_{new_id()}{file_ext}"

                # ✅ 直接上传到 images 文件夹（与 PDF 解析的图片路径一致）
                image_key = f"neuink/{paper_id}/images/{new_filename}"

                # 读取文件内容
                file_content = file.stream.read()

                # 上传到存储
                from io import BytesIO
                stored_object = storage.upload_file(
                    BytesIO(file_content),
                    image_key,
                    'image/jpeg'
                )

                logger.info(f"✅ 文件上传成功: {new_filename} -> {image_key}")

                # 记录路径映射
                # 从文件名中提取前端发送的路径信息
                original_path = file.filename.split('|')[0] if '|' in file.filename else file.filename

                # ⚠️ 关键：content_list.json 中的 img_path 是相对路径 images/xxx.jpg
                # 而不是完整路径 neuink/{paper_id}/images/xxx.jpg
                relative_path = f"images/{new_filename}"
                path_mapping[original_path] = relative_path

                logger.info(f"🔗 路径映射: {original_path} -> {relative_path}")

        # 更新content_list中的img_path
        if path_mapping:
            updated_count = 0
            for block in content_list:
                if block.get('type') == 'image':
                    old_path = block.get('img_path')
                    if old_path in path_mapping:
                        new_path = path_mapping[old_path]
                        logger.info(f"🔄 更新块的img_path: {old_path} -> {new_path}")
                        block['img_path'] = new_path
                        updated_count += 1
                    else:
                        logger.info(f"ℹ️ 块的img_path不在映射中: {old_path}")

            logger.info(f"📊 共更新了 {updated_count} 个图片块的路径")

        # ✅ 按 page_idx 排序 content_list，使结构更清晰
        content_list.sort(key=lambda x: (x.get('page_idx', 0), x.get('bbox', [0])[0] if x.get('bbox') else 0))
        logger.info(f"📊 已按 page_idx 和 bbox 位置排序 content_list")
        logger.info(f"📊 更新后的 content_list 示例: {json.dumps(content_list[:2], ensure_ascii=False, indent=2)}")

        # ✅ 如果没有任何修改，直接更新状态不需要重新上传 JSON
        if not has_changes and not path_mapping:
            logger.info(f"ℹ️ 用户没有进行任何修改，跳过 content_list 上传")

            # 直接更新 parse_status
            from app.domain.papers.repositories import PublicPaperRepository
            from app.core.utils import now_iso

            repo = PublicPaperRepository()
            updated_parse_status = paper.parse_status.model_copy()
            # 只有在parse-review状态下才更新为awaiting-user
            if updated_parse_status.status == 'parse-review':
                updated_parse_status.status = 'select-section'
                updated_parse_status.progress = 60
                updated_parse_status.message = 'Waiting for user to select sections and references'

            repo.update(paper_id, {
                "parse_status": updated_parse_status.model_dump(by_alias=True)
            })

            logger.info(f"✅ 已更新解析状态为: awaiting-user (50%)")
            logger.info(f"更新公共论文布局成功: paper_id={paper_id}")

            return BaseResponse(data={
                "paper_id": paper_id,
                "message": "无修改，已更新解析状态"
            }).to_dict()

        # 有修改时，才需要上传新的 content_list.json

        # 保存更新后的content_list
        # ✅ 生成带时间戳的新文件名，避免 CDN 缓存问题
        import time
        timestamp = str(int(time.time() * 1000))  # 毫秒级时间戳

        # 从已有的 key 中提取原文件名
        old_content_list_key = None
        if paper.content.attachments.content_list:
            old_key = paper.content.attachments.content_list.key
            old_url = paper.content.attachments.content_list.url

            # 确保 key 是完整路径
            if old_key and not old_key.startswith('neuink/'):
                if 'neuink/' in old_url:
                    old_content_list_key = old_url.split('neuink/', 1)[1]
                else:
                    old_content_list_key = f"neuink/{paper_id}/{old_key}"
            else:
                old_content_list_key = old_key

            logger.info(f"📍 原有的 content_list key: {old_content_list_key}")

        # 生成新的文件名（带时间戳）
        # 从原文件名中提取，如果有原文件
        if old_content_list_key:
            # 从原路径中提取文件名
            original_filename = old_content_list_key.split('/')[-1]
            # 移除可能存在的时间戳后缀（如果之前已经有）
            base_filename = original_filename.split('_')[0] if '_' in original_filename else 'content_list'
            if not base_filename.endswith('_content_list') and not base_filename.endswith('_list'):
                # 从文件名提取基础部分
                base_filename = original_filename.rsplit('_content_list.json', 1)[0] if '_content_list.json' in original_filename else original_filename.rsplit('.json', 1)[0]
            new_filename = f"{base_filename}_{timestamp}_content_list.json"
            folder = '/'.join(old_content_list_key.split('/')[:-1])
            new_content_list_key = f"{folder}/{new_filename}"
        else:
            # 如果没有原文件，使用默认路径
            new_filename = f"{timestamp}_content_list.json"
            new_content_list_key = f"neuink/{paper_id}/{new_filename}"

        logger.info(f"💾 生成新的 content_list key: {new_content_list_key}")

        # 将content_list保存到存储（新文件）
        content_list_json = json.dumps(content_list, ensure_ascii=False, indent=2)

        from io import BytesIO
        storage.upload_file_from_bytes(
            file_data=content_list_json.encode('utf-8'),
            key=new_content_list_key,
            content_type="application/json"
        )

        logger.info(f"✅ content_list.json 保存成功: {new_content_list_key}")

        # ✅ 更新 paper.content.attachments.content_list 的 key 和 url
        from app.config.settings import get_settings
        settings = get_settings()
        new_content_list_url = f"https://{settings.QINIU_DOMAIN}/{new_content_list_key}"

        logger.info(f"📍 新的 content_list url: {new_content_list_url}")

        # 获取论文仓库并更新附件信息
        from app.domain.papers.repositories import PublicPaperRepository
        from app.domain.papers.models import AttachmentFile
        from app.core.utils import now_iso

        repo = PublicPaperRepository()
        updated_content = paper.content.model_copy()
        updated_content.attachments.content_list = AttachmentFile(
            url=new_content_list_url,
            key=new_content_list_key,
            size=len(content_list_json.encode('utf-8')),
            uploaded_at=now_iso()
        )

        # ✅ 更新 parse_status 为 awaiting-user（等待用户选择 section）
        updated_parse_status = paper.parse_status.model_copy()
        # 只有在parse-review状态下才更新为awaiting-user
        if updated_parse_status.status == 'parse-review':
            updated_parse_status.status = 'select-section'
            updated_parse_status.progress = 60  # 解析 60%，等待用户选择
            updated_parse_status.message = 'Waiting for user to select sections and references'

        repo.update(paper_id, {
            "content": updated_content.model_dump(by_alias=True),
            "parse_status": updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 已更新论文附件信息")
        logger.info(f"✅ 已更新解析状态为: awaiting-user (50%)")
        logger.info(f"📊 content_list 包含 {len(content_list)} 个块")
        logger.info(f"✅ 布局更新完成，已生成新文件避免缓存问题")
        logger.info(f"更新公共论文布局成功: paper_id={paper_id}")

        return BaseResponse(data={
            "paper_id": paper_id,
            "message": "布局已更新"
        }).to_dict()

    except ValidationError as e:
        return ErrorResponse(error="validation_error", message=str(e)).to_dict(), 400
    except AuthorizationError as e:
        return ErrorResponse(error="forbidden", message=str(e)).to_dict(), 403
    except Exception as e:
        logger.error(f"更新布局失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="更新布局失败").to_dict(), 500


@public_bp.route('/<paper_id>/parse-complete', methods=['POST'])
@login_required
def complete_public_paper_parse(paper_id: str):
    """
    完成公共论文解析：根据用户标记的 section 和参考文献转换为最终结构

    权限: 登录用户（系统管理员/图书管理员）
    """
    try:
        from app.domain.papers.repositories import PublicPaperRepository
        from app.config.settings import get_settings
        from app.api.v1.papers.parse_complete_service import parse_content_list_to_paper

        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 获取请求数据
        data = request.get_json() or {}
        content_list = data.get('content_list', [])
        section_indices = data.get('section_indices', [])
        reference_indices = data.get('reference_indices', [])
        reference_index = data.get('reference_index')  # 兼容旧格式

        logger.info(f"📝 接收到完成解析请求: paper_id={paper_id}")
        logger.info(f"📝 Section 数量: {len(section_indices)}")
        logger.info(f"📝 参考文献索引: {reference_indices or reference_index}")

        # 验证数据
        if not content_list:
            return ErrorResponse(error="validation_error", message="缺少 content_list").to_dict(), 400

        if not section_indices:
            return ErrorResponse(error="validation_error", message="缺少 section_indices").to_dict(), 400

        if not reference_indices and reference_index is None:
            return ErrorResponse(error="validation_error", message="缺少 reference_indices 或 reference_index").to_dict(), 400

        # 获取论文
        repo = PublicPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 解析内容
        settings = get_settings()
        # 优先使用新的 reference_indices，如果没有则使用旧的 reference_index
        refs = reference_indices if reference_indices else [reference_index]
        parsed_data = parse_content_list_to_paper(
            content_list,
            section_indices,
            refs,
            paper_id,
            settings.QINIU_DOMAIN
        )

        # 更新论文内容
        from app.domain.papers.models import Section, Reference
        updated_content = paper.content.model_copy()
        updated_content.sections = [Section(**s) for s in parsed_data['sections']]
        updated_content.references = [Reference(**r) for r in parsed_data['references']]

        # 标记为已解析
        updated_parse_status = paper.parse_status.model_copy()
        updated_parse_status.status = 'completed'
        updated_parse_status.progress = 100  # 100% 完成
        updated_parse_status.message = 'User completed paper parsing'

        # 保存更新
        repo.update(paper_id, {
            'content': updated_content.model_dump(by_alias=True),
            'parse_status': updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 公共论文解析完成: {paper_id}")

        return BaseResponse(data={
            "paper_id": paper_id,
            "sections_count": len(parsed_data['sections']),
            "references_count": len(parsed_data['references']),
            "message": "论文解析完成"
        }).to_dict()

    except Exception as e:
        logger.error(f"完成解析失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="完成解析失败").to_dict(), 500


@public_bp.route('/<paper_id>/confirm-parse-result', methods=['POST'])
@roles_required(UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN)
def confirm_public_paper_parse_result(paper_id: str):
    """
    确认公共论文解析结果：管理员确认mineru解析结果正确，进入awaiting-user状态

    权限: 系统管理员、图书管理员
    """
    try:
        from app.domain.papers.repositories import PublicPaperRepository

        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 获取论文
        repo = PublicPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 检查当前状态是否为parse-review、awaiting-user或select-section
        # 允许管理员在select-section状态下返回上一步后重新确认解析结果
        if paper.parse_status.status not in ["parse-review", "awaiting-user", "select-section"]:
            return ErrorResponse(
                error="invalid_state",
                message=f"当前状态为{paper.parse_status.status}，无法确认解析结果"
            ).to_dict(), 400

        # 更新状态为select-section
        updated_parse_status = paper.parse_status.model_copy()
        updated_parse_status.status = 'select-section'
        updated_parse_status.progress = 60  # 稍微增加进度
        updated_parse_status.message = '管理员已确认解析结果，等待选择sections和references'

        # 保存更新
        repo.update(paper_id, {
            'parse_status': updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 管理员确认解析结果: {paper_id}")

        return BaseResponse(data={
            "paper_id": paper_id,
            "message": "解析结果已确认，请继续选择sections和references"
        }).to_dict()

    except Exception as e:
        logger.error(f"确认解析结果失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="确认解析结果失败").to_dict(), 500
