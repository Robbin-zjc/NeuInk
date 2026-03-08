"""
论文解析完成 API

功能：
- 接收用户标记的 section 和参考文献信息
- 根据 content_list.json 生成最终的论文结构
- 标记论文为解析完成状态

本版本修复点：
1) 输出结构对齐你的 Paper 域模型（MultilingualText / TextNode.content / InlineMathNode.latex 等）
2) 英文统一写入 content.en，zh 为空
3) 行内元素仅处理行内公式：$...$ 与 \( ... \)，拆成 TextNode + InlineMathNode
4) equation 块 -> MathBlock：字段 latex 且去掉 $$...$$ 包裹
5) 参考文献支持：有编号/无编号、带换行/不带换行、编号+换行混合
   - 按 [数字] 分块优先；否则按行拆；兜底整段一条
   - content 会去掉 [26] 这类编号
"""

import json
import logging
import re
from typing import List, Dict, Any, Optional

from flask import Blueprint, request
from app.api.v1.schemas import BaseResponse, ErrorResponse
from app.auth.decorators import login_required
from app.core.errors import NotFoundError, ValidationError, AuthenticationError
from app.core.typing import ID
from app.core.utils import now_iso
from app.core.id import new_id
from app.auth.context import get_current_actor
from app.domain.users.models import UserRole

logger = logging.getLogger(__name__)


# ------------------------- math helpers -------------------------

def _strip_math_delimiters(latex: str) -> str:
    """去掉 $$...$$ / $...$ / \\(...\\) / \\[...\\] 的外层包裹，仅保留裸 LaTeX。"""
    if not latex:
        return ""
    s = latex.strip()

    # $$ ... $$
    s = re.sub(r"^\s*\$\$\s*", "", s)
    s = re.sub(r"\s*\$\$\s*$", "", s)

    # \[ ... \]
    s = re.sub(r"^\s*\\\[\s*", "", s)
    s = re.sub(r"\s*\\\]\s*$", "", s)

    # \( ... \)
    s = re.sub(r"^\s*\\\(\s*", "", s)
    s = re.sub(r"\s*\\\)\s*$", "", s)

    # $ ... $（只在首尾都出现时才剥离，避免段落里多处 $...$ 被误剥离）
    if s.startswith("$") and s.endswith("$") and len(s) >= 2:
        s = s[1:-1].strip()

    return s.strip()


_INLINE_MATH_PATTERN = re.compile(r"(\$[^$]+\$|\\\([^)]*\\\))", re.DOTALL)


def _text_node(content: str) -> Dict[str, Any]:
    return {"type": "text", "content": content}


def _inline_math_node(latex: str) -> Dict[str, Any]:
    return {"type": "inline-math", "latex": latex}


def _multilingual_en(nodes: Optional[List[Dict[str, Any]]]) -> Dict[str, Any]:
    return {"en": nodes or None, "zh": None}


def _parse_inline_math_only(text: str) -> List[Dict[str, Any]]:
    """
    将包含 $...$ 或 \( ... \) 的文本拆成 InlineNode 列表：
    - 普通文本 => TextNode(type=text, content=...)
    - 行内公式 => InlineMathNode(type=inline-math, latex=裸latex)
    仅处理行内公式，不处理链接/引用等其他行内节点。
    """
    if not text:
        return []

    parts = _INLINE_MATH_PATTERN.split(text)
    nodes: List[Dict[str, Any]] = []

    for part in parts:
        if not part:
            continue

        # $...$
        if part.startswith("$") and part.endswith("$") and len(part) >= 2:
            latex = _strip_math_delimiters(part)
            if latex:
                nodes.append(_inline_math_node(latex))
            continue

        # \( ... \)
        if part.startswith(r"\(") and part.endswith(r"\)"):
            latex = _strip_math_delimiters(part)
            if latex:
                nodes.append(_inline_math_node(latex))
            continue

        # 普通文本
        nodes.append(_text_node(part))

    # 合并相邻文本节点，减少碎片
    merged: List[Dict[str, Any]] = []
    for n in nodes:
        if merged and n["type"] == "text" and merged[-1]["type"] == "text":
            merged[-1]["content"] += n["content"]
        else:
            merged.append(n)

    # 去掉纯空白文本节点
    cleaned: List[Dict[str, Any]] = []
    for n in merged:
        if n["type"] == "text" and str(n.get("content", "")).strip() == "":
            continue
        cleaned.append(n)

    return cleaned


# ------------------------- section title helpers -------------------------

