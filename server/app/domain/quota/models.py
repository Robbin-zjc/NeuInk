"""
额度与会员域模型：定义配额指标和用量统计的数据模型

功能：
- 使用指标（UsageMetric）定义
- 会员计划（Plan）和用户计划（UserPlan）定义
- 用户每日用量（UserDailyUsage）定义
- 全局每日用量（GlobalDailyUsage）定义

使用规范：
- 使用Pydantic BaseModel定义数据结构
- 用量统计使用聚合数据
- 所有可选字段要有默认值
- 使用validator进行数据验证
"""

from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, validator

from app.core.typing import ID, ISODateTime


class UsageMetric:
    """使用指标常量"""
    LLM_REQUEST = "llm_request"
    LLM_INPUT_TOKENS = "llm_input_tokens"
    LLM_OUTPUT_TOKENS = "llm_output_tokens"
    PDF_PARSE_REQUEST = "pdf_parse_request"
    PDF_PAGES_PROCESSED = "pdf_pages_processed"


class PlanQuotaRule(BaseModel):
    """计划配额规则"""
    metric: str
    period: str = "daily"  # 当前主要考虑每日额度
    limit: int

    @validator('metric')
    def validate_metric(cls, v):
        allowed_metrics = [
            UsageMetric.LLM_REQUEST,
            UsageMetric.LLM_INPUT_TOKENS,
            UsageMetric.LLM_OUTPUT_TOKENS,
            UsageMetric.PDF_PARSE_REQUEST,
            UsageMetric.PDF_PAGES_PROCESSED
        ]
        if v not in allowed_metrics:
            raise ValueError(f'指标必须是以下值之一: {allowed_metrics}')
        return v

    @validator('period')
    def validate_period(cls, v):
        allowed_periods = ["daily", "weekly", "monthly", "yearly"]
        if v not in allowed_periods:
            raise ValueError(f'周期必须是以下值之一: {allowed_periods}')
        return v

    @validator('limit')
    def validate_limit(cls, v):
        if v <= 0:
            raise ValueError('配额限制必须大于0')
        return v


class Plan(BaseModel):
    """会员计划"""
    id: ID
    code: str  # e.g. 'free', 'pro', 'enterprise'
    name: str
    description: Optional[str] = None
    quotas: list = []  # PlanQuotaRule列表
    created_at: ISODateTime
    updated_at: ISODateTime
    extra: Optional[Dict[str, Any]] = None

    @validator('code')
    def validate_code(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('计划代码不能为空')
        if len(v) > 50:
            raise ValueError('计划代码长度不能超过50个字符')
        return v.strip().lower()

    @validator('name')
    def validate_name(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('计划名称不能为空')
        if len(v) > 100:
            raise ValueError('计划名称长度不能超过100个字符')
        return v.strip()

    @validator('quotas')
    def validate_quotas(cls, v):
        if not v:
            raise ValueError('配额规则不能为空')
        for quota in v:
            if not isinstance(quota, PlanQuotaRule):
                raise ValueError('配额规则必须是PlanQuotaRule类型')
        return v


class UserPlan(BaseModel):
    """用户计划"""
    user_id: ID
    plan_code: str
    effective_from: ISODateTime
    effective_to: Optional[ISODateTime] = None
    created_at: ISODateTime
    updated_at: ISODateTime
    extra: Optional[Dict[str, Any]] = None

    @validator('plan_code')
    def validate_plan_code(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('计划代码不能为空')
        return v.strip().lower()


class UsageMetricsMap(BaseModel):
    """使用指标映射"""
    llm_request: Optional[int] = None
    llm_input_tokens: Optional[int] = None
    llm_output_tokens: Optional[int] = None
    pdf_parse_request: Optional[int] = None
    pdf_pages_processed: Optional[int] = None

    @validator('llm_request', 'llm_input_tokens', 'llm_output_tokens', 
               'pdf_parse_request', 'pdf_pages_processed')
    def validate_non_negative(cls, v):
        if v is not None and v < 0:
            raise ValueError('使用量不能为负数')
        return v


class UserDailyUsage(BaseModel):
    """用户每日用量"""
    user_id: ID
    date: str  # 'YYYY-MM-DD'
    metrics: UsageMetricsMap = UsageMetricsMap()
    extra: Optional[Dict[str, Any]] = None

    @validator('date')
    def validate_date(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('日期不能为空')
        # 简单验证日期格式
        parts = v.split('-')
        if len(parts) != 3:
            raise ValueError('日期格式必须为YYYY-MM-DD')
        try:
            year, month, day = int(parts[0]), int(parts[1]), int(parts[2])
            if year < 2000 or year > 2100:
                raise ValueError('年份必须在2000-2100之间')
            if month < 1 or month > 12:
                raise ValueError('月份必须在1-12之间')
            if day < 1 or day > 31:
                raise ValueError('日期必须在1-31之间')
        except ValueError:
            raise ValueError('日期必须为有效数字')
        return v.strip()


class GlobalDailyUsage(BaseModel):
    """全局每日用量"""
    date: str  # 'YYYY-MM-DD'
    metrics: UsageMetricsMap = UsageMetricsMap()
    extra: Optional[Dict[str, Any]] = None

    @validator('date')
    def validate_date(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('日期不能为空')
        # 简单验证日期格式
        parts = v.split('-')
        if len(parts) != 3:
            raise ValueError('日期格式必须为YYYY-MM-DD')
        try:
            year, month, day = int(parts[0]), int(parts[1]), int(parts[2])
            if year < 2000 or year > 2100:
                raise ValueError('年份必须在2000-2100之间')
            if month < 1 or month > 12:
                raise ValueError('月份必须在1-12之间')
            if day < 1 or day > 31:
                raise ValueError('日期必须在1-31之间')
        except ValueError:
            raise ValueError('日期必须为有效数字')
        return v.strip()


class QuotaCheckResult(BaseModel):
    """配额检查结果"""
    can_proceed: bool
    metric: str
    current_usage: int
    limit: int
    remaining: int
    reset_time: Optional[ISODateTime] = None
    message: Optional[str] = None

    @validator('current_usage', 'limit', 'remaining')
    def validate_numbers(cls, v):
        if v is not None and v < 0:
            raise ValueError('数值不能为负数')
        return v


class QuotaUsage(BaseModel):
    """配额使用情况"""
    user_id: ID
    plan_code: str
    daily_usage: Optional[UserDailyUsage] = None
    quota_checks: list = []  # QuotaCheckResult列表
    extra: Optional[Dict[str, Any]] = None


class QuotaConsumption(BaseModel):
    """配额消耗记录"""
    id: ID
    user_id: ID
    metric: str
    amount: int
    description: Optional[str] = None
    reference_id: Optional[ID] = None  # 关联的业务ID
    reference_type: Optional[str] = None  # 关联的业务类型
    created_at: ISODateTime
    extra: Optional[Dict[str, Any]] = None

    @validator('metric')
    def validate_metric(cls, v):
        allowed_metrics = [
            UsageMetric.LLM_REQUEST,
            UsageMetric.LLM_INPUT_TOKENS,
            UsageMetric.LLM_OUTPUT_TOKENS,
            UsageMetric.PDF_PARSE_REQUEST,
            UsageMetric.PDF_PAGES_PROCESSED
        ]
        if v not in allowed_metrics:
            raise ValueError(f'指标必须是以下值之一: {allowed_metrics}')
        return v

    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('消耗量必须大于0')
        return v