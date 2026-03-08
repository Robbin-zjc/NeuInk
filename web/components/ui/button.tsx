import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  [
    // base
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "rounded-md text-sm font-medium transition-all",
    "disabled:pointer-events-none disabled:opacity-50",
    "outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
    // IMPORTANT: for pseudo elements safety in skeuo variants
    "relative isolate",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",

        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/25",

        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",

        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",

        ghost: "hover:bg-accent hover:text-accent-foreground",

        link: "text-primary underline-offset-4 hover:underline",

        /**
         * 精致拟物：纸质/中性按钮
         * - 阴影更软
         * - active 有轻微“压下”感，但不过度
         */
        skeuomorphic:
          [
            "bg-[linear-gradient(180deg,rgba(255,255,255,.92),rgba(242,242,242,.92))]",
            "text-[rgba(60,38,20,.90)]",
            "border border-black/10",
            "shadow-[0_10px_22px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.70)]",
            "hover:shadow-[0_12px_26px_rgba(0,0,0,.12),inset_0_1px_0_rgba(255,255,255,.65)]",
            "active:translate-y-[1px]",
            "active:shadow-[0_6px_14px_rgba(0,0,0,.10),inset_0_2px_6px_rgba(0,0,0,.14)]",
          ].join(" "),

        /**
         * 你如果还会用到“主色拟物”（不想要蓝可以后续删）
         */
        skeuomorphicPrimary:
          [
            "bg-[linear-gradient(180deg,rgba(190,140,85,.95),rgba(150,105,60,.98))]",
            "text-white",
            "border border-black/15",
            "shadow-[0_10px_22px_rgba(0,0,0,.14),inset_0_1px_0_rgba(255,255,255,.22)]",
            "hover:shadow-[0_12px_26px_rgba(0,0,0,.16),inset_0_1px_0_rgba(255,255,255,.18)]",
            "active:translate-y-[1px]",
            "active:shadow-[0_6px_14px_rgba(0,0,0,.14),inset_0_2px_8px_rgba(0,0,0,.26)]",
          ].join(" "),

        /**
         * 木质拟物（修复“点哪都触发”）
         * 关键点：
         * - relative isolate overflow-hidden（限制伪元素绘制范围）
         * - before/after:pointer-events-none（伪元素不吃点击）
         * - before/after:content-['']（确保伪元素存在且可控）
         * - 纹理 opacity 很低，避免“用力过猛”
         */
        skeuomorphicWood:
          [
            "overflow-hidden", // contain pseudo layers
            "bg-[linear-gradient(180deg,rgba(176,120,60,.95),rgba(134,86,40,.98))]",
            "text-[rgba(255,251,242,.95)]",
            "border border-black/20",
            "shadow-[0_12px_26px_rgba(0,0,0,.16),inset_0_1px_0_rgba(255,255,255,.12)]",
            "hover:shadow-[0_14px_30px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.10)]",
            "active:translate-y-[1px]",
            "active:shadow-[0_7px_16px_rgba(0,0,0,.16),inset_0_2px_10px_rgba(0,0,0,.28)]",
            // subtle wood texture layers (safe)
            "before:content-[''] before:absolute before:inset-0 before:pointer-events-none before:opacity-[0.10]",
            "before:bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.35)_0_1px,transparent_1px_12px)]",
            "after:content-[''] after:absolute after:inset-0 after:pointer-events-none after:opacity-[0.06]",
            "after:bg-[repeating-linear-gradient(0deg,rgba(0,0,0,.30)_0_1px,transparent_1px_16px)]",
          ].join(" "),
      },

      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },

    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