def _remove_section_numbering(title: str) -> str:
    """去掉 section 标题开头的编号，如 '1.' '1.1' 'I.' 'A.' '(1)' 等"""
    if not title:
        return ""
    # 匹配开头的各种编号格式：数字、罗马数字、字母（带或不带括号/点）
    # 1. 1.1 1.1.1 (1) [1] I. II. A. B. a. b. 等
    pattern = r"^[\[\(]?\s*(?:\d+(?:\.\d+)*|[IVXivx]+|[A-Za-z])[\.\)\]]\s*"
    return re.sub(pattern, "", title).strip()


# ------------------------- reference helpers -------------------------

_REF_NUM_FIND_RE = re.compile(r"\[\d+\]\s*")  # 文中出现的 [26]
_REF_NUM_BLOCK_RE = re.compile(r"\[(\d+)\]\s*(.+?)(?=\n?\s*\[\d+\]\s*|\Z)", re.DOTALL)


def _clean_reference_entry(entry: str) -> str:
    """轻度清洗：合并多空格，去掉多余换行，保持内容尽量原样。"""
    e = (entry or "").replace("\r\n", "\n").replace("\r", "\n").strip()
    # 把内部多行压成一行（避免 OCR 折行）
    e = re.sub(r"\s*\n\s*", " ", e)
    # 合并多空白
    e = re.sub(r"[ \t]{2,}", " ", e).strip()
    return e


def parse_references_text(ref_text: str) -> List[str]:
    """
    将参考文献文本拆分为多条条目，兼容：
    1) 有编号且有换行： [26] ...\n[27] ...
    2) 有编号但不换行： [26] ... [27] ...
    3) 无编号但有换行： 每行/每段一条
    4) 编号 + 换行混合：同样可拆（按 [数字] 分块优先）
    5) 纯一段：兜底当作一条
    返回：去掉编号后的每条 reference 字符串列表
    """
    if not ref_text:
        return []

    s = ref_text.strip()
    if not s:
        return []

    s = s.replace("\r\n", "\n").replace("\r", "\n")

    # A) 优先：按 [数字] 分块（兼容“有编号+换行/无换行/混合”）
    numbered_entries: List[str] = []
    for m in _REF_NUM_BLOCK_RE.finditer(s):
        entry = (m.group(2) or "").strip()
        if entry:
            numbered_entries.append(_clean_reference_entry(entry))
    if numbered_entries:
        return numbered_entries

    # B) 次优：如果出现多个 [数字]，但块匹配失败，则按 [数字] 分隔
    if len(_REF_NUM_FIND_RE.findall(s)) >= 2:
        parts = _REF_NUM_FIND_RE.split(s)
        parts = [p.strip() for p in parts if p.strip()]
        if parts:
            return [_clean_reference_entry(p) for p in parts]

    # C) 无编号：按非空行拆
    lines = [ln.strip() for ln in s.split("\n")]
    lines = [ln for ln in lines if ln]
    if len(lines) >= 2:
        return [_clean_reference_entry(ln) for ln in lines]

    # D) 兜底
    return [_clean_reference_entry(s)]


# ------------------------- main converters -------------------------

