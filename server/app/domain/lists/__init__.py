"""
清单与分享域：PaperList和Share模型

功能：
- 清单（PaperList）定义
- 清单项（PaperListItem）定义
- 分享（Share）定义
- 用户论文分享（UserPaperShare）定义

编码规范：
- 使用Pydantic BaseModel定义数据结构
- 分享权限使用枚举值
- 业务逻辑放在services.py中
- 数据访问放在repositories.py中
"""