"""
论文域模型：定义公共论文和用户论文的数据模型

功能：
- 基础论文模型（BasePaper）定义
- 公共论文（PublicPaper）定义
- 用户论文（UserPaper）定义
- 解析状态（ParseStatus）定义
- 论文内容结构模型（从content域迁移）
- 论文元数据模型（从content域迁移）

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 继承BasePaper基类
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, Dict, Any, List, Union
from pydantic import BaseModel, Field, field_validator

from app.core.typing import ID, ISODateTime


# ==================== 内容域模型（从content域迁移）====================

class TextStyle(BaseModel):
    """文本样式"""
    bold: Optional[bool] = False
    italic: Optional[bool] = False
    underline: Optional[bool] = False
    strikethrough: Optional[bool] = False
    code: Optional[bool] = False
    color: Optional[str] = None
    background_color: Optional[str] = None


class TextNode(BaseModel):
    """文本节点"""
    type: str = "text"
    content: str
    style: Optional[TextStyle] = None


class LinkNode(BaseModel):
    """链接节点"""
    type: str = "link"
    url: str
    children: List['InlineNode'] = []
    title: Optional[str] = None


class InlineMathNode(BaseModel):
    """行内公式节点"""
    type: str = "inline-math"
    latex: str


class CitationNode(BaseModel):
    """引用节点"""
    type: str = "citation"
    reference_ids: List[str] = []
    display_text: str


class FigureRefNode(BaseModel):
    """图表引用节点"""
    type: str = "figure-ref"
    figure_id: str
    display_text: str


class TableRefNode(BaseModel):
    """表格引用节点"""
    type: str = "table-ref"
    table_id: str
    display_text: str


class SectionRefNode(BaseModel):
    """章节引用节点"""
    type: str = "section-ref"
    section_id: str
    display_text: str


class EquationRefNode(BaseModel):
    """公式引用节点"""
    type: str = "equation-ref"
    equation_id: str
    display_text: str


class FootnoteNode(BaseModel):
    """脚注节点"""
    type: str = "footnote"
    id: str
    content: str
    display_text: str


# 前向引用，解决循环依赖
InlineNode = Union[
    TextNode, LinkNode, InlineMathNode, CitationNode, 
    FigureRefNode, TableRefNode, SectionRefNode, 
    EquationRefNode, FootnoteNode
]


class MultilingualText(BaseModel):
    """多语言文本"""
    en: Optional[List[InlineNode]] = None
    zh: Optional[List[InlineNode]] = None


class HeadingBlock(BaseModel):
    """标题块"""
    id: ID
    type: str = "heading"
    level: int = Field(..., ge=1, le=6)  # 1-6级标题
    content: MultilingualText
    number: Optional[str] = None


class ParagraphBlock(BaseModel):
    """段落块"""
    id: ID
    type: str = "paragraph"
    content: MultilingualText
    align: Optional[str] = "left"  # left, center, right, justify


class MathBlock(BaseModel):
    """数学公式块"""
    id: ID
    type: str = "math"
    latex: str
    label: Optional[str] = None
    number: Optional[int] = None


class FigureBlock(BaseModel):
    """图片块"""
    id: ID
    type: str = "figure"
    src: str
    alt: Optional[str] = None
    number: Optional[int] = None
    caption: MultilingualText
    description: Optional[MultilingualText] = None
    width: Optional[str] = None
    height: Optional[str] = None
    uploaded_filename: Optional[str] = None


class TableBlock(BaseModel):
    """表格块"""
    id: ID
    type: str = "table"
    number: Optional[int] = None
    caption: MultilingualText
    content: str  # HTML表格
    description: Optional[MultilingualText] = None


class CodeBlock(BaseModel):
    """代码块"""
    id: ID
    type: str = "code"
    language: Optional[str] = None
    code: str
    caption: Optional[MultilingualText] = None
    show_line_numbers: Optional[bool] = False


class ListItem(BaseModel):
    """列表项"""
    content: MultilingualText


class OrderedListBlock(BaseModel):
    """有序列表块"""
    id: ID
    type: str = "ordered-list"
    items: List[ListItem] = []
    start: Optional[int] = 1


class UnorderedListBlock(BaseModel):
    """无序列表块"""
    id: ID
    type: str = "unordered-list"
    items: List[ListItem] = []


class QuoteBlock(BaseModel):
    """引用块"""
    id: ID
    type: str = "quote"
    content: MultilingualText
    author: Optional[str] = None


class DividerBlock(BaseModel):
    """分割线块"""
    id: ID
    type: str = "divider"


class ParseBlockStatus:
    """解析块状态"""
    PENDING = "pending"
    RUNNING = "running"
    AWAITING_CHOICE = "awaiting-choice"
    APPLIED = "applied"
    FAILED = "failed"


class ParseBlock(BaseModel):
    """解析块：文本/Markdown解析时使用的临时块"""
    id: ID
    type: str = "parse-block"
    source_text: str
    status: str = ParseBlockStatus.PENDING
    message: Optional[str] = None
    candidate_blocks: Optional[List['Block']] = None
    created_at: Optional[ISODateTime] = None
    updated_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None


# 前向引用，解决循环依赖
Block = Union[
    HeadingBlock, ParagraphBlock, MathBlock, FigureBlock, TableBlock,
    CodeBlock, OrderedListBlock, UnorderedListBlock, QuoteBlock,
    DividerBlock, ParseBlock
]


class Section(BaseModel):
    """章节"""
    id: ID
    number: Optional[str] = None  # 如 "1", "1.1", "A.1"
    title: str
    title_zh: Optional[str] = None
    blocks: List[Block] = []


class Reference(BaseModel):
    """统一的参考文献条目

    包含原始文本和可选的结构化信息（authors, title, year等）
    """
    id: ID  # 唯一标识符
    content: str  # 原始参考文献内容/文本
    authors: Optional[List[str]] = None  # 作者列表（可选）
    title: Optional[str] = None  # 标题（可选）
    year: Optional[int] = None  # 发表年份（可选）
    doi: Optional[str] = None  # DOI号（可选）
    url: Optional[str] = None  # 链接地址（可选）


# PaperReferences 类型别名：直接使用Reference列表，避免不必要的包装
PaperReferences = List[Reference]


class AttachmentFile(BaseModel):
    """附件文件"""
    url: str
    key: str
    size: int
    uploaded_at: ISODateTime


class PaperAttachments(BaseModel):
    """论文附件集合"""
    pdf: Optional[AttachmentFile] = None
    markdown: Optional[AttachmentFile] = None
    content_list: Optional[AttachmentFile] = None
    model: Optional[AttachmentFile] = None
    layout: Optional[AttachmentFile] = None
    extra: Dict[str, AttachmentFile] = {}


class Author(BaseModel):
    """作者信息"""
    name: str
    affiliation: Optional[str] = None
    email: Optional[str] = None


class PaperMetadata(BaseModel):
    """论文元数据"""
    title: str
    title_zh: Optional[str] = None
    authors: List[Author] = []
    publication: Optional[str] = None  # 期刊/会议
    year: Optional[int] = None
    date: Optional[str] = None
    doi: Optional[str] = None
    article_type: Optional[str] = None  # journal, conference, preprint, book, thesis
    sci_quartile: Optional[str] = None  # 无, Q1, Q2, Q3, Q4
    cas_quartile: Optional[str] = None  # 无, 1区, 2区, 3区, 4区
    ccf_rank: Optional[str] = None  # 无, A, B, C
    impact_factor: Optional[float] = None
    language: Optional[str] = None  # en, zh等
    page_count: Optional[int] = None
    arxiv_id: Optional[str] = None
    issn_isbn: Optional[str] = None
    categories: List[str] = []  # 领域标签
    source_url: Optional[str] = None
    tags: List[str] = []  # 用户/管理员打的标签
    extra: Dict[str, Any] = {}  # 预留字段


class PaperAIFeatures(BaseModel):
    """论文AI提取的特征"""
    problem: Optional[str] = None  # 研究问题，≤60字
    goal: Optional[str] = None  # 研究目标，≤40字
    method: Optional[str] = None  # 方法一句话，≤60字
    contribution: Optional[List[str]] = None  # 核心贡献，2-3条，每条≤30字
    result: Optional[str] = None  # 关键结论，≤40字
    limitation: Optional[str] = None  # 局限性，≤40字
    keywords: Optional[List[str]] = None  # 关键词，3-6个短语
    extracted_at: Optional[ISODateTime] = None  # 提取时间


class PaperContent(BaseModel):
    """论文内容基类"""
    metadata: PaperMetadata
    abstract: Optional[Dict[str, str]] = None  # {"en": "...", "zh": "..."}
    keywords: List[str] = []
    sections: List[Section] = []
    appendix_sections: List[Section] = []
    references: PaperReferences = []  # 参考文献列表，直接是Reference的列表
    attachments: PaperAttachments = PaperAttachments()
    ai_features: Optional[PaperAIFeatures] = None  # AI提取的特征
    extra: Dict[str, Any] = {}  # 预留


# ==================== 解析状态模型 ====================

class ParseStatus:
    """解析状态常量"""
    IDLE = "idle"  # 空闲状态
    MINERU_PARSING = "mineru-parsing"  # 任务已提交到mineru，mineru正在解析
    PARSE_REVIEW = "parse-review"  # 文件已下载完毕并保存，等待用户审核/选择sections和references
    SELECT_SECTION = "select-section"  # 用户编辑完成PDF，正在选择section
    COMPLETED = "completed"  # 解析完成
    FAILED = "failed"  # 解析失败（任何阶段都可能出现的失败状态）


class MineruProgress(BaseModel):
    """Mineru解析进度"""
    extracted_pages: int = 0
    total_pages: int = 0
    extra: Optional[Dict[str, Any]] = None


class ParseStatus(BaseModel):
    """解析状态"""
    progress: Optional[int] = None  # 0-100
    message: Optional[str] = None
    status: str = "idle"  # 改为普通属性，可直接设置
    mineru_task_id: Optional[str] = None  # Mineru任务ID
    mineru_state: Optional[str] = None  # Mineru状态
    mineru_progress: Optional[MineruProgress] = None  # Mineru解析进度
    stage: Optional[str] = None  # 解析阶段
    extra: Optional[Dict[str, Any]] = None
    
    @field_validator('progress')
    @classmethod
    def validate_progress(cls, v):
        if v is not None and (v < 0 or v > 100):
            raise ValueError('progress必须在0-100之间')
        return v


# ==================== 论文域模型 ====================

class BasePaper(BaseModel):
    """基础论文模型，包含公共论文和用户论文的共同字段"""
    id: ID
    content: PaperContent
    parse_status: ParseStatus = ParseStatus()
    created_at: ISODateTime
    updated_at: ISODateTime
    deleted_at: Optional[ISODateTime] = None
    extra: Optional[Dict[str, Any]] = None


class PublicVisibility:
    """公共论文可见性常量"""
    DRAFT = "draft"
    PUBLISHED = "published"
    HIDDEN = "hidden"


class PublicPaper(BasePaper):
    """公共论文"""
    created_by_admin_id: ID
    visibility: str = PublicVisibility.DRAFT

    @field_validator('visibility')
    @classmethod
    def validate_visibility(cls, v):
        allowed = [PublicVisibility.DRAFT, PublicVisibility.PUBLISHED, PublicVisibility.HIDDEN]
        if v not in allowed:
            raise ValueError(f'visibility必须是以下值之一: {allowed}')
        return v


class ReadingStatus:
    """阅读状态常量"""
    UNREAD = "unread"
    READING = "reading"
    FINISHED = "finished"


class Priority:
    """优先级常量"""
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class UserPaper(BasePaper):
    """用户论文"""
    user_id: ID
    source_public_paper_id: Optional[ID] = None
    custom_tags: List[str] = []
    reading_status: str = ReadingStatus.UNREAD
    priority: str = Priority.MEDIUM
    reading_position_block_id: Optional[ID] = None
    total_reading_time_sec: int = 0
    last_read_time: Optional[ISODateTime] = None
    remarks: Optional[str] = None
    is_favorite: Optional[bool] = False
    rating: Optional[int] = None
    note_count: Optional[int] = None

    @field_validator('reading_status')
    @classmethod
    def validate_reading_status(cls, v):
        allowed = [ReadingStatus.UNREAD, ReadingStatus.READING, ReadingStatus.FINISHED]
        if v not in allowed:
            raise ValueError(f'reading_status必须是以下值之一: {allowed}')
        return v

    @field_validator('priority')
    @classmethod
    def validate_priority(cls, v):
        allowed = [Priority.HIGH, Priority.MEDIUM, Priority.LOW]
        if v not in allowed:
            raise ValueError(f'priority必须是以下值之一: {allowed}')
        return v

    @field_validator('rating')
    @classmethod
    def validate_rating(cls, v):
        if v is not None and (v < 1 or v > 5):
            raise ValueError('rating必须在1-5之间')
        return v

    @field_validator('total_reading_time_sec')
    @classmethod
    def validate_reading_time(cls, v):
        if v < 0:
            raise ValueError('total_reading_time_sec不能为负数')
        return v


# 更新前向引用，解决循环依赖
# 注意：由于所有模型都在同一个文件中，不需要手动rebuild