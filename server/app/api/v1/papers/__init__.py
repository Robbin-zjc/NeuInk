"""
论文API模块：提供论文相关的HTTP接口

功能：
- 公共论文CRUD接口
- 用户论文CRUD接口
- 论文搜索和过滤接口
- 论文分页查询接口

使用规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
"""

# 导入蓝图
from .public_papers_api import public_bp
from .user_papers_api import user_bp
from .public_sections_api import public_sections_bp
from .user_sections_api import user_sections_bp
from .public_blocks_api import public_blocks_bp
from .user_blocks_api import user_blocks_bp
from .references_api import public_references_bp, user_references_bp
from .ai_chat_api import ai_chat_bp

# 导出所有蓝图
__all__ = [
    'public_bp',
    'user_bp',
    'public_sections_bp',
    'user_sections_bp',
    'public_blocks_bp',
    'user_blocks_bp',
    'public_references_bp',
    'user_references_bp',
    'ai_chat_bp'
]