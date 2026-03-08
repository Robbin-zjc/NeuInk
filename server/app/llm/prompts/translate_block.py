"""块翻译提示词

功能：
- 翻译单个内容块
- 保持原文格式和结构
- 支持专业术语准确翻译

使用规范：
- 提示词模板要有清晰的版本控制
- 模板变量要有明确说明
- 提示词要支持多语言
- 记录提示词的使用效果
"""

# 提示词模板版本
PROMPT_VERSION = "translate-block-v1"

# 提示词模板
TEMPLATE = """
你是一个专业的学术论文翻译助手。你的任务是将以下{source_language}学术内容准确翻译为{target_language}，保持学术严谨性和专业术语的准确性。

原文内容：
{original_text}

内容类型：{content_type}

请遵循以下翻译原则：
1. 保持学术写作的严谨性和正式性
2. 专业术语要准确翻译，必要时保留原文术语并在括号中注明原文
3. 数学公式、符号、编号等保持不变
4. 参考文献标记保持原格式
5. 图表标题和说明要简洁明了
6. 保持原文的段落结构和逻辑关系

{context_info}

请只返回翻译后的内容，不要包含任何解释或说明。如果内容包含特殊格式（如LaTeX公式、代码等），请保持原格式。

翻译目标：{target_language}
专业领域：{domain}
"""

# 提示词变量说明
VARIABLES = {
    "original_text": "原文内容，需要翻译的文本",
    "source_language": "源语言，如en、zh",
    "target_language": "目标语言，如zh、en",
    "content_type": "内容类型，如paragraph、title、caption等",
    "context_info": "上下文信息，提供额外的翻译指导",
    "domain": "专业领域，如计算机科学、生物学等"
}

# 内容类型特定指导
CONTENT_TYPE_GUIDANCE = {
    "title": "这是标题翻译，请保持简洁有力",
    "abstract": "这是摘要翻译，请保持学术严谨性",
    "paragraph": "这是段落翻译，请保持逻辑连贯",
    "figure_caption": "这是图片说明翻译，请简洁明了",
    "table_caption": "这是表格标题翻译，请准确反映内容",
    "equation": "这是公式翻译，通常不需要翻译，保持原格式",
    "code": "这是代码翻译，代码本身通常不需要翻译",
    "reference": "这是参考文献翻译，请保持引用格式"
}

# 使用示例
def build_prompt(
    original_text: str, 
    source_language: str = "en", 
    target_language: str = "zh",
    content_type: str = "paragraph",
    domain: str = "计算机科学"
) -> str:
    """
    构建翻译提示词
    
    参数:
        original_text: 原文内容
        source_language: 源语言
        target_language: 目标语言
        content_type: 内容类型
        domain: 专业领域
        
    返回:
        str: 构建好的提示词
    """
    # 获取内容类型特定指导
    context_info = CONTENT_TYPE_GUIDANCE.get(content_type, "")
    
    # 语言特定前缀
    lang_prefix = {
        "zh": "请将以下英文",
        "en": "Please translate the following Chinese",
        "ja": "以下の英語を",
        "fr": "Veuillez traduire le texte anglais suivant"
    }
    
    language_intro = lang_prefix.get(target_language, "请将以下文本翻译为")
    
    return TEMPLATE.format(
        original_text=original_text,
        source_language=source_language,
        target_language=target_language,
        content_type=content_type,
        context_info=f"\n{context_info}" if context_info else "",
        domain=domain
    )


# 示例用法
if __name__ == "__main__":
    # 标题翻译示例
    title_prompt = build_prompt(
        original_text="A Novel Approach to Machine Learning",
        source_language="en",
        target_language="zh",
        content_type="title",
        domain="计算机科学"
    )
    print("=== 标题翻译提示词 ===")
    print(title_prompt)
    
    # 段落翻译示例
    paragraph_prompt = build_prompt(
        original_text="This paper presents a novel approach to machine learning that combines deep learning techniques with traditional statistical methods.",
        source_language="en",
        target_language="zh",
        content_type="paragraph",
        domain="计算机科学"
    )
    print("\n=== 段落翻译提示词 ===")
    print(paragraph_prompt)
    
    # 图片说明翻译示例
    caption_prompt = build_prompt(
        original_text="Figure 1: Architecture of the proposed model",
        source_language="en",
        target_language="zh",
        content_type="figure_caption",
        domain="计算机科学"
    )
    print("\n=== 图片说明翻译提示词 ===")
    print(caption_prompt)
    
    # 数学公式示例
    equation_prompt = build_prompt(
        original_text="$E = mc^2$",
        source_language="en",
        target_language="zh",
        content_type="equation",
        domain="数学"
    )
    print("\n=== 数学公式提示词 ===")
    print(equation_prompt)