'use client'

import * as React from 'react'
import { getStrictContext } from '../lib/get-strict-context'
import { useAuth } from './AuthContext'
import { useMemo } from 'react'
import { 
  PublicPaperAccessContextFactory, 
  UserPaperAccessContextFactory,
  PaperDetailAccessContextFactory
} from '@/features/papers'

/**
 * 权限上下文类型
 */
export interface PermissionContextType {
  publicPaper: ReturnType<typeof PublicPaperAccessContextFactory.create>
  userPaper: ReturnType<typeof UserPaperAccessContextFactory.create>
  paperDetail: ReturnType<typeof PaperDetailAccessContextFactory.create>
}

/**
 * 权限上下文
 */
const [PermissionContextProvider, usePermissionContext] = 
  getStrictContext<PermissionContextType>('PermissionContext')

/**
 * 权限提供者组件
 */
export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth()
  
  // 使用 useMemo 缓存权限上下文，只有用户的关键属性变化时才重新创建
  const contexts = useMemo(() => ({
    publicPaper: PublicPaperAccessContextFactory.create(user),
    userPaper: UserPaperAccessContextFactory.create(user),
    paperDetail: PaperDetailAccessContextFactory.create(user, 'public')
  }), [user?.id, user?.role]) // 只依赖用户的关键属性，而不是整个用户对象
  
  return (
    <PermissionContextProvider value={contexts}>
      {children}
    </PermissionContextProvider>
  )
}

export { PermissionContextProvider }

/**
 * 获取公共论文权限的便捷钩子
 */
export const usePublicPaperPermissions = () => {
  const { publicPaper } = usePermissionContext()
  return publicPaper
}

/**
 * 获取用户论文权限的便捷钩子
 */
export const useUserPaperPermissions = () => {
  const { userPaper } = usePermissionContext()
  return userPaper
}

/**
 * 获取论文详情权限的便捷钩子
 */
export const usePaperDetailPermissions = () => {
  const { paperDetail } = usePermissionContext()
  return paperDetail
}