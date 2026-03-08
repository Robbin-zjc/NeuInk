"use client"

import React, { useState, useMemo, useCallback } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ChevronRight,
  ChevronDown,
  FileText,
  BookOpen,
  Heading1,
  Heading2,
  Heading3,
  AlignLeft,
  Image,
  Table2,
  Sigma,
  Code2,
  ListOrdered,
  List,
  Quote,
  Minus,
  Info,
  Tag,
  FileKey,
} from "lucide-react"
import type { Section, ContentBlock } from "@/features/papers/shared/domain"
import type { InlineNode } from "@/features/papers/paper-detail/domain/inline-types"
import { cn } from "@/lib/utils"

interface PaperTocProps {
  sections: Section[]
  activeElementId?: string
  onElementClick?: (elementId: string) => void
  className?: string
}

/** ===== 轻拟物 Tokens（纸张/木色） ===== */
const TOC_TOKENS = {
  ink: "text-[rgba(60,38,20,.88)]",
  inkSubtle: "text-[rgba(60,38,20,.62)]",
  inkFaint: "text-[rgba(60,38,20,.45)]",

  rowBase: [
    "rounded-[10px] cursor-pointer select-none",
    "transition-colors",
    "px-2 py-1.5",
    "border border-transparent",
  ].join(" "),

  rowHover: "hover:bg-white/60 hover:border-black/10",

  rowActive: [
    "bg-[linear-gradient(180deg,rgba(255,255,255,.78),rgba(248,240,224,.88))]",
    "border border-[rgba(140,95,52,.20)]",
    "shadow-[0_10px_18px_rgba(0,0,0,.08)]",
  ].join(" "),

  rowActiveSoft: [
    "bg-[rgba(255,255,255,.55)]",
    "border border-black/10",
  ].join(" "),

  icon: "text-[rgba(60,38,20,.70)]",
  iconActive: "text-[rgba(95,55,25,.88)]",

  divider: "border-t border-black/10",
}

/** 获取 Block 图标 */
function getBlockIcon(block: ContentBlock) {
  const cls = "h-3.5 w-3.5"
  switch (block.type) {
    case "heading": {
      const level = (block as any).level || 1
      if (level === 1) return <Heading1 className={cls} />
      if (level === 2) return <Heading2 className={cls} />
      return <Heading3 className={cls} />
    }
    case "paragraph":
      return <AlignLeft className={cls} />
    case "figure":
      return <Image className={cls} />
    case "table":
      return <Table2 className={cls} />
    case "math":
      return <Sigma className={cls} />
    case "code":
      return <Code2 className={cls} />
    case "ordered-list":
      return <ListOrdered className={cls} />
    case "unordered-list":
      return <List className={cls} />
    case "quote":
      return <Quote className={cls} />
    case "divider":
      return <Minus className={cls} />
    default:
      return <FileText className={cls} />
  }
}

/** 从 InlineNode 提取纯文本 */
function extractTextFromInlineNodes(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return node.content
        case "link":
          return extractTextFromInlineNodes(node.children)
        case "inline-math":
          return `[${node.latex}]`
        case "citation":
        case "figure-ref":
        case "table-ref":
        case "section-ref":
        case "equation-ref":
        case "footnote":
          return node.displayText
        default:
          return ""
      }
    })
    .join("")
}

