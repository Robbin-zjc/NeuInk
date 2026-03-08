import { UsePublicPaperListParams, UseSearchPublicPapersParams } from '../hooks'

// 使用共享的查询键工厂
export { publicPaperQueryKeys } from '@/features/papers/shared/infrastructure/queryKeyFactory'

// 类型导出
export type PublicPaperQueryKey = typeof publicPaperQueryKeys