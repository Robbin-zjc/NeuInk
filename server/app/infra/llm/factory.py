"""
LLM客户端工厂

提供统一的LLM客户端创建接口，支持多种提供商：
- 自动检测和加载提供商
- 配置验证和错误处理
- 提供商注册机制
"""

import logging
from typing import Dict, Type, Optional, Any

from .base import BaseLLMProvider, LLMConfig, LLMProviderType
from .glm_provider import GLMProvider
from .openai_provider import OpenAIProvider

logger = logging.getLogger(__name__)


class LLMFactory:
    """LLM客户端工厂类"""
    
    # 注册的提供商映射
    _providers: Dict[LLMProviderType, Type[BaseLLMProvider]] = {
        LLMProviderType.GLM: GLMProvider,
        LLMProviderType.OPENAI: OpenAIProvider,
        LLMProviderType.AZURE: OpenAIProvider,
        LLMProviderType.ANTHROPIC: OpenAIProvider,  # 暂时使用OpenAI兼容接口
        LLMProviderType.QWEN: OpenAIProvider,       # 暂时使用OpenAI兼容接口
        LLMProviderType.CUSTOM: OpenAIProvider,      # 暂时使用OpenAI兼容接口
    }
    
    @classmethod
    def register_provider(
        self, 
        provider_type: LLMProviderType, 
        provider_class: Type[BaseLLMProvider]
    ) -> None:
        """
        注册新的LLM提供商
        
        参数:
            provider_type: 提供商类型
            provider_class: 提供商类
        """
        if not issubclass(provider_class, BaseLLMProvider):
            raise ValueError(f"提供商类必须继承自BaseLLMProvider")
        
        self._providers[provider_type] = provider_class
        logger.info(f"已注册LLM提供商: {provider_type.value} -> {provider_class.__name__}")
    
    @classmethod
    def create_client(
        cls,
        provider: str,
        model: str,
        api_key: str,
        base_url: Optional[str] = None,
        timeout: int = 60,
        max_retries: int = 3,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> BaseLLMProvider:
        """
        创建LLM客户端
        
        参数:
            provider: 提供商名称 (glm, openai, azure, anthropic, qwen, custom)
            model: 模型名称
            api_key: API密钥
            base_url: 自定义API基础URL（可选）
            timeout: 请求超时时间（秒）
            max_retries: 最大重试次数
            temperature: 默认温度参数
            max_tokens: 默认最大token数
            **kwargs: 其他提供商特定参数
            
        返回:
            BaseLLMProvider: LLM客户端实例
            
        异常:
            ValueError: 当提供商不支持或配置无效时抛出
        """
        try:
            # 转换提供商类型
            provider_type = LLMProviderType(provider.lower())
            
            # 检查提供商是否支持
            if provider_type not in cls._providers:
                raise ValueError(f"不支持的LLM提供商: {provider}")
            
            # 创建配置对象
            config = LLMConfig(
                provider=provider_type,
                model=model,
                api_key=api_key,
                base_url=base_url,
                timeout=timeout,
                max_retries=max_retries,
                temperature=temperature,
                max_tokens=max_tokens,
                extra_params=kwargs
            )
            
            # 创建客户端实例
            provider_class = cls._providers[provider_type]
            client = provider_class(config)
            
            logger.info(f"已创建LLM客户端: {client}")
            return client
            
        except ValueError as e:
            logger.error(f"创建LLM客户端失败: {e}")
            raise
        except Exception as e:
            logger.error(f"创建LLM客户端时发生异常: {e}")
            raise ValueError(f"创建LLM客户端失败: {e}")
    
    @classmethod
    def create_from_config(cls, config: LLMConfig) -> BaseLLMProvider:
        """
        从配置对象创建LLM客户端
        
        参数:
            config: LLM配置对象
            
        返回:
            BaseLLMProvider: LLM客户端实例
            
        异常:
            ValueError: 当配置无效时抛出
        """
        try:
            # 检查提供商是否支持
            if config.provider not in cls._providers:
                raise ValueError(f"不支持的LLM提供商: {config.provider}")
            
            # 创建客户端实例
            provider_class = cls._providers[config.provider]
            client = provider_class(config)
            
            logger.info(f"已从配置创建LLM客户端: {client}")
            return client
            
        except ValueError as e:
            logger.error(f"从配置创建LLM客户端失败: {e}")
            raise
        except Exception as e:
            logger.error(f"从配置创建LLM客户端时发生异常: {e}")
            raise ValueError(f"从配置创建LLM客户端失败: {e}")
    
    @classmethod
    def create_from_env(cls, provider: Optional[str] = None) -> BaseLLMProvider:
        """
        从环境变量创建LLM客户端
        
        参数:
            provider: 提供商名称（可选，如果不提供则从环境变量读取）
            
        返回:
            BaseLLMProvider: LLM客户端实例
            
        异常:
            ValueError: 当环境变量配置无效时抛出
        """
        from app.config.settings import get_settings
        
        settings = get_settings()
        
        # 确定提供商
        if not provider:
            provider = getattr(settings, 'LLM_PROVIDER', 'openai')
        
        # 根据提供商获取相应的配置
        if provider.lower() == 'glm':
            api_key = getattr(settings, 'GLM_API_KEY', '')
            model = getattr(settings, 'GLM_MODEL', 'glm-4-flash')
            base_url = getattr(settings, 'GLM_API_URL', None)
        else:
            api_key = getattr(settings, 'LLM_API_KEY', '')
            model = getattr(settings, 'LLM_MODEL', 'gpt-3.5-turbo')
            base_url = getattr(settings, 'LLM_API_URL', None)
        
        if not api_key:
            raise ValueError(f"未找到{provider}提供商的API密钥配置")
        
        return cls.create_client(
            provider=provider,
            model=model,
            api_key=api_key,
            base_url=base_url,
            timeout=getattr(settings, 'LLM_TIMEOUT', 60),
            max_retries=getattr(settings, 'LLM_MAX_RETRIES', 3),
            temperature=getattr(settings, 'LLM_TEMPERATURE', 0.7),
            max_tokens=getattr(settings, 'LLM_MAX_TOKENS', None)
        )
    
    @classmethod
    def get_supported_providers(cls) -> list:
        """
        获取支持的提供商列表
        
        返回:
            list: 支持的提供商类型列表
        """
        return list(cls._providers.keys())
    
    @classmethod
    def get_provider_info(cls, provider_type: LLMProviderType) -> Dict[str, Any]:
        """
        获取提供商信息
        
        参数:
            provider_type: 提供商类型
            
        返回:
            Dict[str, Any]: 提供商信息
        """
        if provider_type not in cls._providers:
            raise ValueError(f"不支持的提供商: {provider_type}")
        
        provider_class = cls._providers[provider_type]
        
        return {
            "type": provider_type.value,
            "class_name": provider_class.__name__,
            "module": provider_class.__module__,
            "description": provider_class.__doc__ or "无描述"
        }


# 便捷函数
def create_glm_client(
    model: str = "glm-4-flash",
    api_key: Optional[str] = None,
    **kwargs
) -> GLMProvider:
    """
    创建GLM客户端的便捷函数

    参数:
        model: 模型名称，默认为glm-4-flash
        api_key: API密钥（可选，如果不提供则从环境变量读取）
        **kwargs: 其他参数

    返回:
        GLMProvider: GLM客户端实例
    """
    if not api_key:
        from app.config.settings import get_settings
        settings = get_settings()
        api_key = settings.GLM_API_KEY
    
    return LLMFactory.create_client(
        provider="glm",
        model=model,
        api_key=api_key,
        **kwargs
    )


def create_openai_client(
    model: str = "gpt-3.5-turbo",
    api_key: Optional[str] = None,
    base_url: Optional[str] = None,
    **kwargs
) -> OpenAIProvider:
    """
    创建OpenAI客户端的便捷函数
    
    参数:
        model: 模型名称
        api_key: API密钥（可选，如果不提供则从环境变量读取）
        base_url: API基础URL（可选）
        **kwargs: 其他参数
        
    返回:
        OpenAIProvider: OpenAI客户端实例
    """
    if not api_key:
        from app.config.settings import get_settings
        settings = get_settings()
        api_key = settings.LLM_API_KEY
        base_url = base_url or settings.LLM_API_URL
    
    return LLMFactory.create_client(
        provider="openai",
        model=model,
        api_key=api_key,
        base_url=base_url,
        **kwargs
    )