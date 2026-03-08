"""
API请求/响应DTO模式定义

功能：
- 请求模型定义
- 响应模型定义
- 数据验证和序列化
- 分页模型定义

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 所有字段要有类型注解
- 可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, validator, RootModel

from app.core.typing import ID, ISODateTime


class BaseResponse(BaseModel):
    """基础响应模型"""
    success: bool = True
    message: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    
    def to_dict(self):
        """转换为字典"""
        return self.model_dump()


class ErrorResponse(BaseModel):
    """错误响应模型"""
    success: bool = False
    error: str
    message: str
    details: Optional[Dict[str, Any]] = None
    
    def to_dict(self):
        """转换为字典"""
        return self.model_dump()


class PaginationParams(BaseModel):
    """分页参数"""
    page: int = Field(1, ge=1, description="页码，从1开始")
    per_page: int = Field(20, ge=1, le=100, description="每页数量，最大100")
    sort_by: Optional[str] = Field(None, description="排序字段")
    sort_order: str = Field("desc", pattern="^(asc|desc)$", description="排序方向：asc或desc")


class PaginationResponse(BaseModel):
    """分页响应"""
    items: List[Any]
    total: int
    page: int
    per_page: int
    pages: int
    has_prev: bool
    has_next: bool


# 用户相关DTO
class LoginRequest(BaseModel):
    """登录请求"""
    username: str = Field(..., min_length=3, max_length=50, description="用户名")
    password: str = Field(..., min_length=6, max_length=100, description="密码")


class LoginResponse(BaseModel):
    """登录响应"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user_id: str
    role: str


class UserCreateRequest(BaseModel):
    """管理员创建用户请求"""
    username: str = Field(..., min_length=3, max_length=50, description="用户名")
    email: Optional[str] = Field(None, description="邮箱地址")
    password: str = Field(..., min_length=6, max_length=100, description="密码")
    nickname: str = Field(..., min_length=1, max_length=50, description="昵称")
    organization: Optional[str] = Field(None, max_length=100, description="机构")
    phone: Optional[str] = Field(None, max_length=20, description="电话")
    role: str = Field(..., description="角色")


class RegisterRequest(BaseModel):
    """注册请求（已废弃，仅保留兼容性）"""
    username: Optional[str] = Field(None, min_length=3, max_length=50, description="用户名")
    email: Optional[str] = Field(None, description="邮箱地址")
    password: str = Field(..., min_length=6, max_length=100, description="密码")
    nickname: str = Field(..., min_length=1, max_length=50, description="昵称")
    organization: Optional[str] = Field(None, max_length=100, description="机构")


class UserProfileUpdateRequest(BaseModel):
    """用户资料更新请求"""
    nickname: Optional[str] = Field(None, min_length=1, max_length=50, description="昵称")
    avatar_url: Optional[str] = Field(None, max_length=500, description="头像URL")
    bio: Optional[str] = Field(None, max_length=1000, description="个人简介")
    organization: Optional[str] = Field(None, max_length=100, description="机构")
    research_areas: Optional[List[str]] = Field(None, max_items=10, description="研究领域")
    homepage_url: Optional[str] = Field(None, max_length=500, description="个人主页")


# 论文相关DTO
class PaperCreateRequest(BaseModel):
    """论文创建请求"""
    title: str = Field(..., min_length=1, max_length=200, description="论文标题")
    content: Optional[Dict[str, Any]] = Field(None, description="论文内容")
    tags: Optional[List[str]] = Field(None, max_items=20, description="标签")
    custom_tags: Optional[List[str]] = Field(None, max_items=20, description="自定义标签")
    remarks: Optional[str] = Field(None, max_length=500, description="备注")


class PaperUpdateRequest(BaseModel):
    """论文更新请求"""
    title: Optional[str] = Field(None, min_length=1, max_length=200, description="论文标题")
    content: Optional[Dict[str, Any]] = Field(None, description="论文内容")
    tags: Optional[List[str]] = Field(None, max_items=20, description="标签")
    custom_tags: Optional[List[str]] = Field(None, max_items=20, description="自定义标签")
    reading_status: Optional[str] = Field(None, pattern="^(unread|reading|finished)$", description="阅读状态")
    priority: Optional[str] = Field(None, pattern="^(high|medium|low)$", description="优先级")
    remarks: Optional[str] = Field(None, max_length=500, description="备注")
    rating: Optional[int] = Field(None, ge=1, le=5, description="评分")


