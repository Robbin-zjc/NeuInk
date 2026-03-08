"""
LLM提供商抽象基类

定义了所有LLM提供商必须实现的通用接口，确保：
- 统一的API调用方式
- 一致的错误处理
- 标准化的响应格式
- 可扩展的提供商支持
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, List, Generator, Union
from dataclasses import dataclass
from enum import Enum


class LLMProviderType(Enum):
    """LLM提供商类型枚举"""
    GLM = "glm"                    # 智谱AI
    OPENAI = "openai"              # OpenAI
    AZURE = "azure"                # Azure OpenAI
    ANTHROPIC = "anthropic"        # Anthropic Claude
    QWEN = "qwen"                  # 通义千问
    CUSTOM = "custom"              # 自定义提供商


@dataclass
class LLMMessage:
    """LLM消息格式"""
    role: str                      # user, assistant, system
    content: str                   # 消息内容
    name: Optional[str] = None     # 消息发送者名称（可选）


@dataclass
class LLMResponse:
    """LLM响应格式"""
    content: str                   # 响应内容
    model: str                     # 使用的模型
    usage: Dict[str, int]         # Token使用统计
    finish_reason: Optional[str] = None  # 结束原因
    metadata: Optional[Dict[str, Any]] = None  # 额外元数据


@dataclass
class LLMConfig:
    """LLM配置参数"""
    provider: LLMProviderType      # 提供商类型
    model: str                     # 模型名称
    api_key: str                   # API密钥
    base_url: Optional[str] = None # 自定义API基础URL
    timeout: int = 60              # 请求超时时间（秒）
    max_retries: int = 3           # 最大重试次数
    temperature: float = 0.7      # 温度参数
    max_tokens: Optional[int] = None  # 最大输出token数
    extra_params: Dict[str, Any] = None  # 额外参数


class BaseLLMProvider(ABC):
    """LLM提供商抽象基类"""
    
    def __init__(self, config: LLMConfig):
        """
        初始化LLM提供商
        
        参数:
            config: LLM配置对象
        """
        self.config = config
        self._validate_config()
    
    @abstractmethod
    def _validate_config(self) -> None:
        """
        验证配置参数
        
        子类必须实现此方法来验证特定的配置要求
        
        异常:
            ValueError: 当配置无效时抛出
        """
        pass
    
    @abstractmethod
    def chat_completion(
        self,
        messages: List[Union[LLMMessage, Dict[str, str]]],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        聊天完成接口
        
        参数:
            messages: 消息列表
            temperature: 温度参数（可选）
            max_tokens: 最大token数（可选）
            stream: 是否使用流式响应
            **kwargs: 其他提供商特定参数
            
        返回:
            Union[LLMResponse, Generator[str, None, None]]: 
                非流式返回LLMResponse，流式返回生成器
                
        异常:
            Exception: 当请求失败时抛出
        """
        pass
    
    @abstractmethod
    def text_completion(
        self,
        prompt: str,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        文本完成接口
        
        参数:
            prompt: 提示文本
            temperature: 温度参数（可选）
            max_tokens: 最大token数（可选）
            stream: 是否使用流式响应
            **kwargs: 其他提供商特定参数
            
        返回:
            Union[LLMResponse, Generator[str, None, None]]: 
                非流式返回LLMResponse，流式返回生成器
                
        异常:
            Exception: 当请求失败时抛出
        """
        pass
    
    def get_models(self) -> List[Dict[str, Any]]:
        """
        获取可用模型列表
        
        默认实现返回空列表，子类可以重写此方法
        
        返回:
            List[Dict[str, Any]]: 模型列表
        """
        return []
    
    def count_tokens(self, text: str, model: Optional[str] = None) -> int:
        """
        计算文本的Token数量
        
        默认实现返回估算值，子类可以重写此方法提供精确计算
        
        参数:
            text: 要计算的文本
            model: 模型名称（可选）
            
        返回:
            int: Token数量估算
        """
        # 简单的token估算：中文字符按1个token计算，英文单词按0.75个token计算
        chinese_chars = len([c for c in text if '\u4e00' <= c <= '\u9fff'])
        english_chars = len(text) - chinese_chars
        return int(chinese_chars + english_chars * 0.75 / 4)
    
    def _normalize_messages(
        self, 
        messages: List[Union[LLMMessage, Dict[str, str]]]
    ) -> List[Dict[str, str]]:
        """
        标准化消息格式
        
        参数:
            messages: 输入消息列表
            
        返回:
            List[Dict[str, str]]: 标准化的消息列表
        """
        normalized = []
        for msg in messages:
            if isinstance(msg, LLMMessage):
                normalized_msg = {"role": msg.role, "content": msg.content}
                if msg.name:
                    normalized_msg["name"] = msg.name
                normalized.append(normalized_msg)
            else:
                normalized.append(msg)
        return normalized
    
    def _merge_config(
        self,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        合并配置参数
        
        参数:
            temperature: 温度参数（可选）
            max_tokens: 最大token数（可选）
            **kwargs: 其他参数
            
        返回:
            Dict[str, Any]: 合并后的参数字典
        """
        params = {
            "temperature": temperature or self.config.temperature,
            "max_tokens": max_tokens or self.config.max_tokens,
        }
        
        # 添加额外参数
        if self.config.extra_params:
            params.update(self.config.extra_params)
        
        # 添加运行时参数
        params.update(kwargs)
        
        return params
    
    def __str__(self) -> str:
        """字符串表示"""
        return f"{self.__class__.__name__}(provider={self.config.provider.value}, model={self.config.model})"
    
    def __repr__(self) -> str:
        """详细字符串表示"""
        return self.__str__()