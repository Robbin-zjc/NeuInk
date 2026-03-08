"""
应用程序设置配置

功能：
- 集中管理所有配置项
- 提供环境变量读取和默认值
- 配置验证和类型转换
- 支持不同环境的配置

使用规范：
- 使用get_settings()获取配置实例
- 配置项通过类属性访问
- 环境变量使用大写字母和下划线
- 敏感配置项必须有默认值
"""

import os
from typing import Optional, List
from dotenv import load_dotenv

from app.core.errors import ConfigurationError

# 加载.env文件
load_dotenv()


class Settings:
    """应用程序配置类"""
    
    # Flask配置
    FLASK_APP: str = os.getenv("FLASK_APP", "app.main")
    FLASK_ENV: str = os.getenv("FLASK_ENV", "development")
    FLASK_DEBUG: bool = os.getenv("FLASK_DEBUG", "True").lower() == "true"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
    
    # MongoDB配置
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017/neuink")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "neuink")
    
    # Redis配置
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # JWT配置
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "jwt-secret-key-change-in-production")
    JWT_ACCESS_TOKEN_EXPIRES: int = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES", "7200"))  # 2小时
    
    # 对象存储配置
    STORAGE_TYPE: str = os.getenv("STORAGE_TYPE", "qiniu")  # local, s3, minio, qiniu
    LOCAL_STORAGE_PATH: str = os.getenv("LOCAL_STORAGE_PATH", "./storage")
    LOCAL_STORAGE_URL: str = os.getenv("LOCAL_STORAGE_URL", "http://localhost:5000/storage")

    # 七牛云配置
    QINIU_ACCESS_KEY: str = os.getenv("QINIU_ACCESS_KEY", "")
    QINIU_SECRET_KEY: str = os.getenv("QINIU_SECRET_KEY", "")
    QINIU_BUCKET_NAME: str = os.getenv("QINIU_BUCKET_NAME", "neu-wiki")
    QINIU_DOMAIN: str = os.getenv("QINIU_DOMAIN", "image.neuwiki.top")

    # S3配置（如果使用S3）
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    AWS_S3_REGION: str = os.getenv("AWS_S3_REGION", "us-east-1")
    AWS_S3_BUCKET: str = os.getenv("AWS_S3_BUCKET", "")
    
    # Mineru配置
    MINERU_API_URL: str = os.getenv("MINERU_API_URL", "https://mineru.net")
    MINERU_API_KEY: str = os.getenv("MINERU_API_KEY", "")
    MINERU_TIMEOUT: int = int(os.getenv("MINERU_TIMEOUT", "300"))  # 5分钟
    MINERU_MAX_RETRIES: int = int(os.getenv("MINERU_MAX_RETRIES", "3"))  # 最大重试次数
    MINERU_RETRY_DELAY: int = int(os.getenv("MINERU_RETRY_DELAY", "1"))  # 重试延迟基数(秒)
    MINERU_DEFAULT_MODEL_VERSION: str = os.getenv("MINERU_DEFAULT_MODEL_VERSION", "pipeline")  # 默认模型版本
    MINERU_DEFAULT_LANGUAGE: str = os.getenv("MINERU_DEFAULT_LANGUAGE", "ch")  # 默认语言
    MINERU_CALLBACK_URL: str = os.getenv("MINERU_CALLBACK_URL", "")  # 回调通知URL
    MINERU_CALLBACK_SEED: str = os.getenv("MINERU_CALLBACK_SEED", "")  # 回调签名种子
    MINERU_UID: str = os.getenv("MINERU_UID", "")  # Mineru用户UID，用于回调校验
    
    # LLM配置
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "openai")  # openai, glm, azure, anthropic, qwen
    LLM_API_URL: str = os.getenv("LLM_API_URL", "")
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "")
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gpt-3.5-turbo")
    LLM_TIMEOUT: int = int(os.getenv("LLM_TIMEOUT", "60"))  # 1分钟
    LLM_MAX_RETRIES: int = int(os.getenv("LLM_MAX_RETRIES", "3"))
    LLM_TEMPERATURE: float = float(os.getenv("LLM_TEMPERATURE", "0.7"))
    LLM_MAX_TOKENS: int = int(os.getenv("LLM_MAX_TOKENS", "4096")) if os.getenv("LLM_MAX_TOKENS") else None
    
    # GLM配置
    GLM_API_KEY: str = os.getenv("GLM_API_KEY", "")
    GLM_MODEL: str = os.getenv("GLM_MODEL", "glm-4")
    GLM_API_URL: str = os.getenv("GLM_API_URL", "")
    
    # Azure OpenAI配置
    AZURE_OPENAI_API_KEY: str = os.getenv("AZURE_OPENAI_API_KEY", "")
    AZURE_OPENAI_ENDPOINT: str = os.getenv("AZURE_OPENAI_ENDPOINT", "")
    AZURE_OPENAI_API_VERSION: str = os.getenv("AZURE_OPENAI_API_VERSION", "2023-12-01-preview")
    AZURE_DEPLOYMENT_NAME: str = os.getenv("AZURE_DEPLOYMENT_NAME", "")
    
    # Anthropic配置
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
    ANTHROPIC_MODEL: str = os.getenv("ANTHROPIC_MODEL", "claude-3-sonnet-20240229")
    
    # 通义千问配置
    QWEN_API_KEY: str = os.getenv("QWEN_API_KEY", "")
    QWEN_MODEL: str = os.getenv("QWEN_MODEL", "qwen-turbo")
    QWEN_API_URL: str = os.getenv("QWEN_API_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    
    # 邮件配置（可选）
    MAIL_SERVER: str = os.getenv("MAIL_SERVER", "")
    MAIL_PORT: int = int(os.getenv("MAIL_PORT", "587")) if os.getenv("MAIL_PORT", "587") else 587
    MAIL_USE_TLS: bool = os.getenv("MAIL_USE_TLS", "True").lower() == "true" if os.getenv("MAIL_USE_TLS", "True") else True
    MAIL_USERNAME: str = os.getenv("MAIL_USERNAME", "")
    MAIL_PASSWORD: str = os.getenv("MAIL_PASSWORD", "")
    
    # 日志配置
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    LOG_FILE: str = os.getenv("LOG_FILE", "./logs/app.log")
    LOG_MAX_BYTES: int = int(os.getenv("LOG_MAX_BYTES", "10485760"))  # 10MB
    LOG_BACKUP_COUNT: int = int(os.getenv("LOG_BACKUP_COUNT", "5"))
    
    # API配置
    API_VERSION: str = os.getenv("API_VERSION", "v1")
    API_PREFIX: str = f"/api/{API_VERSION}"
    DEFAULT_PAGE_SIZE: int = int(os.getenv("DEFAULT_PAGE_SIZE", "20"))
    MAX_PAGE_SIZE: int = int(os.getenv("MAX_PAGE_SIZE", "100"))
    
    # 文件上传配置
    UPLOAD_MAX_SIZE: int = int(os.getenv("UPLOAD_MAX_SIZE", "52428800"))  # 50MB
    ALLOWED_EXTENSIONS: List[str] = os.getenv("ALLOWED_EXTENSIONS", "pdf,doc,docx,txt,md,jpg,jpeg,png,gif").split(",")
    
    # 额度配置
    DEFAULT_QUOTA_LIMITS: dict = {
        "llm_request": int(os.getenv("DEFAULT_QUOTA_LLM_REQUEST", "100")),
        "llm_input_tokens": int(os.getenv("DEFAULT_QUOTA_LLM_INPUT_TOKENS", "10000")),
        "llm_output_tokens": int(os.getenv("DEFAULT_QUOTA_LLM_OUTPUT_TOKENS", "20000")),
        "pdf_parse_request": int(os.getenv("DEFAULT_QUOTA_PDF_PARSE_REQUEST", "10")),
        "pdf_pages_processed": int(os.getenv("DEFAULT_QUOTA_PDF_PAGES", "100"))
    }
    
    # Celery配置
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/1")
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/2")
    CELERY_TASK_SERIALIZER: str = os.getenv("CELERY_TASK_SERIALIZER", "json")
    CELERY_RESULT_SERIALIZER: str = os.getenv("CELERY_RESULT_SERIALIZER", "json")
    CELERY_ACCEPT_CONTENT: List[str] = os.getenv("CELERY_ACCEPT_CONTENT", "json").split(",")
    
    # CORS配置
    CORS_ORIGINS: List[str] = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8080,http://127.0.0.1:8080").split(",")
    CORS_METHODS: List[str] = os.getenv("CORS_METHODS", "GET,POST,PUT,DELETE,OPTIONS,PATCH").split(",")
    CORS_ALLOW_HEADERS: List[str] = os.getenv("CORS_ALLOW_HEADERS", "Content-Type,Authorization,X-Requested-With").split(",")
    
    def __init__(self):
        """初始化配置并进行验证"""
        self._validate_config()
    
    def _validate_config(self):
        """验证配置项"""
        # 验证必需的配置项
        required_configs = [
            "SECRET_KEY",
            "MONGODB_URI",
            "JWT_SECRET_KEY"
        ]
        
        for config in required_configs:
            if not getattr(self, config):
                raise ConfigurationError(f"缺少必需的配置项: {config}")
        
        # 验证生产环境配置
        if self.FLASK_ENV == "production":
            if self.SECRET_KEY == "dev-secret-key-change-in-production":
                raise ConfigurationError("生产环境必须设置SECRET_KEY")
            if self.JWT_SECRET_KEY == "jwt-secret-key-change-in-production":
                raise ConfigurationError("生产环境必须设置JWT_SECRET_KEY")
        
        # 验证存储配置
        if self.STORAGE_TYPE == "s3":
            s3_configs = ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_S3_REGION", "AWS_S3_BUCKET"]
            for config in s3_configs:
                if not getattr(self, config):
                    raise ConfigurationError(f"S3存储需要配置: {config}")
        
        # 验证LLM配置
        if self.LLM_API_URL and not self.LLM_API_KEY:
            raise ConfigurationError("配置了LLM_API_URL必须同时配置LLM_API_KEY")
    
    def is_development(self) -> bool:
        """是否为开发环境"""
        return self.FLASK_ENV == "development"
    
    def is_production(self) -> bool:
        """是否为生产环境"""
        return self.FLASK_ENV == "production"
    
    def is_testing(self) -> bool:
        """是否为测试环境"""
        return self.FLASK_ENV == "testing"
    
    def get_storage_config(self) -> dict:
        """获取存储配置"""
        if self.STORAGE_TYPE == "local":
            return {
                "type": "local",
                "path": self.LOCAL_STORAGE_PATH,
                "url": self.LOCAL_STORAGE_URL
            }
        elif self.STORAGE_TYPE == "s3":
            return {
                "type": "s3",
                "access_key_id": self.AWS_ACCESS_KEY_ID,
                "secret_access_key": self.AWS_SECRET_ACCESS_KEY,
                "region": self.AWS_S3_REGION,
                "bucket": self.AWS_S3_BUCKET
            }
        else:
            raise ConfigurationError(f"不支持的存储类型: {self.STORAGE_TYPE}")
    
    def get_database_config(self) -> dict:
        """获取数据库配置"""
        return {
            "uri": self.MONGODB_URI,
            "db_name": self.MONGODB_DB_NAME
        }
    
    def get_celery_config(self) -> dict:
        """获取Celery配置"""
        return {
            "broker_url": self.CELERY_BROKER_URL,
            "result_backend": self.CELERY_RESULT_BACKEND,
            "task_serializer": self.CELERY_TASK_SERIALIZER,
            "result_serializer": self.CELERY_RESULT_SERIALIZER,
            "accept_content": self.CELERY_ACCEPT_CONTENT
        }


# 全局配置实例
_settings: Optional[Settings] = None


def get_settings() -> Settings:
    """
    获取配置实例（单例模式）
    
    返回:
        Settings: 配置实例
    """
    global _settings
    if _settings is None:
        _settings = Settings()
    return _settings


def reload_settings():
    """重新加载配置（主要用于测试）"""
    global _settings
    _settings = None
    return get_settings()