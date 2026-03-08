"""
领域模型层：定义业务领域的数据结构和行为

功能概述：
- 内容域：Block/Section/PaperContent
- 论文域：PublicPaper/UserPaper
- 用户域：User/UserProfile/UserStats
- 注释域：BlockNote/GlobalNote
- 清单与分享域：PaperList/Share
- 文件域：AttachmentFile/PaperAttachments
- 额度域：UserDailyUsage/GlobalDailyUsage

编码规范：
- 使用Pydantic定义数据模型，提供自动验证
- 所有字段必须有类型注解
- 使用ID类型别名而不是str
- 时间字段使用ISODateTime格式
- 业务逻辑放在services.py中，模型只负责数据结构
- Repository负责数据访问，Service负责业务逻辑
"""