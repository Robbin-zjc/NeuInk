"""
文本/Markdown解析提示词

功能：
- 将文本/Markdown解析为结构化Blocks
- 支持多种块类型识别
- 保持原文格式和结构

使用规范：
- 提示词模板要有清晰的版本控制
- 模板变量要有明确说明
- 提示词要支持多语言
- 记录提示词的使用效果
"""

# 提示词模板版本
PROMPT_VERSION = "parse-blocks-v1"

# 提示词模板
TEMPLATE = """
你是一个专业的学术论文结构分析助手。你的任务是将用户输入的文本（可能包含Markdown格式）解析为结构化的内容块。

请仔细分析以下文本，识别其中的不同类型的内容，并将其转换为JSON格式的块列表。

文本内容：
{text}

请识别以下类型的块：
1. 标题块（heading）: 根据内容层级确定1-6级标题
2. 段落块（paragraph）: 普通文本段落
3. 数学公式块（math）: LaTeX格式的数学公式
4. 图片块（figure）: 图片引用或说明
5. 表格块（table）: 表格内容或引用
6. 代码块（code）: 代码片段
7. 有序列表块（ordered-list）: 有序的列表项
8. 无序列表块（unordered-list）: 无序的列表项
9. 引用块（quote）: 引用内容
10. 分割线块（divider）: 内容分隔线

对于每个块，请提供以下信息：
- type: 块类型（必须是上述类型之一）
- content: 块的主要内容（文本、公式等）
- level: 标题级别（仅标题块需要，1-6）
- language: 代码语言（仅代码块需要）
- items: 列表项（仅列表块需要）
- caption: 说明文字（图片、表格块可能需要）

请遵循以下规则：
1. 保持原文的语义结构
2. 合理拆分长段落
3. 识别并保留Markdown格式标记
4. 数学公式保持LaTeX格式
5. 列表项保持原有顺序

请只返回JSON格式的结果，不要包含其他解释文字。格式如下：
```json
{
  "blocks": [
    {
      "type": "heading",
      "level": 1,
      "content": "章节标题"
    },
    {
      "type": "paragraph",
      "content": "段落内容..."
    }
    // 更多块...
  ]
}
```

如果没有明确的内容块类型，请使用"paragraph"作为默认类型。
如果内容为空或无法解析，请返回空的blocks数组。
"""

# 提示词变量说明
VARIABLES = {
    "text": "用户输入的原始文本内容，可能包含Markdown格式",
    "language": "目标语言（如zh, en），用于生成对应语言的提示词"
}

# 使用示例
def build_prompt(text: str, language: str = "zh") -> str:
    """
    构建解析提示词
    
    参数:
        text: 要解析的文本
        language: 目标语言
        
    返回:
        str: 构建好的提示词
    """
    language_prefix = {
        "zh": "请将以下中文文本",
        "en": "Please parse the following English text"
    }
    
    return TEMPLATE.format(
        text=text,
        language_intro=language_prefix.get(language, "请解析以下文本")
    )


# 示例用法
if __name__ == "__main__":
    example_text = """
# 第一章 引言

这是第一章的引言部分，包含以下内容：

## 1.1 研究背景

随着人工智能技术的发展，大语言模型在各个领域都展现出了强大的能力。

## 1.2 研究意义

本研究具有重要的理论和实践意义。

$$E=mc^2$$

表1: 研究方法对比

| 方法 | 准确率 | 召回率 |
|------|--------|--------|
| 方法A | 85% | 92% |
| 方法B | 89% | 88% |

1. 首先要收集数据
2. 然后进行预处理
3. 最后训练模型

> "机器学习是让计算机自动学习的技术。"

---

## 1.3 主要贡献

本文的主要贡献包括：
1. 提出了新的算法
2. 设计了实验方案
3. 验证了方法有效性
"""
    
    prompt = build_prompt(example_text, "zh")
    print(prompt)