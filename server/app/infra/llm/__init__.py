"""
LLM客户端模块

提供统一的LLM服务接口，支持多种LLM提供商：
- GLM (智谱AI)
- OpenAI 兼容接口
- 其他自定义提供商

使用方式：
    from app.infra.llm import LLMFactory, create_glm_client
    
    client = LLMFactory.create_client(
        provider="glm",
        model="glm-4.6",
        api_key="your-api-key"
    )
    
    response = client.chat_completion(messages=[...])
    
    # 或使用便捷函数
    client = create_glm_client(api_key="your-api-key")
    response = client.chat_completion(messages=[...])
"""

from .factory import LLMFactory, create_glm_client, create_openai_client
from .base import BaseLLMProvider, LLMMessage, LLMResponse, LLMConfig, LLMProviderType
from .metadata_extractor import MetadataExtractor

__all__ = [
    "LLMFactory",
    "BaseLLMProvider",
    "create_glm_client",
    "create_openai_client",
    "LLMMessage",
    "LLMResponse",
    "LLMConfig",
    "LLMProviderType",
    "MetadataExtractor"
]