"""
统一ID生成模块

功能：
- 提供全局统一的UUID生成策略
- 所有实体ID必须使用此函数生成
- 使用32位小写十六进制字符串格式

使用规范：
- 所有新实体创建时必须使用new_id()生成ID
- 不要直接使用uuid模块，保持ID生成的一致性
- ID类型为str，长度为32字符
"""

import uuid
from typing import Union


def new_id() -> str:
    """
    生成新的UUID字符串
    
    返回:
        str: 32位小写十六进制UUID字符串
        
    示例:
        >>> id = new_id()
        >>> len(id)
        32
        >>> isinstance(id, str)
        True
    """
    return uuid.uuid4().hex


def is_valid_id(id_value: Union[str, None]) -> bool:
    """
    验证ID格式是否有效
    
    参数:
        id_value: 要验证的ID值
        
    返回:
        bool: 如果是有效的32位十六进制字符串返回True，否则返回False
    """
    if not id_value or not isinstance(id_value, str):
        return False
    
    # 检查长度和是否为有效的十六进制
    return len(id_value) == 32 and all(c in '0123456789abcdef' for c in id_value.lower())