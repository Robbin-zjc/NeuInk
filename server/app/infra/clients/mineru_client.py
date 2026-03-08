"""
Mineru客户端：PDF解析服务接口

功能：
- 调用Mineru API进行PDF解析
- 支持异步任务创建和状态查询
- 下载解析结果文件
- 错误处理和重试机制
- 支持回调通知机制

使用规范：
- 所有API调用要有超时设置
- 使用指数退避进行重试
- 记录详细的请求和响应日志
- 处理网络错误和服务错误
- 大文件下载使用流式处理
- 单个文件大小不能超过 200MB，页数不超出 600 页
- 每个账号每天享有 2000 页最高优先级解析额度
"""

import time
import logging
import requests
import hashlib
import os
from typing import Dict, Any, Optional, BinaryIO, Tuple, List
from urllib.parse import urljoin

from app.core.errors import MineruError, ExternalServiceError
from app.config.settings import get_settings

logger = logging.getLogger(__name__)


class MineruClient:
    """Mineru PDF解析服务客户端"""
    
    def __init__(self, base_url: Optional[str] = None, api_key: Optional[str] = None):
        """
        初始化Mineru客户端
        
        参数:
            base_url: Mineru服务基础URL
            api_key: API密钥
        """
        settings = get_settings()
        
        # 默认使用官方API地址
        self.base_url = base_url or settings.MINERU_API_URL or "https://mineru.net"
        self.api_key = api_key or settings.MINERU_API_KEY
        self.timeout = settings.MINERU_TIMEOUT if hasattr(settings, 'MINERU_TIMEOUT') else 30
        self.max_retries = settings.MINERU_MAX_RETRIES if hasattr(settings, 'MINERU_MAX_RETRIES') else 3
        self.retry_delay = settings.MINERU_RETRY_DELAY if hasattr(settings, 'MINERU_RETRY_DELAY') else 1
        
        # 默认配置
        self.default_model_version = settings.MINERU_DEFAULT_MODEL_VERSION if hasattr(settings, 'MINERU_DEFAULT_MODEL_VERSION') else "pipeline"
        self.default_language = settings.MINERU_DEFAULT_LANGUAGE if hasattr(settings, 'MINERU_DEFAULT_LANGUAGE') else "ch"
        self.callback_url = settings.MINERU_CALLBACK_URL if hasattr(settings, 'MINERU_CALLBACK_URL') else ""
        self.callback_seed = settings.MINERU_CALLBACK_SEED if hasattr(settings, 'MINERU_CALLBACK_SEED') else ""
        self.uid = settings.MINERU_UID if hasattr(settings, 'MINERU_UID') else ""
        
        # 创建会话
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json',
            'Accept': '*/*'
        })
    
    def _make_request(
        self, 
        method: str, 
        endpoint: str, 
        data: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None,
        stream: bool = False
    ) -> requests.Response:
        """
        发送HTTP请求
        
        参数:
            method: HTTP方法
            endpoint: API端点
            data: 请求数据
            params: 查询参数
            stream: 是否使用流式响应
            
        返回:
            requests.Response: HTTP响应
            
        异常:
            MineruError: 当请求失败时抛出
        """
        url = urljoin(self.base_url, endpoint)
        
        for attempt in range(self.max_retries):
            try:
                logger.debug(f"Mineru请求: {method} {url}, 尝试 {attempt + 1}/{self.max_retries}")
                
                response = self.session.request(
                    method=method,
                    url=url,
                    json=data,
                    params=params,
                    timeout=self.timeout,
                    stream=stream
                )
                
                # 检查响应状态
                if response.status_code == 401:
                    raise MineruError("API密钥无效或已过期")
                elif response.status_code == 403:
                    raise MineruError("访问被拒绝，权限不足")
                elif response.status_code == 429:
                    raise MineruError("请求频率过高，请稍后重试")
                elif response.status_code >= 500:
                    raise ExternalServiceError(f"Mineru服务错误: {response.status_code}")
                elif response.status_code >= 400:
                    raise MineruError(f"请求错误: {response.status_code} - {response.text}")
                
                return response
                
            except requests.exceptions.Timeout:
                if attempt < self.max_retries - 1:
                    delay = self.retry_delay * (2 ** attempt)
                    logger.warning(f"Mineru请求超时，{delay}秒后重试")
                    time.sleep(delay)
                    continue
                raise MineruError("请求超时")
            except requests.exceptions.ConnectionError:
                if attempt < self.max_retries - 1:
                    delay = self.retry_delay * (2 ** attempt)
                    logger.warning(f"Mineru连接错误，{delay}秒后重试")
                    time.sleep(delay)
                    continue
                raise ExternalServiceError("无法连接到Mineru服务")
            except Exception as e:
                if attempt < self.max_retries - 1:
                    delay = self.retry_delay * (2 ** attempt)
                    logger.warning(f"Mineru请求异常: {e}, {delay}秒后重试")
                    time.sleep(delay)
                    continue
                raise MineruError(f"请求失败: {e}")
    
    def create_task(
        self,
        url: str,
        is_ocr: Optional[bool] = None,
        enable_formula: Optional[bool] = None,
        enable_table: Optional[bool] = None,
        language: Optional[str] = None,
        data_id: Optional[str] = None,
        callback: Optional[str] = None,
        seed: Optional[str] = None,
        extra_formats: Optional[List[str]] = None,
        page_ranges: Optional[str] = None,
        model_version: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        创建PDF解析任务
        
        参数:
            url: 文件URL，支持.pdf、.doc、.docx、.ppt、.pptx、.png、.jpg、.jpeg多种格式
            is_ocr: 是否启动ocr功能，默认false，仅对pipeline模型有效
            enable_formula: 是否开启公式识别，默认true，仅对pipeline模型有效
            enable_table: 是否开启表格识别，默认true，仅对pipeline模型有效
            language: 指定文档语言，默认ch
            data_id: 解析对象对应的数据ID，不超过128个字符
            callback: 解析结果回调通知URL
            seed: 随机字符串，用于回调通知请求中的签名，不超过64个字符
            extra_formats: 额外导出格式，支持docx、html、latex
            page_ranges: 指定页码范围，格式为逗号分隔的字符串
            model_version: mineru模型版本，pipeline或vlm，默认pipeline
            
        返回:
            Dict[str, Any]: 任务信息，包含task_id
            
        异常:
            MineruError: 当创建任务失败时抛出
        """
        # 构建请求数据
        data = {"url": url}
        
        # 添加可选参数
        if is_ocr is not None:
            data["is_ocr"] = is_ocr
        if enable_formula is not None:
            data["enable_formula"] = enable_formula
        if enable_table is not None:
            data["enable_table"] = enable_table
        if language is not None:
            data["language"] = language
        if data_id is not None:
            data["data_id"] = data_id
        if callback is not None:
            data["callback"] = callback
        if seed is not None:
            data["seed"] = seed
        if extra_formats is not None:
            data["extra_formats"] = extra_formats
        if page_ranges is not None:
            data["page_ranges"] = page_ranges
        if model_version is not None:
            data["model_version"] = model_version
            
        # 验证回调参数
        if callback is not None and seed is None:
            raise MineruError("使用callback时必须提供seed参数")
            
        try:
            response = self._make_request("POST", "/api/v4/extract/task", data=data)
            result = response.json()
            
            # 检查API响应状态
            if result.get("code") != 0:
                error_msg = result.get("msg", "未知错误")
                logger.error(f"Mineru API返回错误: {error_msg}")
                raise MineruError(f"创建解析任务失败: {error_msg}")
            
            task_id = result.get("data", {}).get("task_id")
            logger.info(f"Mineru任务创建成功: {task_id}, trace_id: {result.get('trace_id')}")
            
            return result
            
        except Exception as e:
            logger.error(f"创建Mineru任务失败: {e}")
            raise MineruError(f"创建解析任务失败: {e}")
    
    def create_task_with_defaults(
        self,
        url: str,
        data_id: Optional[str] = None,
        extra_formats: Optional[List[str]] = None,
        page_ranges: Optional[str] = None,
        model_version: Optional[str] = None,
        use_callback: bool = False
    ) -> Dict[str, Any]:
        """
        使用默认配置创建PDF解析任务
        
        参数:
            url: 文件URL
            data_id: 解析对象对应的数据ID
            extra_formats: 额外导出格式
            page_ranges: 指定页码范围
            model_version: mineru模型版本，如果不提供则使用默认值
            use_callback: 是否使用回调机制
            
        返回:
            Dict[str, Any]: 任务信息，包含task_id
            
        异常:
            MineruError: 当创建任务失败时抛出
        """
        # 使用默认值
        if model_version is None:
            model_version = self.default_model_version
        
        # 回调参数
        callback = None
        seed = None
        if use_callback and self.callback_url:
            callback = self.callback_url
            seed = self.callback_seed
        
        return self.create_task(
            url=url,
            language=self.default_language,
            data_id=data_id,
            callback=callback,
            seed=seed,
            extra_formats=extra_formats,
            page_ranges=page_ranges,
            model_version=model_version
        )

    def create_batch_upload_task(
        self,
        file_obj: BinaryIO,
        filename: str,
        data_id: Optional[str] = None,
        extra_formats: Optional[List[str]] = None,
        page_ranges: Optional[str] = None,
        model_version: Optional[str] = None,
        use_callback: bool = False
    ) -> Dict[str, Any]:
        """
        批量上传方式创建解析任务（已弃用，改用单个文件解析）

        参数:
            file_obj: 文件对象
            filename: 文件名
            data_id: 数据ID
            extra_formats: 额外导出格式
            page_ranges: 页码范围
            model_version: 模型版本
            use_callback: 是否使用回调

        返回:
            Dict[str, Any]: 包含batch_id的任务信息
        """
        # 此方法已弃用，建议使用 create_single_file_task
        logger.warning("create_batch_upload_task 已弃用，建议使用 create_single_file_task")
        return self.create_single_file_task(
            file_obj=file_obj,
            filename=filename,
            data_id=data_id,
            extra_formats=extra_formats,
            page_ranges=page_ranges,
            model_version=model_version,
            use_callback=use_callback
        )

    def create_single_file_task(
        self,
        file_obj: BinaryIO,
        filename: str,
        data_id: Optional[str] = None,
        extra_formats: Optional[List[str]] = None,
        page_ranges: Optional[str] = None,
        model_version: Optional[str] = None,
        use_callback: bool = False
    ) -> Dict[str, Any]:
        """
        单个文件解析方式创建解析任务（推荐）

        参数:
            file_obj: 文件对象
            filename: 文件名
            data_id: 数据ID
            extra_formats: 额外导出格式
            page_ranges: 页码范围
            model_version: 模型版本
            use_callback: 是否使用回调

        返回:
            Dict[str, Any]: 包含task_id的任务信息
        """
        if model_version is None:
            model_version = self.default_model_version

        # 1. 先上传文件到七牛云获取URL
        try:
            from app.infra.storage.storage_factory import StorageFactory
            from app.config.settings import get_settings
            
            settings = get_settings()
            storage = StorageFactory.create(settings.STORAGE_TYPE)
            
            # 使用data_id作为文件路径的一部分，如果没有则使用UUID
            import uuid
            if data_id:
                unique_key = f"neuink/mineru_temp/{data_id}/{filename}"
            else:
                unique_key = f"neuink/mineru_temp/{uuid.uuid4().hex}/{filename}"
            
            # 上传文件到七牛云
            file_obj.seek(0)
            file_data = file_obj.read()
            upload_result = storage.upload_file_from_bytes(
                file_data=file_data,
                key=unique_key,
                content_type="application/pdf"
            )
            
            if not upload_result or not hasattr(upload_result, 'url'):
                raise MineruError("文件上传到七牛云失败")
            
            file_url = upload_result.url
            logger.info(f"文件上传到七牛云成功: {file_url}")
            
        except Exception as e:
            logger.error(f"上传文件到七牛云失败: {e}")
            raise MineruError(f"上传文件到七牛云失败: {e}")

        # 2. 使用单个文件解析接口创建任务
        try:
            data = {
                "url": file_url,
                "model_version": model_version,
                "language": self.default_language
            }

            if data_id:
                data["data_id"] = data_id
            if extra_formats:
                data["extra_formats"] = extra_formats
            if page_ranges:
                data["page_ranges"] = page_ranges
            if use_callback and self.callback_url:
                data["callback"] = self.callback_url
                data["seed"] = self.callback_seed

            response = self._make_request("POST", "/api/v4/extract/task", data=data)
            result = response.json()

            if result.get("code") != 0:
                error_msg = result.get("msg", "未知错误")
                logger.error(f"创建单个文件解析任务失败: {error_msg}")
                raise MineruError(f"创建单个文件解析任务失败: {error_msg}")

            task_id = result.get("data", {}).get("task_id")
            logger.info(f"单个文件解析任务创建成功: task_id={task_id}")

            return {
                "code": 0,
                "data": {
                    "task_id": task_id,
                    "data_id": data_id
                },
                "msg": "ok"
            }

        except Exception as e:
            logger.error(f"创建单个文件解析任务失败: {e}")
            raise MineruError(f"创建单个文件解析任务失败: {e}")
    
    def get_batch_task_status(self, data_id: str) -> Dict[str, Any]:
        """
        通过data_id查询批量上传任务状态

        参数:
            data_id: 数据ID

        返回:
            Dict[str, Any]: 任务状态信息（格式与get_task_status相同）
        """
        try:
            # 批量上传任务通过data_id查询，使用相同的接口
            response = self._make_request("GET", f"/api/v4/extract/task/{data_id}")
            result = response.json()

            if result.get("code") != 0:
                error_msg = result.get("msg", "未知错误")
                logger.error(f"查询批量任务状态失败: {error_msg}")
                raise MineruError(f"查询批量任务状态失败: {error_msg}")

            state = result.get("data", {}).get("state")
            logger.debug(f"批量任务状态: data_id={data_id}, state={state}")

            return result

        except Exception as e:
            logger.error(f"查询批量任务状态失败: {e}")
            raise MineruError(f"查询批量任务状态失败: {e}")

    def get_task_status(self, task_id: str) -> Dict[str, Any]:
        """
        获取任务状态
        
        参数:
            task_id: 任务ID
            
        返回:
            Dict[str, Any]: 任务状态信息
            
        异常:
            MineruError: 当查询失败时抛出
        """
        try:
            response = self._make_request("GET", f"/api/v4/extract/task/{task_id}")
            result = response.json()
            
            # 检查API响应状态
            if result.get("code") != 0:
                error_msg = result.get("msg", "未知错误")
                logger.error(f"Mineru API返回错误: {error_msg}")
                raise MineruError(f"查询任务状态失败: {error_msg}")
            
            state = result.get("data", {}).get("state")
            logger.debug(f"Mineru任务状态: {task_id} - {state}, trace_id: {result.get('trace_id')}")
            
            return result
            
        except Exception as e:
            logger.error(f"查询Mineru任务状态失败: {e}")
            raise MineruError(f"查询任务状态失败: {e}")
    
    def get_download_url(self, task_id: str) -> Optional[str]:
        """
        获取任务下载链接
        
        参数:
            task_id: 任务ID
            
        返回:
            Optional[str]: 下载链接，如果任务未完成或无下载链接则返回None
            
        异常:
            MineruError: 当查询失败时抛出
        """
        try:
            # 先获取任务状态，获取下载链接
            status_result = self.get_task_status(task_id)
            data = status_result.get("data", {})
            
            if data.get("state") != "done":
                logger.debug(f"任务尚未完成，当前状态: {data.get('state')}")
                return None
            
            zip_url = data.get("full_zip_url")
            if not zip_url:
                logger.warning(f"任务已完成但未找到下载链接: {task_id}")
                return None
            
            logger.debug(f"获取到下载链接: {task_id} -> {zip_url}")
            return zip_url
            
        except Exception as e:
            logger.error(f"获取下载链接失败: {e}")
            raise MineruError(f"获取下载链接失败: {e}")
    
    def delete_task(self, task_id: str) -> bool:
        """
        删除任务
        
        参数:
            task_id: 任务ID
            
        返回:
            bool: 是否删除成功
        """
        # Mineru API v4 没有提供删除任务的接口，这里返回False
        logger.warning(f"Mineru API v4 不支持删除任务: {task_id}")
        return False
    
    def wait_for_completion(
        self,
        task_id: str,
        timeout: int = 300,
        poll_interval: int = 5
    ) -> Dict[str, Any]:
        """
        等待任务完成
        
        参数:
            task_id: 任务ID
            timeout: 超时时间（秒）
            poll_interval: 轮询间隔（秒）
            
        返回:
            Dict[str, Any]: 完成的任务状态
            
        异常:
            MineruError: 当任务失败或超时时抛出
        """
        start_time = time.time()
        
        while time.time() - start_time < timeout:
            try:
                status_result = self.get_task_status(task_id)
                data = status_result.get("data", {})
                state = data.get("state")
                
                if state == "done":
                    logger.info(f"Mineru任务完成: {task_id}")
                    return status_result
                elif state == "failed":
                    error_msg = data.get("err_msg", "未知错误")
                    logger.error(f"Mineru任务失败: {task_id} - {error_msg}")
                    raise MineruError(f"解析任务失败: {error_msg}")
                elif state in ["pending", "running", "converting"]:
                    # 任务进行中，继续等待
                    if state == "running":
                        progress = data.get("extract_progress", {})
                        extracted_pages = progress.get("extracted_pages", 0)
                        total_pages = progress.get("total_pages", 0)
                        logger.debug(f"Mineru任务进行中: {task_id}, 进度: {extracted_pages}/{total_pages}")
                else:
                    logger.warning(f"Mineru任务未知状态: {task_id} - {state}")
                
                time.sleep(poll_interval)
                
            except MineruError:
                raise
            except Exception as e:
                logger.warning(f"查询任务状态异常: {e}")
                time.sleep(poll_interval)
        
        raise MineruError(f"任务超时: {task_id}")
    
    def get_supported_formats(self) -> Dict[str, Any]:
        """
        获取支持的文件格式
        
        返回:
            Dict[str, Any]: 支持的格式信息
        """
        # Mineru API v4 没有提供获取支持格式的接口，返回默认支持的格式
        return {
            "supported_formats": [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".png", ".jpg", ".jpeg"],
            "max_file_size": "200MB",
            "max_pages": 600
        }
    
    def get_service_info(self) -> Dict[str, Any]:
        """
        获取服务信息
        
        返回:
            Dict[str, Any]: 服务信息
        """
        # Mineru API v4 没有提供获取服务信息的接口，返回默认信息
        return {
            "service_name": "Mineru",
            "version": "v4",
            "description": "文档解析服务",
            "daily_quota": 2000,  # 每天最高优先级解析额度
            "max_file_size": "200MB",
            "max_pages": 600
        }
    
    def generate_callback_checksum(self, uid: str, seed: str, content: str) -> str:
        """
        生成回调校验和
        
        参数:
            uid: 用户UID
            seed: 随机字符串
            content: 回调内容
            
        返回:
            str: SHA256校验和
        """
        checksum_string = f"{uid}{seed}{content}"
        return hashlib.sha256(checksum_string.encode('utf-8')).hexdigest()
    
    def verify_callback_checksum(self, uid: str, seed: str, content: str, checksum: str) -> bool:
        """
        验证回调校验和
        
        参数:
            uid: 用户UID
            seed: 随机字符串
            content: 回调内容
            checksum: 接收到的校验和
            
        返回:
            bool: 校验是否通过
        """
        expected_checksum = self.generate_callback_checksum(uid, seed, content)
        return expected_checksum == checksum
    
    def parse_callback_data(self, checksum: str, content: str, uid: str, seed: str) -> Dict[str, Any]:
        """
        解析回调数据
        
        参数:
            checksum: 回调校验和
            content: 回调内容(JSON字符串)
            uid: 用户UID
            seed: 随机字符串
            
        返回:
            Dict[str, Any]: 解析后的回调数据
            
        异常:
            MineruError: 当解析失败或校验不通过时抛出
        """
        try:
            # 验证校验和
            if not self.verify_callback_checksum(uid, seed, content, checksum):
                raise MineruError("回调校验失败，可能被篡改")
            
            # 解析JSON内容
            import json
            data = json.loads(content)
            
            logger.info(f"回调数据解析成功，任务ID: {data.get('data', {}).get('task_id')}")
            return data
            
        except json.JSONDecodeError as e:
            logger.error(f"回调内容JSON解析失败: {e}")
            raise MineruError(f"回调内容格式错误: {e}")
        except Exception as e:
            logger.error(f"解析回调数据失败: {e}")
            raise MineruError(f"解析回调数据失败: {e}")
    
    def close(self):
        """关闭客户端连接"""
        if self.session:
            self.session.close()
            logger.info("Mineru客户端已关闭")
    
    def __enter__(self):
        """上下文管理器入口"""
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """上下文管理器出口"""
        self.close()