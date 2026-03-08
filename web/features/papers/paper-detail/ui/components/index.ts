// 重新组织后的组件导出结构
// 按功能模块分类导出

// 布局组件
export { PaperLayout, PaperHeader } from './layout';
export type { PaperLayoutProps, PaperHeaderProps } from './layout';

// 内容组件
export {
  PaperContent,
  PaperContentEditor,
  SectionToolbar
} from './content';

// 元数据组件
export { PaperMetadata } from './metadata';

// 对话框组件
export { PaperDialogs } from './dialogs';

// 附件组件
export { PaperAttachmentsDrawer } from './attachments';

// 导航组件
export { PaperToc } from './navigation';