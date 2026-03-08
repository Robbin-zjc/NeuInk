// 使用共享的查询键工厂
import { paperDetailQueryKeys } from '@/features/papers/shared/infrastructure/queryKeyFactory'

// 重新导出
export { paperDetailQueryKeys }

// 类型导出
export type PaperDetailQueryKey = typeof paperDetailQueryKeys