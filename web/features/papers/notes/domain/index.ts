/**
 * 笔记域导出文件
 */

// 导出笔记模型
export * from './noteModels'

// 导出笔记权限上下文（显式导出以避免命名冲突）
export type { NoteAccessContext } from './noteAccessContext'
export { NoteAccessContextImpl, NoteAccessContextFactory } from './noteAccessContext'
