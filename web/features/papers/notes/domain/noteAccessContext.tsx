import { createContext, useContext, ReactNode } from 'react';
import { BaseAccessContextImpl, Permission, BaseAccessContext } from '../../shared/domain/permissions';
import { User, UserRole } from '@/features/users/domain/models';

export interface INoteAccessContext extends BaseAccessContext {
  note?: any;
  canCreateNote: boolean;
  canEditNote: boolean;
  canDeleteNote: boolean;
  canShareNote: boolean;
  
  // 权限检查方法
  canViewNote(noteId: string): boolean
  canEditNoteContent(noteId: string): boolean
  canDeleteNoteContent(noteId: string): boolean
}

export const NoteAccessContext = createContext<INoteAccessContext | null>(null);

export const useNoteAccessContext = (): INoteAccessContext => {
  const context = useContext(NoteAccessContext);
  if (!context) {
    throw new Error('useNoteAccessContext must be used within a NoteAccessProvider');
  }
  return context;
};

export interface NoteAccessProviderProps {
  children: ReactNode;
  value: INoteAccessContext;
}

export const NoteAccessProvider: React.FC<NoteAccessProviderProps> = ({ children, value }) => {
  return (
    <NoteAccessContext.Provider value={value}>
      {children}
    </NoteAccessContext.Provider>
  );
};

// 实现类
export class NoteAccessContextImpl extends BaseAccessContextImpl implements INoteAccessContext {
  constructor(
    user: User | null,
    public note?: any
  ) {
    super(user, user?.role || null)
  }

  get canCreateNote(): boolean {
    return this.hasPermission(Permission.ADD_NOTES)
  }

  get canEditNote(): boolean {
    return this.hasPermission(Permission.MANAGE_NOTES)
  }

  get canDeleteNote(): boolean {
    return this.hasPermission(Permission.MANAGE_NOTES)
  }

  get canShareNote(): boolean {
    return this.hasPermission(Permission.ADD_NOTES)
  }

  canViewNote(noteId: string): boolean {
    return this.isAuthenticated
  }

  canEditNoteContent(noteId: string): boolean {
    return this.canEditNote
  }

  canDeleteNoteContent(noteId: string): boolean {
    return this.canDeleteNote
  }
}

// 工厂类
export class NoteAccessContextFactory {
  static create(user: User | null): INoteAccessContext {
    return new NoteAccessContextImpl(user)
  }
}

// 类型别名以保持向后兼容
export type NoteAccessContext = INoteAccessContext;