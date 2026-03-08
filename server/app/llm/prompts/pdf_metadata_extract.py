"""PDF元数据提取提示词

功能：
- 从Mineru输出中提取论文元数据
- 识别标题、作者、摘要等关键信息
- 结构化输出便于后续处理

使用规范：
- 提示词模板要有清晰的版本控制
- 模板变量要有明确说明
- 提示词要支持多语言
- 记录提示词的使用效果
"""

# 提示词模板版本
PROMPT_VERSION = "pdf-metadata-extract-v1"

# 提示词模板
TEMPLATE = """
你是一个专业的学术论文元数据提取助手。你的任务是从以下Mineru解析的Markdown内容中提取结构化的论文元数据。

Markdown内容：
{markdown_content}

请提取以下信息并按JSON格式返回：

1. 论文标题（title）: 论文的完整标题
2. 中文标题（title_zh）: 如果有中文标题，请提取，如果没有，请你根据英文翻译
3. 作者列表（authors）: 每个作者包含姓名、机构、邮箱
4. 发表信息（publication）: 期刊、会议或出版社名称
5. 发表年份（year）: 发表年份
6. 日期（date）: 具体发表日期
7. DOI（doi）: 数字对象标识符
8. 文章类型（article_type）: journal, conference, preprint, book, thesis等
9. SCI分区（sci_quartile）: 无, Q1, Q2, Q3, Q4
10. 中科院分区（cas_quartile）: 无, 1区, 2区, 3区, 4区
11. CCF评级（ccf_rank）: 无, A, B, C
12. 影响因子（impact_factor）: 影响因子数值
13. 语言（language）: en, zh等
14. 页数（page_count）: 总页数
15. arXiv ID（arxiv_id）: arXiv预印本编号
16. ISSN/ISBN（issn_isbn）: 期刊ISSN或图书ISBN
17. 领域标签（categories）: 相关研究领域标签
18. 来源URL（source_url）: 原始来源链接
19. 摘要（abstract）: 包含en和zh的摘要对象，传入的如果没有，请你根据英文翻译
20. 关键词（keywords）: 关键词列表

请遵循以下规则：
1. 如果信息不明确或不存在，用null或空值使
2. 日期格式为YYYY-MM-DD
3. 影响因子保留2位小数
4. 标签和关键词使用小写
5. 作者信息尽可能完整提取

请只返回JSON格式的结果，不要包含其他解释文字。格式如下：
```json
{{
  "title": "论文标题",
  "title_zh": "中文标题",
  "authors": [
    {{
      "name": "作者姓名",
      "affiliation": "机构名称",
      "email": "邮箱地址"
    }}
  ],
  "publication": "期刊名称",
  "year": 2023,
  "date": "2023-05-15",
  "doi": "10.1000/1823",
  "article_type": "journal",
  "sci_quartile": "Q1",
  "cas_quartile": "1区",
  "ccf_rank": "A",
  "impact_factor": 3.5,
  "language": "en",
  "page_count": 12,
  "arxiv_id": "2301.00001",
  "issn_isbn": "1234-5678",
  "categories": ["machine learning", "natural language processing"],
  "source_url": "https://example.com/paper.pdf",
  "abstract": {{
    "en": "English abstract...",
    "zh": "中文摘要..."
  }},
  "keywords": ["keyword1", "keyword2", "keyword3"]
}}
```

如果无法提取有效信息，请返回包含空值的对应字段。
"""

# 提示词变量说明
VARIABLES = {
    "markdown_content": "Mineru解析的Markdown内容，包含论文全文和元数据"
}

# 使用示例
if __name__ == "__main__":
    example_markdown = """
# A Novel Approach to Machine Learning

## Abstract

This paper presents a novel approach to machine learning that combines deep learning techniques with traditional statistical methods. We demonstrate significant improvements over existing baselines on multiple benchmark datasets.

## Authors

- John Doe, University of Example, john@example.com
- Jane Smith, Company XYZ, jane@example.com

## Publication

International Conference on Machine Learning 2023
DOI: 10.1000/example.2023.123
"""
    
    prompt = TEMPLATE.format(markdown_content=example_markdown)
    print(prompt)