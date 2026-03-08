"""
论文AI对话API
"""
import logging
import json
from flask import Blueprint, request, jsonify, Response, stream_with_context
from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.domain.papers.repositories import PublicPaperRepository, UserPaperRepository
from app.services.paper_ai_features_service import PaperAIFeaturesService
from app.infra.llm import create_glm_client
from app.infra.storage.storage_factory import StorageFactory
from app.config.settings import get_settings
from app.core.typing import ID
from app.core.utils import now_iso

logger = logging.getLogger(__name__)

ai_chat_bp = Blueprint('ai_chat', __name__)


@ai_chat_bp.route('/<paper_type>-papers/<paper_id>/ai-chat', methods=['POST'])
@login_required
def ai_chat(paper_type: str, paper_id: str):
    """
    论文AI对话接口
    
    请求体:
    {
        "question": "用户的问题",
        "enable_markdown": true/false  # 是否结合markdown原文
    }
    """
    try:
        actor = get_current_actor()
        data = request.get_json()
        question = data.get('question', '').strip()
        enable_markdown = data.get('enable_markdown', False)
        
        if not question:
            return jsonify({"success": False, "message": "问题不能为空"}), 400
        
        # 获取论文
        if paper_type == 'user':
            repo = UserPaperRepository()
        elif paper_type == 'public':
            repo = PublicPaperRepository()
        else:
            return jsonify({"success": False, "message": "无效的论文类型"}), 400
        
        paper = repo.find_by_id(ID(paper_id))
        if not paper:
            return jsonify({"success": False, "message": "论文不存在"}), 404
        
        # 权限检查（用户论文）
        if paper_type == 'user' and str(paper.user_id) != actor.id:
            return jsonify({"success": False, "message": "无权限访问"}), 403
        
        # 检查并提取AI特征（如果不存在）
        if not paper.content.ai_features:
            logger.info(f"论文 {paper_id} 没有AI特征，开始提取")
            
            # 检查是否有markdown附件
            if not paper.content.attachments.markdown:
                return jsonify({
                    "success": False,
                    "message": "该论文没有markdown附件，无法使用AI功能"
                }), 400
            
            # 读取markdown内容
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
            markdown_key = paper.content.attachments.markdown.key
            markdown_bytes = storage.get_file(markdown_key)
            
            if not markdown_bytes:
                return jsonify({
                    "success": False,
                    "message": "无法读取markdown文件"
                }), 500
            
            markdown_content = markdown_bytes.decode('utf-8')
            
            # 提取特征
            features_service = PaperAIFeaturesService()
            features = features_service.extract_features(markdown_content)
            
            if not features:
                return jsonify({
                    "success": False,
                    "message": "特征提取失败"
                }), 500
            
            # 保存特征到数据库
            repo.update(paper.id, {
                'content.ai_features': features.model_dump(),
                'updated_at': now_iso()
            })
            logger.info(f"论文 {paper_id} AI特征已保存")

            # 更新内存中的paper对象
            paper.content.ai_features = features
        
        # 构建对话上下文
        context_parts = []
        
        # 添加AI特征
        features = paper.content.ai_features
        context_parts.append(f"""论文基本信息：
- 标题：{paper.content.metadata.title}
- 研究问题：{features.problem or '未知'}
- 研究目标：{features.goal or '未知'}
- 方法：{features.method or '未知'}
- 核心贡献：{', '.join(features.contribution) if features.contribution else '未知'}
- 关键结论：{features.result or '未知'}
- 局限性：{features.limitation or '未知'}
- 关键词：{', '.join(features.keywords) if features.keywords else '未知'}""")
        
        # 如果启用markdown，添加原文（截取）
        if enable_markdown:
            if paper.content.attachments.markdown:
                settings = get_settings()
                storage = StorageFactory.create(settings.STORAGE_TYPE)
                markdown_key = paper.content.attachments.markdown.key
                markdown_bytes = storage.get_file(markdown_key)
                
                if markdown_bytes:
                    markdown_content = markdown_bytes.decode('utf-8')
                    # 截取前10000字符
                    content_preview = markdown_content[:10000]
                    context_parts.append(f"\n论文原文（部分）：\n{content_preview}")
        
        context = "\n".join(context_parts)

        system_prompt = "你是一个论文阅读助手，帮助用户理解和分析学术论文。请基于提供的论文信息回答用户的问题。"

        def generate():
            try:
                logger.info(f"调用GLM流式API，问题：{question[:50]}...")

                # 直接使用zai-sdk的流式调用
                from zai import ZhipuAiClient
                import os
                client = ZhipuAiClient(api_key=os.getenv('GLM_API_KEY'))

                response = client.chat.completions.create(
                    model="glm-4-flash",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": f"{context}\n\n用户问题：{question}"}
                    ],
                    temperature=0.7,
                    max_tokens=2000,
                    stream=True
                )

                for chunk in response:
                    if chunk.choices and chunk.choices[0].delta.content:
                        content = chunk.choices[0].delta.content
                        yield f"data: {json.dumps({'content': content}, ensure_ascii=False)}\n\n"

                yield "data: [DONE]\n\n"
            except Exception as e:
                logger.error(f"流式响应失败: {e}", exc_info=True)
                yield f"data: {json.dumps({'error': str(e)}, ensure_ascii=False)}\n\n"

        return Response(generate(), mimetype='text/event-stream', headers={
            'Cache-Control': 'no-cache',
            'X-Accel-Buffering': 'no'
        })
        
    except Exception as e:
        logger.error(f"AI对话失败: {e}", exc_info=True)
        return jsonify({
            "success": False,
            "message": f"AI对话失败: {str(e)}"
        }), 500

