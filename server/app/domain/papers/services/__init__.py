"""
论文域服务模块：统一导出所有论文相关服务

功能：
- 导出基础论文服务类
- 导出各种专门化服务类
- 提供服务工厂方法
- 统一服务接口

使用规范：
- 从此模块导入所有论文相关服务
- 使用工厂方法创建服务实例
- 避免直接导入具体实现类
"""

from .base import BasePaperService
from .public_papers import PublicPaperService
from .user_papers import UserPaperService
from .content import PaperContentService
from .sections import PaperSectionService
from .blocks import PaperBlockService
from .metadata import PaperMetadataService
from .translation import BlockTranslationService

from app.domain.papers.repositories import (
    BasePaperRepository, PublicPaperRepository, UserPaperRepository
)

# 服务工厂函数
def create_public_paper_service(repository: PublicPaperRepository = None) -> PublicPaperService:
    """
    创建公共论文服务实例
    
    参数:
        repository: 公共论文仓库实例，如果为None则创建新实例
        
    返回:
        PublicPaperService: 公共论文服务实例
    """
    return PublicPaperService(repository)


def create_user_paper_service(repository: UserPaperRepository = None,
                          public_repository: PublicPaperRepository = None) -> UserPaperService:
    """
    创建用户论文服务实例
    
    参数:
        repository: 用户论文仓库实例，如果为None则创建新实例
        public_repository: 公共论文仓库实例，如果为None则创建新实例
        
    返回:
        UserPaperService: 用户论文服务实例
    """
    return UserPaperService(repository, public_repository)


def create_paper_content_service(repository: BasePaperRepository = None) -> PaperContentService:
    """
    创建论文内容服务实例
    
    参数:
        repository: 论文仓库实例，如果为None则创建新实例
        
    返回:
        PaperContentService: 论文内容服务实例
    """
    return PaperContentService(repository)


def create_paper_section_service(repository: BasePaperRepository = None) -> PaperSectionService:
    """
    创建论文章节服务实例
    
    参数:
        repository: 论文仓库实例，如果为None则创建新实例
        
    返回:
        PaperSectionService: 论文章节服务实例
    """
    return PaperSectionService(repository)


def create_paper_block_service(repository: BasePaperRepository = None) -> PaperBlockService:
    """
    创建论文内容块服务实例
    
    参数:
        repository: 论文仓库实例，如果为None则创建新实例
        
    返回:
        PaperBlockService: 论文内容块服务实例
    """
    return PaperBlockService(repository)


def create_paper_metadata_service(repository: BasePaperRepository = None) -> PaperMetadataService:
    """
    创建论文元数据服务实例
    
    参数:
        repository: 论文仓库实例，如果为None则创建新实例
        
    返回:
        PaperMetadataService: 论文元数据服务实例
    """
    return PaperMetadataService(repository)




# 服务类映射
SERVICE_CLASSES = {
    "base": BasePaperService,
    "public": PublicPaperService,
    "user": UserPaperService,
    "content": PaperContentService,
    "sections": PaperSectionService,
    "blocks": PaperBlockService,
    "metadata": PaperMetadataService,
    "translation": BlockTranslationService
}


def get_service_class(service_type: str):
    """
    根据服务类型获取服务类
    
    参数:
        service_type: 服务类型
        
    返回:
        服务类
        
    异常:
        ValueError: 当服务类型不支持时
    """
    service_class = SERVICE_CLASSES.get(service_type)
    if not service_class:
        raise ValueError(f"不支持的服务类型: {service_type}")
    return service_class


# 导出所有服务类
__all__ = [
    # 基础服务
    "BasePaperService",
    
    # 专门化服务
    "PublicPaperService",
    "UserPaperService",
    "PaperContentService",
    "PaperSectionService",
    "PaperBlockService",
    "PaperMetadataService",
    "BlockTranslationService",
    
    # 工厂函数
    "create_public_paper_service",
    "create_user_paper_service",
    "create_paper_content_service",
    "create_paper_section_service",
    "create_paper_block_service",
    "create_paper_metadata_service",
    
    # 工具函数
    "get_service_class",
    "SERVICE_CLASSES"
]