class PaperResponse(BaseModel):
    """论文响应"""
    id: str
    title: str
    content: Dict[str, Any]
    tags: List[str]
    custom_tags: List[str]
    reading_status: str
    priority: str
    reading_position_block_id: Optional[str]
    total_reading_time_sec: int
    last_read_time: Optional[ISODateTime]
    remarks: Optional[str]
    is_favorite: Optional[bool]
    rating: Optional[int]
    note_count: Optional[int]
    created_at: ISODateTime
    updated_at: ISODateTime


class PaperListResponse(BaseModel):
    """论文列表响应"""
    id: str
    name: str
    description: Optional[str]
    visibility: str
    cover_image_url: Optional[str]
    tags: List[str]
    is_pinned: bool
    paper_count: Optional[int]
    created_at: ISODateTime
    updated_at: ISODateTime


# 笔记相关DTO
class NoteCreateRequest(BaseModel):
    """笔记创建请求"""
    content: List[Dict[str, Any]] = Field(..., description="笔记内容")
    title: Optional[str] = Field(None, max_length=200, description="笔记标题")


class NoteUpdateRequest(BaseModel):
    """笔记更新请求"""
    content: Optional[List[Dict[str, Any]]] = Field(None, description="笔记内容")
    title: Optional[str] = Field(None, max_length=200, description="笔记标题")


class NoteResponse(BaseModel):
    """笔记响应"""
    id: str
    user_paper_id: str
    block_id: Optional[str] = None
    title: Optional[str] = None
    content: List[Dict[str, Any]]
    created_at: ISODateTime
    updated_at: ISODateTime


# 文件相关DTO
class FileUploadResponse(BaseModel):
    """文件上传响应"""
    url: str
    key: str
    size: int
    content_type: str
    uploaded_at: ISODateTime


# 分享相关DTO
class ShareCreateRequest(BaseModel):
    """分享创建请求"""
    target_type: str = Field(..., pattern="^(user-paper|paper-list)$", description="分享目标类型")
    target_id: str = Field(..., description="分享目标ID")
    access_mode: str = Field("view", pattern="^(view|copy)$", description="访问模式")
    include_notes: str = Field("none", pattern="^(none|owner-notes)$", description="包含笔记模式")
    expired_at: Optional[ISODateTime] = Field(None, description="过期时间")


class ShareResponse(BaseModel):
    """分享响应"""
    id: str
    share_token: str
    target_type: str
    target_id: str
    access_mode: str
    include_notes: str
    created_at: ISODateTime
    expired_at: Optional[ISODateTime]
    view_count: int
    copy_count: int


# 任务相关DTO
class TaskStatusResponse(BaseModel):
    """任务状态响应"""
    task_id: str
    status: str
    progress: Optional[int]
    message: Optional[str]
    created_at: ISODateTime
    updated_at: Optional[ISODateTime]


class ParseStatusResponse(BaseModel):
    """解析状态响应"""
    status: str
    progress: Optional[int]
    message: Optional[str]
    stage: Optional[str]
    mineru_task_id: Optional[str]
    mineru_state: Optional[str]
    mineru_progress: Optional[Dict[str, Any]]
    translation: Optional[Dict[str, Any]]
    created_at: ISODateTime
    updated_at: ISODateTime


# 额度相关DTO
class QuotaUsageResponse(BaseModel):
    """额度使用响应"""
    metric: str
    current_usage: int
    limit: int
    remaining: int
    reset_time: Optional[ISODateTime]


class QuotaCheckResponse(BaseModel):
    """额度检查响应"""
    can_proceed: bool
    metric: str
    current_usage: int
    limit: int
    remaining: int
    message: Optional[str]


# 通用查询参数
class DateRangeParams(BaseModel):
    """日期范围参数"""
    start_date: Optional[str] = Field(None, pattern=r'^\d{4}-\d{2}-\d{2}$', description="开始日期(YYYY-MM-DD)")
    end_date: Optional[str] = Field(None, pattern=r'^\d{4}-\d{2}-\d{2}$', description="结束日期(YYYY-MM-DD)")


