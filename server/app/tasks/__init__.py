"""
Celery任务模块

功能：
- 初始化Celery应用实例
- 注册异步任务
- 配置任务队列和路由

使用规范：
- 所有异步任务都在此模块中定义
- 使用@celery_app.task装饰器定义任务
- 任务名称使用点号分隔的命名空间
"""

from celery import Celery
from app.config.settings import get_settings

# 获取配置
settings = get_settings()

# 创建Celery应用实例
celery_app = Celery('neuink')

# 配置Celery
celery_app.conf.update(
    broker_url=settings.CELERY_BROKER_URL,
    result_backend=settings.CELERY_RESULT_BACKEND,
    task_serializer=settings.CELERY_TASK_SERIALIZER,
    result_serializer=settings.CELERY_RESULT_SERIALIZER,
    accept_content=settings.CELERY_ACCEPT_CONTENT,
    timezone='Asia/Shanghai',
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30分钟超时
    task_soft_time_limit=25 * 60,  # 25分钟软超时
    worker_prefetch_multiplier=1,
    worker_max_tasks_per_child=1000,
)

# 任务路由配置
celery_app.conf.task_routes = {
    'app.tasks.pdf_processing.*': {'queue': 'pdf_processing'},
    'app.tasks.llm_processing.*': {'queue': 'llm_processing'},
    'app.tasks.notification.*': {'queue': 'notification'},
    'app.tasks.maintenance.*': {'queue': 'maintenance'},
}

# 导入任务模块（在文件末尾避免循环导入）
# from app.tasks import pdf_processing, llm_processing, notification, maintenance