"""
API版本1模块：提供v1版本的HTTP接口

功能概述：
- 公共论文管理API
- 用户论文管理API
- 用户管理API
- 笔记管理API
- 清单管理API
- 分享管理API
- 文件上传API

编码规范：
- 使用Blueprint组织路由
- 所有API端点要有适当的权限控制
- 使用Pydantic进行请求验证
- 统一的响应格式
- 完整的API文档
"""

from flask import Blueprint

# 创建主蓝图
bp = Blueprint('v1', __name__)

# 导入子蓝图
from .users_api import bp as users_bp
bp.register_blueprint(users_bp, url_prefix='/users')

# 导入论文API蓝图
from .papers.public_papers_api import public_bp as public_papers_bp
bp.register_blueprint(public_papers_bp, url_prefix='/public-papers')

from .papers.user_papers_api import user_bp as user_papers_bp
bp.register_blueprint(user_papers_bp, url_prefix='/user-papers')

# 导入笔记API蓝图
from .notes_api import bp as notes_bp
bp.register_blueprint(notes_bp, url_prefix='/notes')

# 导入章节API蓝图
from .papers.public_sections_api import public_sections_bp
bp.register_blueprint(public_sections_bp, url_prefix='/public-papers')

from .papers.user_sections_api import user_sections_bp
bp.register_blueprint(user_sections_bp, url_prefix='/user-papers')

# 导入内容块API蓝图
from .papers.public_blocks_api import public_blocks_bp
bp.register_blueprint(public_blocks_bp, url_prefix='/public-papers')

from .papers.user_blocks_api import user_blocks_bp
bp.register_blueprint(user_blocks_bp, url_prefix='/user-papers')

# 导入文件API蓝图
from .files_api import files_bp
bp.register_blueprint(files_bp, url_prefix='/files')

# 导入参考文献API蓝图
from .papers.references_api import public_references_bp, user_references_bp
bp.register_blueprint(public_references_bp, url_prefix='/public-papers')
bp.register_blueprint(user_references_bp, url_prefix='/user-papers')

# 导入论文文件访问API蓝图
from .papers.paper_files_api import files_bp as paper_files_bp
bp.register_blueprint(paper_files_bp, url_prefix='')

# 导入翻译API蓝图
from .papers.translation_api import translation_bp
bp.register_blueprint(translation_bp, url_prefix='')

# 导入论文总结生成API蓝图
from .paper_summary_api import bp as paper_summary_bp
bp.register_blueprint(paper_summary_bp, url_prefix='')

# 导入AI对话API蓝图
from .papers.ai_chat_api import ai_chat_bp
bp.register_blueprint(ai_chat_bp, url_prefix='')

# 旧的通用API已被删除，替换为专门的API
# metadata_api.py, sections_api.py, blocks_api.py 已删除
# 其功能已移至 public_*_api.py 和 user_*_api.py 文件中
# pdf_parse_api.py 已删除，PDF上传功能已合并到 public_papers_api.py 和 user_papers_api.py

# 这里可以继续导入其他蓝图