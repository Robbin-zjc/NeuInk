"""
论文附件管理服务：专门处理论文附件的增删改查

功能：
- 论文附件的完整管理
- 附件上传和下载
- 附件验证和完整性检查
- 附件导入导出功能

使用规范：
- 继承BasePaperService类
- 专注于附件操作，不涉及元数据管理
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PaperContent, PaperAttachments, AttachmentFile
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError, 
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class PaperAttachmentService(BasePaperService):
    """论文附件管理服务类"""
    
    def __init__(self, repository: BasePaperRepository = None):
        """
        初始化论文附件服务
        
        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        super().__init__(repository)
    
    def get_paper_attachments(self, actor: Actor, paper_id: ID) -> PaperAttachments:
        """
        获取论文附件
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            PaperAttachments: 论文附件对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文内容
        content = self._get_paper_content_with_permission_check(actor, paper_id)
        return content.attachments
    
    def update_paper_attachments(self, actor: Actor, paper_id: ID, 
                               attachments_updates: Dict[str, Any]) -> PaperAttachments:
        """
        更新论文附件
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            attachments_updates: 附件更新数据
            
        返回:
            PaperAttachments: 更新后的附件对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 更新附件
            updated_attachments = paper.content.attachments.copy()
            
            # 应用更新
            for key, value in attachments_updates.items():
                if hasattr(updated_attachments, key):
                    setattr(updated_attachments, key, value)
                else:
                    logger.warning(f"未知的附件字段: {key}")
            
            # 验证附件
            self._validate_attachments(updated_attachments)
            
            # 更新论文
            paper.content.attachments = updated_attachments
            updated_paper = self.repository.update(paper_id, paper)
            
            logger.info(f"更新论文附件成功: {paper_id}")
            return updated_paper.content.attachments
            
        except Exception as e:
            logger.error(f"更新论文附件失败: {e}")
            raise DatabaseError(f"更新论文附件失败: {e}")
    
    def _validate_attachments(self, attachments: PaperAttachments):
        """
        验证论文附件
        
        参数:
            attachments: 论文附件对象
            
        异常:
            ValidationError: 当附件无效时
        """
        # 验证PDF附件
        if attachments.pdf and not attachments.pdf.url:
            raise ValidationError("PDF附件必须包含URL")
        
        # 验证Markdown附件
        if attachments.markdown and not attachments.markdown.url:
            raise ValidationError("Markdown附件必须包含URL")
        
        # 验证内容列表附件
        if attachments.content_list and not attachments.content_list.url:
            raise ValidationError("内容列表附件必须包含URL")