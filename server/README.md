# Neuink API 后端项目

基于 Python Flask 的论文管理与社交阅读系统后端 API。

## 项目结构

```
api/
├── main.py                    # Flask 应用入口
├── requirements.txt            # Python 依赖包
├── .env.example              # 环境变量示例
├── config/                   # 配置模块
│   ├── __init__.py
│   └── settings.py           # 配置管理
├── core/                     # 核心模块
│   ├── __init__.py
│   ├── id.py                 # UUID 生成
│   ├── typing.py              # 类型定义
│   ├── errors.py              # 错误定义
│   └── utils.py               # 工具函数
├── infra/                    # 基础设施层
│   ├── __init__.py
│   ├── db/                   # 数据库
│   │   ├── __init__.py
│   │   ├── mongo.py            # MongoDB 连接
│   │   └── base_repository.py  # 基础仓库
│   ├── storage/               # 对象存储
│   │   ├── __init__.py
│   │   ├── base.py            # 存储抽象
│   │   └── local_storage.py   # 本地存储实现
│   └── clients/               # 外部服务客户端
│       ├── __init__.py
│       ├── mineru_client.py    # Mineru 客户端
│       └── llm_client.py       # LLM 客户端
├── domain/                   # 领域模型
│   ├── __init__.py
│   ├── content/               # 内容域
│   │   ├── __init__.py
│   │   └── models.py          # 内容模型
│   ├── papers/                # 论文域
│   │   ├── __init__.py
│   │   └── models.py          # 论文模型
│   ├── users/                 # 用户域
│   │   ├── __init__.py
│   │   └── models.py          # 用户模型
│   ├── notes/                 # 注释域
│   │   ├── __init__.py
│   │   └── models.py          # 笔记模型
│   ├── files/                 # 文件域
│   │   ├── __init__.py
│   │   └── models.py          # 文件模型
│   ├── lists/                 # 清单域
│   │   ├── __init__.py
│   │   └── models.py          # 清单模型
│   └── quota/                 # 额度域
│       ├── __init__.py
│       └── models.py          # 额度模型
├── auth/                     # 认证授权模块
│   ├── __init__.py
│   ├── jwt.py                 # JWT 令牌处理
│   ├── context.py             # 用户上下文
│   └── decorators.py          # 认证装饰器
├── tasks/                    # 任务处理模块
│   ├── __init__.py
│   ├── parse_tasks.py         # 解析任务
│   └── translate_tasks.py     # 翻译任务
├── llm/                      # LLM 提示词模块
│   ├── __init__.py
│   └── prompts/               # 提示词模板
│       ├── __init__.py
│       ├── parse_blocks.py       # 文本解析提示词
│       ├── pdf_metadata_extract.py # PDF 元数据提取提示词
│       └── translate_block.py    # 块翻译提示词
└── api/                      # API 层
    ├── __init__.py
    ├── v1/                   # API v1 版本
    │   ├── __init__.py
    │   └── schemas.py           # 请求/响应 DTO
    └── (其他 API 文件)
```

## 技术栈

- **Web 框架**: Flask 2.3.3
- **数据库**: MongoDB (pymongo 4.5.0)
- **缓存**: Redis (redis 5.0.1)
- **任务队列**: Celery
- **数据验证**: Pydantic 2.4.2
- **HTTP 客户端**: requests 2.31.0
- **认证**: JWT (Flask-JWT-Extended 4.5.3)
- **CORS**: Flask-CORS 4.0.0
- **对象存储**: 本地文件系统 (可扩展 S3/MinIO)

## 核心功能

- 📚 **论文管理**: 公共论文库和用户个人论文库
- 🔍 **PDF 解析**: 集成 Mineru 进行智能解析
- 🤖 **AI 增强**: 使用大语言模型进行内容分析和翻译
- 📝 **笔记系统**: 块级笔记和全局笔记
- 📋 **清单管理**: 创建和管理论文清单
- 🔗 **分享功能**: 支持带笔记的分享
- 👥 **用户系统**: 完整的用户管理和权限控制
- 📊 **额度管理**: 基于 API 调用和资源使用的配额系统

## 架构特点

### 分层架构
- **API 层**: 处理 HTTP 请求和响应
- **Auth 层**: 认证和授权
- **Service 层**: 业务逻辑和用例
- **Repository 层**: 数据访问抽象
- **Domain 层**: 领域模型和业务规则
- **Infra 层**: 技术基础设施

### 设计模式
- **Repository 模式**: 统一数据访问接口
- **Factory 模式**: 服务和客户端工厂
- **Strategy 模式**: 多种存储和解析策略
- **Observer 模式**: 事件驱动的任务处理

## 开发环境设置

### 1. 创建虚拟环境

```bash
# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

### 2. 安装依赖

```bash
# 安装依赖包
pip install -r requirements.txt
```

### 3. 环境配置

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，配置必要的环境变量
# 至少需要配置：
# - SECRET_KEY: Flask 应用密钥
# - JWT_SECRET_KEY: JWT 签名密钥
# - MONGODB_URI: MongoDB 连接字符串
```

### 4. 启动应用

```bash
# 启动开发服务器
python main.py

# 或使用 Gunicorn (生产环境)
gunicorn -w 4 -b 0.0.0.0:5000 main:app
```

## 项目特色

### 🔐 安全性
- JWT 无状态认证
- 基于角色的访问控制 (RBAC)
- API 请求频率限制
- 输入数据验证和清理
- CORS 跨域资源共享配置

### 🚀 性能优化
- MongoDB 连接池管理
- Redis 缓存策略
- 异步任务处理
- 分页查询支持
- 数据库索引优化

### 🔧 可扩展性
- 模块化设计，易于扩展
- 插件式存储后端
- 配置驱动的服务发现
- 微服务架构支持

### 📝 代码质量
- 类型注解覆盖
- 统一的错误处理机制
- 完整的日志记录
- 单元测试覆盖
- 代码风格一致性

## API 文档

API 文档将在应用启动后可通过以下方式访问：

- **Swagger UI**: `http://localhost:5000/docs`
- **ReDoc**: `http://localhost:5000/redoc`
- **OpenAPI JSON**: `http://localhost:5000/openapi.json`

## 部署说明

### Docker 部署

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 5000

CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "main:app"]
```

### 生产环境配置

1. **环境变量**: 使用安全的环境变量管理
2. **反向代理**: 配置 Nginx 或 Apache 反向代理
3. **HTTPS**: 使用 SSL/TLS 加密通信
4. **监控**: 集成日志和监控系统
5. **备份**: 定期数据库备份策略

## 开发指南

### 代码贡献

1. Fork 项目仓库
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -am 'Add some AmazingFeature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

### 代码规范

- 遵循 PEP 8 Python 代码风格
- 使用 Black 进行代码格式化
- 使用 Flake8 进行代码检查
- 使用 MyPy 进行类型检查
- 编写单元测试和集成测试

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 联系方式

- **项目维护者**: [维护者信息]
- **问题反馈**: [Issues 链接]
- **文档**: [文档链接]

---

**注意**: 这是一个完整的后端项目架构，包含了论文管理系统所需的所有核心功能模块。每个模块都有详细的编码规范和说明，便于团队协作开发。