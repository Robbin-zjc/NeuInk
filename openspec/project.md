# 论文管理与社交阅读系统

> 作者：`【待填】`
> 日期：`【待填】`
> 版本：v1.3

---

## 0. 项目概览

### 0.1 项目目标

一体化的论文管理与社交阅读系统，提供：

- 公共论文库（PublicPaper）
- 个人论文库（UserPaper）
- 结构化论文阅读（Block / Section / Appendix）
- 个人笔记（BlockNote / GlobalNote）
- 清单管理与分享（PaperList / Share / UserPaperShare）
- 基础社交能力预留（用户资料、勋章、关系）
- PDF / 文本 / Markdown → 结构化内容的解析能力（LLM + Mineru）
- 额度统计与控制（Quota / Usage）

### 0.2 主要角色

- **System Admin**
  - 管理用户与角色
  - 查看并删除 PublicPaper / UserPaper
  - 不编辑论文内容
- **Library Admin**
  - 普通用户能力 + 公共论文库维护
  - PublicPaper 的创建 / 编辑 / 删除 / 可见性控制
- **User**
  - 浏览已发布 PublicPaper
  - 构建个人论文库（创建 / 拷贝）
  - 管理笔记、清单与分享
  - 修改个人资料

> 可选精细权限预留 `PermissionKey` + `UserPermission`（不强制实现）。

---

## 1. 业务说明（Business）

### 1.1 核心业务流程

#### 1. 公共论文创建与发布（Library Admin）

1. 通过表单 / 文本 / Markdown / PDF 创建 `PublicPaper`
2. 文本 / Markdown：
   - 在 Section 中插入 `ParseBlock`，LLM 解析候选 Blocks，用户选择后写入正式 Blocks，删除 `ParseBlock`
3. PDF：
   - 调用 Mineru，生成 markdown + content_list.json 等文件
   - 基于 content_list.json 做修图 / 划分 Section / Block 选择
   - 生成 `PaperContent.sections` / `appendixSections` / `references`
4. 设置 `visibility`：`draft` → `published` / `hidden`

#### 2. 从公共库复制到个人库

- 用户在公共论文详情点击「添加到个人论文库」
- 创建 `UserPaper`：
  - `content` 深拷贝自 `PublicPaper.content`
  - `sourcePublicPaperId` 记录来源
- 后续对 UserPaper 的修改与 PublicPaper 完全独立

#### 3. 个人论文创建与阅读

- 用户创建 `UserPaper`（表单 / 文本 / Markdown / PDF）
- 阅读器以 Section + Block 展示
- 用户可自由编辑 Block、调整结构、编辑附录

#### 4. 笔记与清单

- 阅读过程中：
  - 对 Block 添加 `BlockNote`
  - 对整篇论文添加 `GlobalNote`
- UserPaper 可加入多个 `PaperList`
- 删除 `UserPaper` 时：
  - 清除相关 `PaperListItem` / `BlockNote` / `GlobalNote`
  - 不影响 PublicPaper 和他人 UserPaper

#### 5. 分享与带笔记分享

- **单篇分享（UserPaperShare）**

  - 针对单个 `UserPaper` 创建分享链接
  - 控制：
    - `accessMode`: 只读 / 可复制
    - `includeNotes`: 是否带笔记
    - `allowCopy` / `allowDownload` / `allowPrint`
  - 访问者：
    - 只读查看内容
    - 如允许，查看分享者笔记
    - 如允许复制，可导入为自己的 `UserPaper`（含笔记副本）
- **清单分享（Share + PaperList）**

  - 一个 `PaperList` 可关联多个 `Share`（多策略、多链接）
  - `PaperListItem.shareSettings` 控制每篇论文：
    - `allowView` / `allowCopy` / `includeNotes`
  - `Share.accessMode` / `includeNotes` 为清单级默认，最终由 `PaperListItem.shareSettings` 决定
  - 支持批量复制清单中允许复制的论文
- **分享约束**

  - 撤销分享：`revokedAt` 或删除 Share / UserPaperShare
  - 当前不启用密码 / 次数 / 时间窗口控制，仅在模型中预留

---

### 1.2 领域划分

