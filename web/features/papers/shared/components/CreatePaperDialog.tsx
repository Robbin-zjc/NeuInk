/**
 * 统一的创建论文对话框（精致轻拟物：弱阴影、弱渐变、减少 3D；顶部/底部固定，中间滚动）
 */

"use client"

import React, { useState } from "react"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PaperVisibility } from "@/features/papers/shared/domain"
import { UploadPdfDialog } from "./UploadPdfDialog"
import { toast } from "sonner"

interface CreatePaperDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paperType: "user" | "public"
  defaultVisibility?: PaperVisibility
  onSuccess?: (paperId: string) => void
}

type CreateMethod = "manual" | "pdf"

export const CreatePaperDialog: React.FC<CreatePaperDialogProps> = ({
  open,
  onOpenChange,
  paperType,
  defaultVisibility = PaperVisibility.DRAFT,
  onSuccess,
}) => {
  const [createMethod, setCreateMethod] = useState<CreateMethod>("manual")

  const [formData, setFormData] = useState({
    title: "",
    authors: [] as Array<{ name: string; affiliation?: string; email?: string }>,
    year: undefined as number | undefined,
    publication: "",
    visibility: defaultVisibility,
    tags: [] as string[],
    abstract: { en: "", zh: "" },
    keywords: [] as string[],
  })

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      toast.error("请输入论文标题")
      return
    }

    try {
      const endpoint = paperType === "public" ? "/api/v1/public-papers" : "/api/v1/user-papers"

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        const data = await response.json()
        toast.success("论文创建成功！")
        onSuccess?.(data.data.id)
        onOpenChange(false)
        resetForm()
      } else {
        const error = await response.json()
        toast.error(error.message || "创建失败")
      }
    } catch {
      toast.error("创建失败，请稍后重试")
    }
  }

  const handlePdfUploadSuccess = (paperId: string) => {
    toast.success("PDF上传成功，论文正在后台解析中！")
    onSuccess?.(paperId)
    onOpenChange(false)
    resetForm()
  }

  const resetForm = () => {
    setFormData({
      title: "",
      authors: [],
      year: undefined,
      publication: "",
      visibility: defaultVisibility,
      tags: [],
      abstract: { en: "", zh: "" },
      keywords: [],
    })
  }

  const addAuthor = () => {
    setFormData((prev) => ({ ...prev, authors: [...prev.authors, { name: "" }] }))
  }

  const updateAuthor = (index: number, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      authors: prev.authors.map((author, i) => (i === index ? { ...author, [field]: value } : author)),
    }))
  }

  const removeAuthor = (index: number) => {
    setFormData((prev) => ({ ...prev, authors: prev.authors.filter((_, i) => i !== index) }))
  }

  const addTag = () => {
    const input = document.getElementById("tag-input") as HTMLInputElement
    const value = input?.value.trim()
    if (value && !formData.tags.includes(value)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, value] }))
      input.value = ""
    }
  }

  const removeTag = (index: number) => {
    setFormData((prev) => ({ ...prev, tags: prev.tags.filter((_, i) => i !== index) }))
  }

  /**
   * 轻拟物 Token（更“纸张+木色环境”，不蓝、不塑料）
   * 注意：DialogContent 本身已经是 flex-col overflow-hidden，因此这里不要再 max-h+overflow-y-auto
   */

  // 弹窗整体（纸板底）
  const dialogShell = [
    "p-0 rounded-[22px] relative overflow-hidden",
    "bg-[linear-gradient(180deg,rgba(251,248,241,.96),rgba(245,238,226,.96))]",
    "border border-black/10",
    "shadow-[0_18px_60px_rgba(0,0,0,.18)]",
  ].join(" ")

  // 面板（内容卡）：更柔，少层阴影
  const panel = [
    "rounded-[18px] p-5 md:p-6",
    "bg-[linear-gradient(180deg,rgba(255,255,255,.88),rgba(250,245,235,.88))]",
    "border border-black/10",
    "shadow-[0_10px_28px_rgba(0,0,0,.10)]",
  ].join(" ")

  // 输入：轻描边，弱 focus ring（木色）
  const insetInput = [
    "bg-white/85",
    "border border-black/10",
    "shadow-none",
    "focus-visible:ring-2 focus-visible:ring-[rgba(140,95,52,.18)]",
    "focus-visible:border-[rgba(140,95,52,.30)]",
    "rounded-[14px]",
  ].join(" ")

  // 次按钮：纸板按钮（克制）
  const subtleButton = [
    "rounded-[14px]",
    "bg-[linear-gradient(180deg,rgba(255,255,255,.82),rgba(244,236,218,.86))]",
    "border border-black/10",
    "text-[rgba(60,38,20,.88)]",
    "shadow-[0_8px_18px_rgba(0,0,0,.10)]",
    "hover:bg-[linear-gradient(180deg,rgba(255,255,255,.90),rgba(248,240,224,.90))]",
  ].join(" ")

  // 主按钮：木色主按钮（替代蓝）
  const primaryWood = [
    "rounded-[14px]",
    "bg-[linear-gradient(180deg,rgba(176,120,60,.96),rgba(134,86,40,.98))]",
    "text-[rgba(255,252,244,.95)]",
    "border border-black/15",
    "shadow-[0_12px_24px_rgba(0,0,0,.16),inset_0_1px_0_rgba(255,255,255,.14)]",
    "hover:shadow-[0_14px_30px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.12)]",
  ].join(" ")

  // 标签 pill：轻拟物，不要太厚
  const tagPill = [
    "flex items-center gap-1 px-2.5 py-1.5 rounded-[999px]",
    "bg-white/70 border border-black/10",
    "shadow-[0_6px_12px_rgba(0,0,0,.08)]",
  ].join(" ")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dialogShell}>
        {/* 极淡“纸面光” */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.22]"
          style={{
            background:
              "radial-gradient(900px 280px at 20% 0%, rgba(255,255,255,0.70), transparent 60%)",
          }}
        />

        {/* 顶部固定 */}
        <DialogHeader className="relative px-6 pt-6 pb-4">
          <DialogTitle className="relative text-xl font-semibold text-[rgba(35,24,14,.92)] flex items-center gap-3">
            <div
              className={[
                "h-9 w-9 rounded-[12px] grid place-items-center",
                "bg-white/75 border border-black/10",
                "shadow-[0_8px_16px_rgba(0,0,0,.10)]",
              ].join(" ")}
            >
              <span className="text-sm font-extrabold text-[rgba(60,38,20,.90)]">
                {paperType === "public" ? "公" : "个"}
              </span>
            </div>
            {paperType === "public" ? "创建公共论文" : "创建论文"}
          </DialogTitle>
        </DialogHeader>

        {/* 中间滚动区（只滚这里） */}
        <DialogBody className="px-6 py-5">
          <Tabs
            value={createMethod}
            onValueChange={(v) => setCreateMethod(v as CreateMethod)}
            className="space-y-5"
          >
            <TabsList
              className={[
                "grid w-full grid-cols-2 h-12 p-1 rounded-2xl",
                "bg-white/60 border border-black/10",
                "shadow-[0_8px_18px_rgba(0,0,0,.08)]",
              ].join(" ")}
            >
              <TabsTrigger
                value="manual"
                className={[
                  "rounded-[14px] transition-colors",
                  "data-[state=active]:bg-white/85",
                  "data-[state=active]:shadow-[0_8px_16px_rgba(0,0,0,.10)]",
                  "text-[rgba(60,38,20,.90)]",
                ].join(" ")}
              >
                手动输入
              </TabsTrigger>
              <TabsTrigger
                value="pdf"
                className={[
                  "rounded-[14px] transition-colors",
                  "data-[state=active]:bg-white/85",
                  "data-[state=active]:shadow-[0_8px_16px_rgba(0,0,0,.10)]",
                  "text-[rgba(60,38,20,.90)]",
                ].join(" ")}
              >
                上传PDF
              </TabsTrigger>
            </TabsList>

            <TabsContent value="manual">
              <div className={panel}>
                <form id="create-paper-form" onSubmit={handleManualSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="title" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                        标题 *
                      </Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                        placeholder="请输入论文标题"
                        required
                        className={`mt-1.5 ${insetInput}`}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <Label className="text-sm font-medium text-[rgba(60,38,20,.82)]">作者</Label>
                      <div className="space-y-2 mt-1.5">
                        {formData.authors.map((author, index) => (
                          <div
                            key={index}
                            className={[
                              "grid grid-cols-12 gap-2 p-2 rounded-[14px]",
                              "bg-white/70 border border-black/10",
                              "shadow-[0_8px_16px_rgba(0,0,0,.08)]",
                            ].join(" ")}
                          >
                            <Input
                              className={`col-span-4 text-sm ${insetInput}`}
                              value={author.name}
                              onChange={(e) => updateAuthor(index, "name", e.target.value)}
                              placeholder="姓名"
                            />
                            <Input
                              className={`col-span-4 text-sm ${insetInput}`}
                              value={author.affiliation || ""}
                              onChange={(e) => updateAuthor(index, "affiliation", e.target.value)}
                              placeholder="机构（可选）"
                            />
                            <Input
                              className={`col-span-3 text-sm ${insetInput}`}
                              value={author.email || ""}
                              onChange={(e) => updateAuthor(index, "email", e.target.value)}
                              placeholder="邮箱（可选）"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className={[
                                "col-span-1 h-9 rounded-[12px]",
                                "bg-white/75 border border-black/10",
                                "text-[rgba(120,40,30,.88)]",
                                "shadow-[0_6px_14px_rgba(0,0,0,.08)]",
                                "hover:bg-white/90",
                              ].join(" ")}
                              onClick={() => removeAuthor(index)}
                            >
                              ×
                            </Button>
                          </div>
                        ))}

                        <Button type="button" variant="outline" size="sm" onClick={addAuthor} className={subtleButton}>
                          + 添加作者
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="year" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                        发表年份
                      </Label>
                      <Input
                        id="year"
                        type="number"
                        value={formData.year || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            year: e.target.value ? parseInt(e.target.value) : undefined,
                          }))
                        }
                        placeholder="如：2023"
                        className={`mt-1.5 ${insetInput}`}
                      />
                    </div>

                    <div>
                      <Label htmlFor="publication" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                        发表刊物
                      </Label>
                      <Input
                        id="publication"
                        value={formData.publication}
                        onChange={(e) => setFormData((prev) => ({ ...prev, publication: e.target.value }))}
                        placeholder="期刊、会议名称"
                        className={`mt-1.5 ${insetInput}`}
                      />
                    </div>

                    {paperType === "public" && (
                      <div>
                        <Label htmlFor="visibility" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                          可见性
                        </Label>
                        <Select
                          value={formData.visibility}
                          onValueChange={(value) =>
                            setFormData((prev) => ({
                              ...prev,
                              visibility: value as PaperVisibility,
                            }))
                          }
                        >
                          <SelectTrigger className={`mt-1.5 ${insetInput}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-[14px]">
                            <SelectItem value={PaperVisibility.DRAFT}>草稿</SelectItem>
                            <SelectItem value={PaperVisibility.PUBLISHED}>已发布</SelectItem>
                            <SelectItem value={PaperVisibility.HIDDEN}>隐藏</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="abstract-en" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                      英文摘要
                    </Label>
                    <textarea
                      id="abstract-en"
                      className={`w-full min-h-24 px-3 py-2 text-sm resize-none ${insetInput}`}
                      value={formData.abstract.en}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          abstract: { ...prev.abstract, en: e.target.value },
                        }))
                      }
                      placeholder="请输入英文摘要"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="abstract-zh" className="text-sm font-medium text-[rgba(60,38,20,.82)]">
                      中文摘要
                    </Label>
                    <textarea
                      id="abstract-zh"
                      className={`w-full min-h-24 px-3 py-2 text-sm resize-none ${insetInput}`}
                      value={formData.abstract.zh}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          abstract: { ...prev.abstract, zh: e.target.value },
                        }))
                      }
                      placeholder="请输入中文摘要"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-[rgba(60,38,20,.82)]">标签</Label>
                    <div className="space-y-2 mt-1.5">
                      <div className="flex gap-2">
                        <Input
                          id="tag-input"
                          placeholder="输入标签后按回车添加"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              addTag()
                            }
                          }}
                          className={insetInput}
                        />
                        <Button type="button" variant="outline" size="sm" onClick={addTag} className={subtleButton}>
                          添加
                        </Button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag, index) => (
                          <div key={index} className={tagPill}>
                            <span className="text-sm text-[rgba(60,38,20,.88)]">{tag}</span>
                            <button
                              type="button"
                              onClick={() => removeTag(index)}
                              className={[
                                "ml-1 h-5 w-5 rounded-full grid place-items-center",
                                "bg-white/75 border border-black/10",
                                "shadow-[0_4px_10px_rgba(0,0,0,.08)]",
                                "hover:bg-white/90",
                              ].join(" ")}
                              aria-label={`移除标签 ${tag}`}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="pdf">
              <div className={panel}>
                <UploadPdfDialog paperType={paperType} onSuccess={handlePdfUploadSuccess} />
              </div>
            </TabsContent>
          </Tabs>
        </DialogBody>

        {/* 底部固定（不随内容滚动） */}
        <DialogFooter className="px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className={subtleButton}>
            取消
          </Button>

          {/* 根据 tab 切换：manual 用 submit；pdf 模式不强行提交 */}
          {createMethod === "manual" ? (
            <Button type="submit" form="create-paper-form" className={primaryWood}>
              创建论文
            </Button>
          ) : (
            <Button type="button" className={primaryWood} onClick={() => {/* 这里不做动作，UploadPdfDialog 内部自己处理 */}}>
              开始上传
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default CreatePaperDialog
