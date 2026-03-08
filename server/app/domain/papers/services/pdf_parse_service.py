"""
PDF解析服务：处理整个PDF→Paper的解析流程

功能：
- 管理PDF解析的完整生命周期
- 与Mineru API交互
- 下载和解压ZIP结果文件
- 保存文件到本地存储
- 处理content_list.json和解析结果文件
- 更新ParseStatus状态
- 支持图片修复、Section划分、Block选择

使用规范：
- 与Mineru客户端交互
- 维护ParseStatus状态机
- 文件存储在 storage/papers/{paper_id}/ 下
- 异步轮询由Celery任务负责
"""

import logging
import json
import os
import requests
import zipfile
import shutil
from typing import Dict, Any, Optional, List
from pathlib import Path
from io import BytesIO
from app.core.typing import ID, Actor
from app.core.errors import (
    AuthenticationError, AuthorizationError, DatabaseError,
    ValidationError, MineruError, NotFoundError
)
from app.domain.papers.models import (
    PublicPaper, UserPaper, ParseStatus, MineruProgress, AttachmentFile,
    PaperMetadata, Author
)
from app.domain.papers.repositories import PublicPaperRepository, UserPaperRepository
from app.infra.clients.mineru_client import MineruClient
from app.infra.llm import MetadataExtractor
from app.core.utils import now_iso
from app.core.id import new_id
from app.config.settings import get_settings

logger = logging.getLogger(__name__)