1. 内容域：InlineNode / Block / Section / Appendix / PaperContent
2. 论文域：PublicPaper / UserPaper
3. 注释域：BlockNote / GlobalNote
4. 用户域：User / Badge / UserBadge / UserRelation
5. 清单与分享域：PaperList / PaperListItem / Share / UserPaperShare
6. 解析域：ParseStatus / ParseBlock / content_list.json（文件）
7. 社交与协同阅读预留：UserRelation / 后续 Comment / Session 等
8. 额度与会员域：Plan / UserPlan / UserDailyUsage / GlobalDailyUsage

---

## 2. 核心领域模型（Domain 概要）

> 以下为关键结构概要，细节字段以实现为准（保持与 TS 定义一致）。

### 2.1 内容域：Inline / Block / Section / PaperContent

#### InlineNode（段内元素）

- TextNode：文本 + 样式（bold / italic / code / color 等）
- LinkNode：链接 + children
- InlineMathNode：行内公式（latex）
- Citation / FigureRef / TableRef / SectionRef / EquationRef
- Footnote：脚注

#### Block（块级元素）

- Heading：标题（level + MultilingualText）
- Paragraph：段落（MultilingualText + 对齐方式）
- Math：块级公式
- Figure：图（src、caption、多语言）
- Table：表（caption + HTML content）
- Code：代码块
- OrderedList / UnorderedList
- Quote：引用
- Divider：分割线
- ParseBlock：解析中间块：
  - `sourceText`：原始文本/Markdown
  - `status`: pending / running / awaiting-choice / applied / failed
  - `candidateBlocks`: LLM 解析候选结果
  - `extra`: 模型版本 / token 等

#### Section / Appendix

- `Section`：
  - `id`
  - `number`（"1" / "1.1" / "A.1"...）
  - `title` / `titleZh`
  - `blocks: Block[]`
- 正文：`sections: Section[]`
- 附录：`appendixSections: Section[]`

#### 参考文献与附件

- `PaperReferences`：
  - `raw: string[]`
  - `structured?: { id, raw, authors[], title, year, doi, url, ... }[]`
- `AttachmentFile`：
  - `url` / `key` / `size` / `uploadedAt`
- `PaperAttachments`：
  - `pdf` / `markdown` / `contentList` / `model` / `layout` / `extra`

#### PaperMetadata / PaperContent

- `PaperMetadata`（核心字段）：
  - `title` / `titleZh`
  - `authors: { name, affiliation?, email? }[]`
  - `publication` / `year` / `doi` / `articleType`
  - 期刊分区 / CCF 等级
  - `language` / `pageCount` / `arxivId` / `issnIsbn`
  - `categories` / `sourceUrl` / `tags` / `extra`
- `PaperContent`：
  - `metadata`
  - `abstract: { en?, zh? }`
  - `keywords: string[]`
  - `sections` / `appendixSections`
  - `references: PaperReferences`
  - `attachments: PaperAttachments`
  - `extra`

---

### 2.2 论文域：ParseStatus / PublicPaper / UserPaper

#### ParseStatus

- 顶层状态：
  - `status`: none / pending / running / awaiting-user / completed / failed
  - `progress: 0-100`
  - `message`
- PDF 解析细节：
  - `pdf.stage`：
    - idle / uploading / waiting-mineru / mineru-processing / mineru-done
    - image-fixing / section-editing / block-selecting / content-built
    - translation-pending / translation-running / completed / failed
  - Mineru：
    - `mineruTaskId`
    - `mineruState`: pending / running / converting / done / failed
    - `mineruProgress`: extractedPages / totalPages / extra
  - Mineru 文件：
    - `artifacts: { markdownUrl, contentListJsonUrl, rawZipUrl, otherFiles }`
  - 翻译：
    - `translation.enabled`
    - `status`: none / pending / running / completed / failed
    - `currentSectionIndex` / `currentBlockIndex`
    - `totalSections` / `totalBlocks`
    - `lastErrorMessage`

#### PublicPaper

- 字段：
  - `id`
  - `createdByAdminId`
  - `visibility`: draft / published / hidden
  - `content: PaperContent`
  - `parseStatus: ParseStatus`
  - `createdAt` / `updatedAt` / `deletedAt?` / `extra`
- 规则：
  - User 仅可见 `published`
  - Library/System Admin 管理 PublicPaper
  - System Admin 不编辑内容，只做管理操作

