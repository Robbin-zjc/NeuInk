"""
笔记仓库实现

功能：
- BlockNote CRUD操作
- GlobalNote CRUD操作
- 按论文查询笔记
- 按块查询笔记

使用规范：
- 继承BaseRepository
- 使用MongoDB存储
- 支持软删除
"""

from typing import Optional, List, Dict, Any
from app.core.typing import ID
from app.domain.notes.models import BlockNote, GlobalNote
from .base_repository import BaseRepository


def parse_inline_node(node_dict: Dict[str, Any]):
    """解析InlineNode字典为对应的模型对象"""
    from app.domain.papers.models import (
        TextNode, LinkNode, InlineMathNode, CitationNode,
        FigureRefNode, TableRefNode, SectionRefNode,
        EquationRefNode, FootnoteNode
    )

    node_type = node_dict.get("type", "text")

    # 根据类型创建对应的节点对象
    if node_type == "text":
        return TextNode(**node_dict)
    elif node_type == "link":
        return LinkNode(**node_dict)
    elif node_type == "inline-math":
        return InlineMathNode(**node_dict)
    elif node_type == "citation":
        return CitationNode(**node_dict)
    elif node_type == "figure-ref":
        return FigureRefNode(**node_dict)
    elif node_type == "table-ref":
        return TableRefNode(**node_dict)
    elif node_type == "section-ref":
        return SectionRefNode(**node_dict)
    elif node_type == "equation-ref":
        return EquationRefNode(**node_dict)
    elif node_type == "footnote":
        return FootnoteNode(**node_dict)
    else:
        # 默认为文本节点
        return TextNode(type="text", content=node_dict.get("text", ""))


class BlockNoteRepository(BaseRepository[BlockNote]):
    """块级笔记仓库"""

    collection_name = "BlockNotes"

    def _to_domain(self, doc: Dict[str, Any]) -> BlockNote:
        """将数据库文档转换为域模型"""
        if not doc:
            return None

        return BlockNote(
            id=ID(doc.get("id")),
            user_id=ID(doc.get("userId")),
            user_paper_id=ID(doc.get("userPaperId")),
            block_id=ID(doc.get("blockId")),
            content=[parse_inline_node(node) for node in doc.get("content", [])],
            created_at=doc.get("createdAt"),
            updated_at=doc.get("updatedAt"),
            deleted_at=doc.get("deletedAt"),
            extra=doc.get("extra")
        )
    
    def _to_doc(self, entity: BlockNote) -> Dict[str, Any]:
        """将域模型转换为数据库文档"""
        doc = {
            "id": str(entity.id),
            "userId": str(entity.user_id),
            "userPaperId": str(entity.user_paper_id),
            "blockId": str(entity.block_id),
            "content": [node.model_dump() for node in entity.content],
            "createdAt": entity.created_at,
            "updatedAt": entity.updated_at,
            "extra": entity.extra
        }
        # 只在 deletedAt 不为 None 时才添加到文档中
        if entity.deleted_at is not None:
            doc["deletedAt"] = entity.deleted_at
        return doc
    
    def find_by_paper_id(self, user_paper_id: ID) -> List[BlockNote]:
        """查询论文的所有块级笔记"""
        docs = self.collection.find({
            "userPaperId": str(user_paper_id),
            "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}]
        })
        return [self._to_domain(doc) for doc in docs]

    def find_by_block_id(self, block_id: ID) -> Optional[BlockNote]:
        """查询指定块的笔记"""
        doc = self.collection.find_one({
            "blockId": str(block_id),
            "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}]
        })
        return self._to_domain(doc) if doc else None

    def debug_find_by_id(self, note_id: ID):
        """调试用：直接查询数据库中的文档"""
        import logging
        logger = logging.getLogger(__name__)

        # 查询所有文档
        all_docs = list(self.collection.find())
        logger.info(f"[DEBUG] BlockNotes 集合中的所有文档数: {len(all_docs)}")

        # 列出所有笔记ID
        logger.info(f"[DEBUG] 所有笔记ID:")
        for doc in all_docs:
            logger.info(f"[DEBUG]   - id={doc.get('id')}, deletedAt={doc.get('deletedAt')}")

        # 查询特定ID
        logger.info(f"[DEBUG] 查询ID: {note_id}")
        doc = self.collection.find_one({"id": str(note_id)})
        logger.info(f"[DEBUG] 按 id 查询BlockNote: {doc is not None}")
        if doc:
            logger.info(f"[DEBUG] 文档存在: id={doc.get('id')}, deletedAt={doc.get('deletedAt')}")

        # 查询指定ID的所有版本（包括已删除）
        docs = list(self.collection.find({"id": str(note_id)}))
        logger.info(f"[DEBUG] 按 id 查询（包括已删除）: {len(docs)} 个文档")


class GlobalNoteRepository(BaseRepository[GlobalNote]):
    """全局笔记仓库"""

    collection_name = "GlobalNotes"

    def _to_domain(self, doc: Dict[str, Any]) -> GlobalNote:
        """将数据库文档转换为域模型"""
        if not doc:
            return None

        return GlobalNote(
            id=ID(doc.get("id")),
            user_id=ID(doc.get("userId")),
            user_paper_id=ID(doc.get("userPaperId")),
            title=doc.get("title"),
            content=[parse_inline_node(node) for node in doc.get("content", [])],
            created_at=doc.get("createdAt"),
            updated_at=doc.get("updatedAt"),
            deleted_at=doc.get("deletedAt"),
            extra=doc.get("extra")
        )
    
    def _to_doc(self, entity: GlobalNote) -> Dict[str, Any]:
        """将域模型转换为数据库文档"""
        doc = {
            "id": str(entity.id),
            "userId": str(entity.user_id),
            "userPaperId": str(entity.user_paper_id),
            "title": entity.title,
            "content": [node.model_dump() for node in entity.content],
            "createdAt": entity.created_at,
            "updatedAt": entity.updated_at,
            "extra": entity.extra
        }
        # 只在 deletedAt 不为 None 时才添加到文档中
        if entity.deleted_at is not None:
            doc["deletedAt"] = entity.deleted_at
        return doc
    
    def find_by_paper_id(self, user_paper_id: ID) -> List[GlobalNote]:
        """查询论文的所有全局笔记"""
        docs = self.collection.find({
            "userPaperId": str(user_paper_id),
            "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}]
        }).sort("createdAt", 1)
        return [self._to_domain(doc) for doc in docs]

    def debug_find_by_id(self, note_id: ID):
        """调试用：直接查询数据库中的文档"""
        import logging
        logger = logging.getLogger(__name__)

        # 查询所有文档
        all_docs = list(self.collection.find())
        logger.info(f"[DEBUG] GlobalNotes 集合中的所有文档数: {len(all_docs)}")

        # 列出所有笔记ID
        logger.info(f"[DEBUG] 所有笔记ID:")
        for doc in all_docs:
            logger.info(f"[DEBUG]   - id={doc.get('id')}, deletedAt={doc.get('deletedAt')}")

        # 查询特定ID
        logger.info(f"[DEBUG] 查询ID: {note_id}")
        doc = self.collection.find_one({"id": str(note_id)})
        logger.info(f"[DEBUG] 按 id 查询GlobalNote: {doc is not None}")
        if doc:
            logger.info(f"[DEBUG] 文档存在: id={doc.get('id')}, deletedAt={doc.get('deletedAt')}")

        # 查询指定ID的所有版本（包括已删除）
        docs = list(self.collection.find({"id": str(note_id)}))
        logger.info(f"[DEBUG] 按 id 查询（包括已删除）: {len(docs)} 个文档")

