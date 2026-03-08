"""
论文AI特征提取服务
"""
import logging
import json
import re
from typing import Optional
from app.infra.llm import create_glm_client
from app.domain.papers.models import PaperAIFeatures
from app.core.utils import now_iso

logger = logging.getLogger(__name__)

FEATURE_EXTRACTION_PROMPT = """你是一个论文分析专家。请从以下论文的Markdown内容中提取关键特征。

要求：
1. problem（研究问题）：≤60字，直接说"在什么场景下，什么问题"，不要背景铺垫
2. goal（研究目标）：≤40字，作者想"做到什么"
3. method（方法）：≤60字，不出现公式，不写细节，抽象到"方法类型+核心机制"
4. contribution（核心贡献）：2-3条，每条≤30字
5. result（关键结论）：≤40字，是否"有效"
6. limitation（局限性）：≤40字
7. keywords（关键词）：3-6个短语，用于检索

请以JSON格式返回，格式如下：
{{
  "problem": "...",
  "goal": "...",
  "method": "...",
  "contribution": ["...", "..."],
  "result": "...",
  "limitation": "...",
  "keywords": ["...", "..."]
}}

论文内容：
{markdown_content}
"""


class PaperAIFeaturesService:
    """论文AI特征提取服务"""
    
    def __init__(self):
        self.glm_client = create_glm_client(model="glm-4-flash")
    
    def extract_features(self, markdown_content: str) -> Optional[PaperAIFeatures]:
        """
        从markdown内容中提取AI特征
        
        参数:
            markdown_content: 论文的markdown内容
            
        返回:
            PaperAIFeatures: 提取的特征，失败返回None
        """
        try:
            # 截取前20000字符避免token超限
            content = markdown_content[:20000] if len(markdown_content) > 20000 else markdown_content
            
            prompt = FEATURE_EXTRACTION_PROMPT.format(markdown_content=content)
            
            logger.info("开始调用GLM提取论文特征")
            response = self.glm_client.chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=2000,
                stream=False
            )
            
            # 提取JSON部分（可能被markdown代码块包裹）
            content = response.content.strip()
            json_match = re.search(r'\{[\s\S]*\}', content)
            if not json_match:
                logger.error("无法从响应中提取JSON")
                return None
            
            features_dict = json.loads(json_match.group())
            
            # 构建PaperAIFeatures对象
            features = PaperAIFeatures(
                problem=features_dict.get("problem"),
                goal=features_dict.get("goal"),
                method=features_dict.get("method"),
                contribution=features_dict.get("contribution"),
                result=features_dict.get("result"),
                limitation=features_dict.get("limitation"),
                keywords=features_dict.get("keywords"),
                extracted_at=now_iso()
            )
            
            logger.info("论文特征提取成功")
            return features
            
        except Exception as e:
            logger.error(f"提取论文特征失败: {e}")
            return None