#### UserPaper

- 字段：
  - `id` / `userId`
  - `sourcePublicPaperId?`
  - `content: PaperContent`
  - `customTags: string[]`
  - `readingStatus`: unread / reading / finished
  - `priority`: high / medium / low
  - `readingPositionBlockId?`
  - `totalReadingTimeSec` / `lastReadTime?`
  - `remarks?`
  - `isFavorite?` / `rating?`
  - `parseStatus?: ParseStatus`
  - `createdAt` / `updatedAt` / `deletedAt?`
  - `noteCount?` / `extra`
- 规则：
  - User 可自由创建、编辑、删除自己的 UserPaper
  - 删除时清理相关 Note / PaperListItem，不影响其他论文

---

### 2.3 用户域：User / Badge / Relation

#### User

- 角色：`UserRole` = system-admin / library-admin / user
- 状态：`UserStatus` = active / disabled / pending / deleted
- 认证：
  - `username?` / `email?` / `phone?`
  - `passwordHash?` / `passwordSalt?`
- Profile：
  - `nickname`
  - `avatarUrl?` / `bio?`
  - `organization?`
  - `researchAreas?: string[]`
  - `homepageUrl?`
  - `extra?`
- Stats：
  - `totalPapersRead`
  - `totalReadingTimeSec`
  - `totalNotesCount`
  - `lastActiveAt?`
  - `extra?`
- 时间：
  - `createdAt` / `updatedAt` / `lastLoginAt?` / `extra`

#### Badge / UserBadge

- `Badge`: code / name / description / iconUrl / extra
- `UserBadge`: userId / badgeId / grantedAt

#### UserRelation（预留）

- `fromUserId` / `toUserId`
- `type`（follow / friend 等）
- `createdAt` / `extra`

---

### 2.4 注释域：BlockNote / GlobalNote

#### BlockNote

- `id`
- `userId` / `userPaperId` / `blockId`
- `content: InlineNode[]`
- `createdAt` / `updatedAt` / `deletedAt?` / `extra`
- 仅挂在 `UserPaper`

#### GlobalNote

- `id`
- `userId` / `userPaperId`
- `title?`
- `content: InlineNode[]`
- `createdAt` / `updatedAt` / `deletedAt?` / `extra`

---

### 2.5 清单与分享域：PaperList / PaperListItem / Share / UserPaperShare

#### PaperList

- `id` / `ownerUserId`
- `name` / `description?`
- `visibility`: private / friends / public
- `coverImageUrl?`
- `tags?: string[]`
- `isPinned?`
- `createdAt` / `updatedAt` / `deletedAt?`
- `paperCount?` / `extra`

#### PaperListItem

- `id` / `listId` / `userPaperId`
- `addedAt` / `order?`
- `shareSettings`：
  - `allowView`
  - `allowCopy`
  - `includeNotes`
  - `extra?`

#### Share（清单等通用分享）

- `ShareTargetType`: user-paper / paper-list
- `ShareTargetRef`: { type, id }
- `ShareAccessMode`: view / copy
- `ShareIncludeNotesMode`: none / owner-notes
- `Share`：
  - `id` / `ownerUserId`
  - `target: ShareTargetRef`
  - `accessMode`
  - `includeNotes`
  - `shareToken`
  - `createdAt` / `expiredAt?` / `revokedAt?`
  - 统计：`viewCount?` / `copyCount?`
  - `options?`：password / maxViewCount / validFrom / validTo / extra
  - `extra?`

#### UserPaperShare（单篇 UserPaper 分享）

- `id` / `ownerUserId` / `userPaperId`
- `accessMode` / `includeNotes`
- `allowCopy` / `allowDownload` / `allowPrint`
- `shareToken`
- `viewCount` / `copyCount`
- `createdAt` / `expiredAt?` / `revokedAt?`
- `options?`（同上）
- `extra?`

---

### 2.6 解析域：ParseBlock / content_list.json

#### ParseBlock 模式（文本 / Markdown → Blocks）

- 流程：
  1. 前端提交 `{ sectionId, position, text }`
  2. 在 Section.blocks 插入 `ParseBlock`
  3. 后端异步调用 LLM，写回 `candidateBlocks` + `status=awaiting-choice`
  4. 用户选择 Blocks，后端在 ParseBlock 后插入正式 Blocks 并删除 ParseBlock
