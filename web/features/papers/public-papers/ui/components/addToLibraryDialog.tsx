import React, { useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { X, FolderOpen, Inbox, GripHorizontal, Tag, Star } from 'lucide-react'
import { CreateUserPaperFromPublicRequest } from '@/features/papers/shared/infrastructure/apiTypes'
import { PublicPaper } from '@/features/papers/shared/domain'

interface AddToLibraryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paper: PublicPaper | null
  onConfirm: (request: CreateUserPaperFromPublicRequest) => void
  isLoading?: boolean
}

export const AddToLibraryDialog: React.FC<AddToLibraryDialogProps> = ({
  open,
  onOpenChange,
  paper,
  onConfirm,
  isLoading = false
}) => {
  const [customTags, setCustomTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [readingStatus, setReadingStatus] = useState<string>('unread')
  const [priority, setPriority] = useState<string>('medium')
  const [isFavorite, setIsFavorite] = useState(false)
  const [rating, setRating] = useState<number | undefined>(undefined)
  const [remarks, setRemarks] = useState('')

  // UI 动效状态（只影响动画）
  const [drawerClosing, setDrawerClosing] = useState(false)

  const paperTitle = useMemo(() => paper?.metadata?.title || '', [paper])

  const resetForm = () => {
    setCustomTags([])
    setTagInput('')
    setReadingStatus('unread')
    setPriority('medium')
    setIsFavorite(false)
    setRating(undefined)
    setRemarks('')
    setDrawerClosing(false)
  }

  const addTag = () => {
    const trimmedTag = tagInput.trim()
    if (trimmedTag && !customTags.includes(trimmedTag)) {
      setCustomTags([...customTags, trimmedTag])
      setTagInput('')
    }
  }

  const removeTag = (index: number) => {
    setCustomTags(customTags.filter((_, i) => i !== index))
  }

  const handleConfirm = () => {
    const request: CreateUserPaperFromPublicRequest = {
      custom_tags: customTags.length > 0 ? customTags : undefined,
      reading_status: readingStatus,
      priority: priority,
      is_favorite: isFavorite,
      rating: rating,
      remarks: remarks.trim() || undefined
    }

    // 拟物动作：放入抽屉 -> 再触发 onConfirm（不改业务，只延迟一下动画）
    setDrawerClosing(true)
    window.setTimeout(() => {
      onConfirm(request)
    }, 260)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  if (!paper) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        {/* 拟物外壳：档案柜 + 抽屉 */}
        <div className="relative overflow-hidden rounded-2xl">
          {/* 木质/柜体背景（纯 CSS） */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(120,70,35,0.20),rgba(255,255,255,0)_24%),radial-gradient(900px_circle_at_12%_0%,rgba(255,244,214,0.55),rgba(255,255,255,0)_55%)] dark:bg-[linear-gradient(180deg,rgba(90,55,30,0.32),rgba(0,0,0,0)_24%),radial-gradient(900px_circle_at_12%_0%,rgba(110,90,40,0.35),rgba(0,0,0,0)_55%)]" />
          <div className="absolute inset-0 opacity-[0.22] bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.12),rgba(0,0,0,0.12)_2px,rgba(255,255,255,0)_2px,rgba(255,255,255,0)_92px)]" />

          {/* 顶部牌匾 */}
          <div className="relative px-6 pt-6 pb-4 border-b border-black/10 dark:border-white/10 bg-white/55 dark:bg-black/25 backdrop-blur-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5" />
                放入个人论文柜
              </DialogTitle>
              <DialogDescription className="text-gray-700 dark:text-gray-300">
                将《{paperTitle}》收录到您的个人论文库，并填写“档案登记信息”
              </DialogDescription>
            </DialogHeader>

            {/* 像抽屉拉手一样的小提示条 */}
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 px-4 py-2 shadow-sm">
              <GripHorizontal className="h-4 w-4 opacity-70" />
              <div className="text-xs text-gray-600 dark:text-gray-300">
                提示：确认后将以“放入抽屉”的动作完成收录
              </div>
            </div>
          </div>

          {/* 抽屉主体 */}
          <div className="relative p-6">
            <div
              className={[
                'rounded-3xl border border-black/10 dark:border-white/10',
                'bg-[linear-gradient(180deg,rgba(255,255,255,0.90),rgba(255,255,255,0.70))] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(255,255,255,0.03))]',
                'shadow-[0_22px_60px_rgba(0,0,0,0.16)]',
                'overflow-hidden',
                drawerClosing ? 'drawer-close' : ''
              ].join(' ')}
            >
              {/* 抽屉上沿 */}
              <div className="h-3 bg-[linear-gradient(90deg,rgba(0,0,0,0.06),rgba(255,255,255,0.25),rgba(0,0,0,0.06))] dark:bg-[linear-gradient(90deg,rgba(255,255,255,0.06),rgba(0,0,0,0.10),rgba(255,255,255,0.06))]" />

              {/* 表单内容：做成“登记卡” */}
              <div className="p-5 space-y-5">
                {/* 自定义标签 */}
                <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 opacity-75" />
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">自定义标签</div>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="输入标签后按回车或点击添加"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addTag()
                        }
                      }}
                    />
                    <Button type="button" variant="outline" onClick={addTag}>
                      添加
                    </Button>
                  </div>

                  {customTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {customTags.map((tag, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-1 bg-blue-100/80 dark:bg-blue-900/30 text-blue-800 dark:text-blue-100 px-3 py-1 rounded-full text-sm border border-blue-200/60 dark:border-blue-800/50"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => removeTag(index)}
                            className="hover:bg-blue-200/70 dark:hover:bg-blue-800/60 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 阅读状态 + 优先级（两列，像登记表格） */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 p-4 shadow-sm">
                    <Label className="text-sm font-semibold">阅读状态</Label>
                    <div className="mt-2">
                      <Select value={readingStatus} onValueChange={setReadingStatus}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unread">未读</SelectItem>
                          <SelectItem value="reading">阅读中</SelectItem>
                          <SelectItem value="completed">已完成</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 p-4 shadow-sm">
                    <Label className="text-sm font-semibold">优先级</Label>
                    <div className="mt-2">
                      <Select value={priority} onValueChange={setPriority}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">低</SelectItem>
                          <SelectItem value="medium">中</SelectItem>
                          <SelectItem value="high">高</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </section>
                </div>

                {/* 收藏 + 评分 */}
                <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-4 flex-col md:flex-row">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is-favorite"
                        checked={isFavorite}
                        onCheckedChange={(checked) => setIsFavorite(checked as boolean)}
                      />
                      <Label htmlFor="is-favorite" className="cursor-pointer flex items-center gap-2">
                        <Star className="h-4 w-4 opacity-75" />
                        添加到收藏
                      </Label>
                    </div>

                    <div className="w-full md:w-[260px]">
                      <Label className="text-sm font-semibold">评分（可选）</Label>
                      <div className="mt-2">
                        <Select
                          value={rating?.toString() || 'none'}
                          onValueChange={(value) => setRating(value === 'none' ? undefined : parseInt(value))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="选择评分" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">不评分</SelectItem>
                            <SelectItem value="1">⭐ 1分</SelectItem>
                            <SelectItem value="2">⭐⭐ 2分</SelectItem>
                            <SelectItem value="3">⭐⭐⭐ 3分</SelectItem>
                            <SelectItem value="4">⭐⭐⭐⭐ 4分</SelectItem>
                            <SelectItem value="5">⭐⭐⭐⭐⭐ 5分</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 备注 */}
                <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 p-4 shadow-sm">
                  <Label className="text-sm font-semibold">备注（可选）</Label>
                  <Textarea
                    className="mt-2"
                    placeholder="添加您的备注..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={4}
                  />
                </section>
              </div>

              {/* 抽屉底边 */}
              <div className="h-3 bg-[linear-gradient(90deg,rgba(0,0,0,0.10),rgba(255,255,255,0.30),rgba(0,0,0,0.10))] dark:bg-[linear-gradient(90deg,rgba(255,255,255,0.06),rgba(0,0,0,0.14),rgba(255,255,255,0.06))]" />
            </div>

            {/* 底部按钮：取消/放入抽屉 */}
            <DialogFooter className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isLoading || drawerClosing}>
                取消
              </Button>

              <Button
                onClick={handleConfirm}
                disabled={isLoading || drawerClosing}
                className={[
                  'relative',
                  'shadow-[0_14px_26px_rgba(0,0,0,0.16)]',
                  'bg-[linear-gradient(180deg,rgba(255,255,255,0.18),rgba(0,0,0,0)_55%)]'
                ].join(' ')}
              >
                <Inbox className={['h-4 w-4 mr-2', drawerClosing ? 'inbox-bounce' : ''].join(' ')} />
                {isLoading ? '收录中...' : drawerClosing ? '放入中...' : '放入抽屉并收录'}
              </Button>
            </DialogFooter>
          </div>

          {/* 局部动效 */}
          <style jsx>{`
            .drawer-close {
              animation: drawerClose 520ms cubic-bezier(0.2, 0.9, 0.2, 1);
            }
            @keyframes drawerClose {
              0% { transform: translateY(0); filter: blur(0); }
              45% { transform: translateY(2px); filter: blur(0); }
              100% { transform: translateY(18px); filter: blur(0.2px); opacity: 0.98; }
            }

            .inbox-bounce {
              animation: inboxBounce 260ms cubic-bezier(0.2, 0.9, 0.2, 1);
            }
            @keyframes inboxBounce {
              0% { transform: translateY(0) rotate(0deg); }
              55% { transform: translateY(2px) rotate(-6deg); }
              100% { transform: translateY(0) rotate(0deg); }
            }
          `}</style>
        </div>
      </DialogContent>
    </Dialog>
  )
}
