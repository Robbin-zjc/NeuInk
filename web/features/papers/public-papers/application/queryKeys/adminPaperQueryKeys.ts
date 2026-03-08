// 管理员公共论文查询键常量
export const adminPaperQueryKeys = {
  all: ['admin-papers'] as const,
  lists: () => [...adminPaperQueryKeys.all, 'list'] as const,
  list: (params: any) => [...adminPaperQueryKeys.lists(), {
    query: params.query,
    startYear: params.startYear,
    endYear: params.endYear,
    tags: params.tags,
    articleType: params.articleType,
    sciQuartile: params.sciQuartile,
    casQuartile: params.casQuartile,
    ccfRank: params.ccfRank,
    minImpactFactor: params.minImpactFactor,
    maxImpactFactor: params.maxImpactFactor,
    categories: params.categories,
    page: params.page,
    perPage: params.perPage,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    visibility: params.visibility
  }] as const,
  detail: (paperId: string) => [...adminPaperQueryKeys.all, 'detail', paperId] as const,
  search: (query: string) => [...adminPaperQueryKeys.all, 'search', query] as const,
  filterByYear: (startYear?: number, endYear?: number) => [...adminPaperQueryKeys.all, 'filter-by-year', {
    startYear,
    endYear
  }] as const,
  filterByTags: (tags: string[]) => [...adminPaperQueryKeys.all, 'filter-by-tags', {
    tags
  }] as const,
  filterByVisibility: (visibility: string) => [...adminPaperQueryKeys.all, 'filter-by-visibility', {
    visibility
  }] as const
}