- 仅使用 `ParseBlock` 承载流程，不额外建表

#### PDF 解析：content_list.json（文件结构说明）

- `ContentListJson`：
  - `blocks: PdfAllBlock[]`
  - `extra?: Record<string, any>`
- PdfBlock 类型（概念层）：
  - PdfTextBlock / PdfImageBlock / PdfTableBlock / PdfEquationBlock / PdfCodeBlock / PdfListBlock
  - 丢弃类型：header / footer / page_number / aside_text / page_footnote
- 所有解析交互（修图 / 划分 Section / Block 选择）只在 content_list.json 里读写，不建额外草稿实体

---

### 2.7 额度与会员域（Quota & Membership）

#### UsageMetric

- `llm_request`
- `llm_input_tokens`
- `llm_output_tokens`
- `pdf_parse_request`
- `pdf_pages_processed`

#### Plan / UserPlan（结构预留）

- `Plan`：
  - `code: PlanCode`（free / pro / enterprise / ...）
  - `name` / `description?`
  - `quotas: PlanQuotaRule[]`
  - `createdAt` / `updatedAt`
- `PlanQuotaRule`：
  - `metric: UsageMetric`
  - `period: 'daily'`
  - `limit: number`
- `UserPlan`：
  - `userId`
  - `planCode`
  - `effectiveFrom` / `effectiveTo?`

#### UserDailyUsage / GlobalDailyUsage

- `UsageMetricsMap`: { metric → number }
- `UserDailyUsage`：
  - `userId` / `date('YYYY-MM-DD')` / `metrics`
- `GlobalDailyUsage`：
  - `date` / `metrics`

#### 扣减策略（要点）

- PDF 解析：
  - 触发前进行额度预校验（基于 Plan + UserDailyUsage）
  - Mineru 成功并拿到结果后再实际扣：
    - `pdf_parse_request += 1`
    - `pdf_pages_processed += pageCount`
- LLM：
  - 调用前做额度预估
  - 调用后根据真实 token：
    - `llm_request += 1`
    - `llm_input_tokens += inputTokens`
    - `llm_output_tokens += outputTokens`

---

## 3. 系统结构说明（Architecture）

### 3.1 分层结构

自外向内：

- **API 层**
  - Flask + Blueprint
  - DTO（请求 / 响应 Schema）
- **Auth 层**
  - JWT 认证
  - Actor（当前访问身份）
  - 装饰器：`@login_required` / `@roles_required` / `@share_access_required`
- **Service 层**
  - 应用用例
  - 组合 Repository / Storage / Mineru / LLM / Quota
- **Repository 层**
  - MongoDB 访问
  - 基于 BaseRepository + UUID id
- **Domain 层**
  - 领域模型（Pydantic / dataclass）
- **Infra 层**
  - Mongo 连接
  - StorageClient
  - MineruClient
  - LLMClient
- **Tasks 层**
  - 异步任务：Mineru 轮询、PDF 解析后处理、翻译
- **LLM Prompt 层**
  - 提示词模板管理

### 3.2 目录结构（Python）

```text
app/
  main.py

  config/
    settings.py

  core/
    id.py
    typing.py
    errors.py
    utils.py

  infra/
    db/
      mongo.py
      base_repository.py
    storage/
      base.py
      local_storage.py  # 或 S3/Minio 实现
    clients/
      mineru_client.py
      llm_client.py

  llm/
    prompts/
      parse_blocks.py
      pdf_metadata_extract.py
      translate_block.py

  auth/
    jwt.py
    context.py
    decorators.py

  domain/
    content/
      models.py
    files/
      models.py
      services.py
    papers/
      models.py
      interfaces.py
      repositories.py
      services.py
    users/
      models.py
      repositories.py
      services.py
    notes/
      models.py
      repositories.py
      services.py
    lists/
      models.py
      repositories.py
      services.py
    share/
      models.py
      repositories.py
      services.py
    quota/
      models.py
      repositories.py
      services.py

  api/
    v1/
      public_papers_api.py
      user_papers_api.py
      notes_api.py
      lists_api.py
      share_api.py
      users_api.py
      quota_api.py
      files_api.py
      schemas.py

  tasks/
    parse_tasks.py
    translate_tasks.py
```
