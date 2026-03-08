"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogPortal = DialogPrimitive.Portal
export const DialogClose = DialogPrimitive.Close

export function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn(
        "fixed inset-0 z-[9998] bg-black/50",
        className
      )}
      {...props}
    />
  )
}

/**
 * 可滚动主体区域（只让中间滚）
 */
export function DialogBody({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto px-6 py-4",
        className
      )}
      {...props}
    />
  )
}

export function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPortal>
      <DialogOverlay />

      {/* 全屏容器 + 居中 */}
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn(
            // 关键：Content 自己不滚动，而是做成三段式容器
            "relative w-full max-w-lg max-h-[90vh]",
            "rounded-lg border border-border bg-background text-foreground shadow-lg",
            "flex flex-col overflow-hidden",
            className
          )}
          {...props}
        >
          {/* 右上角关闭：固定在 Content 内，不随 body 滚 */}
          <DialogPrimitive.Close
            className={cn(
              "absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md",
              "opacity-70 hover:opacity-100",
              "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
              "ring-offset-background"
            )}
            aria-label="Close"
          >
            <XIcon className="h-4 w-4" />
          </DialogPrimitive.Close>

          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPortal>
  )
}

/**
 * Header 固定：放在顶部，不滚动
 */
export function DialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "shrink-0 px-6 pt-6 pb-4",
        "border-b border-border/60",
        "text-center sm:text-left",
        className
      )}
      {...props}
    />
  )
}

/**
 * Footer 固定：放在底部，不滚动
 */
export function DialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "shrink-0 px-6 py-4",
        "border-t border-border/60",
        "bg-background/80 backdrop-blur-[2px]",
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
        className
      )}
      {...props}
    />
  )
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("text-lg font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  )
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}
