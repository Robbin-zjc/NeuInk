"""
论文总结生成API

功能：
- 基于论文markdown生成不同类型的总结
- 使用GLM模型进行内容生成
"""

from flask import Blueprint, request, jsonify
import logging

logger = logging.getLogger(__name__)

from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.core.typing import ID
from app.domain.papers.repositories import UserPaperRepository
from app.infra.storage.storage_factory import StorageFactory
from app.config.settings import get_settings
from app.infra.llm.factory import create_glm_client

bp = Blueprint('paper_summary', __name__)

# 预设提示词模板
PROMPT_TEMPLATES = {
    "overview": """你是资深科研论文审稿人。请阅读以下论文内容：
{paper_text}
请用中文输出一个"速读卡片"，必须包含：

一句话总结（≤30字）

研究问题：作者到底想解决什么？（2-3句）

核心贡献：列3点，每点≤20字

方法一句话：方法/模型/框架的主干是什么？

实验一句话：主要验证了什么？用什么数据集/指标？

局限与风险：列3点（含可能失效场景）

适用人群：这篇论文对"研究者/工程师/产品"分别有什么价值？每类1句
若论文信息不足，请明确写"文中未提供"。""",

    "problem": """你是论文解构助手，请从"问题定义"角度解析论文：
{paper_text}
输出结构如下：
A. 背景与痛点：用3条要点说明现实/学术瓶颈
B. 任务定义：给出输入X、输出Y、目标函数/评价指标（若有）
C. 关键假设：作者默认了哪些条件？（≥3条）
D. 现有方法为何不够：按"性能/成本/可扩展/鲁棒/可解释"分类各写1条
E. 作者的研究问题（Research Questions）：用问句形式列出2-4条
F. 论文要证明的主张（Claims）：列出3条可被实验验证的陈述
要求：尽量引用论文原话中的术语，但不要大段照抄。""",

    "method": """你是方法论讲解专家。阅读论文：
{paper_text}
请把方法拆成"可实现的模块"，输出：

方法总览：用流程图式文本表示（例如：输入→步骤1→步骤2→输出）

模块列表：每个模块包含【目的/输入/输出/关键公式或伪代码/复杂度/易错点】

与 baseline 的差异点：列出作者相对常见做法的关键改动（≥5条）

训练/推理细节：超参、损失、采样、解码等（能提取多少写多少）

如果要复现：最少需要哪些信息？哪些在文中缺失？
注意：不要泛泛而谈，必须绑定到论文中真实描述的组件。""",

    "comparison": """你是审稿人，请对论文做横向对比定位：
{paper_text}
输出必须包含：

作者声称的 novelty 是什么？（用作者口径复述）

最相关的对比对象：列出3-7类方法（例如：xxx类、yyy类），并说明为什么相关

对比矩阵：用表格（markdown）输出：方法类别 | 核心思想 | 优势 | 劣势 | 与本文关系（替代/互补/被本文改进）

公平性检查：对比是否可能不公平？（数据、指标、计算量、调参、训练步数等）

结论强度：论文结论是否"因果/相关/仅在特定设置成立"？给出理由
若论文未给出某些对比信息，请标注"未给出，需补充"。""",

    "experiment": """你是"证据链审计员"。阅读论文：
{paper_text}
请输出：
A. 论文想证明的3个核心命题（Claims）
B. 每个命题对应的证据：实验/消融/可视化/理论（逐条对应）
C. 实验设置清单：数据集、划分、预处理、指标、统计显著性、硬件、训练预算
D. 消融实验解读：每个组件的边际贡献是什么？是否存在替代解释？
E. 失败案例/负面结果：论文有没有报告？没有的话，推测最可能的失败场景（≥3条，需说明推测依据）
F. 你会增加的3个实验：目的、设计、预期能验证什么
要求：不要只复述结果，要评估"证据是否支撑命题"。"""
}


