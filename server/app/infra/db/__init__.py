"""
数据库模块：提供MongoDB连接和基础仓库模式

功能：
- MongoDB连接管理和配置
- 基础Repository抽象类
- 数据库操作的工具函数

编码规范：
- 使用连接池管理MongoDB连接
- 所有Repository继承BaseRepository
- 数据库操作要有适当的错误处理
- 使用统一的ID策略（UUID字符串）
- 软删除使用deletedAt字段
"""