"""
额度与会员域：配额指标和用量统计模型

功能：
- 使用指标（UsageMetric）定义
- 会员计划（Plan）和用户计划（UserPlan）定义
- 用户每日用量（UserDailyUsage）定义
- 全局每日用量（GlobalDailyUsage）定义

编码规范：
- 使用Pydantic BaseModel定义数据结构
- 用量统计使用聚合数据
- 业务逻辑放在services.py中
- 数据访问放在repositories.py中
"""