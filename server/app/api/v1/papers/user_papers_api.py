"""
用户论文API：提供用户论文相关的HTTP接口

功能：
- 用户论文CRUD接口
- 用户论文搜索和过滤接口
- 用户论文分页查询接口
- 从公共论文复制功能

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
from app.domain.papers.services.user_papers import UserPaperService
from app.domain.papers.repositories import UserPaperRepository, PublicPaperRepository
from app.domain.papers.models import ReadingStatus, Priority, ParseStatus
from app.domain.users.models import UserRole
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError
from app.infra.storage.file_tools import FileUploadTool

# 创建蓝图
user_bp = Blueprint('user_papers', __name__)


@user_bp.route('/from-pdf', methods=['POST'])
@login_required
def create_user_paper_from_pdf():
    """
    通过PDF创建用户论文

    权限: 登录用户

    请求体: multipart/form-data
        - file: PDF文件
        - title: 论文标题（可选，默认使用文件名）
        - authors: 作者列表（可选，JSON字符串）
        - custom_tags: 自定义标签（可选，JSON字符串）
        - remarks: 备注（可选）
        - request_id: 请求唯一ID（可选，用于去重）

    响应:
        {
            "success": true,
            "data": {
                "paper_id": "论文ID",
                "file_key": "文件键",
                "file_url": "完整文件URL",
                "parse_status": { ... }
            }
        }
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 获取上传的文件
        if 'file' not in request.files:
            return ErrorResponse(error="validation_error", message="未找到文件").to_dict(), 400

        file = request.files['file']
        if not file or file.filename == '':
            return ErrorResponse(error="validation_error", message="文件不能为空").to_dict(), 400

        # 验证文件类型
        if not file.filename.lower().endswith('.pdf'):
            return ErrorResponse(error="validation_error", message="只支持PDF文件").to_dict(), 400

        # 生成请求ID用于去重
        import hashlib
        import time
        
        # 获取或生成请求ID
        request_id = request.form.get('request_id')
        if not request_id:
            # 基于用户ID、文件名和当前时间生成请求ID
            file_content = file.stream.read()
            file_hash = hashlib.md5(file_content).hexdigest()
            file.stream.seek(0)  # 重置文件指针
            timestamp = int(time.time())
            request_id = f"{actor.id}_{file_hash}_{timestamp}"
        
        # 检查是否已存在相同请求ID的处理记录
        from app.infra.storage.file_tools import FileUploadTool
        from app.domain.papers.repositories import UserPaperRepository
        
        user_paper_repo = UserPaperRepository()
        
        # 检查是否已存在相同请求ID的论文
        existing_paper = user_paper_repo.find_by_request_id(request_id)
        if existing_paper:
            logger.info(f"检测到重复请求，返回已存在的论文: request_id={request_id}, paper_id={existing_paper.id}")
            return BaseResponse(data={
                "paper_id": existing_paper.id,
                "file_key": existing_paper.content.attachments.pdf.key if existing_paper.content.attachments.pdf else None,
                "file_url": existing_paper.content.attachments.pdf.url if existing_paper.content.attachments.pdf else None,
                "parse_status": existing_paper.parse_status.model_dump(by_alias=True) if existing_paper.parse_status else None,
                "message": "请求已处理，返回已创建的论文"
            }).to_dict()

        # 预生成paper_id
        from app.core.id import new_id
        paper_id = new_id()

        # 使用幂等性文件上传工具
        file_upload_tool = FileUploadTool()
        file_metadata = file_upload_tool.upload_file_with_deduplication(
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

        custom_tags_str = request.form.get('custom_tags')
        try:
            custom_tags = json.loads(custom_tags_str) if custom_tags_str else None
        except (json.JSONDecodeError, TypeError):
            custom_tags = None

        remarks = request.form.get('remarks')

        # 创建论文
        paper_service = UserPaperService()
        paper = paper_service.create_paper_from_pdf_with_idempotency(
            actor=actor,
            paper_id=paper_id,
            request_id=request_id,
            title=title,
            authors=authors,
            pdf_file_key=file_metadata.key,
            custom_tags=custom_tags,
            remarks=remarks
        )

        logger.info(f"PDF上传成功并创建用户论文: paper_id={paper.id}, request_id={request_id}")

        return BaseResponse(data={
            "paper_id": paper.id,
            "file_key": file_metadata.key,
            "file_url": file_metadata.url,
            "parse_status": paper.parse_status.model_dump(by_alias=True)
        }).to_dict()

    except ValidationError as e:
        return ErrorResponse(error="validation_error", message=str(e)).to_dict(), 400
    except Exception as e:
        logger.error(f"上传PDF失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="上传PDF失败").to_dict(), 500


@user_bp.route('', methods=['POST'])
@login_required
def create_user_paper():
    """
    创建用户论文
    
    权限: 登录用户
    
    请求体:
        {
            "title": "论文标题",
            "authors": [
                {
                    "name": "作者名",
                    "affiliation": "机构（可选）",
                    "email": "邮箱（可选）"
                }
            ],
            "year": 2023,
            "publication": "期刊/会议名称（可选）",
            "tags": ["标签1", "标签2"],
            "custom_tags": ["自定义标签1", "自定义标签2"],
            "remarks": "备注（可选）",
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
                "user_id": "用户ID",
                "source_public_paper_id": null,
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
                "custom_tags": ["自定义标签1", "自定义标签2"],
                "reading_status": "阅读状态",
                "priority": "优先级",
                "remarks": "备注",
                "is_favorite": false,
                "rating": null,
                "note_count": null,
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
        
        if not authors:
            return ErrorResponse(
                error="validation_error",
                message="作者列表不能为空"
            ).to_dict(), 400
        
        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )
        
        # 处理PDF文件上传
        pdf_file_key = None
        if "file_key" in data:
            pdf_file_key = data.get('file_key')
        
        # 创建用户论文
        paper = paper_service.create_paper_from_pdf(
            actor=actor,
            title=title,
            authors=authors,
            year=data.get('year'),
            publication=data.get('publication'),
            tags=data.get('tags'),
            custom_tags=data.get('custom_tags'),
            remarks=data.get('remarks'),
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
        paper_data = paper_service._user_paper_to_dict(paper)
        
        return BaseResponse(
            data=paper_data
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
        logger.error(f"创建用户论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="创建用户论文失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/from-public/<public_paper_id>', methods=['POST'])
@login_required
def create_user_paper_from_public(public_paper_id: str):
    """
    从公共论文创建用户论文
    
    权限: 登录用户
    
    请求体:
        {
            "custom_tags": ["自定义标签1", "自定义标签2"],
            "remarks": "备注（可选）"
        }
    
    响应:
        {
            "success": true,
            "data": {
                "id": "论文ID",
                "user_id": "用户ID",
                "source_public_paper_id": "公共论文ID",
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
                "custom_tags": ["自定义标签1", "自定义标签2"],
                "reading_status": "阅读状态",
                "priority": "优先级",
                "remarks": "备注",
                "is_favorite": false,
                "rating": null,
                "note_count": null,
                "created_at": "创建时间",
                "updated_at": "更新时间"
            }
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析请求体
        data = request.get_json() or {}
        
        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )
        
        # 从公共论文创建用户论文
        paper = paper_service.copy_from_public_paper(
            actor=actor,
            public_paper_id=public_paper_id,
            custom_tags=data.get('custom_tags'),
            remarks=data.get('remarks')
        )
        
        # 转换为响应格式
        paper_data = paper_service._user_paper_to_dict(paper)
        
        return BaseResponse(
            data=paper_data
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
    except NotFoundError as e:
        return ErrorResponse(
            error="not_found",
            message=str(e)
        ).to_dict(), 404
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
    except Exception as e:
        logger.error(f"从公共论文创建用户论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="从公共论文创建用户论文失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>', methods=['GET'])
@login_required
def get_user_paper(paper_id: str):
    """
    获取用户论文详情（包含完整内容）

    权限: 登录用户（只能查看自己的论文）

    响应:
        {
            "success": true,
            "data": {
                "id": "论文ID",
                "user_id": "用户ID",
                "source_public_paper_id": "公共论文ID",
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
                "custom_tags": ["自定义标签1", "自定义标签2"],
                "reading_status": "阅读状态",
                "priority": "优先级",
                "reading_position_block_id": "阅读位置块ID",
                "total_reading_time_sec": 0,
                "last_read_time": "最后阅读时间",
                "remarks": "备注",
                "is_favorite": false,
                "rating": null,
                "note_count": null,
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
                "references": [
                    {
                        "id": "ref_id_1",
                        "content": "原始参考文献",
                        "authors": ["作者1", "作者2"],
                        "title": "论文标题",
                        "year": 2023,
                        "doi": "DOI号",
                        "url": "链接地址"
                    }
                ],
                "attachments": {
                    "pdf": {
                        "url": "PDF文件URL",
                        "key": "文件键",
                        "size": 1024,
                        "uploaded_at": "2023-12-06T12:00:00Z"
                    },
                    "markdown": {...},
                    "content_list": {...},
                    "model": {...},
                    "layout": {...}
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
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )
        
        # 获取论文详情
        paper = paper_service.get_user_paper_by_id(actor, paper_id)
        
        # 转换为响应格式
        paper_data = paper_service._user_paper_to_dict(paper)
        
        return BaseResponse(
            data=paper_data
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"获取用户论文详情失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取用户论文详情失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('', methods=['GET'])
@login_required
def list_user_papers():
    """
    获取用户论文列表 - 通用查询接口
    
    权限: 登录用户（只能查看自己的论文）
    
    查询参数:
        query: 搜索关键词（可选）
        reading_status: 阅读状态过滤（unread/reading/finished，可选）
        priority: 优先级过滤（high/medium/low，可选）
        tags: 标签列表，逗号分隔（可选）
        is_favorite: 是否收藏过滤（true/false，可选）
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
        # 获取当前操作者
        actor = get_current_actor()
        
        # 解析查询参数
        query = request.args.get('query')
        reading_status = request.args.get('reading_status')
        priority = request.args.get('priority')
        is_favorite_str = request.args.get('is_favorite')
        is_favorite = None
        
        if is_favorite_str is not None:
            is_favorite = is_favorite_str.lower() == 'true'
        
        tags = None
        if request.args.get('tags'):
            tags_str = request.args.get('tags')
            tags = [tag.strip() for tag in tags_str.split(',') if tag.strip()]
        
        # 验证阅读状态
        if reading_status and reading_status not in [ReadingStatus.UNREAD, ReadingStatus.READING, ReadingStatus.FINISHED]:
            return ErrorResponse(
                error="validation_error",
                message="无效的阅读状态"
            ).to_dict(), 400
        
        # 验证优先级
        if priority and priority not in [Priority.HIGH, Priority.MEDIUM, Priority.LOW]:
            return ErrorResponse(
                error="validation_error",
                message="无效的优先级"
            ).to_dict(), 400
        
        page = int(request.args.get('page', 1))
        per_page = min(int(request.args.get('per_page', 20)), 100)
        sort_by = request.args.get('sort_by', 'created_at')
        sort_order = request.args.get('sort_order', 'desc')
        
        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )
        
        # 获取用户论文列表
        result = paper_service.get_user_papers(
            actor=actor,
            page=page,
            per_page=per_page,
            sort_by=sort_by,
            sort_order=sort_order,
            query=query,
            reading_status=reading_status,
            priority=priority,
            tags=tags,
            is_favorite=is_favorite
        )
        
        return BaseResponse(
            data=result
        ).to_dict()
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"获取用户论文列表失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="获取用户论文列表失败，请稍后重试"
        ).to_dict(), 500



@user_bp.route('/<paper_id>', methods=['PUT'])
@login_required
def update_user_paper(paper_id: str):
    """
    更新用户论文（个人信息：阅读状态、收藏、优先级、评分、标签、备注等）

    权限: 登录用户（只能更新自己的论文）

    请求体:
        {
            "reading_status": "unread/reading/finished",
            "is_favorite": true/false,
            "priority": "low/medium/high",
            "rating": 1-5,
            "custom_tags": ["标签1", "标签2"],
            "remarks": "备注内容"
        }

    响应:
        {
            "success": true,
            "message": "用户论文更新成功",
            "data": { ... }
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

        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )

        # 更新用户论文（使用基类的 update_paper_metadata 方法）
        from app.core.typing import ID
        paper = paper_service.update_paper_metadata(actor, ID(paper_id), **data)

        # 转换为响应格式
        paper_data = paper_service._user_paper_to_dict(paper)

        return BaseResponse(
            message="用户论文更新成功",
            data=paper_data
        ).to_dict()

    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
    except ValidationError as e:
        return ErrorResponse(
            error="validation_error",
            message=str(e)
        ).to_dict(), 400
    except Exception as e:
        logger.error(f"更新用户论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新用户论文失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>/reading-time', methods=['POST'])
@login_required
def update_reading_time(paper_id: str):
    """
    更新用户论文阅读时长

    权限: 登录用户（只能更新自己的论文）

    请求体:
        {
            "increment_seconds": 59  // 增加的阅读时长（秒）
        }

    响应:
        {
            "success": true,
            "data": {
                "total_reading_time_sec": 118,
                "last_read_time": "2024-01-01T12:00:00Z"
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

        increment_seconds = data.get('increment_seconds', 59)

        # 验证增量值
        if not isinstance(increment_seconds, int) or increment_seconds <= 0:
            return ErrorResponse(
                error="validation_error",
                message="increment_seconds必须是正整数"
            ).to_dict(), 400

        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )

        # 获取当前论文
        from app.core.typing import ID
        paper = user_paper_repo.find_by_id(ID(paper_id))
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404

        # 检查权限：用户只能更新自己的论文
        if str(paper.user_id) != actor.id:
            return ErrorResponse(
                error="authorization_error",
                message="无权限更新此论文"
            ).to_dict(), 403

        # 计算新的总阅读时长
        new_total_time = paper.total_reading_time_sec + increment_seconds

        # 更新阅读时长
        updated_paper = paper_service.update_reading_position(
            actor=actor,
            paper_id=ID(paper_id),
            total_reading_time_sec=new_total_time
        )

        return BaseResponse(
            data={
                "total_reading_time_sec": updated_paper.total_reading_time_sec,
                "last_read_time": updated_paper.last_read_time
            }
        ).to_dict()

    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"更新阅读时长失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新阅读时长失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>', methods=['DELETE'])
@login_required
def delete_user_paper(paper_id: str):
    """
    删除用户论文

    权限: 登录用户（只能删除自己的论文）

    响应:
        {
            "success": true,
            "message": "用户论文删除成功"
        }
    """
    try:
        # 获取当前操作者
        actor = get_current_actor()
        
        # 创建用户论文服务
        user_paper_repo = UserPaperRepository()
        public_paper_repo = PublicPaperRepository()
        paper_service = UserPaperService(
            user_paper_repository=user_paper_repo,
            public_paper_repository=public_paper_repo
        )
        
        # 删除用户论文
        result = paper_service.delete_user_paper(actor, paper_id)
        
        if result:
            return BaseResponse(
                message="用户论文删除成功"
            ).to_dict()
        else:
            return ErrorResponse(
                error="delete_failed",
                message="用户论文删除失败"
            ).to_dict(), 500
        
    except AuthenticationError as e:
        return ErrorResponse(
            error="authentication_error",
            message=str(e)
        ).to_dict(), 401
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
        logger.error(f"删除用户论文失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="删除用户论文失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>/metadata', methods=['PUT'])
@login_required
def update_user_paper_metadata(paper_id: str):
    """
    更新用户论文元数据（不含摘要和关键词）
    
    权限: 登录用户（只能修改自己的论文）
    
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
        from app.domain.papers.repositories import UserPaperRepository
        
        # 创建服务和仓库
        user_paper_repo = UserPaperRepository()
        metadata_service = PaperMetadataService(user_paper_repo)
        
        # 检查权限
        paper = user_paper_repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404
        
        # 用户只能修改自己的论文
        if str(paper.user_id) != actor.id:
            return ErrorResponse(
                error="authorization_error",
                message="无权限修改此论文"
            ).to_dict(), 403
        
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
        logger.error(f"更新用户论文元数据失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新用户论文元数据失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>/abstract-keywords', methods=['PUT'])
@login_required
def update_user_paper_abstract_keywords(paper_id: str):
    """
    更新用户论文摘要和关键词
    
    权限: 登录用户（只能修改自己的论文）
    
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
        from app.domain.papers.repositories import UserPaperRepository
        
        # 创建服务和仓库
        user_paper_repo = UserPaperRepository()
        metadata_service = PaperMetadataService(user_paper_repo)
        
        # 检查权限
        paper = user_paper_repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(
                error="not_found",
                message="论文不存在"
            ).to_dict(), 404
        
        # 用户只能修改自己的论文
        if str(paper.user_id) != actor.id:
            return ErrorResponse(
                error="authorization_error",
                message="无权限修改此论文"
            ).to_dict(), 403
        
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
        logger.error(f"更新用户论文摘要和关键词失败: {e}")
        return ErrorResponse(
            error="internal_error",
            message="更新用户论文摘要和关键词失败，请稍后重试"
        ).to_dict(), 500


@user_bp.route('/<paper_id>/parse-status', methods=['GET'])
@login_required
def get_user_paper_parse_status(paper_id: str):
    """
    获取用户论文的解析进度

    权限: 登录用户（仅论文所有者）

    响应:
        {
            "success": true,
            "data": {
                "status": "idle/mineru-parsing/parse-review/select-section/completed/failed",
                "mineru_task_id": "任务ID",
                "mineru_state": "状态",
                "mineru_progress": { ... },
                "stage": "当前阶段",
                "progress": 50,
                "message": "解析消息"
            }
        }
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        paper_service = UserPaperService()
        paper = paper_service.get_user_paper(actor, paper_id)

        return BaseResponse(data=paper.parse_status.model_dump(by_alias=True)).to_dict()

    except NotFoundError as e:
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except AuthorizationError as e:
        return ErrorResponse(error="forbidden", message=str(e)).to_dict(), 403
    except Exception as e:
        logger.error(f"获取解析状态失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="获取解析状态失败").to_dict(), 500


@user_bp.route('/<paper_id>/check-parse-progress', methods=['GET'])
@login_required
def check_user_paper_parse_progress(paper_id: str):
    """
    检查用户论文解析进度

    权限: 登录用户（仅论文所有者）

    响应:
        {
            "success": true,
            "data": {
                "status": "idle/mineru-parsing/parse-review/select-section/completed/failed",
                "progress": 50,
                "message": "解析消息",
                "mineru_task_id": "任务ID",
                "mineru_state": "done",
                "mineru_progress": {
                    "extracted_pages": 10,
                    "total_pages": 20
                },
                "stage": "mineru-done"
            }
        }
    """
    try:
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 权限检查
        repo = UserPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper or paper.user_id != actor.id:
            return ErrorResponse(error="forbidden", message="无权限访问").to_dict(), 403

        # 检查并处理解析进度
        from app.domain.papers.services.pdf_parse_service import PdfParseService
        pdf_parse_service = PdfParseService()
        
        parse_status = pdf_parse_service.check_and_process_parse_progress(paper_id, "user")

        return BaseResponse(data=parse_status.model_dump(by_alias=True)).to_dict()

    except NotFoundError as e:
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except ValidationError as e:
        return ErrorResponse(error="validation_error", message=str(e)).to_dict(), 400
    except Exception as e:
        logger.error(f"检查解析进度失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="检查解析进度失败").to_dict(), 500


@user_bp.route('/<paper_id>/update-layout', methods=['POST'])
@login_required
def update_user_paper_layout(paper_id: str):
    """
    更新用户论文布局（更新content_list.json）

    权限: 登录用户（仅论文所有者）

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
        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        from app.domain.papers.repositories import UserPaperRepository
        from app.infra.storage.file_tools import FileUploadTool
        from app.core.id import new_id
        import os

        # 获取论文
        repo = UserPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 权限检查
        if str(paper.user_id) != actor.id and actor.role not in [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN]:
            return ErrorResponse(error="forbidden", message="无权限修改此论文").to_dict(), 403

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
            from app.domain.papers.repositories import UserPaperRepository
            from app.core.utils import now_iso
            from app.domain.papers.models import ParseStatus

            repo = UserPaperRepository()
            updated_parse_status = paper.parse_status.model_copy()
            # 只有在parse-review状态下才更新为select-section
            if updated_parse_status.status == 'parse-review':
                updated_parse_status.status = 'select-section'
                updated_parse_status.progress = 60
                updated_parse_status.stage = "select-section"
                updated_parse_status.message = 'Waiting for user to select sections and references'

            repo.update(paper_id, {
                "parse_status": updated_parse_status.model_dump(by_alias=True)
            })

            logger.info(f"✅ 已更新解析状态为: select-section (60%)")
            logger.info(f"更新用户论文布局成功: paper_id={paper_id}")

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
        if old_content_list_key:
            # 从原路径中提取文件名
            original_filename = old_content_list_key.split('/')[-1]
            base_filename = original_filename.rsplit('_content_list.json', 1)[0] if '_content_list.json' in original_filename else original_filename.rsplit('.json', 1)[0]
            new_filename = f"{base_filename}_{timestamp}_content_list.json"
            folder = '/'.join(old_content_list_key.split('/')[:-1])
            new_content_list_key = f"{folder}/{new_filename}"
        else:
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
        new_content_list_url = f"https://{settings.QINIU_DOMAIN}/{new_content_list_key}"

        logger.info(f"📍 新的 content_list url: {new_content_list_url}")

        # 获取论文仓库并更新附件信息
        from app.domain.papers.repositories import UserPaperRepository
        from app.domain.papers.models import AttachmentFile
        from app.core.utils import now_iso

        repo = UserPaperRepository()
        updated_content = paper.content.model_copy()
        updated_content.attachments.content_list = AttachmentFile(
            url=new_content_list_url,
            key=new_content_list_key,
            size=len(content_list_json.encode('utf-8')),
            uploaded_at=now_iso()
        )

        # ✅ 更新 parse_status 为 select-section（等待用户选择 section）
        from app.domain.papers.models import ParseStatus
        updated_parse_status = paper.parse_status.model_copy()
        # 只有在parse-review状态下才更新为select-section
        if updated_parse_status.status == 'parse-review':
            updated_parse_status.status = 'select-section'
            updated_parse_status.progress = 60  # 解析 60%，等待用户选择
            updated_parse_status.stage = "select-section"
            updated_parse_status.message = 'Waiting for user to select sections and references'

        repo.update(paper_id, {
            "content": updated_content.model_dump(by_alias=True),
            "parse_status": updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 已更新论文附件信息")
        logger.info(f"✅ 已更新解析状态为: awaiting-user (50%)")
        logger.info(f"📊 content_list 包含 {len(content_list)} 个块")
        logger.info(f"✅ 布局更新完成，已生成新文件避免缓存问题")
        logger.info(f"更新用户论文布局成功: paper_id={paper_id}")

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


@user_bp.route('/<paper_id>/parse-complete', methods=['POST'])
@login_required
def complete_user_paper_parse(paper_id: str):
    """
    完成用户论文解析：根据用户标记的 section 和参考文献转换为最终结构

    权限: 登录用户（论文所有者）
    """
    try:
        from app.domain.papers.repositories import UserPaperRepository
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
        repo = UserPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 权限检查
        if str(paper.user_id) != actor.id:
            return ErrorResponse(error="forbidden", message="无权限修改此论文").to_dict(), 403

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
        from app.domain.papers.models import ParseStatus
        updated_parse_status = paper.parse_status.model_copy()
        updated_parse_status.status = 'completed'
        updated_parse_status.progress = 100  # 100% 完成
        updated_parse_status.stage = "completed"
        updated_parse_status.message = 'User completed paper parsing'

        # 保存更新
        repo.update(paper_id, {
            'content': updated_content.model_dump(by_alias=True),
            'parse_status': updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 用户论文解析完成: {paper_id}")

        return BaseResponse(data={
            "paper_id": paper_id,
            "sections_count": len(parsed_data['sections']),
            "references_count": len(parsed_data['references']),
            "message": "论文解析完成"
        }).to_dict()

    except Exception as e:
        logger.error(f"完成解析失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="完成解析失败").to_dict(), 500


@user_bp.route('/<paper_id>/confirm-parse-result', methods=['POST'])
@login_required
def confirm_user_paper_parse_result(paper_id: str):
    """
    确认用户论文解析结果：用户确认mineru解析结果正确，进入awaiting-user状态

    权限: 登录用户（论文所有者）
    """
    try:
        from app.domain.papers.repositories import UserPaperRepository

        actor = get_current_actor()
        if not actor:
            return ErrorResponse(error="unauthorized", message="未认证").to_dict(), 401

        # 获取论文
        repo = UserPaperRepository()
        paper = repo.find_by_id(paper_id)
        if not paper:
            return ErrorResponse(error="not_found", message="论文不存在").to_dict(), 404

        # 权限检查
        if str(paper.user_id) != actor.id:
            return ErrorResponse(error="forbidden", message="无权限修改此论文").to_dict(), 403

        # 检查当前状态是否为parse-review或select-section
        # 允许用户在select-section状态下返回上一步后重新确认解析结果
        if paper.parse_status.status not in ['parse-review', 'select-section']:
            return ErrorResponse(
                error="invalid_state",
                message=f"当前状态为{paper.parse_status.status}，无法确认解析结果"
            ).to_dict(), 400

        # 更新状态为select-section
        from app.domain.papers.models import ParseStatus
        updated_parse_status = paper.parse_status.model_copy()
        updated_parse_status.status = 'select-section'
        updated_parse_status.progress = 60  # 稍微增加进度
        updated_parse_status.stage = "select-section"
        updated_parse_status.message = '用户已确认解析结果，等待选择sections和references'

        # 保存更新
        repo.update(paper_id, {
            'parse_status': updated_parse_status.model_dump(by_alias=True)
        })

        logger.info(f"✅ 用户确认解析结果: {paper_id}")

        return BaseResponse(data={
            "paper_id": paper_id,
            "message": "解析结果已确认，请继续选择sections和references"
        }).to_dict()

    except Exception as e:
        logger.error(f"确认解析结果失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="确认解析结果失败").to_dict(), 500
