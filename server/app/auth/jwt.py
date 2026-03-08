"""
JWT令牌处理模块

功能：
- JWT访问令牌编解码
- 令牌验证和刷新
- 令牌过期处理

使用规范：
- 使用强密钥进行签名
- 设置合理的令牌过期时间
- 包含必要的用户信息
- 处理令牌异常情况
"""

import jwt
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

from app.config.settings import get_settings
from app.core.errors import AuthenticationError, TokenExpiredError


class JWTManager:
    """JWT令牌管理器"""
    
    def __init__(self):
        """初始化JWT管理器"""
        settings = get_settings()
        self.secret_key = settings.JWT_SECRET_KEY
        self.algorithm = "HS256"
        self.access_token_expires = timedelta(seconds=settings.JWT_ACCESS_TOKEN_EXPIRES)
    
    def encode_access_token(self, user_id: str, role: str, extra_claims: Optional[Dict[str, Any]] = None) -> str:
        """
        编码访问令牌
        
        参数:
            user_id: 用户ID
            role: 用户角色
            extra_claims: 额外的声明
            
        返回:
            str: JWT令牌字符串
            
        异常:
            AuthenticationError: 当编码失败时抛出
        """
        try:
            now = datetime.utcnow()
            payload = {
                "sub": user_id,
                "role": role,
                "iat": now,
                "exp": now + self.access_token_expires,
                "type": "access"
            }
            
            if extra_claims:
                payload.update(extra_claims)
            
            token = jwt.encode(
                payload,
                self.secret_key,
                algorithm=self.algorithm
            )
            
            return token
            
        except Exception as e:
            raise AuthenticationError(f"令牌编码失败: {e}")
    
    def decode_access_token(self, token: str) -> Dict[str, Any]:
        """
        解码访问令牌
        
        参数:
            token: JWT令牌字符串
            
        返回:
            Dict[str, Any]: 令牌载荷
            
        异常:
            AuthenticationError: 当解码失败时抛出
            TokenExpiredError: 当令牌过期时抛出
        """
        try:
            payload = jwt.decode(
                token,
                self.secret_key,
                algorithms=[self.algorithm]
            )
            
            # 验证令牌类型
            if payload.get("type") != "access":
                raise AuthenticationError("无效的令牌类型")
            
            return payload
            
        except jwt.ExpiredSignatureError:
            raise TokenExpiredError("令牌已过期")
        except jwt.InvalidTokenError as e:
            raise AuthenticationError(f"无效的令牌: {e}")
        except Exception as e:
            raise AuthenticationError(f"令牌解码失败: {e}")
    
    def validate_token(self, token: str) -> bool:
        """
        验证令牌是否有效
        
        参数:
            token: JWT令牌字符串
            
        返回:
            bool: 令牌是否有效
        """
        try:
            self.decode_access_token(token)
            return True
        except (AuthenticationError, TokenExpiredError):
            return False
    
    def get_token_claims(self, token: str) -> Dict[str, Any]:
        """
        获取令牌声明（不验证过期时间）
        
        参数:
            token: JWT令牌字符串
            
        返回:
            Dict[str, Any]: 令牌声明
            
        异常:
            AuthenticationError: 当解码失败时抛出
        """
        try:
            payload = jwt.decode(
                token,
                self.secret_key,
                algorithms=[self.algorithm],
                options={"verify_exp": False}
            )
            return payload
        except jwt.InvalidTokenError as e:
            raise AuthenticationError(f"令牌解码失败: {e}")
    
    def refresh_token(self, token: str) -> str:
        """
        刷新令牌
        
        参数:
            token: 原始JWT令牌字符串
            
        返回:
            str: 新的JWT令牌字符串
            
        异常:
            AuthenticationError: 当刷新失败时抛出
            TokenExpiredError: 当原令牌过期时抛出
        """
        try:
            # 解码原令牌（忽略过期时间）
            payload = self.get_token_claims(token)
            
            # 检查令牌类型
            if payload.get("type") != "access":
                raise AuthenticationError("无效的令牌类型")
            
            # 生成新令牌
            user_id = payload.get("sub")
            role = payload.get("role")
            
            # 移除时间相关声明
            extra_claims = {k: v for k, v in payload.items() 
                          if k not in ["iat", "exp", "type"]}
            
            return self.encode_access_token(user_id, role, extra_claims)
            
        except (AuthenticationError, TokenExpiredError):
            raise
        except Exception as e:
            raise AuthenticationError(f"令牌刷新失败: {e}")
    
    def get_token_info(self, token: str) -> Dict[str, Any]:
        """
        获取令牌信息
        
        参数:
            token: JWT令牌字符串
            
        返回:
            Dict[str, Any]: 令牌信息，包括是否有效、剩余时间等
        """
        try:
            payload = self.decode_access_token(token)
            
            # 计算剩余时间
            exp = payload.get("exp")
            now = datetime.utcnow()
            remaining_seconds = (exp - now).total_seconds() if exp else 0
            
            return {
                "valid": True,
                "expired": remaining_seconds <= 0,
                "remaining_seconds": max(0, remaining_seconds),
                "user_id": payload.get("sub"),
                "role": payload.get("role"),
                "issued_at": payload.get("iat"),
                "expires_at": exp
            }
            
        except TokenExpiredError:
            # 尝试获取声明信息
            try:
                payload = self.get_token_claims(token)
                exp = payload.get("exp")
                return {
                    "valid": False,
                    "expired": True,
                    "remaining_seconds": 0,
                    "user_id": payload.get("sub"),
                    "role": payload.get("role"),
                    "issued_at": payload.get("iat"),
                    "expires_at": exp
                }
            except:
                return {"valid": False, "expired": True}
        except AuthenticationError:
            return {"valid": False, "expired": False}


# 全局JWT管理器实例
_jwt_manager: Optional[JWTManager] = None


def get_jwt_manager() -> JWTManager:
    """
    获取JWT管理器实例（单例模式）
    
    返回:
        JWTManager: JWT管理器实例
    """
    global _jwt_manager
    if _jwt_manager is None:
        _jwt_manager = JWTManager()
    return _jwt_manager


def create_user_token(user_id: str, role: str) -> str:
    """
    创建用户令牌（便捷函数）
    
    参数:
        user_id: 用户ID
        role: 用户角色
        
    返回:
        str: JWT令牌字符串
    """
    jwt_manager = get_jwt_manager()
    return jwt_manager.encode_access_token(user_id, role)


def verify_user_token(token: str) -> Dict[str, Any]:
    """
    验证用户令牌（便捷函数）
    
    参数:
        token: JWT令牌字符串
        
    返回:
        Dict[str, Any]: 令牌载荷
        
    异常:
        AuthenticationError: 当验证失败时抛出
        TokenExpiredError: 当令牌过期时抛出
    """
    jwt_manager = get_jwt_manager()
    return jwt_manager.decode_access_token(token)