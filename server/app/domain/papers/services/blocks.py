"""
论文内容块管理服务：专门处理论文内容块的增删改查

功能：
- 内容块的创建、更新、删除
- 块顺序调整
- 块内容验证
- 块与章节的关联管理
- 解析块的特殊处理

使用规范：
- 继承BasePaperService类
- 专注于块操作，不涉及其他内容管理
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any, Union
import logging

from app.core.typing import ID, Actor
from app.core.utils import now_iso
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PaperContent, Section, Block, InlineNode,
    ParagraphBlock, HeadingBlock, FigureBlock, TableBlock,
    MathBlock, CodeBlock, OrderedListBlock, UnorderedListBlock,
    QuoteBlock, DividerBlock, ParseBlock, ParseBlockStatus,
    PaperMetadata, Author
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError,
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class PaperBlockService(BasePaperService):
    """论文内容块管理服务类"""
    
    def __init__(self, repository: BasePaperRepository = None):
        """
        初始化论文内容块服务
        
        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        super().__init__(repository)
    
    def get_block(self, actor: Actor, paper_id: ID, 
                 section_id: ID, block_id: ID) -> Block:
        """
        获取内容块详情
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            
        返回:
            Block: 内容块对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取章节
        section = self._get_section_with_permission_check(actor, paper_id, section_id)
        
        # 查找块
        block = self._find_block_in_section(section, block_id)
        if not block:
            raise NotFoundError(f"内容块不存在: {block_id}")
        
        return block
    
    def create_block(self, actor: Actor, paper_id: ID, 
                    section_id: ID, block_data: Dict[str, Any],
                    position: Optional[int] = None) -> Block:
        """
        创建新内容块
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_data: 块数据
            position: 插入位置（None表示末尾）
            
        返回:
            Block: 新创建的内容块对象
            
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
            
            # 创建新块
            block = self._create_block_from_data(block_data)
            
            # 验证块
            self._validate_block(block)
            
            # 插入块
            if position is None or position >= len(section.blocks):
                section.blocks.append(block)
            else:
                section.blocks.insert(position, block)
            
            # 使用仓库的块添加方法
            block_dict = block.model_dump()
            self.repository.add_block(paper_id, section_id, block_dict, position)
            
            logger.info(f"创建内容块成功: {block.id} 到章节 {section_id}")
            return block
            
        except Exception as e:
            logger.error(f"创建内容块失败: {e}")
            raise DatabaseError(f"创建内容块失败: {e}")
    
    def update_block(self, actor: Actor, paper_id: ID, 
                    section_id: ID, block_id: ID,
                    block_updates: Dict[str, Any]) -> Block:
        """
        更新内容块
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            block_updates: 块更新数据
            
        返回:
            Block: 更新后的内容块对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找章节和块
            section = self._find_section_in_content(paper.content, section_id)
            if not section:
                raise NotFoundError(f"章节不存在: {section_id}")
            
            block = self._find_block_in_section(section, block_id)
            if not block:
                raise NotFoundError(f"内容块不存在: {block_id}")
            
            # 应用更新
            for key, value in block_updates.items():
                if hasattr(block, key):
                    setattr(block, key, value)
                else:
                    logger.warning(f"未知的块字段: {key}")
            
            # 验证块
            self._validate_block(block)
            
            # 使用仓库的块更新方法
            block_updates_dict = {k: v for k, v in block_updates.items() if hasattr(block, k)}
            self.repository.update_block(paper_id, section_id, block_id, block_updates_dict)
            
            logger.info(f"更新内容块成功: {block_id}")
            return block
            
        except Exception as e:
            logger.error(f"更新内容块失败: {e}")
            raise DatabaseError(f"更新内容块失败: {e}")
    
    def delete_block(self, actor: Actor, paper_id: ID, 
                    section_id: ID, block_id: ID) -> bool:
        """
        删除内容块
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找章节
            section = self._find_section_in_content(paper.content, section_id)
            if not section:
                raise NotFoundError(f"章节不存在: {section_id}")
            
            # 查找并删除块
            block_found = False
            for i, block in enumerate(section.blocks):
                if block.id == block_id:
                    del section.blocks[i]
                    block_found = True
                    break
            
            if not block_found:
                raise NotFoundError(f"内容块不存在: {block_id}")
            
            # 使用仓库的块删除方法
            self.repository.delete_block(paper_id, section_id, block_id)
            
            logger.info(f"删除内容块成功: {block_id}")
            return True
            
        except Exception as e:
            logger.error(f"删除内容块失败: {e}")
            raise DatabaseError(f"删除内容块失败: {e}")
    
    def reorder_blocks(self, actor: Actor, paper_id: ID, 
                      section_id: ID, block_ids: List[ID]) -> List[Block]:
        """
        重新排序内容块
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_ids: 块ID列表（新顺序）
            
        返回:
            List[Block]: 重新排序后的块列表
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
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
            
            # 验证所有块ID都存在
            existing_block_ids = {block.id for block in section.blocks}
            for block_id in block_ids:
                if block_id not in existing_block_ids:
                    raise NotFoundError(f"内容块不存在: {block_id}")
            
            # 重新排序
            block_map = {block.id: block for block in section.blocks}
            reordered_blocks = [block_map[block_id] for block_id in block_ids]
            
            # 更新章节块列表
            section.blocks = reordered_blocks
            
            # 更新论文时间戳
            self.repository.update(paper_id, {"updatedAt": now_iso()})
            
            logger.info(f"重新排序内容块成功: 章节 {section_id}")
            return reordered_blocks
            
        except Exception as e:
            logger.error(f"重新排序内容块失败: {e}")
            raise DatabaseError(f"重新排序内容块失败: {e}")
    
    def move_block(self, actor: Actor, paper_id: ID,
                   section_id: ID, block_id: ID, new_position: int) -> Block:
        """
        移动内容块到新位置

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            new_position: 新位置

        返回:
            Block: 移动后的块对象

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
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

            # 查找块
            block_index = None
            for i, block in enumerate(section.blocks):
                if block.id == block_id:
                    block_index = i
                    break

            if block_index is None:
                raise NotFoundError(f"内容块不存在: {block_id}")

            # 验证新位置
            if new_position < 0 or new_position >= len(section.blocks):
                raise ValidationError(f"无效的位置: {new_position}")

            # 移动块
            block = section.blocks.pop(block_index)
            section.blocks.insert(new_position, block)

            # 更新论文时间戳
            self.repository.update(paper_id, {"updatedAt": now_iso()})

            logger.info(f"移动内容块成功: {block_id} 到位置 {new_position}")
            return block

        except Exception as e:
            logger.error(f"移动内容块失败: {e}")
            raise DatabaseError(f"移动内容块失败: {e}")

    def move_block_direction(self, actor: Actor, paper_id: ID,
                            section_id: ID, block_id: ID, direction: str) -> bool:
        """
        移动内容块（上移或下移）

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            direction: 移动方向 ('up' 或 'down')

        返回:
            bool: 是否移动成功

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)

        if direction not in ('up', 'down'):
            raise ValidationError(f"无效的移动方向: {direction}")

        try:
            # 查找章节
            section = self._find_section_in_content(paper.content, section_id)
            if not section:
                raise NotFoundError(f"章节不存在: {section_id}")

            # 查找块
            block_index = None
            for i, block in enumerate(section.blocks):
                if block.id == block_id:
                    block_index = i
                    break

            if block_index is None:
                raise NotFoundError(f"内容块不存在: {block_id}")

            # 检查移动是否可行
            if direction == 'up' and block_index == 0:
                raise ValidationError("无法向上移动：已是第一个内容块")
            if direction == 'down' and block_index == len(section.blocks) - 1:
                raise ValidationError("无法向下移动：已是最后一个内容块")

            # 执行移动
            if direction == 'up':
                block = section.blocks.pop(block_index)
                section.blocks.insert(block_index - 1, block)
            else:  # down
                block = section.blocks.pop(block_index)
                section.blocks.insert(block_index + 1, block)

            # 准备更新数据
            update_data = {
                "updatedAt": now_iso()
            }

            # 将blocks转换为字典列表并更新到数据库
            blocks_dicts = [b.model_dump() if hasattr(b, 'model_dump') else b for b in section.blocks]

            # 构建MongoDB更新路径
            # 需要找到section在sections数组中的索引
            content = paper.content
            section_index = None
            for i, s in enumerate(content.sections):
                if s.id == section_id:
                    section_index = i
                    break

            if section_index is None:
                # 尝试在appendix_sections中查找
                for i, s in enumerate(content.appendix_sections):
                    if s.id == section_id:
                        section_index = i
                        update_data[f"content.appendix_sections.{section_index}.blocks"] = blocks_dicts
                        break
            else:
                update_data[f"content.sections.{section_index}.blocks"] = blocks_dicts

            # 更新数据库
            self.repository.update(paper_id, update_data)

            logger.info(f"移动内容块成功: {block_id} 方向 {direction}")
            return True

        except (NotFoundError, ValidationError) as e:
            # 这些异常直接抛出
            raise
        except Exception as e:
            logger.error(f"移动内容块失败: {e}")
            raise DatabaseError(f"移动内容块失败: {e}")
    
    def create_parse_block(self, actor: Actor, paper_id: ID, 
                          section_id: ID, source_text: str,
                          position: Optional[int] = None) -> ParseBlock:
        """
        创建解析块（用于LLM解析）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            source_text: 源文本
            position: 插入位置（None表示末尾）
            
        返回:
            ParseBlock: 新创建的解析块对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当章节不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 创建解析块数据
        parse_block_data = {
            "type": "parse-block",
            "source_text": source_text,
            "status": ParseBlockStatus.PENDING
        }
        
        # 调用通用创建方法
        return self.create_block(actor, paper_id, section_id, parse_block_data, position)
    
    def _get_section_with_permission_check(self, actor: Actor, paper_id: ID, section_id: ID) -> Section:
        """
        获取章节并进行权限检查
        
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
        content = self._get_paper_content_with_permission_check(actor, paper_id)
        section = self._find_section_in_content(content, section_id)
        if not section:
            raise NotFoundError(f"章节不存在: {section_id}")
        return section
    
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
    
    def _find_block_in_section(self, section: Section, block_id: ID) -> Optional[Block]:
        """
        在章节中查找块
        
        参数:
            section: 章节对象
            block_id: 块ID
            
        返回:
            Optional[Block]: 找到的块，如果不存在则返回None
        """
        for block in section.blocks:
            if block.id == block_id:
                return block
        return None
    
    def _create_block_from_data(self, block_data: Dict[str, Any]) -> Block:
        """
        根据数据创建块对象
        
        参数:
            block_data: 块数据
            
        返回:
            Block: 创建的块对象
            
        异常:
            ValidationError: 当数据无效时
        """
        block_type = block_data.get("type")
        if not block_type:
            raise ValidationError("块类型不能为空")
        
        # 生成ID
        from app.core.id import new_id
        block_id = block_data.get("id") or ID(new_id())
        
        # 根据类型创建不同的块
        if block_type == "heading":
            return HeadingBlock(
                id=block_id,
                level=block_data.get("level", 1),
                content=block_data.get("content"),
                number=block_data.get("number")
            )
        elif block_type == "paragraph":
            return ParagraphBlock(
                id=block_id,
                content=block_data.get("content"),
                align=block_data.get("align", "left")
            )
        elif block_type == "math":
            return MathBlock(
                id=block_id,
                latex=block_data.get("latex", ""),
                label=block_data.get("label"),
                number=block_data.get("number")
            )
        elif block_type == "figure":
            return FigureBlock(
                id=block_id,
                src=block_data.get("src", ""),
                alt=block_data.get("alt"),
                number=block_data.get("number"),
                caption=block_data.get("caption"),
                description=block_data.get("description"),
                width=block_data.get("width"),
                height=block_data.get("height"),
                uploaded_filename=block_data.get("uploaded_filename")
            )
        elif block_type == "table":
            return TableBlock(
                id=block_id,
                number=block_data.get("number"),
                caption=block_data.get("caption"),
                content=block_data.get("content", ""),
                description=block_data.get("description")
            )
        elif block_type == "code":
            return CodeBlock(
                id=block_id,
                language=block_data.get("language"),
                code=block_data.get("code", ""),
                caption=block_data.get("caption"),
                show_line_numbers=block_data.get("show_line_numbers", False)
            )
        elif block_type == "ordered-list":
            return OrderedListBlock(
                id=block_id,
                items=block_data.get("items", []),
                start=block_data.get("start", 1)
            )
        elif block_type == "unordered-list":
            return UnorderedListBlock(
                id=block_id,
                items=block_data.get("items", [])
            )
        elif block_type == "quote":
            return QuoteBlock(
                id=block_id,
                content=block_data.get("content"),
                author=block_data.get("author")
            )
        elif block_type == "divider":
            return DividerBlock(id=block_id)
        elif block_type == "parse-block":
            return ParseBlock(
                id=block_id,
                source_text=block_data.get("source_text", ""),
                status=block_data.get("status", ParseBlockStatus.PENDING),
                message=block_data.get("message"),
                candidate_blocks=block_data.get("candidate_blocks"),
                created_at=block_data.get("created_at"),
                updated_at=block_data.get("updated_at"),
                extra=block_data.get("extra")
            )
        else:
            raise ValidationError(f"不支持的块类型: {block_type}")
    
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
            if block.level < 1 or block.level > 6:
                raise ValidationError("标题级别必须在1-6之间")
        elif isinstance(block, FigureBlock):
            if not block.src:
                raise ValidationError("图片块必须包含源地址")
        elif isinstance(block, MathBlock):
            if not block.latex:
                raise ValidationError("数学公式块必须包含LaTeX代码")
        elif isinstance(block, CodeBlock):
            if not block.code:
                raise ValidationError("代码块必须包含代码")
        elif isinstance(block, ParseBlock):
            if not block.source_text:
                raise ValidationError("解析块必须包含源文本")
    
    def create_block_with_position_and_file(self, actor: Actor, paper_id: ID,
                                          section_id: ID, block_data: Dict[str, Any],
                                          position: Optional[int] = None,
                                          file=None) -> Block:
        """
        创建带位置的内容块，支持文件上传
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_data: 块数据
            position: 插入位置
            file: 上传的文件（可选）
            
        返回:
            Block: 新创建的内容块对象
            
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
            
            # 处理图片块特殊逻辑
            block_type = block_data.get("type")
            if block_type == "figure" and file:
                # 检查是否是有效的文件（不是空文件占位符）
                is_valid_file = (
                    file.filename and
                    file.filename != 'empty.txt' and
                    hasattr(file, 'read')
                )

                # 检查文件大小
                if is_valid_file and hasattr(file, 'seek'):
                    current_pos = file.tell()
                    file.seek(0, 2)  # 移到文件末尾
                    file_size = file.tell()
                    file.seek(current_pos)  # 回到原位置

                    if file_size == 0:
                        is_valid_file = False

                if is_valid_file:
                    # 处理图片上传 - 使用七牛云存储
                    from app.infra.storage.file_tools import FileUploadTool
                    from app.core.id import new_id
                    import os

                    # 使用FileUploadTool，自动使用配置的存储类型（七牛云）
                    upload_tool = FileUploadTool()

                    # 获取文件扩展名
                    file_ext = os.path.splitext(file.filename)[1] if file.filename else '.png'
                    if not file_ext:
                        file_ext = '.png'

                    # 上传图片块图片
                    file_metadata = upload_tool.upload_file(
                        file_data=file.stream,
                        filename=file.filename or f"image_{new_id()}{file_ext}",
                        file_type='image',
                        paper_id=paper_id,
                        block_id=block_data.get('id'),
                        description=f"Figure block image for {block_data.get('type', 'figure')}"
                    )

                    # 更新块数据为完整的七牛云URL
                    block_data["src"] = file_metadata.url
                    block_data["uploaded_filename"] = file_metadata.filename
                    block_data["file_size"] = file_metadata.size
                    block_data["file_key"] = file_metadata.key  # 保存key用于后续删除
            
            # 创建新块
            block = self._create_block_from_data(block_data)
            
            # 验证块
            self._validate_block(block)
            
            # 使用仓库的块添加方法
            block_dict = block.model_dump()
            self.repository.add_block(paper_id, section_id, block_dict, position)
            
            logger.info(f"创建带位置的内容块成功: {block.id} 到章节 {section_id}")
            return block
            
        except Exception as e:
            logger.error(f"创建带位置的内容块失败: {e}")
            raise DatabaseError(f"创建带位置的内容块失败: {e}")
    
    def update_block_with_file(self, actor: Actor, paper_id: ID,
                               section_id: ID, block_id: ID,
                               block_updates: Dict[str, Any],
                               file=None) -> Block:
        """
        更新内容块，支持文件更新
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            section_id: 章节ID
            block_id: 块ID
            block_updates: 块更新数据
            file: 上传的文件（可选）
            
        返回:
            Block: 更新后的内容块对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当块不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找章节和块
            section = self._find_section_in_content(paper.content, section_id)
            if not section:
                raise NotFoundError(f"章节不存在: {section_id}")
            
            block = self._find_block_in_section(section, block_id)
            if not block:
                raise NotFoundError(f"内容块不存在: {block_id}")
            
            # 处理图片块特殊逻辑
            if hasattr(block, 'type') and block.type == "figure" and file:
                # 检查是否是有效的文件（不是空文件占位符）
                is_valid_file = (
                    file.filename and
                    file.filename != 'empty.txt' and
                    hasattr(file, 'read')
                )

                # 检查文件大小
                if is_valid_file and hasattr(file, 'seek'):
                    current_pos = file.tell()
                    file.seek(0, 2)  # 移到文件末尾
                    file_size = file.tell()
                    file.seek(current_pos)  # 回到原位置

                    if file_size == 0:
                        is_valid_file = False

                if is_valid_file:
                    # 处理图片更新 - 使用七牛云存储
                    from app.infra.storage.file_tools import FileUploadTool
                    from app.core.id import new_id
                    import os

                    # 使用FileUploadTool，自动使用配置的存储类型（七牛云）
                    upload_tool = FileUploadTool()

                    # 获取文件扩展名
                    file_ext = os.path.splitext(file.filename)[1] if file.filename else '.png'
                    if not file_ext:
                        file_ext = '.png'

                    # 上传图片块图片
                    file_metadata = upload_tool.upload_file(
                        file_data=file.stream,
                        filename=file.filename or f"image_{new_id()}{file_ext}",
                        file_type='image',
                        paper_id=paper_id,
                        block_id=block_id,
                        description="Figure block image"
                    )

                    # 更新块数据为完整的七牛云URL
                    block_updates["src"] = file_metadata.url
                    block_updates["uploaded_filename"] = file_metadata.filename
                    block_updates["file_size"] = file_metadata.size
                    block_updates["file_key"] = file_metadata.key  # 保存key用于后续删除

                    # 重置文件指针
                    if hasattr(file, 'seek'):
                        file.seek(0)
            
            # 使用仓库的块更新方法
            self.repository.update_block(paper_id, section_id, block_id, block_updates)
            
            logger.info(f"更新内容块成功: {block_id}")
            return block
            
        except Exception as e:
            logger.error(f"更新内容块失败: {e}")
            raise DatabaseError(f"更新内容块失败: {e}")