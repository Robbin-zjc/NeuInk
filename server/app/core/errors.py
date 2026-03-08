"""
统一错误处理模块

功能：
- 定义应用程序中使用的所有自定义异常
- 提供统一的错误响应格式
- 支持错误代码和详细消息

使用规范：
- 业务逻辑必须使用定义的异常类
- 不要直接抛出Exception，使用具体的业务异常
- 错误消息应该对用户友好
- 错误代码应该唯一且有意义
"""

from typing import Optional, Dict, Any


class BaseAppError(Exception):
    """应用程序基础异常类"""
    
    def __init__(
        self, 
        message: str, 
        error_code: str, 
        status_code: int = 400,
        details: Optional[Dict[str, Any]] = None
    ):
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details or {}
        super().__init__(self.message)
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典格式，用于API响应"""
        result = {
            "error": self.error_code,
            "message": self.message
        }
        if self.details:
            result["details"] = self.details
        return result


# 认证和授权错误
class AuthenticationError(BaseAppError):
    """认证错误"""
    
    def __init__(self, message: str = "认证失败", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "authentication_error", 401, details)


class AuthorizationError(BaseAppError):
    """授权错误"""
    
    def __init__(self, message: str = "权限不足", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "authorization_error", 403, details)


class TokenExpiredError(BaseAppError):
    """Token过期错误"""
    
    def __init__(self, message: str = "Token已过期", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "token_expired", 401, details)


# 资源相关错误
class NotFoundError(BaseAppError):
    """资源未找到错误"""
    
    def __init__(self, message: str = "资源未找到", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "not_found", 404, details)


class ResourceExistsError(BaseAppError):
    """资源已存在错误"""
    
    def __init__(self, message: str = "资源已存在", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "resource_exists", 409, details)


class ResourceConflictError(BaseAppError):
    """资源冲突错误"""
    
    def __init__(self, message: str = "资源冲突", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "resource_conflict", 409, details)


# 业务逻辑错误
class ValidationError(BaseAppError):
    """验证错误"""
    
    def __init__(self, message: str = "数据验证失败", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "validation_error", 400, details)


class BusinessLogicError(BaseAppError):
    """业务逻辑错误"""
    
    def __init__(self, message: str = "业务逻辑错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "business_logic_error", 400, details)


class InvalidStateError(BaseAppError):
    """无效状态错误"""
    
    def __init__(self, message: str = "无效状态", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "invalid_state", 400, details)


# 额度相关错误
class QuotaExceededError(BaseAppError):
    """额度超限错误"""
    
    def __init__(self, message: str = "额度已超限", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "quota_exceeded", 403, details)


class InsufficientQuotaError(BaseAppError):
    """额度不足错误"""
    
    def __init__(self, message: str = "额度不足", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "insufficient_quota", 403, details)


# 外部服务错误
class ExternalServiceError(BaseAppError):
    """外部服务错误"""
    
    def __init__(self, message: str = "外部服务错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "external_service_error", 502, details)


class MineruError(BaseAppError):
    """Mineru服务错误"""
    
    def __init__(self, message: str = "Mineru服务错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "mineru_error", 502, details)


class LLMError(BaseAppError):
    """LLM服务错误"""
    
    def __init__(self, message: str = "LLM服务错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "llm_error", 502, details)


# 文件处理错误
class FileUploadError(BaseAppError):
    """文件上传错误"""
    
    def __init__(self, message: str = "文件上传失败", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "file_upload_error", 400, details)


class FileProcessingError(BaseAppError):
    """文件处理错误"""
    
    def __init__(self, message: str = "文件处理失败", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "file_processing_error", 400, details)


# 系统错误
class SystemError(BaseAppError):
    """系统错误"""
    
    def __init__(self, message: str = "系统错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "system_error", 500, details)


class DatabaseError(BaseAppError):
    """数据库错误"""
    
    def __init__(self, message: str = "数据库错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "database_error", 500, details)


class ConfigurationError(BaseAppError):
    """配置错误"""
    
    def __init__(self, message: str = "配置错误", details: Optional[Dict[str, Any]] = None):
        super().__init__(message, "configuration_error", 500, details)