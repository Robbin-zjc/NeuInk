"""
论文域模块入口文件

功能：
- 导出论文相关的所有模型、仓库和服务
- 提供统一的模块访问接口
"""

from .models import (
    BasePaper, PublicPaper, UserPaper,
    PublicVisibility, ReadingStatus, Priority,
    ParseStatus,
    Section, Block, PaperContent, PaperMetadata
)

from .repositories import (
    BasePaperRepository, PublicPaperRepository, UserPaperRepository
)

# 基础服务
from .services.base import BasePaperService

# 内容服务
from .services.content import PaperContentService

# 附件服务
from .services.attachments import PaperAttachmentService

# 公共论文特化服务
from .services.public_papers import PublicPaperService

# 用户论文特化服务
from .services.user_papers import UserPaperService

__all__ = [
    # 模型
    'BasePaper', 'PublicPaper', 'UserPaper',
    'PublicVisibility', 'ReadingStatus', 'Priority',
    'ParseStatus', 'PdfParseStatus', 'PaperTranslationProgress',
    'Section', 'Block', 'PaperContent', 'PaperMetadata',
    
    # 仓库
    'BasePaperRepository', 'PublicPaperRepository', 'UserPaperRepository',
    
    # 服务
    'BasePaperService', 'PaperContentService', 'PaperAttachmentService',
    'PublicPaperService', 'UserPaperService'
]