/** Block 简短描述 */
function getBlockLabel(block: ContentBlock, lang: "en" | "zh" = "en"): string {
  switch (block.type) {
    case "heading": {
      const heading = block as any
      const headingContent = lang === "zh" ? heading.content?.zh : heading.content?.en
      if (headingContent && headingContent.length > 0) {
        const text = headingContent.map((node: any) => node.content || "").join("")
        return text.substring(0, 30) + (text.length > 30 ? "..." : "")
      }
      return "Heading"
    }
    case "paragraph": {
      const paragraph = block as any
      const paragraphContent = lang === "zh" ? paragraph.content?.zh : paragraph.content?.en
      if (paragraphContent && paragraphContent.length > 0) {
        const text = extractTextFromInlineNodes(paragraphContent)
        const words = text.trim().split(/\s+/).slice(0, 5).join(" ")
        return words.length > 30 ? words.substring(0, 30) + "..." : words
      }
      return "Para"
    }
    case "figure":
      return `Fig ${(block as any).number || ""}`
    case "table":
      return `Table ${(block as any).number || ""}`
    case "math":
      return `Eq ${(block as any).number || ""}`
    case "code": {
      const code = block as any
      return `Code${code.language ? ` (${code.language})` : ""}`
    }
    case "ordered-list":
      return "OL"
    case "unordered-list":
      return "UL"
    case "quote":
      return "Quote"
    case "divider":
      return "---"
    default:
      return (block as any).type
  }
}

interface BlockItemProps {
  block: ContentBlock
  isActive: boolean
  onClick: (blockId: string) => void
}

function BlockItem({ block, isActive, onClick }: BlockItemProps) {
  const handleBlockClick = useCallback(() => onClick(block.id), [onClick, block.id])

  return (
    <div
      className={cn(
        "flex items-center gap-2",
        TOC_TOKENS.rowBase,
        "px-2 py-1 text-xs",
        TOC_TOKENS.rowHover,
        isActive ? TOC_TOKENS.rowActiveSoft : "bg-transparent",
        isActive ? TOC_TOKENS.ink : TOC_TOKENS.inkSubtle
      )}
      style={{ paddingLeft: "38px" }}
      onClick={handleBlockClick}
    >
      <span className={cn(TOC_TOKENS.icon, isActive && TOC_TOKENS.iconActive)}>{getBlockIcon(block)}</span>
      <span className="truncate">{getBlockLabel(block)}</span>
    </div>
  )
}

interface SectionItemProps {
  section: Section
  isActive: boolean
  activeBlockId?: string
  onClick: (elementId: string) => void
}

function SectionItem({ section, isActive, activeBlockId, onClick }: SectionItemProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  const handleSectionClick = useCallback(() => onClick(section.id), [onClick, section.id])

  const handleToggleExpanded = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded((prev) => !prev)
  }, [])

  const sectionActive = isActive && !activeBlockId

  return (
    <div className="select-none">
      <div
        className={cn(
          "flex items-center gap-2",
          TOC_TOKENS.rowBase,
          TOC_TOKENS.rowHover,
          sectionActive ? TOC_TOKENS.rowActive : "bg-transparent",
          sectionActive ? TOC_TOKENS.ink : TOC_TOKENS.ink
        )}
        onClick={handleSectionClick}
      >
        <button
          type="button"
          onClick={handleToggleExpanded}
          className={cn(
            "p-0.5 rounded-[8px] transition-colors",
            "hover:bg-white/60 border border-transparent hover:border-black/10"
          )}
          aria-label={isExpanded ? "折叠章节" : "展开章节"}
        >
          {isExpanded ? (
            <ChevronDown className={cn("h-3.5 w-3.5", TOC_TOKENS.icon)} />
          ) : (
            <ChevronRight className={cn("h-3.5 w-3.5", TOC_TOKENS.icon)} />
          )}
        </button>

        <BookOpen className={cn("h-4 w-4 shrink-0", sectionActive ? TOC_TOKENS.iconActive : TOC_TOKENS.icon)} />

        <div className="flex flex-col min-w-0 flex-1">
          <span className={cn("text-sm truncate", TOC_TOKENS.ink)}>
            {section.number && (
              <span className={cn("mr-1", TOC_TOKENS.inkFaint)}>{section.number}</span>
            )}
            {section.title}
          </span>
          {section.title_zh && (
            <span className={cn("text-xs truncate", TOC_TOKENS.inkSubtle)}>{section.title_zh}</span>
          )}
        </div>
      </div>

      {isExpanded && section.blocks && section.blocks.length > 0 && (
        <div className="mt-0.5 space-y-0.5">
          {section.blocks.map((block) => (
            <BlockItem key={block.id} block={block} isActive={block.id === activeBlockId} onClick={onClick} />
          ))}
        </div>
      )}
    </div>
  )
}