class PdfParseService:
    """PDF解析服务"""

    def __init__(self,
                 public_paper_repo: PublicPaperRepository = None,
                 user_paper_repo: UserPaperRepository = None,
                 mineru_client: MineruClient = None,
                 metadata_extractor: MetadataExtractor = None):
        """初始化PDF解析服务"""
        self.public_paper_repo = public_paper_repo or PublicPaperRepository()
        self.user_paper_repo = user_paper_repo or UserPaperRepository()
        self.mineru = mineru_client or MineruClient()
        self.metadata_extractor = metadata_extractor or MetadataExtractor()
        self.settings = get_settings()
        self.storage_base = Path(self.settings.LOCAL_STORAGE_PATH or "./storage")

    def start_pdf_parsing(self, paper_id: ID, pdf_file_key: str,
                         paper_type: str = "user") -> ParseStatus:
        """
        开始PDF解析流程（使用单个文件解析方式）

        参数:
            paper_id: 论文ID
            pdf_file_key: PDF文件存储键
            paper_type: 论文类型 ('user' 或 'public')

        返回:
            ParseStatus: 更新后的解析状态
        """
        return self.start_pdf_parsing_with_idempotency(paper_id, pdf_file_key, paper_type)
    
    def start_pdf_parsing_with_idempotency(self, paper_id: ID, pdf_file_key: str,
                                         paper_type: str = "user",
                                         request_id: Optional[str] = None) -> ParseStatus:
        """
        开始PDF解析流程（带幂等性）

        参数:
            paper_id: 论文ID
            pdf_file_key: PDF文件存储键
            paper_type: 论文类型 ('user' 或 'public')
            request_id: 请求ID（用于去重）

        返回:
            ParseStatus: 更新后的解析状态
        """
        repo = self._get_repo(paper_type)

        try:
            # 检查是否已在解析中（幂等性检查）
            paper = repo.find_by_id(paper_id)
            if paper and paper.parse_status:
                ps = paper.parse_status
                current_status = ps.status

                if ps.status in ["mineru-parsing", "parse-review", "select-section", "completed"]:
                    return ps
                if ps.status == "idle" and ps.mineru_task_id:  # 只有已有task才认为可幂等
                    return ps

            # 1. 读取PDF文件
            from app.infra.storage.storage_factory import StorageFactory
            from app.config.settings import get_settings
            
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
            
            pdf_bytes = storage.get_file(pdf_file_key)
            if not pdf_bytes:
                raise MineruError(f"无法读取PDF文件: {pdf_file_key}")
            
            filename = pdf_file_key.split('/')[-1]

            # 2. 使用单个文件解析方式创建Mineru任务
            from io import BytesIO
            file_obj = BytesIO(pdf_bytes)

            result = self.mineru.create_single_file_task(
                file_obj=file_obj,
                filename=filename,
                data_id=str(paper_id)
            )

            task_id = result.get("data", {}).get("task_id")
            data_id = result.get("data", {}).get("data_id")

            if not task_id:
                raise MineruError("Mineru未返回task_id")

            # 3. 更新ParseStatus（使用task_id查询状态）
            parse_status = ParseStatus(
                status="mineru-parsing", 
                progress=0,
                mineru_task_id=task_id,  # 使用task_id查询状态
                mineru_state="pending",
            )

            # 4. 保存到数据库
            update_data = {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            }
            
            # 如果有请求ID，也保存它
            if request_id:
                update_data["request_id"] = request_id
            
            repo.update(paper_id, update_data)

            logger.info(f"PDF解析已启动（幂等性）: paper_id={paper_id}, task_id={task_id}, data_id={data_id}, request_id={request_id}")
            return parse_status

        except Exception as e:
            logger.error(f"启动PDF解析失败（幂等性）: {e}")
            # 更新为失败状态
            parse_status = ParseStatus(
                status="failed",
                mineru_state="failed",
                stage="failed",
                message=str(e)
            )
            repo.update(paper_id, {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            })
            raise

    def check_and_process_parse_progress(self, paper_id: ID, paper_type: str = "user") -> ParseStatus:
        """
        检查并处理解析进度（前端主动查询方式）

        参数:
            paper_id: 论文ID
            paper_type: 论文类型 ('user' 或 'public')

        返回:
            ParseStatus: 更新后的解析状态
        """
        repo = self._get_repo(paper_type)
        
        try:
            # 获取论文和当前解析状态
            paper = repo.find_by_id(paper_id)
            if not paper:
                raise NotFoundError(f"论文不存在: {paper_id}")

            parse_status = paper.parse_status
            logger.info(f"论文解析状态: paper_id={paper_id}, status={parse_status.status if parse_status else None}")

            if not parse_status:
                logger.error(f"论文无解析状态: paper_id={paper_id}")
                raise ValidationError(f"此论文没有解析状态，可能是通过手动创建的。请重新上传PDF以启动解析。")

            if not parse_status.mineru_task_id:
                logger.error(f"论文无Mineru任务ID: paper_id={paper_id}")
                raise ValidationError(f"此论文没有PDF解析任务，可能是通过手动创建的。请重新上传PDF以启动解析。")
            
            logger.info(f"PDF解析状态: stage={parse_status.stage}, task_id={parse_status.mineru_task_id}")
            
            task_id = parse_status.mineru_task_id
            if not task_id:
                logger.error(f"论文无Mineru任务ID: paper_id={paper_id}, stage={parse_status.stage}")
                raise ValidationError(f"此论文的解析任务ID丢失，可能是旧数据。请删除此论文并重新上传PDF。")

            # 检查是否需要迁移旧数据（状态是select-section但attachments中没有文件）
            if (parse_status.status == "select-section" and
                parse_status.stage == "mineru-done" and
                not paper.content.attachments.content_list):
                logger.info(f"检测到旧数据格式，开始迁移: paper_id={paper_id}")
                # 重新下载并保存文件到attachments
                artifacts = self.download_and_extract_results(paper_id, task_id, paper_type)

                # 更新 content.attachments
                updated_content = paper.content.model_copy()
                if artifacts.get("markdown_url"):
                    # 从 URL 提取完整 key
                    markdown_key = artifacts["markdown_url"].split('neuink/', 1)[1] if 'neuink/' in artifacts["markdown_url"] else artifacts["markdown_url"].split('/')[-1]
                    updated_content.attachments.markdown = AttachmentFile(
                        url=artifacts["markdown_url"],
                        key=markdown_key,
                        size=0,
                        uploaded_at=now_iso()
                    )
                if artifacts.get("content_list_json_url"):
                    # 从 URL 提取完整 key
                    content_list_key = artifacts["content_list_json_url"].split('neuink/', 1)[1] if 'neuink/' in artifacts["content_list_json_url"] else artifacts["content_list_json_url"].split('/')[-1]
                    updated_content.attachments.content_list = AttachmentFile(
                        url=artifacts["content_list_json_url"],
                        key=content_list_key,
                        size=0,
                        uploaded_at=now_iso()
                    )

                # 保存更新
                repo.update(paper_id, {
                    "content": updated_content.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
                logger.info(f"旧数据迁移完成: paper_id={paper_id}")
                return parse_status

            # 查询Mineru状态
            status_result = self.mineru.get_task_status(task_id)
            data = status_result.get("data", {})
            state = data.get("state")
            
            logger.info(f"Mineru状态查询: {task_id}, state={state}")
            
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
            parse_status.stage = "mineru-processing"
            
            if state == "done":
                # Mineru完成，下载结果
                logger.info(f"Mineru任务完成，开始下载结果: {task_id}")
                artifacts = self.download_and_extract_results(paper_id, task_id, paper_type)

                # 更新 content.attachments（将解析结果保存到附件中）
                updated_content = paper.content.model_copy()

                # 更新 markdown 附件
                if artifacts.get("markdown_url"):
                    # 优先使用保存的完整key，如果没有则从URL提取
                    markdown_key = artifacts["other_files"].get("markdown_key")
                    if not markdown_key:
                        markdown_key = artifacts["markdown_url"].split('neuink/', 1)[1] if 'neuink/' in artifacts["markdown_url"] else artifacts["markdown_url"].split('/')[-1]
                    updated_content.attachments.markdown = AttachmentFile(
                        url=artifacts["markdown_url"],
                        key=markdown_key,
                        size=0,
                        uploaded_at=now_iso()
                    )

                # 更新 content_list 附件
                if artifacts.get("content_list_json_url"):
                    # 优先使用保存的完整key，如果没有则从URL提取
                    content_list_key = artifacts["other_files"].get("content_list_key")
                    if not content_list_key:
                        content_list_key = artifacts["content_list_json_url"].split('neuink/', 1)[1] if 'neuink/' in artifacts["content_list_json_url"] else artifacts["content_list_json_url"].split('/')[-1]
                    updated_content.attachments.content_list = AttachmentFile(
                        url=artifacts["content_list_json_url"],
                        key=content_list_key,
                        size=0,
                        uploaded_at=now_iso()
                    )

                # 先保存content，因为元数据提取需要读取markdown文件
                repo.update(paper_id, {
                    "content": updated_content.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
                
                # 提取元数据（包括摘要和关键词）
                extracted_metadata = None
                try:
                    logger.info(f"开始提取元数据: paper_id={paper_id}")
                    extracted_metadata = self.extract_and_update_metadata(paper_id, paper_type)
                    logger.info(f"元数据提取完成: paper_id={paper_id}")
                except Exception as e:
                    logger.error(f"提取元数据失败: {e}")
                    # 元数据提取失败不影响整体流程，继续执行
                
                # 元数据提取完成后，再更新解析状态
                parse_status.stage = "mineru-done"
                parse_status.status = "parse-review"
                parse_status.progress = 50
                
                if extracted_metadata:
                    # 更新解析状态消息
                    parse_status.message = f"Mineru解析完成，已提取元数据: {extracted_metadata.get('title', 'N/A')}"
                else:
                    parse_status.message = "Mineru解析完成，元数据提取失败，但可以继续手动设置"
                
                # 保存解析状态
                repo.update(paper_id, {
                    "parse_status": parse_status.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })

            elif state == "failed":
                # Mineru失败
                parse_status.status = "failed"
                parse_status.stage = "failed"
                parse_status.mineru_state = "failed"
                parse_status.message = data.get("err_msg", "Mineru解析失败")
                logger.error(f"Mineru任务失败: {task_id}, {parse_status.message}")

                # 保存更新
                repo.update(paper_id, {
                    "parse_status": parse_status.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
            else:
                # 其他状态（pending, running等）
                repo.update(paper_id, {
                    "parse_status": parse_status.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
            
            return parse_status
            
        except Exception as e:
            logger.error(f"检查解析进度失败: {e}")
            # 更新为失败状态
            parse_status = ParseStatus(
                status="failed",
                stage="failed",
                mineru_state="failed",
                message=f"检查解析进度失败: {str(e)}"
            )
            repo.update(paper_id, {
                "parse_status": parse_status.model_dump(by_alias=True),
                "updated_at": now_iso()
            })
            raise

    def get_parse_progress(self, paper_id: ID, paper_type: str = "user") -> ParseStatus:
        """获取解析进度"""
        repo = self._get_repo(paper_type)
        paper = repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError(f"论文不存在: {paper_id}")
        return paper.parse_status

    def download_and_extract_results(self, paper_id: ID, task_id: str,
                                     paper_type: str = "user") -> Dict[str, Any]:
        """
        下载并解压Mineru结果文件，直接上传到七牛云

        参数:
            paper_id: 论文ID
            task_id: Mineru任务ID
            paper_type: 论文类型

        返回:
            Dict[str, Any]: 解析结果文件引用
        """
        try:
            # 1. 获取Mineru任务状态和下载链接
            status_result = self.mineru.get_task_status(task_id)
            data = status_result.get("data", {})

            # 检查任务是否完成
            if data.get("state") != "done":
                raise MineruError(f"任务尚未完成，当前状态: {data.get('state')}")

            # 2. 获取ZIP文件URL
            zip_url = data.get("full_zip_url")
            if not zip_url:
                raise MineruError("Mineru未返回ZIP文件URL")

            # 3. 下载ZIP文件到内存
            logger.info(f"开始下载ZIP到内存: {zip_url}")
            zip_data = self._download_file_to_memory(zip_url)

            # 4. 在内存中解压ZIP文件并上传到七牛云
            logger.info(f"开始解压ZIP并上传到七牛云: paper_id={paper_id}")
            artifacts = self._extract_and_upload_to_qiniu(paper_id, zip_data)

            logger.info(f"Mineru结果文件处理完成: {paper_id}")
            return artifacts

        except Exception as e:
            logger.error(f"下载并解压Mineru结果失败: {e}")
            raise MineruError(f"处理Mineru结果失败: {e}")

    def _download_file(self, url: str, dest_path: Path):
        """下载文件（支持大文件流式下载）"""
        response = requests.get(url, stream=True, timeout=300)
        response.raise_for_status()

        with open(dest_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)

    def _download_file_to_memory(self, url: str) -> bytes:
        """下载文件到内存"""
        response = requests.get(url, stream=True, timeout=300)
        response.raise_for_status()

        # 读取所有数据到内存
        return response.content

    def _extract_and_upload_to_qiniu(self, paper_id: ID, zip_data: bytes):
        """
        在内存中解压ZIP文件并上传到七牛云

        参数:
            paper_id: 论文ID
            zip_data: ZIP文件字节数据

        返回:
            Dict[str, Any]: 解析结果文件引用
        """
        from app.infra.storage.storage_factory import StorageFactory
        from app.config.settings import get_settings
        
        # 获取七牛云存储实例
        settings = get_settings()
        storage = StorageFactory.create(settings.STORAGE_TYPE)
        
        # 初始化artifacts
        artifacts = {
            "markdown_url": None,
            "content_list_json_url": None,
            "raw_zip_url": None,
            "other_files": {}
        }
        
        # 准备批量上传的文件列表
        files_to_upload = []
        
        # 在内存中解压ZIP
        with zipfile.ZipFile(BytesIO(zip_data), 'r') as zip_ref:
            for file_info in zip_ref.infolist():
                if not file_info.is_dir():
                    # 读取文件内容
                    with zip_ref.open(file_info) as file:
                        file_data = file.read()
                    
                    # 获取文件名和路径
                    filename = file_info.filename
                    rel_path = filename
                    
                    # 构建七牛云存储路径
                    qiniu_key = f"neuink/{paper_id}/{rel_path}"
                    
                    # 确定内容类型
                    content_type = self._get_content_type(filename)
                    
                    # 添加到上传列表
                    files_to_upload.append({
                        'data': file_data,
                        'key': qiniu_key,
                        'content_type': content_type
                    })
        
        # 批量上传到七牛云
        if hasattr(storage, 'batch_upload_files'):
            # 使用批量上传
            upload_results = storage.batch_upload_files(files_to_upload)
        else:
            # 逐个上传（兼容性处理）
            upload_results = []
            for file_info in files_to_upload:
                try:
                    result = storage.upload_file_from_bytes(
                        file_data=file_info['data'],
                        key=file_info['key'],
                        content_type=file_info['content_type']
                    )
                    upload_results.append(result)
                except Exception as e:
                    logger.error(f"上传文件失败: {file_info['key']}, 错误: {e}")
                    upload_results.append(None)
        
        # 处理上传结果并构建artifacts
        for i, file_info in enumerate(files_to_upload):
            result = upload_results[i] if i < len(upload_results) else None
            if result and hasattr(result, 'url') and result.url:
                filename = file_info['key'].split('/')[-1]
                rel_path = file_info['key'].replace(f"neuink/{paper_id}/", "")
                full_key = file_info['key']  # 保存完整的key
                
                # 识别文件类型并设置URL
                if filename.endswith("_content_list.json"):
                    artifacts["content_list_json_url"] = result.url
                    # 保存完整的key信息，用于后续正确保存到attachments
                    artifacts["other_files"]["content_list_key"] = full_key
                elif filename.endswith(".md"):
                    artifacts["markdown_url"] = result.url
                    # 保存完整的key信息，用于后续正确保存到attachments
                    artifacts["other_files"]["markdown_key"] = full_key
                elif filename.endswith("_model.json"):
                    artifacts["other_files"]["model_json"] = result.url
                elif filename.endswith("_middle.json"):
                    artifacts["other_files"]["middle_json"] = result.url
                elif filename.endswith("_layout.pdf"):
                    artifacts["other_files"]["layout_pdf"] = result.url
                elif filename.endswith("_spans.pdf"):
                    artifacts["other_files"]["spans_pdf"] = result.url
                elif "images/" in rel_path:
                    # 记录图片目录
                    if "images_dir" not in artifacts["other_files"]:
                        artifacts["other_files"]["images_dir"] = f"https://{settings.QINIU_DOMAIN}/neuink/{paper_id}/images/"
                elif "block_images/" in rel_path:
                    # 记录block_images目录
                    if "block_images_dir" not in artifacts["other_files"]:
                        artifacts["other_files"]["block_images_dir"] = f"https://{settings.QINIU_DOMAIN}/neuink/{paper_id}/block_images/"
        
        return artifacts

    def _get_content_type(self, filename: str) -> str:
        """根据文件名获取MIME类型"""
        if filename.endswith(".json"):
            return "application/json"
        elif filename.endswith(".md"):
            return "text/markdown"
        elif filename.endswith(".pdf"):
            return "application/pdf"
        elif filename.endswith((".jpg", ".jpeg")):
            return "image/jpeg"
        elif filename.endswith(".png"):
            return "image/png"
        elif filename.endswith(".gif"):
            return "image/gif"
        elif filename.endswith(".webp"):
            return "image/webp"
        else:
            return "application/octet-stream"

    def extract_and_update_metadata(self, paper_id: ID, paper_type: str = "user") -> Optional[Dict[str, Any]]:
        """
        从markdown内容中提取元数据并更新论文
        
        参数:
            paper_id: 论文ID
            paper_type: 论文类型 ('user' 或 'public')
            
        返回:
            Optional[Dict[str, Any]]: 提取的元数据，如果提取失败则返回None
        """
        try:
            # 获取论文
            repo = self._get_repo(paper_type)
            paper = repo.find_by_id(paper_id)
            if not paper:
                logger.error(f"论文不存在: {paper_id}")
                return None
            
            # 检查是否有markdown附件
            if not paper.content.attachments.markdown:
                logger.warning(f"论文没有markdown附件: {paper_id}")
                return None
            
            # 从存储中读取markdown内容
            from app.infra.storage.storage_factory import StorageFactory
            storage = StorageFactory.create(self.settings.STORAGE_TYPE)
            
            markdown_key = paper.content.attachments.markdown.key
            markdown_content = storage.get_file(markdown_key)
            
            if not markdown_content:
                logger.error(f"无法读取markdown文件: {markdown_key}")
                return None
            
            # 解码markdown内容
            try:
                markdown_text = markdown_content.decode('utf-8')
            except UnicodeDecodeError:
                # 尝试其他编码
                markdown_text = markdown_content.decode('latin-1')
            
            # 使用LLM提取元数据
            logger.info(f"开始提取元数据: paper_id={paper_id}")
            extracted_metadata = self.metadata_extractor.extract_metadata_from_markdown(markdown_text)

            if extracted_metadata:
                current_metadata = paper.content.metadata
                updated_metadata = current_metadata.model_copy()

                # ✅ 先拆出 content 层字段
                extracted_abstract = extracted_metadata.get("abstract")
                extracted_keywords = extracted_metadata.get("keywords")

                # 只更新 metadata 层字段
                for key, value in extracted_metadata.items():
                    if key in ("abstract", "keywords"):
                        continue
                    if value is not None and value != "" and value != []:
                        if hasattr(updated_metadata, key):
                            if key == "authors" and isinstance(value, list):
                                authors = []
                                for author_data in value:
                                    if isinstance(author_data, dict):
                                        authors.append(Author(
                                            name=author_data.get("name", ""),
                                            affiliation=author_data.get("affiliation"),
                                            email=author_data.get("email")
                                        ))
                                setattr(updated_metadata, key, authors)
                            else:
                                setattr(updated_metadata, key, value)

                # 更新论文内容
                updated_content = paper.content.model_copy()
                updated_content.metadata = updated_metadata

                # ✅ 写入 content 层字段
                if extracted_abstract:
                    updated_content.abstract = extracted_abstract
                if extracted_keywords:
                    updated_content.keywords = extracted_keywords

                repo.update(paper_id, {
                    "content": updated_content.model_dump(by_alias=True),
                    "updated_at": now_iso()
                })
                
                logger.info(f"元数据提取并更新成功: paper_id={paper_id}, 标题={extracted_metadata.get('title', 'N/A')}")
                return extracted_metadata
            else:
                logger.warning(f"未能提取到有效元数据: paper_id={paper_id}")
                return None
                
        except Exception as e:
            logger.error(f"提取元数据失败: {e}")
            return None
    
    def _get_repo(self, paper_type: str):
        """根据论文类型获取仓库"""
        if paper_type == "public":
            return self.public_paper_repo
        elif paper_type == "user":
            return self.user_paper_repo
        else:
            raise ValidationError(f"无效的论文类型: {paper_type}")

