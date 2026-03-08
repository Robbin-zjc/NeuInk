"""
论文块翻译服务：专门处理论文块的快速翻译功能

功能：
- 单个论文块的快速翻译
- 支持多种块类型的翻译
- 保留公式和特殊格式

使用规范：
- 专注于单个块的翻译操作
- 不保存翻译结果，由前端决定
- 完整的错误处理和日志记录
"""

from typing import List, Dict, Any
import logging

from app.core.typing import ID, Actor
from app.domain.papers.models import (
    Section, Block, InlineNode
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError
)

logger = logging.getLogger(__name__)


class BlockTranslationService:
    """单个块快速翻译服务"""

    def __init__(self, repository: BasePaperRepository):
        self.repository = repository

    def translate_block(
        self,
        actor: Actor,
        paper_id: ID,
        block_id: ID,
        source_lang: str = 'en',
        target_lang: str = 'zh'
    ) -> Dict[str, Any]:
        """
        快速翻译单个块

        Args:
            actor: 当前操作者
            paper_id: 论文ID
            block_id: 块ID
            source_lang: 源语言
            target_lang: 目标语言

        Returns:
            翻译后的块数据（不保存，由前端决定）
        """
        # 权限检查
        if not actor:
            raise AuthenticationError("用户未认证")

        # 获取论文
        paper = self.repository.find_by_id(paper_id)
        if not paper:
            raise NotFoundError(f"论文不存在: {paper_id}")

        # 检查权限：管理员可以翻译所有论文
        is_admin = getattr(actor, "role", None) in ["system-admin", "library-admin"]

        # 对于用户论文，检查是否是论文所有者
        is_owner = False
        if hasattr(paper, 'user_id'):
            is_owner = str(getattr(paper, 'user_id', None)) == actor.id

        if not is_admin and not is_owner:
            raise AuthorizationError("没有权限翻译此论文")

        # 查找块
        block = None
        section_id = None
        for section in paper.content.sections:
            for b in section.blocks:
                if b.id == block_id:
                    block = b
                    section_id = section.id
                    break
            if block:
                break

        if not block:
            raise NotFoundError(f"块不存在: {block_id}")

        # 根据块类型翻译
        translated_content = self._translate_block_by_type(block, source_lang, target_lang)

        # 返回翻译结果
        return {
            'id': str(block.id),
            'type': block.type,
            'translated_content': translated_content,
            'section_id': str(section_id)
        }

    def _translate_block_by_type(self, block: Block, source_lang: str, target_lang: str) -> Dict[str, Any]:
        """根据块类型翻译内容"""
        from app.services.llm_service import get_llm_service

        llm = get_llm_service()
        block_type = block.type

        # 提取需要翻译的文本
        text_to_translate = self._extract_translatable_text(block, source_lang)

        if not text_to_translate:
            return {}

        # 调用LLM翻译
        translated_text = llm.translate_text(
            text=text_to_translate,
            source_lang=source_lang,
            target_lang=target_lang,
            model='glm-4-flash'  # 使用快速模型
        )

        # 构造翻译后的内容
        return self._build_translated_content(block, translated_text, target_lang)

    def _extract_translatable_text(self, block: Block, source_lang: str) -> str:
        """提取块中需要翻译的文本"""
        block_type = block.type

        if block_type in ['paragraph', 'heading', 'quote']:
            # 段落、标题、引用：翻译content
            content = getattr(block, 'content', None)
            if content and hasattr(content, source_lang):
                nodes = getattr(content, source_lang, [])
                return self._inline_nodes_to_text(nodes)

        elif block_type == 'figure':
            # 图片：翻译caption和description
            texts = []
            caption = getattr(block, 'caption', None)
            if caption and hasattr(caption, source_lang):
                nodes = getattr(caption, source_lang, [])
                caption_text = self._inline_nodes_to_text(nodes)
                if caption_text:
                    texts.append(f"Caption: {caption_text}")

            description = getattr(block, 'description', None)
            if description and hasattr(description, source_lang):
                nodes = getattr(description, source_lang, [])
                desc_text = self._inline_nodes_to_text(nodes)
                if desc_text:
                    texts.append(f"Description: {desc_text}")

            return "\n".join(texts)

        elif block_type == 'table':
            # 表格：翻译caption
            caption = getattr(block, 'caption', None)
            if caption and hasattr(caption, source_lang):
                nodes = getattr(caption, source_lang, [])
                return self._inline_nodes_to_text(nodes)

        elif block_type in ['ordered_list', 'unordered_list']:
            # 列表：翻译每个item
            items = getattr(block, 'items', [])
            texts = []
            for item in items:
                content = getattr(item, 'content', None)
                if content and hasattr(content, source_lang):
                    nodes = getattr(content, source_lang, [])
                    text = self._inline_nodes_to_text(nodes)
                    if text:
                        texts.append(text)
            return "\n".join(texts)

        return ""

    def _inline_nodes_to_text(self, nodes: List[InlineNode]) -> str:
        """将InlineNode列表转换为纯文本，保留公式标记"""
        texts = []
        for node in nodes:
            if node.type == 'text':
                texts.append(node.content)
            elif node.type == 'inline-math':
                # 保留公式，用特殊标记包裹
                texts.append(f"$$MATH:{node.latex}$$")
            elif node.type == 'link':
                # 递归处理链接内容
                if hasattr(node, 'children'):
                    texts.append(self._inline_nodes_to_text(node.children))
        return "".join(texts)

    def _build_translated_content(self, block: Block, translated_text: str, target_lang: str) -> Dict[str, Any]:
        """构造翻译后的内容结构"""
        block_type = block.type

        # 将翻译后的文本转换回InlineNode
        translated_nodes = self._text_to_inline_nodes(translated_text)

        if block_type in ['paragraph', 'heading', 'quote']:
            return {target_lang: translated_nodes}

        elif block_type == 'figure':
            # 分离caption和description
            lines = translated_text.split("\n")
            result = {}
            for line in lines:
                if line.startswith("Caption:"):
                    result['caption'] = {target_lang: self._text_to_inline_nodes(line[8:].strip())}
                elif line.startswith("Description:"):
                    result['description'] = {target_lang: self._text_to_inline_nodes(line[12:].strip())}
            return result

        elif block_type == 'table':
            return {'caption': {target_lang: translated_nodes}}

        elif block_type in ['ordered_list', 'unordered_list']:
            lines = translated_text.split("\n")
            items = []
            for line in lines:
                if line.strip():
                    items.append({'content': {target_lang: self._text_to_inline_nodes(line.strip())}})
            return {'items': items}

        return {}

    def _text_to_inline_nodes(self, text: str) -> List[Dict[str, Any]]:
        """将文本转换为InlineNode列表，处理公式"""
        import re
        nodes = []

        # 分割文本和公式
        parts = re.split(r'\$\$MATH:(.*?)\$\$', text)

        for i, part in enumerate(parts):
            if i % 2 == 0:
                # 普通文本
                if part:
                    nodes.append({'type': 'text', 'content': part})
            else:
                # 公式
                nodes.append({'type': 'inline-math', 'latex': part})

        return nodes