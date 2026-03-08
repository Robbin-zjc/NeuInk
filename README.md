# NeuInk - 学术论文管理平台

NeuInk 是一个现代化的学术论文管理和协作平台，支持论文上传、解析、翻译和协作编辑。

## 项目结构

```
neuink/
├── server/          # Python Flask 后端服务
│   ├── app/         # 应用核心代码
│   ├── requirements.txt
│   └── run.py       # 启动文件
├── web/             # Next.js 前端应用
│   ├── app/         # 页面路由
│   ├── components/  # React 组件
│   └── package.json
├── docs/            # 项目文档
├── .gitignore       # Git 忽略文件
├── .env.example     # 环境变量模板
└── README.md        # 项目说明
```

## 快速开始

### 环境要求

- Python 3.8+
- Node.js 18+
- MongoDB
- Redis (可选)

### 后端设置

1. 进入后端目录：
   ```bash
   cd server
   ```

2. 创建虚拟环境：
   ```bash
   python -m venv venv
   source venv/bin/activate  # Linux/Mac
   # 或
   venv\Scripts\activate     # Windows
   ```

3. 安装依赖：
   ```bash
   pip install -r requirements.txt
   ```

4. 配置环境变量：
   ```bash
   cp ../.env.example .env
   # 编辑 .env 文件，填入实际配置
   ```

5. 启动后端服务：
   ```bash
   python run.py
   ```

### 前端设置

1. 进入前端目录：
   ```bash
   cd web
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 配置环境变量：
   ```bash
   cp ../.env.example .env.local
   # 编辑 .env.local 文件，填入实际配置
   ```

4. 启动前端服务：
   ```bash
   npm run dev
   ```

## 环境变量配置

项目使用 `.env` 文件管理环境变量。请参考 `.env.example` 文件了解所有可配置项。

主要配置项：

- `MONGODB_URI`: MongoDB 连接字符串
- `REDIS_URL`: Redis 连接字符串
- `JWT_SECRET_KEY`: JWT 密钥
- `NEXT_PUBLIC_API_BASE_URL`: 前端 API 地址

## 开发指南

### 后端开发

- 使用 Python Flask 框架
- 遵循领域驱动设计 (DDD)
- 所有依赖必须安装在虚拟环境中
- 代码位于 `server/app/` 目录

### 前端开发

- 使用 Next.js 14+ 框架
- TypeScript 开发
- 组件化开发
- 代码位于 `web/` 目录

## 部署

### 后端部署

1. 确保生产环境已安装 Python 和 MongoDB
2. 设置生产环境变量
3. 使用 Gunicorn 或 uWSGI 部署 Flask 应用

### 前端部署

1. 构建前端应用：
   ```bash
   npm run build
   ```
2. 使用 Vercel、Netlify 或其他静态托管服务部署

## 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 发起 Pull Request

## 许可证

MIT License