"""
笔记服务层

功能：
- 块级笔记管理
- 全局笔记管理
- 权限验证

使用规范：
- 操作前验证用户权限
- 自动更新论文的笔记计数
- 返回规范化的数据结构
"""

from typing import Optional, List, Dict, Any
import logging
from app.core.typing import ID
from app.core.id import new_id
from app.core.utils import now_iso
from app.core.errors import NotFoundError, AuthorizationError, ValidationError
from app.domain.notes.models import BlockNote, GlobalNote
from app.infra.db.notes_repository import BlockNoteRepository, GlobalNoteRepository, parse_inline_node

logger = logging.getLogger(__name__)


class NotesService:
    """笔记服务"""

    def __init__(self):
        self.block_note_repo = BlockNoteRepository()
        self.global_note_repo = GlobalNoteRepository()

    # ========== BlockNote 相关操作 ==========

    def create_block_note(
        self,
        user_id: ID,
        user_paper_id: ID,
        block_id: ID,
        content: List[Dict[str, Any]]
    ) -> BlockNote:
        """创建块级笔记"""
        logger.info(f"创建块级笔记: 用户={user_id}, 论文={user_paper_id}, 块={block_id}")

        # 验证内容不为空
        if not content:
            raise ValidationError("笔记内容不能为空")

        logger.debug(f"原始内容数据: {content}")

        # 转换为InlineNode对象
        inline_nodes = [parse_inline_node(node) for node in content]

        logger.debug(f"解析后的InlineNode数量: {len(inline_nodes)}")

        # 创建笔记
        note = BlockNote(
            id=ID(new_id()),
            user_id=user_id,
            user_paper_id=user_paper_id,
            block_id=block_id,
            content=inline_nodes,
            created_at=now_iso(),
            updated_at=now_iso()
        )

        logger.info(f"BlockNote对象创建: ID={note.id}")

        # 保存到数据库
        saved_id = self.block_note_repo.insert(note)
        logger.info(f"块级笔记已保存到数据库: ID={saved_id}")

        return note
    
    def update_block_note(
        self,
        note_id: ID,
        user_id: ID,
        content: Optional[List[Dict[str, Any]]] = None
    ) -> BlockNote:
        """更新块级笔记"""
        # 查询笔记
        note = self.block_note_repo.find_by_id(note_id)
        if not note:
            raise NotFoundError("笔记不存在")

        # 验证权限
        if str(note.user_id) != str(user_id):
            raise AuthorizationError("无权限修改此笔记")

        # 构建更新数据
        updates = {}

        if content is not None:
            if not content:
                raise ValidationError("笔记内容不能为空")
            # 转换为InlineNode对象
            inline_nodes = [parse_inline_node(node) for node in content]
            updates["content"] = [node.model_dump() for node in inline_nodes]

        # 更新 - 使用数据库中的字段名
        if updates:
            self.block_note_repo.update(note_id, updates)

        return self.block_note_repo.find_by_id(note_id)
    
    def delete_block_note(self, note_id: ID, user_id: ID) -> bool:
        """删除块级笔记"""
        logger.info(f"删除块级笔记: note_id={note_id}, user_id={user_id}")

        # 查询笔记
        note = self.block_note_repo.find_by_id(note_id)
        logger.debug(f"块级笔记查询结果: {note}")

        if not note:
            logger.warning(f"块级笔记不存在: {note_id}")
            raise NotFoundError("笔记不存在")

        # 验证权限
        if str(note.user_id) != str(user_id):
            logger.warning(f"无权限删除块级笔记: note.user_id={note.user_id}, user_id={user_id}")
            raise AuthorizationError("无权限删除此笔记")

        result = self.block_note_repo.delete(note_id)
        logger.info(f"块级笔记删除结果: {result}")
        return result
    
    def get_block_note(self, block_id: ID, user_id: ID) -> Optional[BlockNote]:
        """获取指定块的笔记"""
        note = self.block_note_repo.find_by_block_id(block_id)
        
        # 验证权限
        if note and str(note.user_id) != str(user_id):
            raise AuthorizationError("无权限访问此笔记")
        
        return note
    
    def get_paper_block_notes(self, user_paper_id: ID, user_id: ID) -> List[BlockNote]:
        """获取论文的所有块级笔记"""
        notes = self.block_note_repo.find_by_paper_id(user_paper_id)
        
        # 只返回属于当前用户的笔记
        return [note for note in notes if str(note.user_id) == str(user_id)]
    
    # ========== GlobalNote 相关操作 ==========
    
    def create_global_note(
        self,
        user_id: ID,
        user_paper_id: ID,
        content: List[Dict[str, Any]],
        title: Optional[str] = None
    ) -> GlobalNote:
        """创建全局笔记"""
        logger.info(f"创建全局笔记: 用户={user_id}, 论文={user_paper_id}, 标题={title}")

        # 验证内容不为空
        if not content:
            raise ValidationError("笔记内容不能为空")

        logger.debug(f"原始内容数据: {content}")

        # 转换为InlineNode对象
        inline_nodes = [parse_inline_node(node) for node in content]

        logger.debug(f"解析后的InlineNode数量: {len(inline_nodes)}")

        # 创建笔记
        note = GlobalNote(
            id=ID(new_id()),
            user_id=user_id,
            user_paper_id=user_paper_id,
            title=title,
            content=inline_nodes,
            created_at=now_iso(),
            updated_at=now_iso()
        )

        logger.info(f"GlobalNote对象创建: ID={note.id}")

        # 保存到数据库
        saved_id = self.global_note_repo.insert(note)
        logger.info(f"全局笔记已保存到数据库: ID={saved_id}")

        return note

    def update_global_note(
        self,
        note_id: ID,
        user_id: ID,
        content: Optional[List[Dict[str, Any]]] = None,
        title: Optional[str] = None
    ) -> GlobalNote:
        """更新全局笔记"""
        # 查询笔记
        note = self.global_note_repo.find_by_id(note_id)
        if not note:
            raise NotFoundError("笔记不存在")

        # 验证权限
        if str(note.user_id) != str(user_id):
            raise AuthorizationError("无权限修改此笔记")

        # 构建更新数据
        updates = {}

        if content is not None:
            if not content:
                raise ValidationError("笔记内容不能为空")
            inline_nodes = [parse_inline_node(node) for node in content]
            updates["content"] = [node.model_dump() for node in inline_nodes]

        if title is not None:
            updates["title"] = title

        # 更新
        if updates:
            self.global_note_repo.update(note_id, updates)

        return self.global_note_repo.find_by_id(note_id)

    def delete_global_note(self, note_id: ID, user_id: ID) -> bool:
        """删除全局笔记"""
        logger.info(f"删除全局笔记: note_id={note_id}, user_id={user_id}")

        # 调试：打印数据库中的文档
        self.global_note_repo.debug_find_by_id(note_id)

        # 查询笔记
        note = self.global_note_repo.find_by_id(note_id)
        logger.debug(f"全局笔记查询结果: {note}")

        if not note:
            logger.warning(f"全局笔记不存在: {note_id}")
            raise NotFoundError("笔记不存在")

        # 验证权限
        if str(note.user_id) != str(user_id):
            logger.warning(f"无权限删除全局笔记: note.user_id={note.user_id}, user_id={user_id}")
            raise AuthorizationError("无权限删除此笔记")

        result = self.global_note_repo.delete(note_id)
        logger.info(f"全局笔记删除结果: {result}")
        return result

    def get_global_note(self, note_id: ID, user_id: ID) -> Optional[GlobalNote]:
        """获取全局笔记"""
        note = self.global_note_repo.find_by_id(note_id)

        if not note:
            return None

        # 验证权限
        if str(note.user_id) != str(user_id):
            raise AuthorizationError("无权限访问此笔记")

        return note

    def get_paper_global_notes(self, user_paper_id: ID, user_id: ID) -> List[GlobalNote]:
        """获取论文的所有全局笔记"""
        notes = self.global_note_repo.find_by_paper_id(user_paper_id)

        # 只返回属于当前用户的笔记
        return [note for note in notes if str(note.user_id) == str(user_id)]

