"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Edit2,
  Tag,
  BookOpen,
  FileText,
  Globe,
  ExternalLink,
  Heart,
  Users,
  Mail,
  Building,
} from "lucide-react"
import { HighlightableText } from "./HighlightableText"
import type { PaperMetadata as PaperMetadataType } from "@/features/papers/shared/domain"

interface PaperMetadataProps {
  metadata: PaperMetadataType
  abstract?: Record<string, string>
  keywords: string[]
  lang: string
  visibility?: string
  isAdmin?: boolean
  isPersonalOwner?: boolean
  parseStatus?: any
  searchQuery?: string
  onMetadataUpdate?: (metadata: Partial<PaperMetadataType>) => void
  onAbstractKeywordsUpdate?: (abstract: Record<string, string>, keywords: string[]) => void

  isMetadataEditorOpen?: boolean
  setIsMetadataEditorOpen?: (open: boolean) => void
  isAbstractKeywordsEditorOpen?: boolean
  setIsAbstractKeywordsEditorOpen?: (open: boolean) => void
  isOtherInfoEditorOpen?: boolean
  setIsOtherInfoEditorOpen?: (open: boolean) => void

  metadataSubmitting?: boolean
  abstractKeywordsSubmitting?: boolean
  otherInfoSubmitting?: boolean
  metadataError?: string | null
  abstractKeywordsError?: string | null
  otherInfoError?: string | null
}

interface ExtendedPaperMetadataProps extends PaperMetadataProps {
  [key: string]: any
}