def parse_content_list_to_paper(
    content_list: list,
    section_indices: list,
    reference_indices: list,
    paper_id: str,
    qiniu_domain: str
) -> dict:
    sections: List[Dict[str, Any]] = []
    references: List[Dict[str, Any]] = []

    # 处理 section_indices - 可能是对象数组或数字数组
    if section_indices and isinstance(section_indices[0], dict):
        section_index_numbers = [item.get('index') for item in section_indices]
    else:
        section_index_numbers = section_indices

    # 处理参考文献 - 支持多个参考文献块
    ref_index_numbers = []
    if reference_indices:
        # 如果是对象数组，提取索引
        if reference_indices and isinstance(reference_indices[0], dict):
            ref_index_numbers = [item.get('index') for item in reference_indices]
        else:
            ref_index_numbers = reference_indices
        
        # 过滤 None / 非法索引
        ref_index_numbers = [i for i in ref_index_numbers if isinstance(i, int)]
        ref_index_numbers = sorted(ref_index_numbers)

    # 过滤 None / 非法索引
    section_index_numbers = [i for i in section_index_numbers if isinstance(i, int)]
    section_index_numbers = sorted(section_index_numbers)

    logger.info(f"📚 开始解析 section_indices={section_index_numbers}, ref_indices={ref_index_numbers}")

    # ------------------------- ✅ 新逻辑：把 section_indices 解释为区间 -------------------------
    # 前端约定：最后一个元素是 “最后一个 section 的最后一个 block”
    # 因此：若长度>=2，则 section 数 = len(indices)-1
    # 第 i 个 section：start = indices[i]，end = indices[i+1]-1（非最后）/ indices[i+1]（最后）
    ranges: List[tuple] = []

    if len(section_index_numbers) >= 2:
        # clamp 到 content_list 范围内
        max_idx = len(content_list) - 1 if content_list else -1
        clamped = []
        for x in section_index_numbers:
            if max_idx >= 0:
                clamped.append(max(0, min(x, max_idx)))
        # 去重但保持排序后的单调性（防止重复导致空区间）
        clamped = sorted(set(clamped))

        if len(clamped) >= 2:
            for i in range(len(clamped) - 1):
                start = clamped[i]
                next_marker = clamped[i + 1]

                if i < len(clamped) - 2:
                    end = next_marker - 1
                else:
                    # 最后一个 section：end 为最后 marker（inclusive）
                    end = next_marker

                if end < start:
                    continue
                ranges.append((start, end))

    # fallback：如果 ranges 为空，退回旧行为（每个索引一个 section）
    if not ranges:
        for idx in section_index_numbers:
            if 0 <= idx < len(content_list):
                ranges.append((idx, idx))

    logger.info(f"📚 解析得到 section ranges: {ranges}")

    # ------------------------- ✅ 按区间生成 sections -------------------------
    for i, (start_idx, end_idx) in enumerate(ranges):
        # section title 默认用 start block 的 text
        section_title = f"Section {i + 1}"
        if 0 <= start_idx < len(content_list):
            title_block = content_list[start_idx] or {}
            t = (title_block.get("text") or "").strip()
            if t:
                section_title = _remove_section_numbering(t)

        section_blocks: List[Dict[str, Any]] = []

        for blk_idx in range(start_idx, end_idx + 1):
            if blk_idx < 0 or blk_idx >= len(content_list):
                continue

            block = content_list[blk_idx] or {}
            block_type = block.get("type")
            logger.info(f"🔍 section[{i}] add block {blk_idx}: type={block_type}")

            # 跳过section标题块（第一个块），只将其作为标题，不作为内容块
            if blk_idx == start_idx:
                logger.info(f"🔍 section[{i}] 跳过标题块 {blk_idx}，仅用作section标题")
                continue

            try:
                converted_block = convert_content_block(block, paper_id, qiniu_domain)
                if converted_block:
                    section_blocks.append(converted_block)
            except Exception as e:
                logger.error(f"❌ 块 {blk_idx} 转换异常: {block_type} - 错误: {str(e)}")
                logger.debug(f"异常块详情: {block}")
                continue

        sections.append({
            "id": new_id(),
            "number": str(i + 1),
            "title": section_title,
            "title_zh": None,
            "blocks": section_blocks
        })

    # ✅ 参考文献块：支持多个参考文献块，使用 parse_references_text 拆成多条（支持编号/换行/混合）
    for ref_index in ref_index_numbers:
        if isinstance(ref_index, int) and 0 <= ref_index < len(content_list):
            ref_block = content_list[ref_index] or {}
            ref_type = ref_block.get('type')
            ref_text = (ref_block.get('text') or '').strip()

            if ref_type == 'text' and ref_text:
                entries = parse_references_text(ref_text)
                if not entries:
                    entries = [ref_text]

                for entry in entries:
                    references.append({
                        "id": new_id(),
                        "content": entry,
                        "authors": None,
                        "title": None,
                        "year": None,
                        "doi": None,
                        "url": None
                    })
            else:
                references.append({
                    "id": new_id(),
                    "content": f"[{(ref_type or 'UNKNOWN').upper()}] {ref_text if ref_text else 'Block content'}",
                    "authors": None,
                    "title": None,
                    "year": None,
                    "doi": None,
                    "url": None
                })

    return {
        "sections": sections,
        "references": references
    }

