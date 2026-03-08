"""
MongoDB连接管理模块

功能：
- 提供MongoDB连接池管理
- 支持多环境配置
- 连接健康检查
- 优雅关闭连接

使用规范：
- 使用get_db()获取数据库实例
- 不要直接创建MongoClient实例
- 在应用启动时初始化连接
- 在应用关闭时清理连接
"""

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure
from typing import Optional
import logging

from app.config.settings import get_settings
from app.core.errors import DatabaseError

logger = logging.getLogger(__name__)

# 全局MongoClient实例
_mongo_client: Optional[MongoClient] = None
_db = None


def init_mongo():
    """
    初始化MongoDB连接
    
    异常:
        DatabaseError: 当连接失败时抛出
    """
    global _mongo_client, _db
    
    if _mongo_client is not None:
        return
    
    settings = get_settings()
    
    try:
        # 创建MongoClient实例，启用连接池
        _mongo_client = MongoClient(
            settings.MONGODB_URI,
            maxPoolSize=50,  # 最大连接数
            minPoolSize=5,   # 最小连接数
            maxIdleTimeMS=30000,  # 连接空闲时间
            serverSelectionTimeoutMS=5000,  # 服务器选择超时
            connectTimeoutMS=5000,  # 连接超时
            retryWrites=True,  # 启用写重试
            w="majority"  # 确认写入到大多数节点
        )
        
        # 测试连接
        _mongo_client.admin.command('ping')
        
        # 获取数据库实例
        _db = _mongo_client[settings.MONGODB_DB_NAME]
        
        logger.info(f"MongoDB连接成功: {settings.MONGODB_URI}")
        
    except ConnectionFailure as e:
        logger.error(f"MongoDB连接失败: {e}")
        raise DatabaseError(f"数据库连接失败: {e}")
    except Exception as e:
        logger.error(f"MongoDB初始化错误: {e}")
        raise DatabaseError(f"数据库初始化错误: {e}")


def get_mongo_client() -> MongoClient:
    """
    获取MongoClient实例
    
    返回:
        MongoClient: MongoDB客户端实例
        
    异常:
        DatabaseError: 当连接未初始化时抛出
    """
    if _mongo_client is None:
        raise DatabaseError("MongoDB连接未初始化")
    
    return _mongo_client


def get_db():
    """
    获取数据库实例
    
    返回:
        Database: MongoDB数据库实例
        
    异常:
        DatabaseError: 当连接未初始化时抛出
    """
    if _db is None:
        raise DatabaseError("数据库未初始化")
    
    return _db


def close_mongo():
    """
    关闭MongoDB连接
    """
    global _mongo_client, _db
    
    if _mongo_client is not None:
        try:
            _mongo_client.close()
            logger.info("MongoDB连接已关闭")
        except Exception as e:
            logger.error(f"关闭MongoDB连接时出错: {e}")
        finally:
            _mongo_client = None
            _db = None


def check_connection():
    """
    检查MongoDB连接健康状态
    
    返回:
        bool: 连接是否健康
        
    异常:
        DatabaseError: 当连接检查失败时抛出
    """
    try:
        if _mongo_client is None:
            return False
        
        # 执行ping命令检查连接
        _mongo_client.admin.command('ping')
        return True
        
    except Exception as e:
        logger.error(f"MongoDB连接检查失败: {e}")
        return False


def get_collection_stats(collection_name: str) -> dict:
    """
    获取集合统计信息
    
    参数:
        collection_name: 集合名称
        
    返回:
        dict: 集合统计信息
        
    异常:
        DatabaseError: 当操作失败时抛出
    """
    try:
        db = get_db()
        stats = db.command("collStats", collection_name)
        return {
            "count": stats.get("count", 0),
            "size": stats.get("size", 0),
            "avgObjSize": stats.get("avgObjSize", 0),
            "storageSize": stats.get("storageSize", 0),
            "indexes": stats.get("nindexes", 0),
            "indexSize": stats.get("totalIndexSize", 0)
        }
    except Exception as e:
        logger.error(f"获取集合统计信息失败: {e}")
        raise DatabaseError(f"获取集合统计信息失败: {e}")