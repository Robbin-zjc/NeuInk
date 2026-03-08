"""
OpenAI 兼容提供商实现

支持OpenAI API以及兼容OpenAI格式的其他服务（如：
- Azure OpenAI
- 本地部署的OpenAI兼容服务
- 其他提供OpenAI兼容API的服务
"""

import logging
import json
import time
from typing import Dict, Any, Optional, List, Generator, Union
from urllib.parse import urljoin

import requests

from .base import BaseLLMProvider, LLMResponse, LLMMessage, LLMProviderType

logger = logging.getLogger(__name__)


class OpenAIProvider(BaseLLMProvider):
    """OpenAI兼容提供商"""
    
    def _validate_config(self) -> None:
        """验证OpenAI配置"""
        if not self.config.api_key:
            raise ValueError("OpenAI提供商需要设置api_key")
        
        # 设置默认base_url
        if not self.config.base_url:
            if self.config.provider == LLMProviderType.AZURE:
                self.config.base_url = "https://api.openai.com/v1"
            else:
                self.config.base_url = "https://api.openai.com/v1"
    
    def __init__(self, config):
        """初始化OpenAI客户端"""
        super().__init__(config)
        
        # 创建会话
        self.session = requests.Session()
        
        # 设置请求头
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.config.api_key}'
        }
        
        # Azure OpenAI需要额外的API版本头
        if self.config.provider == LLMProviderType.AZURE:
            api_version = self.config.extra_params.get('api_version', '2023-12-01-preview')
            headers['api-key'] = self.config.api_key
            headers['Authorization'] = None  # Azure使用api-key而不是Authorization
        
        self.session.headers.update(headers)
    
    def chat_completion(
        self,
        messages: List[Union[LLMMessage, Dict[str, str]]],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        OpenAI聊天完成
        
        参数:
            messages: 消息列表
            temperature: 温度参数
            max_tokens: 最大token数
            stream: 是否流式响应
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
            
            # 构建请求数据
            data = {
                "model": self.config.model,
                "messages": normalized_messages,
                "temperature": params["temperature"],
                "stream": stream
            }
            
            if params["max_tokens"]:
                data["max_tokens"] = params["max_tokens"]
            
            # 添加其他参数
            for key, value in kwargs.items():
                if key not in data:
                    data[key] = value
            
            # Azure OpenAI需要特殊处理
            endpoint = "/chat/completions"
            if self.config.provider == LLMProviderType.AZURE:
                # Azure的URL格式不同
                deployment_name = self.config.extra_params.get('deployment_name', self.config.model)
                endpoint = f"/openai/deployments/{deployment_name}/chat/completions"
                
                # 添加API版本参数
                api_version = self.config.extra_params.get('api_version', '2023-12-01-preview')
                data['api_version'] = api_version
            
            logger.debug(f"OpenAI聊天完成请求: {data}")
            
            # 发送请求
            response = self._make_request("POST", endpoint, data=data, stream=stream)
            
            if stream:
                return self._handle_stream_response(response)
            else:
                return self._handle_response(response)
                
        except Exception as e:
            logger.error(f"OpenAI聊天完成失败: {e}")
            raise Exception(f"OpenAI聊天完成失败: {e}")
    
    def text_completion(
        self,
        prompt: str,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        **kwargs
    ) -> Union[LLMResponse, Generator[str, None, None]]:
        """
        OpenAI文本完成
        
        参数:
            prompt: 提示文本
            temperature: 温度参数
            max_tokens: 最大token数
            stream: 是否流式响应
            **kwargs: 其他参数
            
        返回:
            Union[LLMResponse, Generator[str, None, None]]: 响应或流式生成器
        """
        try:
            # 合并参数
            params = self._merge_config(
                temperature=temperature,
                max_tokens=max_tokens,
                **kwargs
            )
            
            # 构建请求数据
            data = {
                "model": self.config.model,
                "prompt": prompt,
                "temperature": params["temperature"],
                "stream": stream
            }
            
            if params["max_tokens"]:
                data["max_tokens"] = params["max_tokens"]
            
            # 添加其他参数
            for key, value in kwargs.items():
                if key not in data:
                    data[key] = value
            
            # Azure OpenAI需要特殊处理
            endpoint = "/completions"
            if self.config.provider == LLMProviderType.AZURE:
                deployment_name = self.config.extra_params.get('deployment_name', self.config.model)
                endpoint = f"/openai/deployments/{deployment_name}/completions"
                
                api_version = self.config.extra_params.get('api_version', '2023-12-01-preview')
                data['api_version'] = api_version
            
            logger.debug(f"OpenAI文本完成请求: {data}")
            
            # 发送请求
            response = self._make_request("POST", endpoint, data=data, stream=stream)
            
            if stream:
                return self._handle_stream_response(response)
            else:
                return self._handle_response(response)
                
        except Exception as e:
            logger.error(f"OpenAI文本完成失败: {e}")
            raise Exception(f"OpenAI文本完成失败: {e}")
    
    def get_models(self) -> List[Dict[str, Any]]:
        """
        获取OpenAI可用模型列表
        
        返回:
            List[Dict[str, Any]]: 模型列表
        """
        try:
            endpoint = "/models"
            if self.config.provider == LLMProviderType.AZURE:
                # Azure的模型列表端点不同
                api_version = self.config.extra_params.get('api_version', '2023-12-01-preview')
                endpoint = f"/openai/models?api-version={api_version}"
            
            response = self._make_request("GET", endpoint)
            result = response.json()
            return result.get("data", [])
        except Exception as e:
            logger.error(f"获取OpenAI模型列表失败: {e}")
            return []
    
    def _make_request(
        self,
        method: str,
        endpoint: str,
        data: Optional[Dict[str, Any]] = None,
        stream: bool = False
    ) -> requests.Response:
        """
        发送HTTP请求
        
        参数:
            method: HTTP方法
            endpoint: API端点
            data: 请求数据
            stream: 是否流式响应
            
        返回:
            requests.Response: HTTP响应
        """
        url = urljoin(self.config.base_url, endpoint)
        
        for attempt in range(self.config.max_retries):
            try:
                logger.debug(f"OpenAI请求: {method} {url}, 尝试 {attempt + 1}/{self.config.max_retries}")
                
                response = self.session.request(
                    method=method,
                    url=url,
                    json=data,
                    timeout=self.config.timeout,
                    stream=stream
                )
                
                # 检查响应状态
                if response.status_code == 401:
                    raise Exception("API密钥无效或已过期")
                elif response.status_code == 403:
                    raise Exception("访问被拒绝，权限不足")
                elif response.status_code == 429:
                    retry_after = int(response.headers.get('Retry-After', self.config.max_retries))
                    time.sleep(retry_after)
                    continue
                elif response.status_code >= 500:
                    if attempt < self.config.max_retries - 1:
                        delay = 2 ** attempt
                        logger.warning(f"OpenAI服务错误 {response.status_code}, {delay}秒后重试")
                        time.sleep(delay)
                        continue
                    raise Exception(f"OpenAI服务错误: {response.status_code}")
                elif response.status_code >= 400:
                    error_info = response.json() if response.content else {"error": "未知错误"}
                    raise Exception(f"请求错误: {response.status_code} - {error_info}")
                
                return response
                
            except requests.exceptions.Timeout:
                if attempt < self.config.max_retries - 1:
                    delay = 2 ** attempt
                    logger.warning(f"OpenAI请求超时，{delay}秒后重试")
                    time.sleep(delay)
                    continue
                raise Exception("请求超时")
            except requests.exceptions.ConnectionError:
                if attempt < self.config.max_retries - 1:
                    delay = 2 ** attempt
                    logger.warning(f"OpenAI连接错误，{delay}秒后重试")
                    time.sleep(delay)
                    continue
                raise Exception("无法连接到OpenAI服务")
    
    def _handle_response(self, response: requests.Response) -> LLMResponse:
        """
        处理非流式响应
        
        参数:
            response: OpenAI API响应
            
        返回:
            LLMResponse: 标准化响应
        """
        try:
            result = response.json()
            
            # 提取内容
            content = ""
            if "choices" in result and result["choices"]:
                choice = result["choices"][0]
                if "message" in choice:
                    content = choice["message"].get("content", "")
                elif "text" in choice:
                    content = choice["text"]
            
            # 提取使用统计
            usage = result.get("usage", {})
            
            # 提取结束原因
            finish_reason = None
            if "choices" in result and result["choices"]:
                finish_reason = result["choices"][0].get("finish_reason")
            
            # 构建元数据
            metadata = {
                "provider": self.config.provider.value,
                "model": self.config.model,
                "response_id": result.get("id"),
                "created": result.get("created"),
                "object": result.get("object")
            }
            
            logger.info(f"OpenAI Token使用: {usage}")
            
            return LLMResponse(
                content=content,
                model=self.config.model,
                usage=usage,
                finish_reason=finish_reason,
                metadata=metadata
            )
            
        except Exception as e:
            logger.error(f"处理OpenAI响应失败: {e}")
            raise Exception(f"处理OpenAI响应失败: {e}")
    
    def _handle_stream_response(self, response: requests.Response) -> Generator[str, None, None]:
        """
        处理流式响应
        
        参数:
            response: OpenAI流式响应
            
        返回:
            Generator[str, None, None]: 文本生成器
        """
        try:
            for line in response.iter_lines():
                if line:
                    line = line.decode('utf-8')
                    if line.startswith('data: '):
                        data_str = line[6:]
                        if data_str.strip() == '[DONE]':
                            break
                        
                        try:
                            data = json.loads(data_str)
                            if "choices" in data and data["choices"]:
                                delta = data["choices"][0].get("delta", {})
                                content = delta.get("content", "")
                                if content:
                                    yield content
                        except json.JSONDecodeError:
                            continue
        except Exception as e:
            logger.error(f"处理OpenAI流式响应失败: {e}")
            raise Exception(f"处理OpenAI流式响应失败: {e}")