def convert_content_block(block: dict, paper_id: str, qiniu_domain: str) -> Optional[dict]:
    """
    将 content_list 中的块转换为论文块格式（对齐你的 Paper Block 模型）

    规则：
    - text -> heading/paragraph，content.en 里是 InlineNode 列表（仅拆行内公式）
    - equation -> math（latex 字段，去 $$ 包裹）
    - 其他类型按模型字段名对齐
    """
    if not block or not isinstance(block, dict):
        logger.warning(f"⚠️ 无效的块数据: {block}")
        return None

    block_type = block.get('type')
    if not block_type:
        logger.warning(f"⚠️ 块缺少type字段: {block}")
        return None

    try:
        if block_type == 'text':
            text_level = block.get('text_level', 0)
            text_content = (block.get('text') or '').strip()

            logger.info(
                f"🔍 处理文本块: 索引={block.get('index', 'unknown')}, "
                f"text_level={text_level}, content='{text_content[:50]}...'"
            )

            if not text_content:
                return None

            # heading
            if isinstance(text_level, int) and text_level >= 1:
                return {
                    "id": new_id(),
                    "type": "heading",
                    "level": text_level,
                    "content": _multilingual_en(_parse_inline_math_only(text_content)),
                    "number": None
                }

            # paragraph (text_level = 0 or not set)
            return {
                "id": new_id(),
                "type": "paragraph",
                "content": _multilingual_en(_parse_inline_math_only(text_content)),
                "align": "left"
            }

        elif block_type == 'image':
            img_path = (block.get('img_path') or '').strip()
            if not img_path:
                return None
            src = f"https://{qiniu_domain}/neuink/{paper_id}/{img_path}"

            caption_list = block.get('image_caption') or []
            caption_str = caption_list[0] if isinstance(caption_list, list) and caption_list else None

            return {
                "id": new_id(),
                "type": "figure",
                "src": src,
                "alt": None,
                "number": None,
                "caption": _multilingual_en(_parse_inline_math_only((caption_str or "").strip())) if caption_str else _multilingual_en(None),
                "description": None,
                "width": None,
                "height": None,
                "uploaded_filename": None
            }

        elif block_type == 'table':
            table_body = (block.get('table_body') or '').strip()
            caption_list = block.get('table_caption') or []
            caption_str = caption_list[0] if isinstance(caption_list, list) and caption_list else None

            if not table_body and not caption_str:
                return None

            return {
                "id": new_id(),
                "type": "table",
                "number": None,
                "caption": _multilingual_en(_parse_inline_math_only((caption_str or "").strip())) if caption_str else _multilingual_en(None),
                "content": table_body,   # ✅ TableBlock.content (HTML)
                "description": None
            }

        elif block_type == 'list':
            list_items = block.get('list_items', [])
            sub_type = block.get('sub_type')

            is_ordered = False
            if isinstance(sub_type, str):
                st = sub_type.lower()
                is_ordered = st in ("ordered", "order", "ol", "number", "numbered", "ordered-list", "ordered_list")
            if block.get("ordered") is True:
                is_ordered = True

            list_type = 'ordered-list' if is_ordered else 'unordered-list'

            items = []
            for item in list_items:
                if isinstance(item, str) and item.strip():
                    items.append({
                        "content": _multilingual_en(_parse_inline_math_only(item.strip()))
                    })

            if not items:
                return None

            out = {
                "id": new_id(),
                "type": list_type,
                "items": items
            }
            if list_type == "ordered-list":
                out["start"] = 1
            return out

        elif block_type == 'equation':
            raw = (block.get('text') or '').strip()
            latex = _strip_math_delimiters(raw)
            if not latex:
                return None
            return {
                "id": new_id(),
                "type": "math",
                "latex": latex,
                "label": None,
                "number": None
            }

        elif block_type == 'code':
            return {
                "id": new_id(),
                "type": "code",
                "language": block.get('language', None),
                "code": block.get('text', '') or '',
                "caption": None,
                "show_line_numbers": False
            }

        else:
            # discarded 或其他未知：尽量转 paragraph（对齐模型）
            text_content = (block.get('text') or '').strip()
            if text_content:
                return {
                    "id": new_id(),
                    "type": "paragraph",
                    "content": _multilingual_en(_parse_inline_math_only(text_content)),
                    "align": "left"
                }
            return None

    except Exception as e:
        logger.error(f"❌ 转换块失败: {block_type}, 错误: {e}")
        logger.debug(f"异常块详情: {block}")

        # 后备：尽量输出 paragraph（对齐模型）
        text_content = (block.get('text') or '').strip()
        if text_content:
            return {
                "id": new_id(),
                "type": "paragraph",
                "content": _multilingual_en(_parse_inline_math_only(text_content)),
                "align": "left"
            }
        return None


# 兼容保留：如果其他地方还调用 parse_references，这里让它复用新逻辑
def parse_references(ref_text: str) -> list:
    return parse_references_text(ref_text)
