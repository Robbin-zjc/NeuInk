"""
论文内容管理服务：专门处理论文内容的增删改查

功能：
- 论文内容的完整管理（sections、blocks、references等）
- 内容结构的调整和优化
- 内容验证和完整性检查
- 内容导入导出功能

使用规范：
- 继承BasePaperService类
- 专注于内容操作，不涉及元数据管理
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any, Union
import logging

from app.core.typing import ID, Actor
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PaperContent, Section, Block, InlineNode,
    ParagraphBlock, HeadingBlock, FigureBlock, TableBlock,
    ParseBlock, ParseBlockStatus, PaperReferences, Reference,
    PaperMetadata, Author
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError, 
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class PaperContentService(BasePaperService):
    """论文内容管理服务类"""
    
    def __init__(self, repository: BasePaperRepository = None):
        """
        初始化论文内容服务
        
        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        super().__init__(repository)
    
    def get_paper_content(self, actor: Actor, paper_id: ID) -> PaperContent:
        """
        获取论文完整内容
        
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
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        return paper.content
    
    def update_paper_content(self, actor: Actor, paper_id: ID, 
                            content_updates: Dict[str, Any]) -> Any:
        """
        更新论文内容
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            content_updates: 内容更新数据
            
        返回:
            Any: 更新后的论文对象
            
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
            # 更新内容
            updated_content = paper.content.copy()
            
            # 应用更新
            for key, value in content_updates.items():
                if hasattr(updated_content, key):
                    setattr(updated_content, key, value)
                else:
                    logger.warning(f"未知的内容字段: {key}")
            
            # 验证内容
            self._validate_paper_content(updated_content)
            
            # 更新论文
            paper.content = updated_content
            updated_paper = self.repository.update(paper_id, paper)
            
            logger.info(f"更新论文内容成功: {paper_id}")
            return updated_paper
            
        except Exception as e:
            logger.error(f"更新论文内容失败: {e}")
            raise DatabaseError(f"更新论文内容失败: {e}")
    
    def get_sections(self, actor: Actor, paper_id: ID, 
                    include_appendix: bool = False) -> List[Section]:
        """
        获取论文章节列表
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            include_appendix: 是否包含附录
            
        返回:
            List[Section]: 章节列表
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文内容
        content = self.get_paper_content(actor, paper_id)
        
        sections = content.sections.copy()
        if include_appendix:
            sections.extend(content.appendix_sections)
        
        return sections
    
    def get_section_by_id(self, actor: Actor, paper_id: ID, 
                         section_id: ID) -> Section:
        """
        根据ID获取章节
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            
        返回:
            Section: 章节对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文内容
        content = self.get_paper_content(actor, paper_id)
        
        # 在正文中查找
        for section in content.sections:
            if section.id == section_id:
                return section
        
        # 在附录中查找
        for section in content.appendix_sections:
            if section.id == section_id:
                return section
        
        raise NotFoundError(f"章节不存在: {section_id}")
    
    def add_section(self, actor: Actor, paper_id: ID, 
                   section_data: Dict[str, Any], 
                   position: Optional[int] = None,
                   is_appendix: bool = False) -> Section:
        """
        添加章节
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_data: 章节数据
            position: 插入位置（None表示末尾）
            is_appendix: 是否为附录
            
        返回:
            Section: 新创建的章节对象
            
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
            # 创建新章节
            from app.core.id import new_id
            section = Section(
                id=ID(new_id()),
                number=section_data.get("number"),
                title=section_data["title"],
                title_zh=section_data.get("title_zh"),
                blocks=section_data.get("blocks", [])
            )
            
            # 验证章节
            self._validate_section(section)
            
            # 插入章节
            content = paper.content
            target_sections = content.appendix_sections if is_appendix else content.sections
            
            if position is None or position >= len(target_sections):
                target_sections.append(section)
            else:
                target_sections.insert(position, section)
            
            # 更新论文
            updated_paper = self.repository.update(paper_id, paper)
            
            logger.info(f"添加章节成功: {section.id} 到论文 {paper_id}")
            return section
            
        except Exception as e:
            logger.error(f"添加章节失败: {e}")
            raise DatabaseError(f"添加章节失败: {e}")
    
    def _find_section_in_content(self, content: PaperContent, section_id: ID) -> Optional[Section]:
        """
        在论文内容中查找章节
        
        参数:
            content: 论文内容
            section_id: 章节ID
            
        返回:
            Optional[Section]: 找到的章节，如果不存在则返回None
        """
        # 在正文中查找
        for section in content.sections:
            if section.id == section_id:
                return section
        
        # 在附录中查找
        for section in content.appendix_sections:
            if section.id == section_id:
                return section
        
        return None
    
    def _validate_paper_content(self, content: PaperContent):
        """
        验证论文内容
        
        参数:
            content: 论文内容
            
        异常:
            ValidationError: 当内容无效时
        """
        # 验证元数据
        if not content.metadata:
            raise ValidationError("论文内容必须包含元数据")
        
        # 验证章节
        for section in content.sections + content.appendix_sections:
            self._validate_section(section)
    
    def _validate_section(self, section: Section):
        """
        验证章节
        
        参数:
            section: 章节对象
            
        异常:
            ValidationError: 当章节无效时
        """
        if not section.title:
            raise ValidationError("章节标题不能为空")
        
        # 验证块
        for block in section.blocks:
            self._validate_block(block)
    
    def _validate_block(self, block: Block):
        """
        验证块
        
        参数:
            block: 块对象
            
        异常:
            ValidationError: 当块无效时
        """
        if not block.id:
            raise ValidationError("块ID不能为空")
        
        if not block.type:
            raise ValidationError("块类型不能为空")
        
        # 根据块类型进行特定验证
        if isinstance(block, ParagraphBlock):
            if not block.content or not (block.content.en or block.content.zh):
                raise ValidationError("段落块必须包含内容")
        elif isinstance(block, HeadingBlock):
            if not block.content or not (block.content.en or block.content.zh):
                raise ValidationError("标题块必须包含内容")
        elif isinstance(block, FigureBlock):
            if not block.src:
                raise ValidationError("图片块必须包含源地址")
    
    def update_references(self, actor: Actor, paper_id: ID,
                         references_data: List[Dict[str, Any]]) -> PaperReferences:
        """
        更新参考文献

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            references_data: 参考文献数据列表 [{"id": "...", "content": "...", ...}]

        返回:
            PaperReferences: 更新后的参考文献列表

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
            if not isinstance(references_data, list):
                raise ValidationError("参考文献数据必须是列表")

            # 构建参考文献列表
            references_items = []
            for item_data in references_data:
                if not isinstance(item_data, dict):
                    raise ValidationError("每个参考文献条目必须是字典对象")

                # 验证必需字段
                if "id" not in item_data:
                    raise ValidationError("每个参考文献条目必须包含'id'字段")
                if "content" not in item_data:
                    raise ValidationError("每个参考文献条目必须包含'content'字段")

                # 创建Reference对象
                reference = Reference(
                    id=item_data.get("id"),
                    content=item_data.get("content"),
                    authors=item_data.get("authors"),
                    title=item_data.get("title"),
                    year=item_data.get("year"),
                    doi=item_data.get("doi"),
                    url=item_data.get("url")
                )
                references_items.append(reference)

            # 更新内容中的参考文献
            content = paper.content
            updated_content = content.copy()
            updated_content.references = references_items

            # 更新论文
            paper.content = updated_content
            updated_paper = self.repository.update(paper_id, paper)

            logger.info(f"更新论文参考文献成功: {paper_id}")
            return references_items

        except ValidationError:
            raise
        except Exception as e:
            logger.error(f"更新论文参考文献失败: {e}")
            raise DatabaseError(f"更新论文参考文献失败: {e}")