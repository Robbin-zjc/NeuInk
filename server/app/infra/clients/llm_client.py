"""
LLM客户端：大语言模型服务接口

功能：
- 调用大语言模型API
- 支持多种提供商和模型
- Token使用统计
- 错误处理和重试机制

使用规范：
- 所有API调用要有超时设置
- 记录Token使用量用于计费
- 使用指数退避进行重试
- 支持流式和非流式响应
- 敏感信息通过配置管理

使用方式：
    from app.infra.llm import LLMFactory
    
    client = LLMFactory.create_from_env()
    response = client.chat_completion(messages=[...])
"""

# 此文件保留用于向后兼容的导入路径
# 实际使用请通过 app.infra.llm 模块中的 LLMFactory

from ..llm import LLMFactory
from ..llm.base import BaseLLMProvider, LLMMessage, LLMResponse

__all__ = ['LLMFactory', 'BaseLLMProvider', 'LLMMessage', 'LLMResponse']