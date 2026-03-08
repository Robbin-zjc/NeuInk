"""
LLM服务：调用大语言模型进行翻译等任务
"""
import logging
import os
from typing import Optional
import requests

logger = logging.getLogger(__name__)


class LLMService:
    """LLM服务类"""
    
    def __init__(self):
        self.api_key = os.getenv('GLM_API_KEY', '')
        self.api_url = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'
    
    def translate_text(
        self,
        text: str,
        source_lang: str = 'en',
        target_lang: str = 'zh',
        model: str = 'glm-4-flash'
    ) -> str:
        """
        翻译文本
        
        Args:
            text: 要翻译的文本
            source_lang: 源语言
            target_lang: 目标语言
            model: 使用的模型
            
        Returns:
            翻译后的文本
        """
        if not text or not text.strip():
            return text
        
        # 构造提示词
        lang_map = {'en': '英文', 'zh': '中文'}
        source_name = lang_map.get(source_lang, source_lang)
        target_name = lang_map.get(target_lang, target_lang)
        
        prompt = f"""请将以下{source_name}文本翻译成{target_name}。
要求：
1. 保持原文的专业性和学术性
2. 对于公式标记（$$MATH:...$$），请保持原样不要翻译
3. 只返回翻译结果，不要添加任何解释

原文：
{text}

翻译："""
        
        try:
            response = requests.post(
                self.api_url,
                headers={
                    'Authorization': f'Bearer {self.api_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': model,
                    'messages': [
                        {'role': 'user', 'content': prompt}
                    ],
                    'temperature': 0.3,
                    'max_tokens': 2000
                },
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                translated = result['choices'][0]['message']['content'].strip()
                return translated
            else:
                logger.error(f"LLM API调用失败: {response.status_code} - {response.text}")
                return f"[翻译失败] {text}"
                
        except Exception as e:
            logger.error(f"翻译失败: {e}")
            return f"[翻译失败] {text}"


# 全局实例
_llm_service = None


def get_llm_service() -> LLMService:
    """获取LLM服务实例"""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service

