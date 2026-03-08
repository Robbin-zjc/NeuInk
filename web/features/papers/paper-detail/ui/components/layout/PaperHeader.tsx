"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Search,
  ChevronUp,
  ChevronDown,
  FileText,
  BookOpen,
  StickyNote,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react"

export interface PaperHeaderProps {
  lang: "en" | "zh" | "both"
  onLangChange: (lang: "en" | "zh" | "both") => void
  searchQuery: string
  onSearchChange: (query: string) => void
  searchResultsCount?: number
  currentSearchIndex?: number
  onSearchNavigate?: (direction: "next" | "prev") => void
  paperId?: string
  isAdmin?: boolean
  isPersonalOwner?: boolean
  isUserPaper?: boolean
  visibility?: "draft" | "published" | "hidden"
  onVisibilityChange?: (visibility: "draft" | "published" | "hidden") => void
  onOpenNotes?: () => void
  onToggleToc?: () => void
  onToggleAttachments?: () => void
  isTocOpen?: boolean
  isAttachmentsOpen?: boolean
  onDelete?: () => void
}

export default function PaperHeader({
  lang,
  onLangChange,
  searchQuery,
  onSearchChange,
  searchResultsCount = 0,
  currentSearchIndex = 0,
  onSearchNavigate,
  isAdmin = false,
  isUserPaper = false,
  visibility,
  onVisibilityChange,
  onOpenNotes,
  onToggleToc,
  onToggleAttachments,
  isTocOpen = false,
  isAttachmentsOpen = false,
  onDelete,
}: PaperHeaderProps) {
  // 轻拟物 token（木色/纸色）
  const headerShell = [
    "sticky top-0 z-40",
    "bg-[linear-gradient(180deg,rgba(251,248,241,.96),rgba(245,238,226,.96))]",
    "border-b border-black/10",
    "shadow-[0_10px_26px_rgba(0,0,0,.08)]",
    "backdrop-blur-[2px]",
  ].join(" ")

  const iconTone = "text-[rgba(60,38,20,.72)]"

  const segmentedWrap = [
    "inline-flex rounded-full p-1",
    "bg-white/60 border border-black/10",
    "shadow-[0_8px_18px_rgba(0,0,0,.08)]",
  ].join(" ")

  const segBtnBase =
    "h-8 px-3 rounded-full text-sm font-medium transition"

  const segBtnActive = [
    "bg-[linear-gradient(180deg,rgba(176,120,60,.92),rgba(134,86,40,.96))]",
    "text-[rgba(255,252,244,.95)]",
    "shadow-[0_10px_20px_rgba(0,0,0,.14),inset_0_1px_0_rgba(255,255,255,.16)]",
  ].join(" ")

  const segBtnIdle = [
    "text-[rgba(60,38,20,.65)]",
    "hover:bg-white/70",
  ].join(" ")

  const searchInput = [
    "pl-10 pr-28", // 右侧放导航/计数
    "rounded-[16px]",
    "bg-white/70",
    "border border-black/10",
    "shadow-[0_10px_22px_rgba(0,0,0,.08),inset_0_1px_0_rgba(255,255,255,.60)]",
    "focus-visible:ring-2 focus-visible:ring-[rgba(140,95,52,.18)]",
    "focus-visible:border-[rgba(140,95,52,.30)]",
  ].join(" ")

  const toolBtn = (active?: boolean) =>
    [
      active ? "variant-sel" : "",
      active ? "data-[active=true]" : "",
    ].join(" ")

  return (
    <div className={headerShell}>
      <div className="flex items-center gap-3 px-4 py-3">
        {/* 左侧：目录 */}
        <Button
          variant={isTocOpen ? "skeuomorphicWood" : "skeuomorphic"}
          size="sm"
          onClick={onToggleToc}
          className="gap-2"
        >
          <BookOpen className={`h-4 w-4 ${isTocOpen ? "text-amber-50/95" : iconTone}`} />
          目录
        </Button>

        {/* 中间：搜索 */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${iconTone}`} />

          <Input
            type="text"
            placeholder="搜索论文内容…"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            className={searchInput}
          />

          {/* 搜索导航 + 计数（如果有导航回调才显示） */}
          {onSearchNavigate && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <div className="mr-1 text-xs tabular-nums text-[rgba(60,38,20,.62)]">
                {searchResultsCount > 0 ? `${currentSearchIndex + 1}/${searchResultsCount}` : "0/0"}
              </div>
              <Button
                type="button"
                variant="skeuomorphic"
                size="sm"
                onClick={() => onSearchNavigate("prev")}
                disabled={searchResultsCount <= 0}
                className="h-8 w-8 px-0 rounded-[12px]"
                aria-label="上一个匹配"
              >
                <ChevronUp className={`h-4 w-4 ${iconTone}`} />
              </Button>
              <Button
                type="button"
                variant="skeuomorphic"
                size="sm"
                onClick={() => onSearchNavigate("next")}
                disabled={searchResultsCount <= 0}
                className="h-8 w-8 px-0 rounded-[12px]"
                aria-label="下一个匹配"
              >
                <ChevronDown className={`h-4 w-4 ${iconTone}`} />
              </Button>
            </div>
          )}
        </div>

        {/* 右侧：操作 */}
        <div className="flex items-center gap-2 ml-auto">
          {/* 附件 */}
          <Button
            variant={isAttachmentsOpen ? "skeuomorphicWood" : "skeuomorphic"}
            size="sm"
            onClick={onToggleAttachments}
            className="gap-2"
          >
            <FileText className={`h-4 w-4 ${isAttachmentsOpen ? "text-amber-50/95" : iconTone}`} />
            附件
          </Button>

          {/* 语言切换：纸质分段 */}
          <div className={segmentedWrap}>
            {(
              [
                { value: "en" as const, label: "EN" },
                { value: "zh" as const, label: "中文" },
                { value: "both" as const, label: "双语" },
              ] as const
            ).map(({ value, label }) => {
              const isActive = lang === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onLangChange(value)}
                  aria-pressed={isActive}
                  className={[segBtnBase, isActive ? segBtnActive : segBtnIdle].join(" ")}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {/* 管理员：可见性切换（公共论文） */}
          {isAdmin && isUserPaper === false && visibility && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="skeuomorphic" size="sm" className="gap-2">
                  {visibility === "published" ? (
                    <>
                      <Eye className={`h-4 w-4 ${iconTone}`} />
                      已发布
                    </>
                  ) : visibility === "draft" ? (
                    <>
                      <FileText className={`h-4 w-4 ${iconTone}`} />
                      草稿
                    </>
                  ) : (
                    <>
                      <EyeOff className={`h-4 w-4 ${iconTone}`} />
                      已隐藏
                    </>
                  )}
                  <ChevronDown className={`h-3.5 w-3.5 ${iconTone}`} />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="rounded-[14px] border border-black/10 bg-[rgba(255,252,245,.96)] shadow-[0_18px_45px_rgba(0,0,0,.16)]"
              >
                <DropdownMenuItem
                  onClick={() => onVisibilityChange?.("draft")}
                  disabled={visibility === "draft"}
                  className="gap-2"
                >
                  <FileText className={`h-4 w-4 ${iconTone}`} />
                  草稿
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onVisibilityChange?.("published")}
                  disabled={visibility === "published"}
                  className="gap-2"
                >
                  <Eye className={`h-4 w-4 ${iconTone}`} />
                  发布
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onVisibilityChange?.("hidden")}
                  disabled={visibility === "hidden"}
                  className="gap-2"
                >
                  <EyeOff className={`h-4 w-4 ${iconTone}`} />
                  隐藏
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* 删除（管理员公共论文） */}
          {isAdmin && isUserPaper === false && onDelete && (
            <Button
              variant="skeuomorphic"
              size="sm"
              onClick={onDelete}
              className={[
                "gap-2",
                "border-[rgba(150,60,40,.28)]",
                "text-[rgba(150,60,40,.92)]",
                "hover:bg-[rgba(150,60,40,.06)]",
              ].join(" ")}
            >
              <Trash2 className="h-4 w-4" />
              删除
            </Button>
          )}

          {/* 笔记（用户论文） */}
          {isUserPaper && onOpenNotes && (
            <Button variant="skeuomorphic" size="sm" onClick={onOpenNotes} className="gap-2">
              <StickyNote className={`h-4 w-4 ${iconTone}`} />
              笔记
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