class SearchParams(BaseModel):
    """搜索参数"""
    query: str = Field(..., min_length=1, max_length=100, description="搜索关键词")
    search_in: Optional[List[str]] = Field(["title", "content"], description="搜索字段")
    filters: Optional[Dict[str, Any]] = Field(None, description="过滤条件")


# ==================== 论文内容管理相关DTO ====================

# 作者信息
class AuthorRequest(BaseModel):
    """作者信息请求"""
    name: str = Field(..., min_length=1, max_length=100, description="作者姓名")
    affiliation: Optional[str] = Field(None, max_length=200, description="机构")
    email: Optional[str] = Field(None, max_length=100, description="邮箱")


# 元数据管理
class MetadataUpdateRequest(BaseModel):
    """元数据更新请求"""
    title: Optional[str] = Field(None, min_length=1, max_length=200, description="论文标题")
    title_zh: Optional[str] = Field(None, max_length=200, description="中文标题")
    authors: Optional[List[AuthorRequest]] = Field(None, description="作者列表")
    year: Optional[int] = Field(None, ge=1900, le=2100, description="发表年份")
    publication: Optional[str] = Field(None, max_length=200, description="期刊/会议名称")
    doi: Optional[str] = Field(None, max_length=100, description="DOI号")
    article_type: Optional[str] = Field(None, pattern="^(journal|conference|preprint|book|thesis)$", description="文章类型")
    sci_quartile: Optional[str] = Field(None, pattern="^(Q1|Q2|Q3|Q4)$", description="SCI分区")
    cas_quartile: Optional[str] = Field(None, pattern="^(1区|2区|3区|4区)$", description="CAS分区")
    ccf_rank: Optional[str] = Field(None, pattern="^(A|B|C)$", description="CCF评级")
    impact_factor: Optional[float] = Field(None, ge=0, description="影响因子")
    language: Optional[str] = Field(None, pattern="^(en|zh)$", description="语言")
    page_count: Optional[int] = Field(None, ge=0, description="页数")
    arxiv_id: Optional[str] = Field(None, max_length=50, description="arXiv ID")
    issn_isbn: Optional[str] = Field(None, max_length=50, description="ISSN/ISBN")
    categories: Optional[List[str]] = Field(None, max_items=10, description="分类")
    source_url: Optional[str] = Field(None, max_length=500, description="来源URL")
    tags: Optional[List[str]] = Field(None, max_items=20, description="标签")


class AbstractKeywordsUpdateRequest(BaseModel):
    """摘要和关键词更新请求"""
    abstract: Optional[Dict[str, str]] = Field(None, description="摘要，支持多语言")
    keywords: Optional[List[str]] = Field(None, max_items=20, description="关键词")


# 参考文献管理
class ReferenceItem(BaseModel):
    """参考文献条目"""
    id: str = Field(..., min_length=1, description="参考文献ID")
    content: str = Field(..., min_length=1, description="原始参考文献内容")
    authors: Optional[List[str]] = Field(None, description="作者列表")
    title: Optional[str] = Field(None, description="标题")
    year: Optional[int] = Field(None, ge=1900, le=2100, description="发表年份")
    doi: Optional[str] = Field(None, description="DOI号")
    url: Optional[str] = Field(None, description="链接地址")


class ReferencesUpdateRequest(RootModel):
    """参考文献更新请求 - 直接使用列表根模型"""
    root: List[ReferenceItem] = Field(..., description="参考文献列表")


# 章节管理
class SectionCreateRequest(BaseModel):
    """章节创建请求"""
    id: str = Field(..., min_length=1, description="章节ID")
    number: Optional[str] = Field(None, max_length=20, description="章节编号")
    title: str = Field(..., min_length=1, max_length=200, description="章节标题")
    title_zh: Optional[str] = Field(None, max_length=200, description="中文章节标题")
    position: Optional[int] = Field(None, ge=0, description="插入位置")
    is_appendix: bool = Field(False, description="是否为附录")


