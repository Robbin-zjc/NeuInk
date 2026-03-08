"""
论文章节管理服务：专门处理论文章节的增删改查

功能：
- 章节的创建、更新、删除
- 章节顺序调整
- 章节内容验证
- 章节与块的关联管理

使用规范：
- 继承BasePaperService类
- 专注于章节操作，不涉及其他内容管理
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.core.utils import now_iso
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PaperContent, Section, Block, InlineNode,
    PaperMetadata, Author
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError,
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class PaperSectionService(BasePaperService):
    """论文章节管理服务类"""
    
    def __init__(self, repository: BasePaperRepository = None):
        """
        初始化论文章节服务
        
        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        super().__init__(repository)
    
    def get_section(self, actor: Actor, paper_id: ID, section_id: ID) -> Section:
        """
        获取章节详情
        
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
        content = self._get_paper_content_with_permission_check(actor, paper_id)
        
        # 查找章节
        section = self._find_section_in_content(content, section_id)
        if not section:
            raise NotFoundError(f"章节不存在: {section_id}")
        
        return section
    
    def create_section(self, actor: Actor, paper_id: ID, 
                      section_data: Dict[str, Any],
                      position: Optional[int] = None,
                      is_appendix: bool = False) -> Section:
        """
        创建新章节
        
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
            
            # 使用仓库的章节添加方法
            section_dict = section.model_dump()
            self.repository.add_section(paper_id, section_dict, position)
            
            logger.info(f"创建章节成功: {section.id} 到论文 {paper_id}")
            return section
            
        except Exception as e:
            logger.error(f"创建章节失败: {e}")
            raise DatabaseError(f"创建章节失败: {e}")
    
    def update_section(self, actor: Actor, paper_id: ID, 
                      section_id: ID, 
                      section_updates: Dict[str, Any]) -> Section:
        """
        更新章节
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            section_updates: 章节更新数据
            
        返回:
            Section: 更新后的章节对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找章节
            section = self._find_section_in_content(paper.content, section_id)
            if not section:
                raise NotFoundError(f"章节不存在: {section_id}")
            
            # 应用更新
            for key, value in section_updates.items():
                if hasattr(section, key):
                    setattr(section, key, value)
                else:
                    logger.warning(f"未知的章节字段: {key}")
            
            # 验证章节
            self._validate_section(section)
            
            # 使用仓库的章节更新方法
            section_updates_dict = {k: v for k, v in section_updates.items() if hasattr(section, k)}
            self.repository.update_section(paper_id, section_id, section_updates_dict)
            
            logger.info(f"更新章节成功: {section_id}")
            return section
            
        except Exception as e:
            logger.error(f"更新章节失败: {e}")
            raise DatabaseError(f"更新章节失败: {e}")
    
    def delete_section(self, actor: Actor, paper_id: ID, 
                      section_id: ID) -> bool:
        """
        删除章节
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找并删除章节
            content = paper.content
            section_found = False
            
            # 在正文中查找和删除
            for i, section in enumerate(content.sections):
                if section.id == section_id:
                    del content.sections[i]
                    section_found = True
                    break
            
            # 在附录中查找和删除
            if not section_found:
                for i, section in enumerate(content.appendix_sections):
                    if section.id == section_id:
                        del content.appendix_sections[i]
                        section_found = True
                        break
            
            if not section_found:
                raise NotFoundError(f"章节不存在: {section_id}")
            
            # 使用仓库的章节删除方法
            self.repository.delete_section(paper_id, section_id)
            
            logger.info(f"删除章节成功: {section_id}")
            return True
            
        except Exception as e:
            logger.error(f"删除章节失败: {e}")
            raise DatabaseError(f"删除章节失败: {e}")
    
    def reorder_sections(self, actor: Actor, paper_id: ID,
                        section_ids: List[ID],
                        is_appendix: bool = False) -> List[Section]:
        """
        重新排序章节

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_ids: 章节ID列表（新顺序）
            is_appendix: 是否为附录

        返回:
            List[Section]: 重新排序后的章节列表

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)

        try:
            # 获取目标章节列表
            content = paper.content
            target_sections = content.appendix_sections if is_appendix else content.sections

            # 验证所有章节ID都存在
            existing_section_ids = {section.id for section in target_sections}
            for section_id in section_ids:
                if section_id not in existing_section_ids:
                    raise NotFoundError(f"章节不存在: {section_id}")

            # 重新排序
            section_map = {section.id: section for section in target_sections}
            reordered_sections = [section_map[section_id] for section_id in section_ids]

            # 更新章节列表
            if is_appendix:
                content.appendix_sections = reordered_sections
            else:
                content.sections = reordered_sections

            # 准备更新数据
            update_data = {
                "updatedAt": now_iso()
            }

            # 更新完整的sections数组到数据库
            if is_appendix:
                # 将appendix_sections转换为字典列表
                appendix_sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in reordered_sections]
                update_data["content.appendix_sections"] = appendix_sections_dicts
            else:
                # 将sections转换为字典列表
                sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in reordered_sections]
                update_data["content.sections"] = sections_dicts

            # 保存到数据库
            self.repository.update(paper_id, update_data)

            logger.info(f"重新排序章节成功: {paper_id}")
            return reordered_sections

        except Exception as e:
            logger.error(f"重新排序章节失败: {e}")
            raise DatabaseError(f"重新排序章节失败: {e}")
    
    def move_section(self, actor: Actor, paper_id: ID,
                    section_id: ID, direction: str,
                    is_appendix: bool = False) -> bool:
        """
        移动章节（上移或下移）

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            direction: 移动方向 ('up' 或 'down')
            is_appendix: 是否为附录

        返回:
            bool: 是否移动成功

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)

        if direction not in ('up', 'down'):
            raise ValidationError(f"无效的移动方向: {direction}")

        try:
            # 获取目标章节列表
            content = paper.content
            target_sections = content.appendix_sections if is_appendix else content.sections

            # 查找章节
            section_index = None
            for i, section in enumerate(target_sections):
                if section.id == section_id:
                    section_index = i
                    break

            if section_index is None:
                raise NotFoundError(f"章节不存在: {section_id}")

            # 检查移动是否可行
            if direction == 'up' and section_index == 0:
                raise ValidationError("无法向上移动：已是第一个章节")
            if direction == 'down' and section_index == len(target_sections) - 1:
                raise ValidationError("无法向下移动：已是最后一个章节")

            # 执行移动
            if direction == 'up':
                section = target_sections.pop(section_index)
                target_sections.insert(section_index - 1, section)
            else:  # down
                section = target_sections.pop(section_index)
                target_sections.insert(section_index + 1, section)

            # 准备更新数据
            update_data = {
                "updatedAt": now_iso()
            }

            # 更新完整的sections数组到数据库
            if is_appendix:
                # 将appendix_sections转换为字典列表
                appendix_sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in target_sections]
                update_data["content.appendix_sections"] = appendix_sections_dicts
            else:
                # 将sections转换为字典列表
                sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in target_sections]
                update_data["content.sections"] = sections_dicts

            # 保存到数据库
            self.repository.update(paper_id, update_data)

            logger.info(f"移动章节成功: {section_id} {direction} 在论文 {paper_id}")
            return True

        except Exception as e:
            logger.error(f"移动章节失败: {e}")
            raise DatabaseError(f"移动章节失败: {e}")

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
    
    def create_section_with_position(self, actor: Actor, paper_id: ID,
                                   section_id: str, section_data: Dict[str, Any],
                                   position: Optional[int] = None,
                                   is_appendix: bool = False) -> Section:
        """
        创建带位置的章节

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID（前端生成的UUID）
            section_data: 章节数据
            position: 插入位置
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
            section = Section(
                id=ID(section_id),
                number=section_data.get("number"),
                title=section_data.get("title", ""),
                title_zh=section_data.get("title_zh"),
                blocks=[]
            )

            # 验证章节
            self._validate_section(section)

            # 获取目标章节列表
            content = paper.content
            target_sections = content.appendix_sections if is_appendix else content.sections

            # 在指定位置插入章节
            if position is None or position >= len(target_sections):
                target_sections.append(section)
            else:
                target_sections.insert(position, section)

            # 准备更新数据
            update_data = {
                "updatedAt": now_iso()
            }

            # 更新完整的sections数组到数据库
            if is_appendix:
                # 将appendix_sections转换为字典列表
                appendix_sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in target_sections]
                update_data["content.appendix_sections"] = appendix_sections_dicts
            else:
                # 将sections转换为字典列表
                sections_dicts = [s.model_dump() if hasattr(s, 'model_dump') else s for s in target_sections]
                update_data["content.sections"] = sections_dicts

            # 保存到数据库
            self.repository.update(paper_id, update_data)

            logger.info(f"创建带位置的章节成功: {section.id} 到论文 {paper_id}")
            return section

        except Exception as e:
            logger.error(f"创建带位置的章节失败: {e}")
            raise DatabaseError(f"创建带位置的章节失败: {e}")