export default function PaperMetadata(props: ExtendedPaperMetadataProps) {
  const {
    metadata,
    abstract,
    keywords,
    visibility,
    isAdmin = false,
    isPersonalOwner = false,
    searchQuery = "",
    onMetadataUpdate,
    onAbstractKeywordsUpdate,

    setIsMetadataEditorOpen = () => {},
    setIsAbstractKeywordsEditorOpen = () => {},
    setIsOtherInfoEditorOpen = () => {},
  } = props

  const [isSaving, setIsSaving] = useState(false)

  const ink = "text-[rgba(60,38,20,.88)]"
  const ink2 = "text-[rgba(60,38,20,.66)]"
  const ink3 = "text-[rgba(60,38,20,.48)]"

  const paperCard =
    "bg-[linear-gradient(180deg,rgba(255,252,245,.92),rgba(246,238,226,.92))] border border-black/10 shadow-[0_14px_34px_rgba(0,0,0,.10)] rounded-[18px]"
  const paperInner =
    "relative overflow-hidden"
  const subtleTexture =
    "pointer-events-none absolute inset-0 opacity-[0.16] bg-[radial-gradient(900px_260px_at_20%_0%,rgba(255,255,255,.70),transparent_60%)]"

  const actionBtn =
    "gap-2 rounded-[14px]"
  const actionBtnVariant = "skeuomorphic" as const

  const ghostLinkBtn =
    "h-7 w-7 p-0 rounded-[12px] bg-white/60 border border-black/10 shadow-[0_8px_18px_rgba(0,0,0,.08)] hover:bg-white/80"

  const labelCls = `text-sm font-medium ${ink2}`
  const valueCls = `mt-1 text-sm ${ink}`

  const hasUserPaperInfo = !!(metadata as any)?._userPaperInfo

  const handleSaveMetadata = async (updatedMetadata: Partial<PaperMetadataType>) => {
    if (!onMetadataUpdate) return
    setIsSaving(true)
    try {
      await onMetadataUpdate(updatedMetadata)
      setIsMetadataEditorOpen(false)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveAbstract = async (updatedAbstract?: Record<string, string>, updatedKeywords?: string[]) => {
    if (!onAbstractKeywordsUpdate) return
    setIsSaving(true)
    try {
      await onAbstractKeywordsUpdate(updatedAbstract || {}, updatedKeywords || [])
      setIsAbstractKeywordsEditorOpen(false)
    } finally {
      setIsSaving(false)
    }
  }

  const formatAuthors = (authors: any[]) => {
    const result: (React.ReactElement | string)[] = []

    authors.forEach((author, index) => {
      const authorName = typeof author === "string" ? author : author.name
      const hasDetails =
        typeof author === "object" && (author.email || author.affiliation || author.orcid)

      if (hasDetails) {
        result.push(
          <span key={index} className="relative group inline-block">
            {/* 名字：木色 + 虚线下划线（不蓝） */}
            <span
              className={[
                "cursor-help underline decoration-dotted underline-offset-4",
                "text-[rgba(120,76,36,.92)]",
              ].join(" ")}
            >
              {authorName}
            </span>

            {/* tooltip：纸条注释 */}
            <div
              className={[
                "absolute z-20 invisible group-hover:visible",
                "w-72",
                "-top-2 left-0 -translate-y-full",
                "rounded-[16px] border border-black/10",
                "bg-[linear-gradient(180deg,rgba(255,252,245,.96),rgba(246,238,226,.96))]",
                "shadow-[0_18px_45px_rgba(0,0,0,.14)]",
                "p-3",
              ].join(" ")}
            >
              <div className="space-y-2">
                <div className={`font-semibold ${ink}`}>{authorName}</div>

                {author.email && (
                  <div className={`flex items-center gap-2 text-sm ${ink2}`}>
                    <Mail className="h-3.5 w-3.5" />
                    <span className="break-all">{author.email}</span>
                  </div>
                )}

                {author.affiliation && (
                  <div className={`flex items-start gap-2 text-sm ${ink2}`}>
                    <Building className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span className="break-words">{author.affiliation}</span>
                  </div>
                )}

                {author.orcid && (
                  <div className="text-sm">
                    <a
                      href={`https://orcid.org/${author.orcid}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={[
                        "inline-flex items-center gap-1",
                        "text-[rgba(120,76,36,.92)] hover:underline",
                      ].join(" ")}
                    >
                      ORCID: {author.orcid}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* 小箭头 */}
              <div
                className={[
                  "absolute top-full left-4 -translate-y-1/2 rotate-45",
                  "w-2.5 h-2.5",
                  "bg-[rgba(246,238,226,.96)]",
                  "border-r border-b border-black/10",
                ].join(" ")}
              />
            </div>
          </span>
        )
      } else {
        result.push(<span key={index}>{authorName}</span>)
      }

      if (index < authors.length - 1) result.push(", ")
    })

    return result
  }

  const getVisibilityBadge = () => {
    if (!visibility) return null
    const base =
      "rounded-full px-2.5 py-1 border shadow-[0_10px_18px_rgba(0,0,0,.08)]"
    switch (visibility) {
      case "published":
        return (
          <span
            className={[
              base,
              "bg-[rgba(230,250,236,.85)] border-[rgba(70,140,90,.22)] text-[rgba(40,110,60,.92)]",
            ].join(" ")}
          >
            已发布
          </span>
        )
      case "draft":
        return (
          <span
            className={[
              base,
              "bg-[rgba(255,245,226,.92)] border-[rgba(170,120,60,.22)] text-[rgba(120,76,36,.92)]",
            ].join(" ")}
          >
            草稿
          </span>
        )
      case "hidden":
        return (
          <span
            className={[
              base,
              "bg-[rgba(240,240,240,.85)] border-black/15 text-[rgba(60,38,20,.68)]",
            ].join(" ")}
          >
            隐藏
          </span>
        )
      default:
        return (
          <span className={[base, "bg-white/60 border-black/15", ink2].join(" ")}>
            未知
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* ===== 论文信息 ===== */}
      <Card className={cn("p-6", paperCard, paperInner)}>
        <div aria-hidden className={subtleTexture} />

        <div className="relative">
          <div className="flex items-center justify-between mb-6">
            <h2 className={cn("text-lg font-semibold flex items-center gap-2", ink)}>
              <FileText className="h-5 w-5 text-[rgba(60,38,20,.70)]" />
              论文信息
            </h2>

            {(isPersonalOwner || isAdmin) && (
              <Button
                variant={actionBtnVariant}
                size="sm"
                onClick={() => setIsMetadataEditorOpen(true)}
                className={actionBtn}
              >
                <Edit2 className="h-4 w-4" />
                编辑
              </Button>
            )}
          </div>

          <div className="space-y-6">
            {/* 标题区域：更像论文PDF */}
            <div className="text-center space-y-3 pb-6 border-b border-black/10">
              <h3 className={cn("text-xl md:text-2xl font-bold tracking-tight", ink)}>
                {metadata.title || "未设置标题"}
              </h3>
              {metadata.title_zh && (
                <h4 className={cn("text-lg font-medium", ink2)}>{metadata.title_zh}</h4>
              )}
              <div className={cn("text-base flex items-center justify-center gap-2", ink2)}>
                <Users className="h-4 w-4 text-[rgba(60,38,20,.55)]" />
                <span className="leading-relaxed">{formatAuthors(metadata.authors || [])}</span>
              </div>
            </div>

            {/* 信息网格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>发表期刊</label>
                <p className={valueCls}>{metadata.publication || "未设置"}</p>
              </div>
              <div>
                <label className={labelCls}>发表年份</label>
                <p className={valueCls}>{metadata.year || "未设置"}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>DOI</label>
                <p className={cn(valueCls, "flex items-center gap-2")}>
                  <span className="break-all">{metadata.doi || "未设置"}</span>
                  {metadata.doi && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={ghostLinkBtn}
                      onClick={() => window.open(`https://doi.org/${metadata.doi}`, "_blank")}
                      aria-label="打开 DOI"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-[rgba(120,76,36,.92)]" />
                    </Button>
                  )}
                </p>
              </div>
              <div>
                <label className={labelCls}>文章类型</label>
                <p className={valueCls}>{metadata.article_type || "未设置"}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>语言</label>
                <p className={valueCls}>{metadata.language || "未设置"}</p>
              </div>
              <div>
                <label className={labelCls}>页数</label>
                <p className={valueCls}>{metadata.page_count || "未设置"}</p>
              </div>
            </div>

            <div>
              <label className={labelCls}>来源链接</label>
              <p className={cn(valueCls, "flex items-center gap-2")}>
                <span className="break-all">{metadata.source_url || "未设置"}</span>
                {metadata.source_url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={ghostLinkBtn}
                    onClick={() => window.open(metadata.source_url, "_blank")}
                    aria-label="打开来源链接"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[rgba(120,76,36,.92)]" />
                  </Button>
                )}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* ===== 摘要与关键词 ===== */}
      <Card id="abstract" className={cn("p-6", paperCard, paperInner)}>
        <div aria-hidden className={subtleTexture} />

        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <h2 className={cn("text-lg font-semibold flex items-center gap-2", ink)}>
              <BookOpen className="h-5 w-5 text-[rgba(60,38,20,.70)]" />
              摘要与关键词
            </h2>
            {(isPersonalOwner || isAdmin) && (
              <Button
                variant={actionBtnVariant}
                size="sm"
                onClick={() => setIsAbstractKeywordsEditorOpen(true)}
                className={actionBtn}
              >
                <Edit2 className="h-4 w-4" />
                编辑
              </Button>
            )}
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <label className={labelCls}>英文摘要</label>
              <p className={cn("mt-1 text-sm leading-relaxed", ink)}>
                <HighlightableText text={abstract?.en || "暂无摘要"} searchQuery={searchQuery} />
              </p>
            </div>

            <div className="space-y-2">
              <label className={labelCls}>中文摘要</label>
              <p className={cn("mt-1 text-sm leading-relaxed", ink)}>
                <HighlightableText text={abstract?.zh || "暂无摘要"} searchQuery={searchQuery} />
              </p>
            </div>

            <div id="keywords" className="space-y-2">
              <label className={labelCls}>关键词</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {keywords.length > 0 ? (
                  keywords.map((keyword) => {
                    const hit =
                      !!searchQuery &&
                      keyword.toLowerCase().includes(searchQuery.toLowerCase())

                    return (
                      <span
                        key={keyword}
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-1 text-xs",
                          "border border-black/10 shadow-[0_10px_18px_rgba(0,0,0,.08)]",
                          hit
                            ? "bg-[rgba(255,245,226,.95)] border-[rgba(170,120,60,.25)] text-[rgba(120,76,36,.92)]"
                            : "bg-white/60 text-[rgba(60,38,20,.72)]"
                        )}
                      >
                        <HighlightableText
                          text={keyword}
                          searchQuery={searchQuery}
                          className="text-inherit"
                        />
                      </span>
                    )
                  })
                ) : (
                  <p className={cn("text-sm", ink3)}>暂无关键词</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* ===== 个人信息（_userPaperInfo） ===== */}
      {hasUserPaperInfo && (
        <Card className={cn("p-6", paperCard, paperInner)}>
          <div aria-hidden className={subtleTexture} />

          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn("text-lg font-semibold flex items-center gap-2", ink)}>
                <BookOpen className="h-5 w-5 text-[rgba(60,38,20,.70)]" />
                个人信息
              </h2>
              <Button
                variant={actionBtnVariant}
                size="sm"
                onClick={() => (metadata as any)._userPaperInfo.onOpenEditor()}
                className={actionBtn}
              >
                <Edit2 className="h-4 w-4" />
                编辑
              </Button>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between gap-4">
                <label className={labelCls}>阅读状态</label>
                <span className={cn("text-sm", ink)}>
                  {(metadata as any)._userPaperInfo.readingStatus === "unread" && "未读"}
                  {(metadata as any)._userPaperInfo.readingStatus === "reading" && "阅读中"}
                  {(metadata as any)._userPaperInfo.readingStatus === "finished" && "已完成"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <label className={labelCls}>收藏状态</label>
                <span className={cn("text-sm flex items-center gap-1", ink)}>
                  <Heart
                    className={cn(
                      "h-4 w-4",
                      (metadata as any)._userPaperInfo.isFavorite
                        ? "fill-[rgba(150,60,40,.92)] text-[rgba(150,60,40,.92)]"
                        : "text-[rgba(60,38,20,.35)]"
                    )}
                  />
                  {(metadata as any)._userPaperInfo.isFavorite ? "已收藏" : "未收藏"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <label className={labelCls}>优先级</label>
                <span className={cn("text-sm", ink)}>
                  {(metadata as any)._userPaperInfo.priority === "low" && "低"}
                  {(metadata as any)._userPaperInfo.priority === "medium" && "中"}
                  {(metadata as any)._userPaperInfo.priority === "high" && "高"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <label className={labelCls}>评分</label>
                <span className={cn("text-sm", ink)}>
                  {(metadata as any)._userPaperInfo.rating
                    ? "★".repeat((metadata as any)._userPaperInfo.rating)
                    : "未设置"}
                </span>
              </div>

              <div>
                <label className={cn(labelCls, "mb-2 block")}>自定义标签</label>
                <div className="flex flex-wrap gap-2">
                  {(metadata as any)._userPaperInfo.customTags?.length > 0 ? (
                    (metadata as any)._userPaperInfo.customTags.map((tag: string) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs bg-white/60 border border-black/10 shadow-[0_10px_18px_rgba(0,0,0,.08)] text-[rgba(60,38,20,.72)]"
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <p className={cn("text-sm", ink3)}>未设置</p>
                  )}
                </div>
              </div>

              <div>
                <label className={cn(labelCls, "mb-2 block")}>备注</label>
                <p className={cn("text-sm leading-relaxed", ink)}>
                  {(metadata as any)._userPaperInfo.remarks || "未设置"}
                </p>
              </div>

              <div className="pt-4 border-t border-black/10 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className={ink2}>阅读时间</span>
                  <span className={cn("font-medium", ink)}>
                    {Math.floor((metadata as any)._userPaperInfo.totalReadingTime / 60)}分钟
                  </span>
                </div>

                {(metadata as any)._userPaperInfo.lastReadTime && (
                  <div className="flex justify-between">
                    <span className={ink2}>最后阅读</span>
                    <span className={cn("font-medium", ink)}>
                      {new Date((metadata as any)._userPaperInfo.lastReadTime).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                )}

                {(metadata as any)._userPaperInfo.createdAt && (
                  <div className="flex justify-between">
                    <span className={ink2}>添加日期</span>
                    <span className={cn("font-medium", ink)}>
                      {new Date((metadata as any)._userPaperInfo.createdAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ===== 其他信息 ===== */}
      <Card className={cn("p-6", paperCard, paperInner)}>
        <div aria-hidden className={subtleTexture} />

        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <h2 className={cn("text-lg font-semibold flex items-center gap-2", ink)}>
              <Tag className="h-5 w-5 text-[rgba(60,38,20,.70)]" />
              其他信息
            </h2>
            {(isPersonalOwner || isAdmin) && (
              <Button
                variant={actionBtnVariant}
                size="sm"
                onClick={() => setIsOtherInfoEditorOpen(true)}
                className={actionBtn}
              >
                <Edit2 className="h-4 w-4" />
                编辑
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>SCI分区</label>
              <p className={valueCls}>{metadata.sci_quartile || "未设置"}</p>
            </div>
            <div>
              <label className={labelCls}>CAS分区</label>
              <p className={valueCls}>{metadata.cas_quartile || "未设置"}</p>
            </div>
            <div>
              <label className={labelCls}>CCF等级</label>
              <p className={valueCls}>{metadata.ccf_rank || "未设置"}</p>
            </div>
            <div>
              <label className={labelCls}>影响因子</label>
              <p className={valueCls}>{metadata.impact_factor || "未设置"}</p>
            </div>

            <div>
              <label className={labelCls}>arXiv ID</label>
              <p className={cn(valueCls, "flex items-center gap-2")}>
                <span className="break-all">{metadata.arxiv_id || "未设置"}</span>
                {metadata.arxiv_id && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={ghostLinkBtn}
                    onClick={() => window.open(`https://arxiv.org/abs/${metadata.arxiv_id}`, "_blank")}
                    aria-label="打开 arXiv"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[rgba(120,76,36,.92)]" />
                  </Button>
                )}
              </p>
            </div>

            <div>
              <label className={labelCls}>ISSN/ISBN</label>
              <p className={valueCls}>{metadata.issn_isbn || "未设置"}</p>
            </div>
          </div>

          <div className="mt-5">
            <label className={labelCls}>分类</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {metadata.categories && metadata.categories.length > 0 ? (
                metadata.categories.map((category: string) => (
                  <span
                    key={category}
                    className="inline-flex items-center rounded-full px-2.5 py-1 text-xs bg-white/60 border border-black/10 shadow-[0_10px_18px_rgba(0,0,0,.08)] text-[rgba(60,38,20,.72)]"
                  >
                    {category}
                  </span>
                ))
              ) : (
                <p className={cn("text-sm", ink3)}>未设置</p>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* ===== 状态信息 ===== */}
      {visibility && (
        <Card className={cn("p-6", paperCard, paperInner)}>
          <div aria-hidden className={subtleTexture} />

          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <h2 className={cn("text-lg font-semibold flex items-center gap-2", ink)}>
                <Globe className="h-5 w-5 text-[rgba(60,38,20,.70)]" />
                状态信息
              </h2>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className={labelCls}>可见性</label>
                {getVisibilityBadge()}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

/** 小工具：避免你项目里没导入 cn 导致报错 */
function cn(...classes: Array<string | undefined | false>) {
  return classes.filter(Boolean).join(" ")
}
