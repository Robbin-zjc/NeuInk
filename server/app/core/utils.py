"""
通用工具函数模块

功能：
- 提供应用程序中使用的通用工具函数
- 时间处理、字符串处理、数据转换等
- 避免重复代码，提高代码复用性

使用规范：
- 所有函数必须有类型注解
- 工具函数应该是纯函数，无副作用
- 错误处理要明确，不要隐藏异常
- 时间处理统一使用UTC时间
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Union
import re
import hashlib
import json


def now_iso() -> str:
    """
    获取当前UTC时间的ISO格式字符串
    
    返回:
        str: ISO格式时间字符串，如 "2023-10-01T12:00:00Z"
    """
    return datetime.utcnow().replace(tzinfo=timezone.utc).isoformat().replace('+00:00', 'Z')


def iso_to_datetime(iso_str: str) -> datetime:
    """
    将ISO格式时间字符串转换为datetime对象
    
    参数:
        iso_str: ISO格式时间字符串
        
    返回:
        datetime: UTC时区的datetime对象
        
    异常:
        ValueError: 当时间字符串格式无效时
    """
    # 处理带Z后缀的ISO时间
    if iso_str.endswith('Z'):
        iso_str = iso_str[:-1] + '+00:00'
    
    return datetime.fromisoformat(iso_str).astimezone(timezone.utc)


def safe_get(data: Dict[str, Any], key: str, default: Any = None) -> Any:
    """
    安全地从字典中获取值，支持嵌套键
    
    参数:
        data: 源字典
        key: 键名，支持点号分隔的嵌套键，如 "user.profile.name"
        default: 默认值
        
    返回:
        Any: 获取到的值或默认值
    """
    keys = key.split('.')
    current = data
    
    try:
        for k in keys:
            current = current[k]
        return current
    except (KeyError, TypeError):
        return default


def clean_text(text: str) -> str:
    """
    清理文本，去除多余空白和特殊字符
    
    参数:
        text: 原始文本
        
    返回:
        str: 清理后的文本
    """
    # 去除首尾空白
    text = text.strip()
    # 将多个连续空白字符替换为单个空格
    text = re.sub(r'\s+', ' ', text)
    # 去除控制字符
    text = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', text)
    return text


def generate_hash(content: Union[str, Dict[str, Any], List[Any]]) -> str:
    """
    生成内容的哈希值
    
    参数:
        content: 要哈希的内容，可以是字符串、字典或列表
        
    返回:
        str: SHA256哈希值的十六进制表示
    """
    if isinstance(content, (dict, list)):
        content = json.dumps(content, sort_keys=True, ensure_ascii=False)
    
    return hashlib.sha256(content.encode('utf-8')).hexdigest()


def sanitize_filename(filename: str) -> str:
    """
    清理文件名，移除不安全字符
    
    参数:
        filename: 原始文件名
        
    返回:
        str: 清理后的安全文件名
    """
    # 移除路径分隔符和其他不安全字符
    filename = re.sub(r'[<>:"/\\|?*]', '_', filename)
    # 移除控制字符
    filename = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', filename)
    # 限制长度
    if len(filename) > 255:
        name, ext = filename.rsplit('.', 1) if '.' in filename else (filename, '')
        max_name_len = 255 - len(ext) - 1
        filename = name[:max_name_len] + ('.' + ext if ext else '')
    
    return filename


def paginate_items(items: List[Any], page: int, per_page: int) -> Dict[str, Any]:
    """
    对列表进行分页处理
    
    参数:
        items: 原始列表
        page: 页码，从1开始
        per_page: 每页数量
        
    返回:
        Dict[str, Any]: 包含分页信息和数据的字典
    """
    total = len(items)
    total_pages = (total + per_page - 1) // per_page
    
    # 确保页码在有效范围内
    page = max(1, min(page, total_pages if total_pages > 0 else 1))
    
    start = (page - 1) * per_page
    end = start + per_page
    
    return {
        'items': items[start:end],
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': total_pages,
        'has_prev': page > 1,
        'has_next': page < total_pages
    }


def extract_keywords(text: str, max_count: int = 10) -> List[str]:
    """
    从文本中提取关键词
    
    参数:
        text: 输入文本
        max_count: 最大关键词数量
        
    返回:
        List[str]: 关键词列表，按重要性排序
    """
    # 简单的关键词提取，实际项目中可以使用更复杂的NLP算法
    # 移除标点符号并转换为小写
    words = re.findall(r'\b\w+\b', text.lower())
    
    # 过滤停用词（简单示例）
    stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they'}
    words = [word for word in words if word not in stop_words and len(word) > 2]
    
    # 统计词频
    word_count = {}
    for word in words:
        word_count[word] = word_count.get(word, 0) + 1
    
    # 按频率排序并返回前N个
    sorted_words = sorted(word_count.items(), key=lambda x: x[1], reverse=True)
    return [word for word, count in sorted_words[:max_count]]


def format_file_size(size_bytes: int) -> str:
    """
    格式化文件大小为人类可读格式
    
    参数:
        size_bytes: 文件大小（字节）
        
    返回:
        str: 格式化后的文件大小，如 "1.5 MB"
    """
    if size_bytes == 0:
        return "0 B"
    
    size_names = ["B", "KB", "MB", "GB", "TB"]
    i = 0
    while size_bytes >= 1024 and i < len(size_names) - 1:
        size_bytes /= 1024.0
        i += 1
    
    return f"{size_bytes:.1f} {size_names[i]}"


def deep_merge_dict(dict1: Dict[str, Any], dict2: Dict[str, Any]) -> Dict[str, Any]:
    """
    深度合并两个字典
    
    参数:
        dict1: 第一个字典
        dict2: 第二个字典
        
    返回:
        Dict[str, Any]: 合并后的字典，dict2的值会覆盖dict1的值
    """
    result = dict1.copy()
    
    for key, value in dict2.items():
        if key in result and isinstance(result[key], dict) and isinstance(value, dict):
            result[key] = deep_merge_dict(result[key], value)
        else:
            result[key] = value
    
    return result