import { useAuth } from '@/contexts/AuthContext'
import { NoteAccessContext, NoteAccessContextFactory } from '@/features/papers/notes/domain/noteAccessContext'

/**
 * 笔记权限Hook
 * 提供笔记相关的权限检查功能
 */
export function useNotePermissions(): NoteAccessContext {
  const { user } = useAuth()
  
  return NoteAccessContextFactory.create(user)
}