export default React.memo(function PaperToc({
  sections,
  activeElementId,
  onElementClick,
  className = "",
}: PaperTocProps) {
  const handleClick = useCallback(
    (elementId: string) => onElementClick?.(elementId),
    [onElementClick]
  )

  // active 是 section 还是 block
  const { activeSectionId, activeBlockId, activeBlockSection } = useMemo(() => {
    const activeSectionId = sections.find((s) => s.id === activeElementId)?.id
    const activeBlockId = !activeSectionId ? activeElementId : undefined
    const activeBlockSection = sections.find((s) => s.blocks?.some((b) => b.id === activeElementId))
    return { activeSectionId, activeBlockId, activeBlockSection }
  }, [sections, activeElementId])

  return (
    <div className={cn("h-full flex flex-col", className)}>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {/* 顶级导航项：论文信息/摘要/其他信息 */}
          <div
            className={cn(
              "flex items-center gap-2",
              TOC_TOKENS.rowBase,
              TOC_TOKENS.rowHover,
              activeElementId === "metadata" ? TOC_TOKENS.rowActive : "bg-transparent",
              activeElementId === "metadata" ? TOC_TOKENS.ink : TOC_TOKENS.ink
            )}
            onClick={() => handleClick("metadata")}
          >
            <Info className={cn("h-4 w-4", activeElementId === "metadata" ? TOC_TOKENS.iconActive : TOC_TOKENS.icon)} />
            <span className="text-sm">论文信息</span>
          </div>

          <div
            className={cn(
              "flex items-center gap-2",
              TOC_TOKENS.rowBase,
              TOC_TOKENS.rowHover,
              activeElementId === "abstract" ? TOC_TOKENS.rowActive : "bg-transparent"
            )}
            onClick={() => handleClick("abstract")}
          >
            <FileText className={cn("h-4 w-4", activeElementId === "abstract" ? TOC_TOKENS.iconActive : TOC_TOKENS.icon)} />
            <span className="text-sm">摘要</span>
          </div>

          <div
            className={cn(
              "flex items-center gap-2",
              TOC_TOKENS.rowBase,
              TOC_TOKENS.rowHover,
              activeElementId === "keywords" ? TOC_TOKENS.rowActive : "bg-transparent"
            )}
            onClick={() => handleClick("keywords")}
          >
            <Tag className={cn("h-4 w-4", activeElementId === "keywords" ? TOC_TOKENS.iconActive : TOC_TOKENS.icon)} />
            <span className="text-sm">其他信息</span>
          </div>

          {/* 分隔线 */}
          {sections.length > 0 && <div className={cn("my-2", TOC_TOKENS.divider)} />}

          {/* Sections + Blocks */}
          {sections.length > 0 ? (
            sections.map((section) => (
              <SectionItem
                key={section.id}
                section={section}
                isActive={section.id === activeSectionId || section.id === activeBlockSection?.id}
                activeBlockId={activeBlockId}
                onClick={handleClick}
              />
            ))
          ) : (
            <div className={cn("text-center py-8", TOC_TOKENS.inkSubtle)}>
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">暂无章节</p>
            </div>
          )}

          {/* 参考文献 */}
          <div className={cn("mt-2 pt-2", TOC_TOKENS.divider)}>
            <div
              className={cn(
                "flex items-center gap-2",
                TOC_TOKENS.rowBase,
                TOC_TOKENS.rowHover,
                activeElementId === "references" ? TOC_TOKENS.rowActive : "bg-transparent"
              )}
              onClick={() => handleClick("references")}
            >
              <FileKey className={cn("h-4 w-4", activeElementId === "references" ? TOC_TOKENS.iconActive : TOC_TOKENS.icon)} />
              <span className="text-sm">参考文献</span>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
})
