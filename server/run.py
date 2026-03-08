"""
Neuink API应用程序入口

功能：
- Flask应用初始化
- 蓝图和中间件配置
- 错误处理和日志配置
- 数据库和存储初始化

使用规范：
- 使用工厂模式创建应用
- 配置通过环境变量管理
- 支持多环境部署
- 完整的错误处理和日志记录
"""

import os
import sys
import logging
from logging.handlers import RotatingFileHandler
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

from app.config.settings import get_settings
from app.infra.db.mongo import init_mongo, close_mongo
from app.auth.context import set_current_actor, clear_context
from app.core.errors import BaseAppError


def init_system_admin():
    """
    初始化系统管理员账号
    
    异常:
        DatabaseError: 当初始化失败时
    """
    try:
        from app.domain.users.services import UserService
        user_service = UserService()
        admin_user = user_service.initialize_system_admin()
        print("系统管理员账号初始化完成")
        print(f"用户名: admin")
        print(f"密码: admin123")
        print("请在首次登录后立即修改默认密码！")
        return admin_user
    except Exception as e:
        print(f"系统管理员初始化失败: {e}")
        return None


def create_app():
    """
    创建Flask应用实例
    
    返回:
        Flask: 配置好的应用实例
    """
    app = Flask(__name__)
    
    # 加载配置
    settings = get_settings()
    app.config.from_object(settings)
    
    # 配置CORS - 使用更明确的配置
    cors = CORS(app,
         resources={r"/api/*": {
             "origins": settings.CORS_ORIGINS,
             "methods": settings.CORS_METHODS,
             "allow_headers": settings.CORS_ALLOW_HEADERS,
             "supports_credentials": True,
             "max_age": 600,
             "automatic_options": True
         }}
    )
    
    # 配置日志
    setup_logging(app, settings)
    
    # 初始化数据库
    init_mongo()
    
    # 初始化系统管理员
    init_system_admin()
    
    # 注册蓝图
    register_blueprints(app)
    
    # 注册错误处理器
    register_error_handlers(app)
    
    # 注册请求前后处理
    register_request_hooks(app)
    
    return app


def setup_logging(app, settings):
    """
    配置日志系统
    
    参数:
        app: Flask应用实例
        settings: 配置对象
    """
    # 设置日志级别
    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)
    app.logger.setLevel(log_level)
    
    # 清除默认处理器，避免重复
    app.logger.handlers.clear()
    
    # 配置根日志记录器，确保所有模块的日志都能显示
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)
    
    # 清除根日志记录器的默认处理器
    root_logger.handlers.clear()
    
    # 配置文件日志处理器
    if settings.LOG_FILE:
        # 确保日志目录存在
        log_dir = os.path.dirname(settings.LOG_FILE)
        os.makedirs(log_dir, exist_ok=True)
        
        # 创建轮转文件处理器
        file_handler = RotatingFileHandler(
            settings.LOG_FILE,
            maxBytes=settings.LOG_MAX_BYTES,
            backupCount=settings.LOG_BACKUP_COUNT,
            encoding='utf-8'
        )
        file_handler.setFormatter(
            logging.Formatter(
                '%(asctime)s %(levelname)s %(name)s %(message)s',
                datefmt='%Y-%m-%d %H:%M:%S'
            )
        )
        app.logger.addHandler(file_handler)
        root_logger.addHandler(file_handler)
    
    # 配置控制台处理器 - 确保错误立即显示
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.DEBUG)  # 设置为DEBUG级别，确保所有日志都显示
    console_handler.setFormatter(
        logging.Formatter(
            '%(asctime)s %(levelname)s %(name)s %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
    )
    # 强制刷新输出
    console_handler.stream = sys.stdout
    app.logger.addHandler(console_handler)
    root_logger.addHandler(console_handler)
    
    # 设置第三方库的日志级别
    logging.getLogger('werkzeug').setLevel(logging.INFO)
    logging.getLogger('urllib3').setLevel(logging.WARNING)
    logging.getLogger('pymongo').setLevel(logging.WARNING)
    
    # 在开发环境下打印日志配置信息
    if settings.is_development():
        print(f"日志系统已配置 - 级别: {settings.LOG_LEVEL}")
        print(f"日志文件: {settings.LOG_FILE}")
        print(f"控制台输出: 已启用")


def register_blueprints(app):
    """
    注册API蓝图

    参数:
        app: Flask应用实例
    """
    # 注册v1 API蓝图
    from app.api.v1 import bp as v1_bp
    app.register_blueprint(v1_bp, url_prefix='/api/v1')

    # 注册静态文件服务路由
    @app.route('/storage/<path:filename>')
    def serve_storage(filename):
        """提供存储文件的静态服务"""
        settings = get_settings()
        
        # 检查存储类型
        if settings.STORAGE_TYPE == "qiniu":
            # 对于七牛云存储，重定向到七牛云URL
            from flask import redirect
            qiniu_url = f"https://{settings.QINIU_DOMAIN}/{filename}"
            return redirect(qiniu_url)
        else:
            # 对于本地存储，从本地文件系统提供
            storage_path = settings.LOCAL_STORAGE_PATH
            return send_from_directory(storage_path, filename)


def register_error_handlers(app):
    """
    注册错误处理器
    
    参数:
        app: Flask应用实例
    """
    @app.errorhandler(BaseAppError)
    def handle_app_error(error):
        """处理应用程序自定义错误"""
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        app.logger.error(f"应用错误: {error.error_code} - {error.message}")
        return response
    
    @app.errorhandler(404)
    def handle_not_found(error):
        """处理404错误"""
        response = jsonify({
            "error": "not_found",
            "message": "请求的资源未找到"
        })
        response.status_code = 404
        return response
    
    @app.errorhandler(500)
    def handle_internal_error(error):
        """处理500错误"""
        app.logger.error(f"内部服务器错误: {error}")
        response = jsonify({
            "error": "internal_error",
            "message": "内部服务器错误"
        })
        response.status_code = 500
        return response


def register_request_hooks(app):
    """
    注册请求前后处理
    
    参数:
        app: Flask应用实例
    """
    @app.before_request
    def before_request():
        """请求前处理：设置用户上下文"""
        # 解析JWT并设置当前用户
        try:
            from app.auth.jwt import verify_user_token
            from app.auth.context import set_current_actor, Actor
            from flask import request
            
            # 默认为匿名访问
            actor = Actor(id=None, role="anonymous")
            
            auth_header = request.headers.get('Authorization')
            if auth_header and auth_header.startswith('Bearer '):
                token = auth_header.split(' ', 1)[1]
                try:
                    payload = verify_user_token(token)
                    actor = Actor(
                        id=payload.get('sub'),
                        role=payload.get('role'),
                        status="active"
                    )
                except Exception as e:
                    app.logger.warning(f"JWT验证失败: {e}")
            
            # 设置当前操作者
            set_current_actor(actor)
            
        except ImportError as e:
            app.logger.warning(f"认证模块导入失败: {e}")
    
    @app.after_request
    def after_request(response):
        """请求后处理：清理上下文"""
        clear_context()
        return response


def create_celery_app():
    """
    创建Celery应用实例
    
    返回:
        Celery: Celery应用实例
    """
    try:
        from app.tasks import celery_app
        return celery_app
    except ImportError:
        return None


if __name__ == '__main__':
    # 创建应用
    app = create_app()
    
    # 开发环境下启用调试
    settings = get_settings()
    if settings.is_development():
        app.debug = True
    
    # 运行应用
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=app.debug
    )