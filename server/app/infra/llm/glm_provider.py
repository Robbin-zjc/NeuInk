"""
GLM (智谱AI) 提供商实现

使用 zai-sdk 与智谱AI API进行交互
支持GLM系列模型的聊天完成和文本完成功能
"""

import logging
from typing import Dict, Any, Optional, List, Generator, Union

try:
    from zai import ZhipuAiClient
except ImportError:
    raise ImportError("请安装 zai-sdk: pip install zai-sdk")

from .base import BaseLLMProvider, LLMResponse, LLMMessage, LLMProviderType

logger = logging.getLogger(__name__)


class GLMProvider(BaseLLMProvider):
    """智谱AI GLM提供商"""
    
    def _validate_config(self) -> None:
        """验证GLM配置"""
        if not self.config.api_key:
            raise ValueError("GLM提供商需要设置api_key")
        
        # GLM支持的模型列表
        supported_models = {
            "glm-4", "glm-4-plus", "glm-4-0520", "glm-4-air", "glm-4-airx",
            "glm-4-flash", "glm-4-long", "glm-3-turbo", "glm-4v", "glm-4v-plus",
            "glm-4.5-air"
        }
        
        if self.config.model and self.config.model not in supported_models:
            logger.warning(f"未知的GLM模型: {self.config.model}，支持的模型: {supported_models}")
    
    def __init__(self, config):
        """初始化GLM客户端"""
        super().__init__(config)
        self.client = ZhipuAiClient(api_key=self.config.api_key)
    
    def chat_completion(
        self,
        messages: List[Union[LLMMessage, Dict[str, str]]],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        thinking: Optional[Dict[str, Any]] = None,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        GLM聊天完成
        
        参数:
            messages: 消息列表
            temperature: 温度参数
            max_tokens: 最大token数
            stream: 是否流式响应
            thinking: 深度思考模式配置，如 {"type": "enabled"}
            **kwargs: 其他参数
            
        返回:
            Union[LLMResponse, Generator[str, None, None]]: 响应或流式生成器
        """
        try:
            # 标准化消息格式
            normalized_messages = self._normalize_messages(messages)
            
            # 合并参数
            params = self._merge_config(
                temperature=temperature,
                max_tokens=max_tokens,
                **kwargs
            )
            
            # 构建请求参数
            request_params = {
                "model": self.config.model,
                "messages": normalized_messages,
                "temperature": params["temperature"],
            }
            
            if params["max_tokens"]:
                request_params["max_tokens"] = params["max_tokens"]
            
            # 添加深度思考模式
            if thinking:
                request_params["thinking"] = thinking
            
            # 添加其他参数
            for key, value in kwargs.items():
                if key not in request_params:
                    request_params[key] = value
            
            logger.info(f"GLM聊天完成请求: 模型={request_params['model']}, 消息数量={len(normalized_messages)}, max_tokens={request_params.get('max_tokens', 'N/A')}")
            logger.debug(f"GLM聊天完成请求参数: {request_params}")
            
            # 发送请求
            logger.info("开始发送GLM API请求...")
            response = self.client.chat.completions.create(**request_params)
            logger.info("GLM API请求完成")
            
            if stream:
                return self._handle_stream_response(response)
            else:
                return self._handle_response(response)
                
        except Exception as e:
            logger.error(f"GLM聊天完成失败: {e}")
            logger.error(f"请求参数: {request_params}")
            raise Exception(f"GLM聊天完成失败: {e}")
    
    def text_completion(
        self,
        prompt: str,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        GLM文本完成（通过聊天完成接口实现）
        
        参数:
            prompt: 提示文本
            temperature: 温度参数
            max_tokens: 最大token数
            stream: 是否流式响应
            **kwargs: 其他参数
            
        返回:
            Union[LLMResponse, Generator[str, None, None]]: 响应或流式生成器
        """
        # 将文本完成转换为聊天完成
        messages = [{"role": "user", "content": prompt}]
        return self.chat_completion(
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=stream,
            **kwargs
        )
    
    def get_models(self) -> List[Dict[str, Any]]:
        """
        获取GLM可用模型列表
        
        返回:
            List[Dict[str, Any]]: 模型列表
        """
        # GLM支持的模型列表（基于官方文档）
        models = [
            {
                "id": "glm-4",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-4 通用大模型",
                "context_length": 128000
            },
            {
                "id": "glm-4-plus",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-4 Plus 增强版模型",
                "context_length": 128000
            },
            {
                "id": "glm-4-flash",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-4 Flash 快速响应模型",
                "context_length": 128000
            },
            {
                "id": "glm-4-long",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-4 Long 长文本模型",
                "context_length": 1000000
            },
            {
                "id": "glm-4v",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-4V 多模态模型",
                "context_length": 8000
            },
            {
                "id": "glm-3-turbo",
                "object": "model",
                "created": 1700000000,
                "owned_by": "zhipuai",
                "description": "GLM-3 Turbo 高性能模型",
                "context_length": 128000
            }
        ]
        
        return models
    
    def count_tokens(self, text: str, model: Optional[str] = None) -> int:
        """
        计算GLM文本的Token数量
        
        参数:
            text: 要计算的文本
            model: 模型名称（可选）
            
        返回:
            int: Token数量
        """
        # 这里可以集成GLM的token计算API
        # 目前使用基类的估算方法
        return super().count_tokens(text, model)
    
    def _handle_response(self, response) -> LLMResponse:
        """
        处理非流式响应
        
        参数:
            response: GLM API响应
            
        返回:
            LLMResponse: 标准化响应
        """
        try:
            logger.info("开始处理GLM响应...")
            
            # 检查响应结构
            if not hasattr(response, 'choices') or not response.choices:
                logger.error("GLM响应中没有choices字段")
                raise Exception("GLM响应格式错误：没有choices字段")
            
            if not response.choices[0]:
                logger.error("GLM响应中choices为空")
                raise Exception("GLM响应格式错误：choices为空")
            
            message = response.choices[0].message
            if not hasattr(message, 'content'):
                logger.error("GLM响应中没有message.content字段")
                raise Exception("GLM响应格式错误：没有message.content字段")
            
            content = message.content
            logger.info(f"GLM响应内容长度: {len(content) if content else 0} 字符")
            logger.info(f"GLM响应内容前100字符: {content[:100] if content else 'None'}")
            
            # 提取使用统计
            usage = {}
            if hasattr(response, 'usage') and response.usage:
                usage = {
                    "prompt_tokens": response.usage.prompt_tokens or 0,
                    "completion_tokens": response.usage.completion_tokens or 0,
                    "total_tokens": response.usage.total_tokens or 0
                }
                logger.info(f"GLM Token使用统计: {usage}")
            else:
                logger.warning("GLM响应中没有usage信息")
            
            # 提取结束原因
            finish_reason = None
            if response.choices and response.choices[0]:
                finish_reason = response.choices[0].finish_reason
                logger.info(f"GLM响应结束原因: {finish_reason}")
            
            # 构建元数据
            metadata = {
                "provider": "glm",
                "model": self.config.model,
                "response_id": getattr(response, 'id', None),
                "created": getattr(response, 'created', None)
            }
            
            # 如果有深度思考内容，添加到元数据
            if hasattr(message, 'thinking_content') and message.thinking_content:
                metadata["thinking_content"] = message.thinking_content
                logger.info("GLM响应包含深度思考内容")
            
            logger.info("GLM响应处理完成")
            
            return LLMResponse(
                content=content,
                model=self.config.model,
                usage=usage,
                finish_reason=finish_reason,
                metadata=metadata
            )
            
        except Exception as e:
            logger.error(f"处理GLM响应失败: {e}")
            logger.error(f"响应对象类型: {type(response)}")
            logger.error(f"响应对象属性: {dir(response) if response else 'None'}")
            raise Exception(f"处理GLM响应失败: {e}")
    
    def _handle_stream_response(self, response):
        """
        处理流式响应

        参数:
            response: GLM流式响应

        返回:
            Generator: 响应块生成器
        """
        try:
            for chunk in response:
                if hasattr(chunk, 'choices') and chunk.choices:
                    delta = chunk.choices[0].delta
                    if hasattr(delta, 'content') and delta.content:
                        # 返回包含content的对象，而不是字符串
                        yield type('Chunk', (), {'content': delta.content})()

        except Exception as e:
            logger.error(f"处理GLM流式响应失败: {e}")
            logger.error(f"Chunk类型: {type(chunk) if 'chunk' in locals() else 'N/A'}")
            raise Exception(f"处理GLM流式响应失败: {e}")