# 测试路由
@bp.route('/test-summary-api', methods=['GET'])
def test_summary_api():
    """测试路由是否正常工作"""
    logger.info("测试路由被访问")
    return {"status": "ok", "message": "Paper summary API is working"}


@bp.route('/user-papers/<paper_id>/generate-summary', methods=['POST'])
@login_required
def generate_paper_summary(paper_id: str):
    """
    生成论文总结

    权限: 登录用户

    请求体:
        {
            "summary_type": "overview" | "problem" | "method" | "comparison" | "experiment"
        }

    返回:
        {
            "status": "success",
            "data": {
                "content": "生成的总结内容（markdown格式）"
            }
        }
    """
    logger.info(f"收到生成论文总结请求: paper_id={paper_id}")

    try:
        actor = get_current_actor()
        logger.info(f"当前用户: {actor.id}")

        # 解析请求
        data = request.get_json()
        logger.info(f"请求数据: {data}")

        if not data or 'summary_type' not in data:
            logger.warning("请求体缺少summary_type字段")
            return jsonify({
                "success": False,
                "error": "invalid_request",
                "message": "请求体必须包含summary_type字段"
            }), 400

        summary_type = data['summary_type']
        logger.info(f"总结类型: {summary_type}")

        if summary_type not in PROMPT_TEMPLATES:
            logger.warning(f"不支持的总结类型: {summary_type}")
            return jsonify({
                "success": False,
                "error": "invalid_request",
                "message": f"不支持的总结类型: {summary_type}"
            }), 400

        # 获取论文
        logger.info(f"开始获取论文: {paper_id}")
        repo = UserPaperRepository()
        paper = repo.find_by_id(ID(paper_id))
        if not paper:
            logger.warning(f"论文不存在: {paper_id}")
            return jsonify({
                "success": False,
                "error": "not_found",
                "message": "论文不存在"
            }), 404

        logger.info(f"论文获取成功，用户ID: {paper.user_id}")

        # 检查权限
        if str(paper.user_id) != actor.id:
            logger.warning(f"权限不足: paper.user_id={paper.user_id}, actor.id={actor.id}")
            return jsonify({
                "success": False,
                "error": "forbidden",
                "message": "无权限访问此论文"
            }), 403

        # 检查是否有markdown附件
        if not paper.content.attachments.markdown:
            logger.warning(f"论文没有markdown附件: {paper_id}")
            return jsonify({
                "success": False,
                "error": "no_markdown",
                "message": "该论文没有markdown附件，无法生成总结"
            }), 400

        # 读取markdown内容
        logger.info("开始读取markdown内容")
        settings = get_settings()
        storage = StorageFactory.create(settings.STORAGE_TYPE)
        markdown_key = paper.content.attachments.markdown.key
        logger.info(f"Markdown key: {markdown_key}")

        markdown_bytes = storage.get_file(markdown_key)

        if not markdown_bytes:
            logger.error(f"无法读取markdown文件: {markdown_key}")
            return jsonify({
                "success": False,
                "error": "file_error",
                "message": "无法读取markdown文件"
            }), 500

        markdown_content = markdown_bytes.decode('utf-8')
        logger.info(f"Markdown内容长度: {len(markdown_content)} 字符")

        # 构建提示词
        prompt = PROMPT_TEMPLATES[summary_type].format(paper_text=markdown_content)
        logger.info(f"提示词长度: {len(prompt)} 字符")

        # 调用GLM生成总结
        logger.info("开始调用GLM生成总结")
        glm_client = create_glm_client(model="glm-4-flash")
        response = glm_client.chat_completion(
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=4000,
            stream=False
        )

        summary_content = response.content
        logger.info(f"总结生成成功，长度: {len(summary_content)} 字符")

        return jsonify({
            "success": True,
            "data": {"content": summary_content}
        }), 200
        
    except Exception as e:
        logger.error(f"生成论文总结失败: {e}", exc_info=True)
        return jsonify({
            "success": False,
            "error": "internal_error",
            "message": f"生成总结失败: {str(e)}"
        }), 500

