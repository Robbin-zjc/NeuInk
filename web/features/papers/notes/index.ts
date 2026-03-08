/**
 * Notes 模块导出
 */

export * from './domain'
export * from './application'
export { NotesPanel } from './ui/NotesPanel'
// export * from './infrastructure' // 空目录，暂时注释

// 显式导出以解决歧义
export type { CreateNoteRequest, Note, UpdateNoteRequest } from './domain'

