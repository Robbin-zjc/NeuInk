"""
PDF解析异步任务：处理Mineru轮询和后续处理

功能：
- 定期轮询Mineru任务状态
- 下载解析结果文件
- 上传到对象存储
- 更新ParseStatus
- 处理错误和重试

使用规范：
- 使用Celery进行异步处理
- 支持定时轮询
- 详细的错误日志记录
"""

import logging
import json
import requests
from typing import Dict, Any, Optional
from app.tasks import celery_app
from app.domain.papers.repositories import PublicPaperRepository, UserPaperRepository
from app.domain.papers.models import MineruProgress
from app.infra.clients.mineru_client import MineruClient
from app.core.utils import now_iso
from app.core.errors import MineruError, DatabaseError

logger = logging.getLogger(__name__)


@celery_app.task(name='app.tasks.pdf_parse_tasks.poll_mineru_status', 
                 bind=True, max_retries=10)
def poll_mineru_status(self, paper_id: str, paper_type: str = "user"):
    """
    轮询Mineru任务状态
    
    参数:
        paper_id: 论文ID
        paper_type: 论文类型 ('user' 或 'public')
    """
    repo = PublicPaperRepository() if paper_type == "public" else UserPaperRepository()
    mineru = MineruClient()
    
    try:
        # 获取论文和当前解析状态
        paper = repo.find_by_id(paper_id)
        if not paper:
            logger.error(f"论文不存在: {paper_id}")
            return
        
        parse_status = paper.parse_status
        if not parse_status:
            logger.warning(f"论文无解析状态: {paper_id}")
            return
        
        task_id = parse_status.mineru_task_id
        if not task_id:
            logger.warning(f"论文无Mineru任务ID: {paper_id}")
            return
        
        # 查询Mineru状态
        status_result = mineru.get_task_status(task_id)
        data = status_result.get("data", {})
        state = data.get("state")
        
        logger.info(f"Mineru状态: {task_id}, state={state}")
        
        # 更新进度
        progress = data.get("extract_progress", {})
        mineru_progress = MineruProgress(
            extracted_pages=progress.get("extracted_pages", 0),
            total_pages=progress.get("total_pages", 0)
        )
        
        # 计算百分比进度
        total_pages = mineru_progress.total_pages or 1
        progress_percent = int((mineru_progress.extracted_pages / total_pages) * 50)  # 0-50%
        
        # 更新ParseStatus
        parse_status.status = "mineru-parsing"
        parse_status.progress = progress_percent
        parse_status.mineru_state = state
        parse_status.mineru_progress = mineru_progress
        
        if state == "done":
            # Mineru完成，下载结果
            download_mineru_results.delay(paper_id, paper_type, task_id)
        elif state == "failed":
            # Mineru失败
            parse_status.status = "failed"
            parse_status.stage = "failed"
            parse_status.message = data.get("err_msg", "Mineru解析失败")
            logger.error(f"Mineru任务失败: {task_id}, {parse_status.message}")
        
        # 保存更新
        repo.update(paper_id, {
            "parse_status": parse_status.model_dump(by_alias=True),
            "updated_at": now_iso()
        })
        
    except Exception as e:
        logger.error(f"轮询Mineru状态失败: {e}")
        # 重试
        if self.request.retries < self.max_retries:
            raise self.retry(exc=e, countdown=30)
        else:
            # 最终失败
            try:
                parse_status = paper.parse_status
                parse_status.status = "failed"
                parse_status.message = f"轮询失败: {str(e)}"
                repo.update(paper_id, {
                    "parse_status": parse_status.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
            except:
                pass


@celery_app.task(name='app.tasks.pdf_parse_tasks.download_mineru_results')
def download_mineru_results(paper_id: str, paper_type: str, task_id: str):
    """
    下载Mineru结果文件

    参数:
        paper_id: 论文ID
        paper_type: 论文类型
        task_id: Mineru任务ID
    """
    from app.domain.papers.services.pdf_parse_service import PdfParseService
    from app.domain.papers.models import AttachmentFile

    repo = PublicPaperRepository() if paper_type == "public" else UserPaperRepository()
    service = PdfParseService()

    try:
        # 下载并解压Mineru结果
        logger.info(f"开始下载Mineru结果: paper_id={paper_id}, task_id={task_id}")
        artifacts = service.download_and_extract_results(paper_id, task_id, paper_type)

        # 更新ParseStatus
        paper = repo.find_by_id(paper_id)
        parse_status = paper.parse_status
        parse_status.stage = "mineru-done"
        parse_status.status = "parse-review"
        parse_status.progress = 50
        parse_status.message = "Mineru解析完成，正在提取元数据..."

        # 更新 content.attachments（将解析结果保存到附件中）
        updated_content = paper.content.model_copy()

        # 更新 markdown 附件
        if artifacts.markdown_url:
            # 优先使用保存的完整key，如果没有则从URL提取
            markdown_key = artifacts.other_files.get("markdown_key")
            if not markdown_key:
                markdown_key = artifacts.markdown_url.split('neuink/', 1)[1] if 'neuink/' in artifacts.markdown_url else artifacts.markdown_url.split('/')[-1]
            updated_content.attachments.markdown = AttachmentFile(
                url=artifacts.markdown_url,
                key=markdown_key,
                size=0,
                uploaded_at=now_iso()
            )

        # 更新 content_list 附件
        if artifacts.content_list_json_url:
            # 优先使用保存的完整key，如果没有则从URL提取
            content_list_key = artifacts.other_files.get("content_list_key")
            if not content_list_key:
                content_list_key = artifacts.content_list_json_url.split('neuink/', 1)[1] if 'neuink/' in artifacts.content_list_json_url else artifacts.content_list_json_url.split('/')[-1]
            updated_content.attachments.content_list = AttachmentFile(
                url=artifacts.content_list_json_url,
                key=content_list_key,
                size=0,
                uploaded_at=now_iso()
            )

        repo.update(paper_id, {
            "content": updated_content.model_dump(by_alias=True),
            "parse_status": parse_status.model_dump(by_alias=True),
            "updated_at": now_iso()
        })
        
        # 提取元数据
        try:
            logger.info(f"开始提取元数据: paper_id={paper_id}")
            extracted_metadata = service.extract_and_update_metadata(paper_id, paper_type)
            
            if extracted_metadata:
                # 更新解析状态消息
                parse_status.message = f"Mineru解析完成，已提取元数据: {extracted_metadata.get('title', 'N/A')}"
            else:
                parse_status.message = "Mineru解析完成，元数据提取失败，但可以继续手动设置"
            
            # 更新解析状态
            repo.update(paper_id, {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            })
        except Exception as e:
            logger.error(f"提取元数据失败: {e}")
            # 元数据提取失败不影响整体流程
            parse_status.message = "Mineru解析完成，元数据提取失败，但可以继续手动设置"
            repo.update(paper_id, {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            })

        logger.info(f"Mineru结果已下载并解压: {paper_id}")

    except Exception as e:
        logger.error(f"下载Mineru结果失败: {e}")
        try:
            paper = repo.find_by_id(paper_id)
            parse_status = paper.parse_status
            parse_status.status = "failed"
            parse_status.stage = "failed"
            parse_status.message = f"下载结果失败: {str(e)}"
            repo.update(paper_id, {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            })
        except Exception as inner_e:
            logger.error(f"更新失败状态也失败了: {inner_e}")

