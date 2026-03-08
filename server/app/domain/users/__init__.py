"""
用户域：用户账号、个人信息与统计模型

功能：
- 用户（User）定义
- 用户资料（UserProfile）定义
- 用户统计（UserStats）定义
- 勋章（Badge）和用户勋章（UserBadge）定义
- 用户关系（UserRelation）定义

编码规范：
- 使用Pydantic BaseModel定义数据结构
- 敏感信息（如密码哈希）要有适当处理
- 业务逻辑放在services.py中
- 数据访问放在repositories.py中
"""