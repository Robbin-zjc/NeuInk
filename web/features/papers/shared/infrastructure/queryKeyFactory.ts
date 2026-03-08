/**
 * 通用的查询键工厂
 * 用于减少各个模块中查询键定义的重复代码
 */

export interface QueryKeyFactoryConfig<TParams = any> {
  /** 基础键名 */
  baseKey: string
  /** 是否支持列表查询 */
  hasList?: boolean
  /** 是否支持详情查询 */
  hasDetail?: boolean
  /** 是否支持搜索 */
  hasSearch?: boolean
  /** 列表参数的键名（用于生成查询键） */
  listParamKeys?: (keyof TParams)[]
  /** 搜索参数的键名（用于生成查询键） */
  searchParamKeys?: (keyof TParams)[]
  /** 额外的查询键 */
  additionalKeys?: Record<string, (...args: any[]) => any[]>
}

/**
 * 创建查询键工厂
 */
export function createQueryKeyFactory<TParams = any>(config: QueryKeyFactoryConfig<TParams>) {
  const factory = {
    // 基础键
    all: [config.baseKey] as const,
    
    // 列表查询键
    lists: () => [...factory.all, 'list'] as const,
    list: (params: TParams) => {
      const filteredParams: any = {}
      if (config.listParamKeys) {
        config.listParamKeys.forEach(key => {
          if (params[key] !== undefined && params[key] !== null) {
            filteredParams[key as string] = params[key]
          }
        })
      } else {
        // 如果没有指定键，则包含所有参数
        Object.assign(filteredParams, params)
      }
      return [...factory.lists(), filteredParams] as const
    },
    
    // 详情查询键
    details: () => [...factory.all, 'detail'] as const,
    detail: (id: string) => [...factory.details(), id] as const,
    
    // 搜索查询键
    searches: () => [...factory.all, 'search'] as const,
    search: (params: TParams) => {
      const filteredParams: any = {}
      if (config.searchParamKeys) {
        config.searchParamKeys.forEach(key => {
          if (params[key] !== undefined && params[key] !== null) {
            filteredParams[key as string] = params[key]
          }
        })
      } else {
        Object.assign(filteredParams, params)
      }
      return [...factory.searches(), filteredParams] as const
    },
  }

  // 添加额外的查询键
  if (config.additionalKeys) {
    Object.entries(config.additionalKeys).forEach(([key, keyFactory]) => {
      (factory as any)[key] = keyFactory
    })
  }

  return factory
}

/**
 * 创建论文详情相关的查询键工厂
 */
export const paperDetailQueryKeys = createQueryKeyFactory({
  baseKey: 'paper-detail',
  hasList: false,
  hasDetail: true,
  additionalKeys: {
    // 内容查询键
    contents: () => ['paper-detail', 'content'] as const,
    content: (paperId: string, paperType: 'public' | 'user') =>
      ['paper-detail', 'content', paperId, paperType] as const,
    
    // 章节查询键
    sectionsKeys: () => ['paper-detail', 'sections'] as const,
    sections: (paperId: string, paperType: 'public' | 'user') =>
      ['paper-detail', 'sections', paperId, paperType] as const,
    
    // 参考文献查询键
    referencesKeys: () => ['paper-detail', 'references'] as const,
    references: (paperId: string, paperType: 'public' | 'user') =>
      ['paper-detail', 'references', paperId, paperType] as const,
  }
})

/**
 * 创建公共论文相关的查询键工厂
 */
export const publicPaperQueryKeys = createQueryKeyFactory({
  baseKey: 'public-papers',
  hasList: true,
  hasDetail: true,
  hasSearch: true,
  listParamKeys: ['query', 'startYear', 'endYear', 'tags', 'articleType', 'sciQuartile', 'casQuartile', 'ccfRank', 'minImpactFactor', 'maxImpactFactor', 'categories', 'page', 'perPage', 'sortBy', 'sortOrder'],
  searchParamKeys: ['query', 'page', 'perPage'],
  additionalKeys: {
    // 管理员查询键
    adminLists: () => ['public-papers', 'admin', 'list'] as const,
    adminList: (params: any) => ['public-papers', 'admin', 'list', params] as const,
    
    // 过滤查询键
    filters: () => ['public-papers', 'filter'] as const,
    filterByYear: (params: any) => ['public-papers', 'filter', {
      startYear: params.startYear,
      endYear: params.endYear
    }] as const,
    filterByTags: (params: any) => ['public-papers', 'filter', {
      tags: params.tags
    }] as const,
    
    // 解析进度查询键
    parseProgress: (paperId: string) => ['public-papers', 'parse-progress', paperId] as const,
  }
})

/**
 * 创建用户论文相关的查询键工厂
 */
export const userPaperQueryKeys = createQueryKeyFactory({
  baseKey: 'user-papers',
  hasList: true,
  hasDetail: true,
  listParamKeys: ['query', 'startYear', 'endYear', 'tags', 'readingStatus', 'priority', 'isFavorite', 'page', 'perPage', 'sortBy', 'sortOrder'],
  additionalKeys: {
    // 解析进度查询键
    parseProgress: (paperId: string) => ['user-papers', 'parse-progress', paperId] as const,
  }
})