import { UseUserPaperListParams } from '../hooks'
import { userPaperQueryKeys } from '@/features/papers/shared/infrastructure/queryKeyFactory'

// 重新导出
export { userPaperQueryKeys }

// 类型导出
export type UserPaperQueryKey = typeof userPaperQueryKeys