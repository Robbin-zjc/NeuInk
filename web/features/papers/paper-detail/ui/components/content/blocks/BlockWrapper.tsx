"use client";

import React, { useRef } from "react";
import { ContentBlock } from "@/features/papers/shared/domain";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Edit, ArrowUp, ArrowDown, Copy, Trash2, Plus, Languages } from "lucide-react";

interface BlockWrapperProps {
  block: ContentBlock;
  isSearchHit?: boolean;
  isActiveSearchHit?: boolean;
  actionBar?: React.ReactNode;
  isActive?: boolean;
  children: React.ReactNode;
  onEditBlock?: (blockId: string) => void;
  onMoveBlockUp?: (blockId: string) => void;
  onMoveBlockDown?: (blockId: string) => void;
  onCopyBlock?: (blockId: string) => void;
  onDeleteBlock?: (blockId: string) => void;
  onAddBlock?: (options: { blockId: string; blockType: any }) => void;
  onTranslateBlock?: (blockId: string) => void;
  onEditComplete?: () => void;
  onBlockClick?: (blockId: string) => void;
  isSelected?: boolean;
  hasNote?: boolean;
  isClickable?: boolean;
}

export const BlockWrapper: React.FC<BlockWrapperProps> = ({
  block,
  children,
  isSearchHit,
  isActiveSearchHit,
  actionBar,
  isActive = false,
  onEditBlock,
  onMoveBlockUp,
  onMoveBlockDown,
  onCopyBlock,
  onDeleteBlock,
  onAddBlock,
  onTranslateBlock,
  onEditComplete,
  onBlockClick,
  isSelected = false,
  hasNote = false,
  isClickable = true,
}) => {
  const mouseDownPosRef = useRef<{ x: number; y: number } | null>(null);

  // —— 拟物（精致）主题：纸张 + 木质/黄铜强调（无蓝色）——
  const paperBase =
    "relative rounded-[14px] px-5 py-4 md:px-6 md:py-5 " +
    "bg-[linear-gradient(180deg,rgba(255,255,255,0.78),rgba(255,255,255,0.62))] " +
    "dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] " +
    "backdrop-blur-[1px] " +
    "border border-[#2b2016]/10 dark:border-white/10 " +
    "shadow-[0_10px_24px_rgba(29,20,10,0.10)] dark:shadow-[0_10px_24px_rgba(0,0,0,0.35)]";

  const paperHover =
    "group-hover:border-[#2b2016]/18 dark:group-hover:border-white/14 " +
    "group-hover:shadow-[0_14px_32px_rgba(29,20,10,0.14)] dark:group-hover:shadow-[0_16px_34px_rgba(0,0,0,0.40)]";

  const paperActive =
    "ring-1 ring-[#8b6b3a]/25 dark:ring-white/14 " +
    "border-[#2b2016]/18 dark:border-white/14 " +
    "shadow-[0_16px_40px_rgba(29,20,10,0.16)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.45)]";

  const paperSelected =
    "ring-2 ring-[#b08a3a]/35 dark:ring-white/18 " +
    "border-[#2b2016]/20 dark:border-white/16 " +
    "shadow-[0_18px_44px_rgba(29,20,10,0.18)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.50)]";

  const showMenu =
    !isActive &&
    (onEditBlock ||
      onMoveBlockUp ||
      onMoveBlockDown ||
      onCopyBlock ||
      onDeleteBlock ||
      onAddBlock ||
      onTranslateBlock);

  // 预留顶部“安全区”，避免右上角按钮压内容（尤其是图片/表格等顶边内容）
  // 有菜单时给更高一点；有书签也会占顶部角落
const topSafePadding = showMenu ? "pt-9" : "pt-5";

  const handleMouseDown = (e: React.MouseEvent) => {
    mouseDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!isClickable || !onBlockClick) return;

    const selection = window.getSelection();
    if (selection && selection.toString().trim()) return;

    if (mouseDownPosRef.current) {
      const dx = Math.abs(e.clientX - mouseDownPosRef.current.x);
      const dy = Math.abs(e.clientY - mouseDownPosRef.current.y);
      if (dx > 5 || dy > 5) return;
    }

    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest('[role="menuitem"]')) return;

    onBlockClick(block.id);
  };

  return (
    <div
      id={block.id}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className={cn(
        "block-group relative group transition-colors",
        isClickable && onBlockClick ? "cursor-pointer" : "cursor-default"
      )}
    >
      <div
        className={cn(
          paperBase,
          paperHover,
          isActive && paperActive,
          isSelected && paperSelected
        )}
      >
        {/* 纸张细纹理（弱） */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[14px] opacity-[0.10] dark:opacity-[0.06]"
          style={{
            background:
              "repeating-linear-gradient(0deg, rgba(43,32,22,0.06), rgba(43,32,22,0.06) 1px, transparent 1px, transparent 10px)",
          }}
        />

        {/* ✅ 有笔记：右上角书签（不压内容，且 z-index 更高） */}
        {hasNote && (
          <div
            className={cn(
              "absolute -top-[2px] right-10 z-[60] pointer-events-none"
            )}
            aria-hidden
          >
            {/* 书签主体：一个小“皮质/纸质”带切角 */}
            <div
              className={cn(
                "relative w-7 h-9",
                // 颜色：偏木/皮（不蓝）
                "bg-[linear-gradient(180deg,rgba(176,138,58,0.95),rgba(139,107,58,0.95))]",
                "shadow-[0_10px_22px_rgba(29,20,10,0.22),inset_0_1px_0_rgba(255,255,255,0.25)]",
                "rounded-b-[6px]"
              )}
              style={{
                clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 50% 82%, 0% 100%)",
              }}
            >
              {/* 轻微纹理 */}
              <div
                className="absolute inset-0 opacity-[0.22]"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, rgba(0,0,0,0.10), rgba(0,0,0,0.10) 1px, transparent 1px, transparent 4px)",
                }}
              />
              {/* 顶部压边（像夹在书页里） */}
              <div className="absolute -top-[1px] left-0 right-0 h-[3px] bg-black/15" />
            </div>
          </div>
        )}

        {/* ✅ 右上角操作按钮：提到最上层 + 不跟内容同层滚动/遮挡 */}
        {showMenu && (
          <div className="absolute top-3 right-3 z-[70]">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "block-trigger h-8 w-8 grid place-items-center rounded-[12px]",
                    // 金属钮（轻拟物）
                    "bg-[linear-gradient(180deg,rgba(255,255,255,0.78),rgba(255,255,255,0.55))] dark:bg-white/6",
                    "border border-[#2b2016]/14 dark:border-white/10",
                    "shadow-[0_10px_22px_rgba(29,20,10,0.16),inset_0_1px_0_rgba(255,255,255,0.35)] dark:shadow-[0_12px_24px_rgba(0,0,0,0.45)]",
                    "opacity-0 group-hover:opacity-100 transition-opacity duration-150",
                    "hover:bg-[linear-gradient(180deg,rgba(255,255,255,0.85),rgba(255,255,255,0.62))] dark:hover:bg-white/8"
                  )}
                  title="更多操作"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                    />
                  </svg>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className={cn(
                  "w-52 rounded-[14px]",
                  "bg-[#fbf7ef] dark:bg-[#0f0f10]",
                  "border border-[#2b2016]/12 dark:border-white/10",
                  "shadow-[0_18px_40px_rgba(29,20,10,0.18)] dark:shadow-[0_22px_50px_rgba(0,0,0,0.55)]"
                )}
              >
                {onEditBlock && (
                  <DropdownMenuItem onClick={() => onEditBlock(block.id)}>
                    <Edit className="h-4 w-4 mr-2" />
                    编辑
                  </DropdownMenuItem>
                )}

                {onMoveBlockUp && (
                  <DropdownMenuItem onClick={() => onMoveBlockUp(block.id)}>
                    <ArrowUp className="h-4 w-4 mr-2" />
                    向上移动
                  </DropdownMenuItem>
                )}

                {onMoveBlockDown && (
                  <DropdownMenuItem onClick={() => onMoveBlockDown(block.id)}>
                    <ArrowDown className="h-4 w-4 mr-2" />
                    向下移动
                  </DropdownMenuItem>
                )}

                {onCopyBlock && (
                  <DropdownMenuItem onClick={() => onCopyBlock(block.id)}>
                    <Copy className="h-4 w-4 mr-2" />
                    复制
                  </DropdownMenuItem>
                )}

                {onTranslateBlock && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onTranslateBlock(block.id)}>
                      <Languages className="h-4 w-4 mr-2" />
                      快速翻译（英→中）
                    </DropdownMenuItem>
                  </>
                )}

                {onDeleteBlock && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onDeleteBlock(block.id)}>
                      <Trash2 className="h-4 w-4 mr-2 text-[#9a3b2f]" />
                      删除
                    </DropdownMenuItem>
                  </>
                )}

                {onAddBlock && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        <Plus className="h-4 w-4 mr-2" />
                        添加块
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent
                        className={cn(
                          "rounded-[14px]",
                          "bg-[#fbf7ef] dark:bg-[#0f0f10]",
                          "border border-[#2b2016]/12 dark:border-white/10",
                          "shadow-[0_18px_40px_rgba(29,20,10,0.18)] dark:shadow-[0_22px_50px_rgba(0,0,0,0.55)]"
                        )}
                      >
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "paragraph" })}>
                          段落
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "heading" })}>
                          标题
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "figure" })}>
                          图片
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "table" })}>
                          表格
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "math" })}>
                          公式
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "code" })}>
                          代码
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "quote" })}>
                          引用
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddBlock({ blockId: block.id, blockType: "divider" })}>
                          分割线
                        </DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {/* ✅ 内容区：顶部留出“按钮安全区”，避免重叠 */}
        <div className={cn("relative", topSafePadding)}>{children}</div>
      </div>
    </div>
  );
};
