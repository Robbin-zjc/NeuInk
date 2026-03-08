// 导出所有API类和工厂函数
export { PaperBaseApi, PaperBaseApiFactory, createPaperBaseApi } from './paperBaseApi';
export { PaperMetadataApi, PaperMetadataApiFactory, createPaperMetadataApi } from './paperMetadataApi';
export { PaperSectionsApi, PaperSectionsApiFactory, createPaperSectionsApi } from './paperSectionsApi';
export { PaperBlocksApi, PaperBlocksApiFactory, createPaperBlocksApi } from './paperBlocksApi';
export { PaperAttachmentsApi, PaperAttachmentsApiFactory, createPaperAttachmentsApi } from './paperAttachmentsApi';

// 导出类型
export type { PaperType } from './paperBaseApi';

// 导出原始的PaperDetailApi以保持向后兼容
export { PaperDetailApi, PaperDetailApiFactory, createPaperDetailApi } from './paperDetailApi';