class SectionUpdateRequest(BaseModel):
    """章节更新请求"""
    title: Optional[str] = Field(None, min_length=1, max_length=200, description="章节标题")
    title_zh: Optional[str] = Field(None, max_length=200, description="中文章节标题")
    number: Optional[str] = Field(None, max_length=20, description="章节编号")


# 内容块管理
class MultilingualTextContent(BaseModel):
    """多语言文本内容"""
    en: Optional[List[Dict[str, Any]]] = Field(None, description="英文内容")
    zh: Optional[List[Dict[str, Any]]] = Field(None, description="中文内容")


class ListItem(BaseModel):
    """列表项"""
    content: MultilingualTextContent = Field(..., description="列表项内容")


class BlockCreateRequest(BaseModel):
    """内容块创建请求"""
    id: str = Field(..., min_length=1, description="块ID")
    type: str = Field(..., pattern="^(paragraph|heading|figure|table|math|code|ordered-list|unordered-list|quote|divider)$", description="块类型")
    position: Optional[int] = Field(None, ge=0, description="插入位置")
    content: Optional[Dict[str, Any]] = Field(None, description="块内容，根据类型不同")
    align: Optional[str] = Field(None, pattern="^(left|center|right|justify)$", description="对齐方式")
    level: Optional[int] = Field(None, ge=1, le=6, description="标题级别")
    number: Optional[str] = Field(None, description="编号")
    alt: Optional[str] = Field(None, description="图片描述")
    caption: Optional[MultilingualTextContent] = Field(None, description="标题")
    width: Optional[str] = Field(None, description="宽度")
    height: Optional[str] = Field(None, description="高度")
    latex: Optional[str] = Field(None, description="LaTeX公式")
    label: Optional[str] = Field(None, description="标签")
    language: Optional[str] = Field(None, description="编程语言")
    code: Optional[str] = Field(None, description="代码")
    show_line_numbers: Optional[bool] = Field(None, description="显示行号")
    items: Optional[List[ListItem]] = Field(None, description="列表项")
    start: Optional[int] = Field(None, ge=1, description="有序列表起始值")
    author: Optional[str] = Field(None, description="引用作者")


class BlockUpdateRequest(BaseModel):
    """内容块更新请求"""
    content: Optional[Dict[str, Any]] = Field(None, description="块内容，根据类型不同")
    align: Optional[str] = Field(None, pattern="^(left|center|right|justify)$", description="对齐方式")
    level: Optional[int] = Field(None, ge=1, le=6, description="标题级别")
    number: Optional[str] = Field(None, description="编号")
    alt: Optional[str] = Field(None, description="图片描述")
    caption: Optional[MultilingualTextContent] = Field(None, description="标题")
    width: Optional[str] = Field(None, description="宽度")
    height: Optional[str] = Field(None, description="高度")
    latex: Optional[str] = Field(None, description="LaTeX公式")
    label: Optional[str] = Field(None, description="标签")
    language: Optional[str] = Field(None, description="编程语言")
    code: Optional[str] = Field(None, description="代码")
    show_line_numbers: Optional[bool] = Field(None, description="显示行号")
    items: Optional[List[ListItem]] = Field(None, description="列表项")
    start: Optional[int] = Field(None, ge=1, description="有序列表起始值")
    author: Optional[str] = Field(None, description="引用作者")


# 图片块特殊处理
class FigureBlockCreateRequest(BaseModel):
    """图片块创建请求"""
    id: str = Field(..., min_length=1, description="块ID")
    type: str = Field("figure", description="块类型")
    position: Optional[int] = Field(None, ge=0, description="插入位置")
    alt: Optional[str] = Field(None, description="图片描述")
    caption: Optional[MultilingualTextContent] = Field(None, description="图片标题")
    width: Optional[str] = Field("100%", description="宽度")
    height: Optional[str] = Field("auto", description="高度")


class FigureBlockUpdateRequest(BaseModel):
    """图片块更新请求"""
    alt: Optional[str] = Field(None, description="图片描述")
    caption: Optional[MultilingualTextContent] = Field(None, description="图片标题")
    width: Optional[str] = Field(None, description="宽度")
    height: Optional[str] = Field(None, description="高度")