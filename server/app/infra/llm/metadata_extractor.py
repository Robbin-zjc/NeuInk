"""
PDF元数据提取工具

使用GLM-4.6模型从Mineru解析的markdown内容中提取论文元数据
"""

import json
import logging
import re
from typing import Dict, Any, Optional

from app.infra.llm import LLMFactory, create_glm_client
from app.llm.prompts.pdf_metadata_extract import TEMPLATE, PROMPT_VERSION
from app.core.errors import ExternalServiceError

logger = logging.getLogger(__name__)


class MetadataExtractor:
    """PDF元数据提取工具类"""
    
    def __init__(self, model: str = "glm-4-flash"):
        """
        初始化元数据提取工具

        参数:
            model: 使用的GLM模型，默认为glm-4-flash
        """
        self.model = model
        self.client = None
        self._init_client()
    
    def _init_client(self):
        """初始化LLM客户端"""
        try:
            self.client = create_glm_client(model=self.model)
            logger.info(f"初始化GLM客户端成功，模型: {self.model}")
        except Exception as e:
            logger.error(f"初始化GLM客户端失败: {e}")
            raise ExternalServiceError(f"初始化LLM客户端失败: {e}")
    
    def extract_metadata_from_markdown(self, markdown_content: str) -> Dict[str, Any]:
        """
        从markdown内容中提取论文元数据
        
        参数:
            markdown_content: Mineru解析的markdown内容
            
        返回:
            Dict[str, Any]: 提取的元数据字典
            
        异常:
            ExternalServiceError: 当LLM调用失败时抛出
        """
        try:
            # 只读取markdown的前100行
            lines = markdown_content.split('\n')
            original_line_count = len(lines)
            if original_line_count > 100:
                markdown_content = '\n'.join(lines[:100])
                logger.warning(f"Markdown内容已截断为前100行，原行数: {original_line_count}")
                
                # 检查截断部分是否可能包含摘要或关键词
                truncated_content = '\n'.join(lines[100:])
                has_abstract_in_truncated = any(keyword.lower() in truncated_content.lower() for keyword in ['abstract', '摘要', 'summary'])
                has_keywords_in_truncated = any(keyword.lower() in truncated_content.lower() for keyword in ['keywords', '关键词', 'key words'])
                
                if has_abstract_in_truncated:
                    logger.warning("⚠️ 截断部分可能包含摘要信息，可能影响提取效果")
                if has_keywords_in_truncated:
                    logger.warning("⚠️ 截断部分可能包含关键词信息，可能影响提取效果")
            else:
                logger.info(f"Markdown内容未截断，总行数: {original_line_count}")
            
            # 构建提示词
            prompt = TEMPLATE.format(markdown_content=markdown_content)
            
            # 记录长度信息
            markdown_char_count = len(markdown_content)
            prompt_char_count = len(prompt)
            
            logger.info(f"开始提取元数据，Markdown内容长度: {markdown_char_count} 字符，行数: {min(original_line_count, 100)}")
            logger.info(f"提示词总长度: {prompt_char_count} 字符")
            
            # 调用GLM模型
            logger.info(f"开始调用GLM API，模型: {self.model}")
            response = self.client.chat_completion(
                messages=[
                    {"role": "system", "content": "你是一个专业的学术论文元数据提取助手。"},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.1,  # 使用较低的温度以获得更一致的结果
                max_tokens=4000
            )
            
            # 记录完整的API响应信息
            logger.info(f"GLM API响应成功，模型: {response.model}")
            logger.info(f"Token使用情况: {response.usage}")
            logger.info(f"响应结束原因: {response.finish_reason}")
            
            # 解析响应
            content = response.content.strip()
            logger.info(f"响应内容长度: {len(content)} 字符")
            logger.info(f"响应内容前200字符: {content[:200]}")
            logger.info(f"响应内容后200字符: {content[-200:] if len(content) > 200 else content}")
            
            # 尝试提取JSON内容
            metadata = self._parse_json_response(content)
            
            # 验证关键字段的提取情况
            title = metadata.get('title', 'N/A')
            abstract = metadata.get('abstract', {})
            keywords = metadata.get('keywords', [])
            
            logger.info(f"成功提取元数据，标题: {title}")
            logger.info(f"摘要提取状态: {'✅' if abstract else '❌'}")
            logger.info(f"关键词提取状态: {'✅' if keywords else '❌'} (数量: {len(keywords)})")
            
            # 如果缺少关键字段，提供诊断信息
            if not abstract:
                logger.warning("⚠️ 未提取到摘要信息，可能是内容截断或LLM响应格式问题")
            if not keywords:
                logger.warning("⚠️ 未提取到关键词信息，可能是内容截断或LLM响应格式问题")
            
            return metadata
            
        except Exception as e:
            logger.error(f"提取元数据失败: {e}")
            raise ExternalServiceError(f"提取元数据失败: {e}")
    
    def _parse_json_response(self, content: str) -> Dict[str, Any]:
        """
        解析LLM响应中的JSON内容
        
        参数:
            content: LLM响应内容
            
        返回:
            Dict[str, Any]: 解析后的元数据字典
            
        异常:
            ValueError: 当JSON解析失败时抛出
        """
        try:
            # 记录原始内容用于调试
            logger.info(f"开始解析JSON响应，内容长度: {len(content)}")
            logger.info(f"响应内容开头: {content[:100]}...")
            logger.info(f"响应内容结尾: ...{content[-100:] if len(content) > 100 else content}")
            
            # 检查响应是否被截断
            if not content.strip().endswith('}') and not content.strip().endswith('```'):
                logger.warning("响应可能被截断，不以}或```结尾")
            
            # 尝试直接解析JSON
            if content.startswith('{') and content.endswith('}'):
                logger.info("尝试直接解析JSON")
                try:
                    result = json.loads(content)
                    logger.info("直接JSON解析成功")
                    return result
                except json.JSONDecodeError as e:
                    logger.warning(f"直接JSON解析失败: {e}")
                    # 如果直接解析失败，尝试修复
                    pass
            
            # 尝试提取JSON代码块
            if '```json' in content:
                logger.info("尝试提取```json代码块")
                start = content.find('```json') + 7
                end = content.find('```', start)
                if end > start:
                    json_str = content[start:end].strip()
                    logger.info(f"提取的JSON代码块长度: {len(json_str)}")
                    try:
                        result = json.loads(json_str)
                        logger.info("JSON代码块解析成功")
                        return result
                    except json.JSONDecodeError as e:
                        logger.warning(f"JSON代码块解析失败: {e}")
                        # 如果解析失败，尝试修复
                        fixed_json = self._try_fix_json(json_str)
                        if fixed_json:
                            logger.info("JSON代码块修复成功")
                            return json.loads(fixed_json)
            
            # 尝试提取代码块（无语言标识）
            if '```' in content:
                logger.info("尝试提取无语言标识的代码块")
                start = content.find('```') + 3
                end = content.find('```', start)
                if end > start:
                    json_str = content[start:end].strip()
                    logger.info(f"提取的代码块长度: {len(json_str)}")
                    if json_str.startswith('{') and json_str.endswith('}'):
                        try:
                            result = json.loads(json_str)
                            logger.info("无语言标识代码块解析成功")
                            return result
                        except json.JSONDecodeError as e:
                            logger.warning(f"无语言标识代码块解析失败: {e}")
                            # 如果解析失败，尝试修复
                            fixed_json = self._try_fix_json(json_str)
                            if fixed_json:
                                logger.info("无语言标识代码块修复成功")
                                return json.loads(fixed_json)
            
            # 如果都失败了，尝试找到第一个{和最后一个}之间的内容
            start = content.find('{')
            end = content.rfind('}')
            if start >= 0 and end > start:
                logger.info("尝试提取第一个{和最后一个}之间的内容")
                json_str = content[start:end+1]
                logger.info(f"提取的JSON片段长度: {len(json_str)}")
                try:
                    result = json.loads(json_str)
                    logger.info("JSON片段解析成功")
                    return result
                except json.JSONDecodeError as e:
                    logger.warning(f"JSON片段解析失败: {e}")
                    # 如果解析失败，尝试修复
                    fixed_json = self._try_fix_json(json_str)
                    if fixed_json:
                        logger.info("JSON片段修复成功")
                        return json.loads(fixed_json)
            
            # 如果所有方法都失败，尝试从内容中提取关键信息
            logger.warning(f"无法解析完整JSON，尝试提取关键信息")
            return self._extract_partial_metadata(content)
            
        except Exception as e:
            logger.error(f"JSON解析异常: {e}")
            logger.error(f"原始内容前500字符: {content[:500]}")
            # 即使解析失败，也尝试提取部分信息
            try:
                return self._extract_partial_metadata(content)
            except Exception as inner_e:
                logger.error(f"提取部分元数据也失败: {inner_e}")
                raise ValueError(f"JSON解析失败: {e}")
    
    def _try_fix_json(self, json_str: str) -> Optional[str]:
        """
        尝试修复不完整的JSON字符串
        
        参数:
            json_str: 不完整的JSON字符串
            
        返回:
            Optional[str]: 修复后的JSON字符串，如果无法修复则返回None
        """
        try:
            # 移除多余的空白字符
            json_str = json_str.strip()
            
            # 如果JSON不完整，尝试补全
            if not json_str.endswith('}'):
                # 计算花括号的平衡
                open_count = json_str.count('{')
                close_count = json_str.count('}')
                
                # 如果开括号比闭括号多，添加相应数量的闭括号
                if open_count > close_count:
                    json_str += '}' * (open_count - close_count)
            
            # 尝试修复引号不匹配的问题
            # 简单的启发式方法：如果行以引号开始但没有结束引号，添加结束引号
            lines = json_str.split('\n')
            for i, line in enumerate(lines):
                line = line.strip()
                if line.startswith('"') and not line.endswith('"') and ':' in line:
                    # 如果这行看起来像是一个键值对但值没有引号，尝试修复
                    key, value = line.split(':', 1)
                    key = key.strip()
                    value = value.strip()
                    
                    # 如果键有引号但值没有，且值不是null、true、false或数字
                    if key.startswith('"') and key.endswith('"') and not value.startswith('"'):
                        if not any(value.endswith(suffix) for suffix in ['null', 'true', 'false'] + [str(i) for i in range(10)]):
                            # 尝试为值添加引号
                            if value and not value.endswith(','):
                                value = f'"{value}"'
                            elif value.endswith(','):
                                value = f'"{value[:-1]}",'
                    
                    lines[i] = f"{key}: {value}"
            
            json_str = '\n'.join(lines)
            
            # 验证修复后的JSON是否有效
            json.loads(json_str)
            return json_str
            
        except json.JSONDecodeError:
            return None
        except Exception:
            return None
    
    def _extract_partial_metadata(self, content: str) -> Dict[str, Any]:
        """
        从不完整或格式错误的响应中提取部分元数据
        
        参数:
            content: LLM响应内容
            
        返回:
            Dict[str, Any]: 提取的部分元数据
        """
        metadata = {}
        
        try:
            # 尝试提取标题
            title_patterns = [
                r'"title"\s*:\s*"([^"]+)"',
                r'title\s*:\s*"([^"]+)"',
                r'标题[：:]\s*([^\n]+)',
                r'Title[：:]\s*([^\n]+)'
            ]
            
            for pattern in title_patterns:
                match = re.search(pattern, content, re.IGNORECASE)
                if match:
                    metadata['title'] = match.group(1).strip()
                    break
            
            # 尝试提取作者
            author_patterns = [
                r'"authors"\s*:\s*\[(.*?)\]',
                r'authors\s*:\s*\[(.*?)\]',
                r'作者[：:]\s*([^\n]+)',
                r'Authors?[：:]\s*([^\n]+)'
            ]
            
            for pattern in author_patterns:
                match = re.search(pattern, content, re.IGNORECASE | re.DOTALL)
                if match:
                    authors_str = match.group(1).strip()
                    if authors_str:
                        # 简单解析作者列表
                        authors = []
                        for author_match in re.finditer(r'"([^"]+)"', authors_str):
                            authors.append({"name": author_match.group(1)})
                        if authors:
                            metadata['authors'] = authors
                    break
            
            # 尝试提取摘要
            abstract_patterns = [
                r'"abstract"\s*:\s*{\s*"en"\s*:\s*"([^"]+)"',
                r'abstract\s*:\s*{\s*"en"\s*:\s*"([^"]+)"',
                r'摘要[：:]\s*([^\n]+)',
                r'Abstract[：:]\s*([^\n]+)'
            ]
            
            for pattern in abstract_patterns:
                match = re.search(pattern, content, re.IGNORECASE)
                if match:
                    abstract = match.group(1).strip()
                    if 'abstract' not in metadata:
                        metadata['abstract'] = {}
                    metadata['abstract']['en'] = abstract
                    break
            
            # 尝试提取关键词
            keyword_patterns = [
                r'"keywords"\s*:\s*\[(.*?)\]',
                r'keywords\s*:\s*\[(.*?)\]',
                r'关键词[：:]\s*([^\n]+)',
                r'Keywords?[：:]\s*([^\n]+)'
            ]
            
            for pattern in keyword_patterns:
                match = re.search(pattern, content, re.IGNORECASE | re.DOTALL)
                if match:
                    keywords_str = match.group(1).strip()
                    if keywords_str:
                        # 解析关键词列表
                        keywords = []
                        # 尝试解析JSON数组格式
                        if keywords_str.startswith('[') and keywords_str.endswith(']'):
                            try:
                                keywords = json.loads(keywords_str)
                                if isinstance(keywords, list):
                                    keywords = [str(k).strip('"\'') for k in keywords if str(k).strip()]
                            except:
                                pass
                        
                        # 如果JSON解析失败，尝试简单分割
                        if not keywords:
                            # 分割逗号、分号或换行分隔的关键词
                            for sep in [',', ';', '\n']:
                                if sep in keywords_str:
                                    keywords = [k.strip().strip('"\'') for k in keywords_str.split(sep) if k.strip()]
                                    break
                        
                        # 如果还是没有，尝试提取引号内的内容
                        if not keywords:
                            for keyword_match in re.finditer(r'"([^"]+)"', keywords_str):
                                keywords.append(keyword_match.group(1))
                        
                        # 清理空值和重复项
                        keywords = [k for k in keywords if k and len(k.strip()) > 0]
                        if keywords:
                            metadata['keywords'] = list(set(keywords))  # 去重
                            logger.info(f"成功提取关键词: {metadata['keywords']}")
                            break
            
            # 如果还是没有提取到关键词，记录警告
            if 'keywords' not in metadata:
                for pattern in keyword_patterns:
                    match = re.search(pattern, content, re.IGNORECASE | re.DOTALL)
                    if match:
                        logger.warning(f"发现关键词信息但提取失败: {match.group(1)}")
                        break
            
            logger.info(f"成功提取部分元数据: {metadata}")
            logger.warning(f"部分元数据提取完成，但可能缺少关键词信息")
            return metadata
            
        except Exception as e:
            logger.error(f"提取部分元数据失败: {e}")
            return {}
    
    def extract_metadata_from_file(self, file_path: str) -> Dict[str, Any]:
        """
        从文件中提取元数据
        
        参数:
            file_path: markdown文件路径
            
        返回:
            Dict[str, Any]: 提取的元数据字典
        """
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            return self.extract_metadata_from_markdown(content)
        except Exception as e:
            logger.error(f"读取文件失败: {e}")
            raise ExternalServiceError(f"读取文件失败: {e}")
    
    def get_prompt_version(self) -> str:
        """
        获取当前使用的提示词版本
        
        返回:
            str: 提示词版本
        """
        return PROMPT_VERSION