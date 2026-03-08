import { useMemo } from 'react'

// 语言类型
export type Lang = 'en' | 'both'

// 查看器来源
export type ViewerSource = 'admin' | 'personal' | 'public'

// 论文头部操作
export interface PaperHeaderActions {
  canToggleVisibility?: boolean
  isPublicVisible?: boolean
  onToggleVisibility?: () => void
  extraActionsHint?: string
}

// 查看器来源映射
export const VIEWER_SOURCE_MAP: Record<ViewerSource, { tone: string; description: string; label: string }> = {
  admin: {
    tone: 'from-[#4f46e5]/85 via-[#4338ca]/80 to-[#312e81]/85 text-indigo-50',
    description: '管理员视图',
    label: '管理员'
  },
  personal: {
    tone: 'from-[#10b981]/85 via-[#059669]/78 to-[#065f46]/85 text-emerald-50',
    description: '个人视图',
    label: '个人'
  },
  public: {
    tone: 'from-[#38bdf8]/85 via-[#0ea5e9]/75 to-[#0369a1]/85 text-sky-50',
    description: '公共视图',
    label: '公共'
  }
}

// 论文布局状态Hook
export const usePaperLayoutState = () => {
  return useMemo(() => ({
    // 这里可以添加布局相关的状态管理
    // 暂时返回空对象
  }), [])
}