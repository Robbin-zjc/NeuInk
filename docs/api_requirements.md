# 论文管理与社交阅读系统

需求与领域模型说明（v1.3）

> 作者：`【待填】`
>
> 日期：`【待填】`
>
> 版本：v1.3（需求 + 领域模型，简化解析域设计：文本解析使用 ParseBlock，PDF 解析只依赖 ParseStatus + JSON 文件）

---

## 1. 引言

### 1.1 背景

现有论文管理与阅读系统已经实现了一个版本，但存在：

* 架构混乱、服务职责不清；
* 论文模型与业务耦合度较高，后续扩展难、维护成本高。

新系统希望在保留核心功能与创新点（ **结构化论文阅读 + 个人论文库 + 笔记 + 清单 + 社交** ）的前提下，重新梳理业务需求和领域模型，以支撑更清晰的后端架构设计。

### 1.2 系统目标

* 提供一套支持以下能力的一体化系统：
  * 公共论文库管理（PublicPaper）
  * 个人论文库管理（UserPaper）
  * 结构化论文阅读（Block/Section/附录）
  * 个人笔记（BlockNote & GlobalNote）
  * 清单分类与分享（PaperList & Share）
  * 基础社交扩展能力（用户资料、勋章、关系占位）
* 使用大语言模型，将 PDF / 原始文本 / Markdown 解析为结构化 Block 内容，提升阅读和管理体验。
* 为未来扩展做好准备（评论、好友、一同阅读、带笔记分享、协同阅读、分享密码/次数限制等），通过 **模型级扩展点 + 软约束** 降低后续改动的影响范围。

### 1.3 面向读者

* 后端架构师 / 开发
* 前端开发
* 产品经理
* 测试工程师

---

## 2. 系统角色与典型业务场景

### 2.1 系统角色

1. **系统管理员（System Admin）**
   * 管理用户与角色（创建/修改/删除用户，分配角色）。
   * 查看所有公共论文与个人论文。
   * 有权删除公共论文 / 个人论文（逻辑删除或物理删除）。
   * **不进行论文内容编辑（不改 Block/内容），仅做管理操作。**
2. **论文库管理员（Library Admin）**
   * 本质上是  **普通用户 + 维护公共论文库的权限** ：
     * 拥有普通用户的全部能力（个人论文库、笔记、清单、分享等）。
     * 额外拥有：
       * 创建公共论文（表单 / 文本 / Markdown / PDF 解析）。
       * 编辑公共论文内容（元数据 / Section / Block / 附录 / 参考文献）。
       * 控制公共论文的可见性（草稿 / 发布 / 隐藏）。
       * 删除公共论文。
   * 公共库为共享维护模式：所有 Library Admin 可编辑所有 PublicPaper。
3. **普通用户（User）**
   * 浏览已发布的公共论文。
   * 将公共论文复制到个人论文库。
   * 创建自己的个人论文（表单 / 文本 / Markdown / PDF 解析）。
   * 编辑个人论文内容（完全可编辑）。
   * 管理笔记（BlockNote、GlobalNote）。
   * 管理清单（创建 / 修改 / 删除 / 分享）。
   * 修改自己的个人信息（昵称、头像、简介等）。

#### 2.1.1 可选精细权限（预留）

如果未来需要精细化控制，可通过单独的权限表实现：

```ts
type PermissionKey =
  | 'public-paper:create'
  | 'public-paper:update'
  | 'public-paper:delete'
  | 'public-paper:change-visibility'
  | 'user:manage'
  | 'quota:override'
  | 'parse:pdf'
  | 'parse:text-to-blocks'

type UserPermission = {
  userId: ID
  permission: PermissionKey
}
```

### 2.2 典型业务流程

1. **公共论文创建与发布**
   * Library Admin 通过表单 / 文本 / Markdown / PDF 解析创建 `PublicPaper`。
   * 如使用解析：
     * 文本 / Markdown 解析：直接在 Section 中插入 `ParseBlock`，解析进度和候选结果挂在该 Block 上；
     * PDF 解析：解析整体进度与 Mineru 相关信息写入论文的 `parseStatus` 中，不额外持久化解析 Job / 草稿。
   * 确认后，论文内容以结构化 `PaperContent` 持久化。
2. **从公共库复制到个人库**
   * 用户浏览公共论文详情页面，点击「添加到个人论文库」。
   * 系统创建一个 `UserPaper`：
     * `content` 深拷贝自 `PublicPaper.content`。
     * `sourcePublicPaperId` 记录来源。
     * 初始化阅读状态等字段。
   * 之后用户对 `UserPaper` 的修改与 `PublicPaper` 完全独立。
3. **个人论文创建与阅读**
   * 用户可直接创建个人论文（表单 / 文本 / Markdown / PDF 解析），生成 `UserPaper`。
   * 在阅读器中，以 Block + Section 方式呈现论文内容。
   * 用户可修改 Block 内容、重排结构、编辑附录等（只对自己的 `UserPaper` 生效）。
4. **笔记与清单**
   * 阅读过程中：
     * 用户对某个 Block 添加 `BlockNote`。
     * 用户对整篇论文添加 `GlobalNote`（摘要/评论等）。
   * 用户将 `UserPaper` 加入一个或多个清单 `PaperList`。
   * 删除 `UserPaper` 时，清单中的关联自动清理；删除清单不会删除论文。
5. **分享与带笔记分享**
   * **用户论文单独分享** ：
   * 用户可以对任意 `UserPaper` 创建单独的分享链接（`UserPaperShare`）。
   * 可以精细控制分享权限：是否分享笔记、是否允许复制、下载、打印等。
   * 单篇分享与清单分享相互独立：
     * 单篇分享链接挂在这篇 `UserPaper` 上；
     * 清单分享链接挂在对应的 `PaperList` 上。
   * 其他用户通过分享链接查看：
     * 可以以只读模式查看内容 + 分享者的笔记（如果允许）。
     * 若允许复制，可一键导入为自己的 `UserPaper` + 笔记副本。
   * **清单分享** ：
   * 用户可以在某个 `PaperList` 下  **管理多个分享链接** （多个 `Share` 记录），不同链接可以有不同策略（只读 / 可复制 / 是否带笔记等）。
   * 用户删除某个分享策略（即删除/撤销对应 `Share`）后，对应链接即失效，外部无法再访问。
   * 其他用户通过分享链接查看：
     * 可以看到清单中所有允许查看的论文。
     * 若某篇论文允许复制，可单独复制该论文到个人库。
     * 若清单全局允许复制，可以一键批量复制所有允许复制的论文。

---

## 3. 领域划分与核心概念

系统领域大致划分为：

1. **内容域** ：论文结构化内容（InlineNode / Block / Section / 附录 / PaperContent）。
2. **论文域** ：公共论文 `PublicPaper` 与个人论文 `UserPaper`。
3. **注释域** ：`BlockNote`（块级笔记）、`GlobalNote`（全局笔记）。
4. **用户域** ：用户账号、个人资料、统计、勋章、用户关系。
5. **清单与分享域** ：`PaperList` / `PaperListItem` / `Share`（含带笔记分享）。
6. **解析域** ：`ParseStatus`、`ParseBlock`、以及 PDF 解析过程中使用的 `content_list.json`（仅文件 JSON，不单独建表）。
7. **社交与协同阅读（占位）** ：用户关系、共同阅读会话、公共评论等未来扩展。
8. **额度与会员域** ：配额指标、用户每日用量统计（支持按量付费计量）。
   * 当前不实现复杂会员套餐，只保留结构支持，将来可扩展为 `Plan / UserPlan`。

---

## 4. 内容域：论文结构化内容模型

### 4.1 内联内容（InlineNode）

内联节点表示一段文本中的可选元素，如文字、链接、行内公式、引用、脚注等。

```ts
type TextStyle = {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  code?: boolean
  color?: string
  backgroundColor?: string
}

type TextNode = {
  type: 'text'
  content: string
  style?: TextStyle
}

type LinkNode = {
  type: 'link'
  url: string
  children: InlineNode[]
  title?: string
}

type InlineMathNode = {
  type: 'inline-math'
  latex: string
}

type CitationNode = {
  type: 'citation'
  referenceIds: string[]
  displayText: string
}

type FigureRefNode = {
  type: 'figure-ref'
  figureId: string
  displayText: string
}

type TableRefNode = {
  type: 'table-ref'
  tableId: string
  displayText: string
}

type SectionRefNode = {
  type: 'section-ref'
  sectionId: string
  displayText: string
}

type EquationRefNode = {
  type: 'equation-ref'
  equationId: string
  displayText: string
}

type FootnoteNode = {
  type: 'footnote'
  id: string
  content: string
  displayText: string
}

type InlineNode =
  | TextNode
  | LinkNode
  | InlineMathNode
  | CitationNode
  | FigureRefNode
  | TableRefNode
  | SectionRefNode
  | EquationRefNode
  | FootnoteNode
```

---

### 4.2 Block 内容（Block）

Block 是论文内容的块级单元：标题、段落、图、表、列表、代码、引用、分割线等。

```ts
type ID = string

type MultilingualText = {
  en?: InlineNode[]
  zh?: InlineNode[]
  // 未来可扩展更多语言：jp?, fr?, ...
}

type HeadingBlock = {
  id: ID
  type: 'heading'
  level: 1 | 2 | 3 | 4 | 5 | 6
  content: MultilingualText
  number?: string
}

type ParagraphBlock = {
  id: ID
  type: 'paragraph'
  content: MultilingualText
  align?: 'left' | 'center' | 'right' | 'justify'
}

type MathBlock = {
  id: ID
  type: 'math'
  latex: string
  label?: string
  number?: number
}

type FigureBlock = {
  id: ID
  type: 'figure'
  src: string
  alt?: string
  number?: number
  caption: MultilingualText
  description?: MultilingualText
  width?: string
  height?: string
  uploadedFilename?: string
}

type TableBlock = {
  id: ID
  type: 'table'
  number?: number
  caption: MultilingualText
  content: string      // HTML 表格
}

type CodeBlock = {
  id: ID
  type: 'code'
  language?: string
  code: string
  caption?: MultilingualText
  showLineNumbers?: boolean
}

type ListItem = {
  content: MultilingualText
}

type OrderedListBlock = {
  id: ID
  type: 'ordered-list'
  items: ListItem[]
  start?: number
}

type UnorderedListBlock = {
  id: ID
  type: 'unordered-list'
  items: ListItem[]
}

type QuoteBlock = {
  id: ID
  type: 'quote'
  content: MultilingualText
  author?: string
}

type DividerBlock = {
  id: ID
  type: 'divider'
}

/**
 * 文本 / Markdown 解析时使用的临时 Block：
 * - 前端发送 text 到后端；
 * - 后端创建 ParseBlock 并插入 Section.blocks；
 * - 异步调用大模型，将候选 Blocks 写回 ParseBlock；
 * - 用户在前端选择要保留的 Block；
 * - 后端在 ParseBlock 后追加用户选择的 Blocks；
 * - 删除 ParseBlock，流程结束。
 */
type ParseBlockStatus =
  | 'pending'          // 已创建，等待/正在调用 LLM
  | 'running'          // LLM 解析中
  | 'awaiting-choice'  // 已解析，等待用户选择
  | 'applied'          // 用户选择并应用完成
  | 'failed'           // 解析失败

type ParseBlock = {
  id: ID
  type: 'parse-block'
  sourceText: string          // 前端传入的原始文本（可为 Markdown）
  status: ParseBlockStatus
  message?: string            // 错误信息或提示文案

  /**
   * 大模型返回的候选 Blocks 列表：
   * - 仅用于前端展示和用户选择；
   * - 未被选择之前，不计入正式 Section.blocks；
   * - 一般不再嵌套 ParseBlock（实现上可做约束）。
   */
  candidateBlocks?: Block[]

  createdAt?: ISODateTime
  updatedAt?: ISODateTime

  extra?: Record<string, any> // 预留：模型版本、token 消耗等
}

type Block =
  | HeadingBlock
  | ParagraphBlock
  | MathBlock
  | FigureBlock
  | TableBlock
  | CodeBlock
  | OrderedListBlock
  | UnorderedListBlock
  | QuoteBlock
  | DividerBlock
  | ParseBlock
```

> 说明：
>
> * **ParseBlock 是唯一的“解析中间块”** ，它本身就是 Block 的一种类型，用于承载「文本 → Blocks」解析过程的信息。
> * 当用户选择并应用候选 Blocks 后，系统会在该 `ParseBlock` 后追加正式 Blocks，然后删除 `ParseBlock`，因此最终持久化的论文内容中只保留「正式内容」的 Blocks。
> * PDF 解析中间结果不通过 Block 表达，而是通过 `content_list.json` 文件 + `ParseStatus` 管理。

---

### 4.3 Section 与附录（Appendix）

Section 表示论文的逻辑章节，包含有序的 Block 列表。

```ts
type Section = {
  id: ID
  number?: string      // 如 "1", "1.1", "A.1"
  title: string
  titleZh?: string
  blocks: Block[]
}
```

* `sections: Section[]`：正文部分。
* `appendixSections: Section[]`：附录部分（模型同 Section，仅语义不同）。

---

### 4.4 参考文献与附件

参考文献结构复杂，因此简化为 **字符串数组为主** ，可选结构化字段。

```ts
type RawReferenceEntry = string

type StructuredReference = {
  id: ID
  raw: string
  authors?: string[]
  title?: string
  year?: number
  doi?: string
  url?: string
  // 其他全部可选
}

type PaperReferences = {
  raw: RawReferenceEntry[]
  structured?: StructuredReference[]
}
```

附件（只存引用，不存二进制）：

```ts
type ISODateTime = string

type AttachmentFile = {
  url: string
  key: string
  size: number
  uploadedAt: ISODateTime
}

type PaperAttachments = {
  pdf?: AttachmentFile
  markdown?: AttachmentFile
  contentList?: AttachmentFile
  model?: AttachmentFile
  layout?: AttachmentFile
  extra?: Record<string, AttachmentFile> // 预留更多附件类型
}
```

---

### 4.5 PaperMetadata 与 PaperContent

```ts
type Author = {
  name: string
  affiliation?: string
  email?: string
}

type PaperMetadata = {
  title: string
  titleZh?: string

  authors: Author[]
  publication?: string       // 期刊/会议
  year?: number
  date?: string
  doi?: string

  articleType?: 'journal' | 'conference' | 'preprint' | 'book' | 'thesis'

  sciQuartile?: '无' | 'Q1' | 'Q2' | 'Q3' | 'Q4'
  casQuartile?: '无' | '1区' | '2区' | '3区' | '4区'
  ccfRank?: '无' | 'A' | 'B' | 'C'
  impactFactor?: number

  language?: string          // 'en' / 'zh' 等
  pageCount?: number
  arxivId?: string
  issnIsbn?: string
  categories?: string[]      // 领域标签
  sourceUrl?: string

  tags?: string[]            // 用户/管理员打的标签

  extra?: Record<string, any> // 预留字段，避免未来修改结构
}
```

统一的论文内容基类：

```ts
type PaperContent = {
  metadata: PaperMetadata

  abstract?: {
    en?: string
    zh?: string
  }

  keywords?: string[]

  sections: Section[]
  appendixSections: Section[]

  references: PaperReferences
  attachments: PaperAttachments

  extra?: Record<string, any> // 预留
}
```

---

## 5. 论文域：PublicPaper 与 UserPaper

### 5.1 解析状态 ParseStatus（含 PDF / 翻译进度）

```ts
type PdfParseStage =
  | 'idle'                // 未开始解析
  | 'uploading'           // 正在上传 PDF
  | 'waiting-mineru'      // 已创建 Mineru 任务，等待开始
  | 'mineru-processing'   // Mineru 解析中
  | 'mineru-done'         // Mineru 解析完成，Zip 已下载并拆出 5 个文件
  | 'image-fixing'        // 前端基于 content_list.json 调整图片
  | 'section-editing'     // 前端划分 Section / 附录
  | 'block-selecting'     // 前端选择 Section 内要保留的 Block
  | 'content-built'       // 已生成 PaperContent.sections / appendixSections / references
  | 'translation-pending' // 用户选择是否翻译全文（尚未开始）
  | 'translation-running' // 正在逐 Section / Block 翻译
  | 'completed'           // PDF 解析 + 全文翻译（如果开启）全部完成
  | 'failed'              // 任一阶段失败

type TranslationStatus =
  | 'none'
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'

type PaperTranslationProgress = {
  enabled: boolean               // 用户是否选择翻译全文
  status: TranslationStatus
  currentSectionIndex?: number   // 当前正在翻译的 Section 下标
  currentBlockIndex?: number     // 当前正在翻译的 Block 下标
  totalSections?: number
  totalBlocks?: number
  lastErrorMessage?: string
}

type MineruState = 'pending' | 'running' | 'converting' | 'done' | 'failed'

type MineruProgress = {
  extractedPages: number
  totalPages: number
  extra?: Record<string, any>
}

/**
 * Mineru 结果文件在对象存储中的引用：
 * - 不为这些文件单独建表；
 * - 只在 ParseStatus 中记录 URL，便于前后端拉取。
 */
type PdfParseArtifacts = {
  markdownUrl?: string         // Mineru 生成的 markdown
  contentListJsonUrl?: string  // content_list.json
  rawZipUrl?: string           // full_zip_url 对应的 Zip 在对象存储中的地址
  otherFiles?: Record<string, string> // 其他结果文件 URL（如图片目录等）
}

/**
 * ParseStatus 只挂在 Paper 上（PublicPaper / UserPaper 都可以使用）：
 * - 文本 / Markdown 解析：由 ParseBlock 自己承载状态，不使用 ParseStatus；
 * - PDF → Paper：使用 ParseStatus.pdf 记录 Mineru 任务和交互式解析的整体状态；
 * - 全文翻译：使用 ParseStatus.pdf.translation 记录进度。
 */
type ParseStatus = {
  status:
    | 'none'                  // 未解析 / 非解析生成
    | 'pending'               // 已提交解析任务，等待开始
    | 'running'               // 正在解析（PDF / 元数据 / 翻译）
    | 'awaiting-user'         // 等待用户在前端交互（修图 / 划分 Section / 选 Block）
    | 'completed'             // 整个解析流程完成
    | 'failed'                // 任一阶段失败
  progress?: number           // 0-100，综合当前阶段的进度
  message?: string

  // PDF → Paper 的细节（文本 / 表单创建的论文无需此字段）
  pdf?: {
    stage: PdfParseStage

    // Mineru 调用与进度
    mineruTaskId?: string
    mineruState?: MineruState
    mineruProgress?: MineruProgress

    // Mineru 生成的文件在对象存储中的地址
    artifacts?: PdfParseArtifacts

    // 全文翻译进度
    translation?: PaperTranslationProgress
  }

  extra?: Record<string, any> // 预留：其他解析类型（如 Arxiv→Paper）的状态
}
```

### 5.2 公共论文 PublicPaper

```ts
type PublicVisibility =
  | 'draft'      // 草稿，仅 Library Admin & System Admin 可见
  | 'published'  // 已发布，普通用户可见
  | 'hidden'     // 隐藏/下架，仅管理员可见

type PublicPaper = {
  id: ID
  createdByAdminId: ID
  visibility: PublicVisibility

  content: PaperContent
  parseStatus: ParseStatus

  createdAt: ISODateTime
  updatedAt: ISODateTime
  deletedAt?: ISODateTime

  extra?: Record<string, any> // 预留
}
```

**业务规则：**

* 普通用户只能看到 `visibility = 'published'` 的 `PublicPaper`。
* Library Admin 可创建/编辑/删除/调整可见性。
* System Admin 可查看所有 `PublicPaper`，且有删除权限，但不编辑内容。

### 5.3 个人论文 UserPaper

```ts
type ReadingStatus = 'unread' | 'reading' | 'finished'
type Priority = 'high' | 'medium' | 'low'

type UserPaper = {
  id: ID
  userId: ID
  sourcePublicPaperId?: ID     // 若来自公共库，则记录其 ID

  content: PaperContent        // 独立副本，用户可自由修改

  customTags: string[]
  readingStatus: ReadingStatus
  priority: Priority

  readingPositionBlockId?: ID
  totalReadingTimeSec: number
  lastReadTime?: ISODateTime
  remarks?: string

  isFavorite?: boolean
  rating?: number

  // 若用户对自己的 PDF 论文执行解析，同样可以使用 parseStatus
  parseStatus?: ParseStatus

  createdAt: ISODateTime
  updatedAt: ISODateTime
  deletedAt?: ISODateTime

  noteCount?: number           // 派生字段：笔记数量

  extra?: Record<string, any>  // 预留：版本信息、来源等
}
```

**业务规则：**

* 用户可以创建 `UserPaper`（表单 / 文本 / Markdown / PDF 解析）。
* 用户可对自己的 `UserPaper` 做任意结构和内容修改（Block 级）。
* 删除 `UserPaper` 时：
  * 清除相关清单项；
  * 清除相关 `BlockNote` / `GlobalNote`；
  * 不影响 `PublicPaper` 和其他用户的 `UserPaper`。

---

## 6. 用户域：账号、个人信息与统计

### 6.1 用户文档 User（聚合模型）

```ts
type UserRole = 'system-admin' | 'library-admin' | 'user'
type UserStatus = 'active' | 'disabled' | 'pending' | 'deleted'

type UserProfile = {
  nickname: string
  avatarUrl?: string
  bio?: string
  organization?: string
  researchAreas?: string[]
  homepageUrl?: string
  extra?: Record<string, any>
}

type UserStats = {
  totalPapersRead: number
  totalReadingTimeSec: number
  totalNotesCount: number
  lastActiveAt?: ISODateTime
  extra?: Record<string, any>
}

type User = {
  id: ID

  // 认证信息
  username?: string
  email?: string
  phone?: string
  passwordHash?: string
  passwordSalt?: string

  // 角色与状态
  role: UserRole
  status: UserStatus

  // 个人资料（嵌入）
  profile: UserProfile

  // 统计信息（嵌入）
  stats: UserStats

  // 时间戳
  createdAt: ISODateTime
  updatedAt: ISODateTime
  lastLoginAt?: ISODateTime

  extra?: Record<string, any>  // 预留扩展
}

type Badge = {
  id: ID
  code: string        // e.g. 'READ_10_PAPERS'
  name: string
  description?: string
  iconUrl?: string
  extra?: Record<string, any>
}

type UserBadge = {
  id: ID
  userId: ID
  badgeId: ID
  grantedAt: ISODateTime
}
```

**业务需求：**

* 用户可以修改自己的：
  * 昵称
  * 头像
  * 简介（bio）
  * 组织机构
  * 研究领域
  * 个人主页

**未来支持：**

* 根据阅读数量、阅读时长、笔记数量等发放勋章；
* 用户个人信息页展示勋章列表。

### 6.4 用户关系（预留）

```ts
type UserRelation = {
  id: ID
  fromUserId: ID
  toUserId: ID
  type: string            // 未来可定义 'follow' | 'friend' 等
  createdAt: ISODateTime
  extra?: Record<string, any>
}
```

> 用户关系目前仅预留，不实现具体业务逻辑。

---

## 7. 注释域：BlockNote 与 GlobalNote

### 7.1 BlockNote（块级笔记）

```ts
type BlockNote = {
  id: ID
  userId: ID
  userPaperId: ID
  blockId: ID

  content: InlineNode[]      // 富文本内容

  createdAt: ISODateTime
  updatedAt: ISODateTime
  deletedAt?: ISODateTime

  extra?: Record<string, any>
}
```

**业务需求：**

* 仅挂在 `UserPaper` 上（不直接挂公共论文）。
* 用户在阅读某个 Block 时可以添加/编辑/删除 `BlockNote`。
* 阅读器中 Block 旁显示笔记标记，点击可展开查看。

### 7.2 GlobalNote（全局笔记）

```ts
type GlobalNote = {
  id: ID
  userId: ID
  userPaperId: ID

  title?: string             // 如 "实验总结"、"整体评价"
  content: InlineNode[]

  createdAt: ISODateTime
  updatedAt: ISODateTime
  deletedAt?: ISODateTime

  extra?: Record<string, any>
}
```

**业务需求：**

* 针对整篇 `UserPaper` 的总结类笔记（摘要、实验、优缺点、启发等）。
* 可有多条 `GlobalNote`，前端可用 Tab/折叠区展示。

---

## 8. 清单与分享域：PaperList / Share

### 8.1 清单 PaperList

```ts
type ListVisibility = 'private' | 'friends' | 'public'

type PaperList = {
  id: ID
  ownerUserId: ID

  name: string
  description?: string

  visibility: ListVisibility
  coverImageUrl?: string
  tags?: string[]

  isPinned?: boolean

  createdAt: ISODateTime
  updatedAt: ISODateTime
  deletedAt?: ISODateTime

  paperCount?: number         // 派生字段

  extra?: Record<string, any> // 预留
}
```

### 8.2 清单与 UserPaper 关系

```ts
type PaperListItemShareSettings = {
  allowView: boolean        // 是否允许查看这篇论文
  allowCopy: boolean        // 是否允许复制这篇论文到个人库
  includeNotes: boolean     // 是否分享这篇论文的笔记
  extra?: Record<string, any> // 预留：例如未来按分享策略区分
}

type PaperListItem = {
  id: ID
  listId: ID
  userPaperId: ID
  addedAt: ISODateTime
  order?: number              // 清单内部排序

  // 每篇论文的分享设置
  shareSettings: PaperListItemShareSettings
}
```

**业务需求：**

* 用户可以：
  * 创建/修改/删除自己的清单。
  * 将 `UserPaper` 加入/移出清单。
  * 为清单中的每篇论文单独设置分享权限。
* 删除清单：不删除论文，只删除清单及关联关系。
* 删除 `UserPaper`：自动移除所有相关 `PaperListItem`。

### 8.3 分享模型 Share（含带笔记分享）

#### 8.3.1 分享目标抽象

```ts
type ShareTargetType = 'user-paper' | 'paper-list'

type ShareTargetRef = {
  type: ShareTargetType
  id: ID          // userPaperId 或 listId
}
```

#### 8.3.2 分享模式

```ts
type ShareAccessMode = 'view' | 'copy'    // 只读 / 可复制到个人库
type ShareIncludeNotesMode = 'none' | 'owner-notes'
```

#### 8.3.3 Share 实体（清单等通用分享）

```ts
type Share = {
  id: ID
  ownerUserId: ID
  target: ShareTargetRef

  accessMode: ShareAccessMode
  includeNotes: ShareIncludeNotesMode

  shareToken: string          // 用于生成分享链接

  createdAt: ISODateTime
  expiredAt?: ISODateTime
  revokedAt?: ISODateTime

  // 访问统计（聚合，不暴露访问者个人信息）
  viewCount?: number
  copyCount?: number

  // 预留未来扩展：如密码、访问次数/时间窗口等
  options?: {
    // 目前全部可选且不生效，未来可以按需启用
    passwordEnabled?: boolean
    passwordHint?: string
    maxViewCount?: number
    validFrom?: ISODateTime
    validTo?: ISODateTime
    extra?: Record<string, any>
  }

  extra?: Record<string, any>
}
```

**说明：**

* 一个 `PaperList` 可以对应多个 `Share` 记录（多种分享策略，多条不同链接）。
* 删除/撤销某个分享策略时，只需设置 `revokedAt` 或删除该 `Share`，对应链接即无法访问。

#### 8.3.4 用户论文单独分享

```ts
type UserPaperShare = {
  id: ID
  ownerUserId: ID
  userPaperId: ID

  // 分享权限设置
  accessMode: ShareAccessMode
  includeNotes: ShareIncludeNotesMode

  // 细粒度控制
  allowCopy: boolean         // 是否允许复制到个人库
  allowDownload: boolean     // 是否允许下载原文
  allowPrint: boolean        // 是否允许打印

  shareToken: string          // 用于生成分享链接

  // 访问统计（仅聚合统计）
  viewCount: number
  copyCount: number

  createdAt: ISODateTime
  expiredAt?: ISODateTime
  revokedAt?: ISODateTime

  // 预留未来扩展（如密码、次数限制）
  options?: {
    passwordEnabled?: boolean
    passwordHint?: string
    maxViewCount?: number
    validFrom?: ISODateTime
    validTo?: ISODateTime
    extra?: Record<string, any>
  }

  extra?: Record<string, any>
}
```

#### 8.3.5 带笔记分享业务规则（结合当前决策）

* **用户论文单独分享** ：
* 用户可以为任意 `UserPaper` 创建单独的分享链接（一个或多个）。
* 可精细控制是否分享笔记、是否允许复制、下载、打印等。
* 访问者通过分享链接进入：
  * 看到目标 `UserPaper` 的内容（content）。
  * 若 `includeNotes = 'owner-notes'`，以「只读 overlay」方式看到分享者在该 `UserPaper` 上的 `BlockNote` / `GlobalNote`。
  * 若 `allowCopy = true` 且 `accessMode = 'copy'`，访问者可点击「导入到我的个人库」：
    * 创建新的 `UserPaper`（复制 content）。
    * 为访问者创建自己的 `BlockNote` / `GlobalNote` 副本（复制内容，但 owner 变为访问者本人）。
* **隐私：**系统仅向分享者展示聚合统计（viewCount / copyCount），不展示访问者的详细身份信息。
* **清单分享** ：
* 清单分享使用 `Share` 实体（`target.type = 'paper-list'`）。
* 一个清单可以有多条分享链接（多种分享策略并存）。
* 每篇论文的分享权限遵循 `PaperListItem.shareSettings`：
  * `allowView = false`：在清单分享中不展示该论文。
  * `allowCopy` / `includeNotes` 限制复制与笔记可见性。
* 清单的 `Share.accessMode` / `includeNotes` 作为全局默认策略， **但最终权限由 `PaperListItem.shareSettings` 决定** （后者优先级更高）。
* **单篇分享与清单分享独立** ：
* 单篇分享链接由 `UserPaperShare` 控制。
* 清单分享链接由 `Share` 控制。
* 二者互不影响（删除清单分享不会影响单篇分享，反之亦然）。
* **分享密码 / 次数 / 时间窗口** ：
* 当前不启用此类限制。
* 数据模型中通过 `options` 字段预留，未来可以在不破坏现有数据结构的前提下逐步启用。

---

## 9. 解析域（Parse Domain）

解析域用于承载：

* 文本 / Markdown → Blocks 的解析（ParseBlock 模式）；
* PDF → Paper 解析（MINERU + 元数据解析 + 基于 `content_list.json` 的交互式 Section 构建 + 全文翻译）；
* 解析进度在 `ParseStatus` 中对外暴露。

> 设计原则：
>
> * **不为解析流程单独建复杂表** （如 ParseJob / Draft / MineruResult 等）；
> * 解析过程中的持久化数据只包括：
>   * 论文上的 `parseStatus` 字段；
>   * 论文附件（PDF / content_list.json / markdown 等）；
>   * 正式生成的 `PaperContent`。

### 9.1 通用解析流程概览

1. **文本 / Markdown 解析** （局部）：

* 前端在某个 Section 中输入一段原始文本（可为 Markdown），点击「解析」；
* 后端在 Section.blocks 中插入一个 `ParseBlock`（status = `pending` / `running`），并异步调用大模型；
* 大模型解析完成后，后端将候选 `candidateBlocks` 写回同一个 `ParseBlock`，状态改为 `awaiting-choice`；
* 用户在前端选择需要保留的 Blocks，点击「应用」；
* 后端在该 `ParseBlock` 后追加这些 Blocks，然后删除该 `ParseBlock`，流程结束；
* 整个过程中不需要额外的草稿表，状态全部由 `ParseBlock` 自身承载。

1. **PDF → Paper 解析** （整体）：

* 用户上传 PDF 并点击「解析」，后端将 PDF 存入对象存储（同时可记录在 `PaperContent.attachments.pdf` 中）；
* 后端调用 Mineru 创建解析任务，`task_id` / 页数等记录在 `PublicPaper.parseStatus.pdf` 中；
* 前端点击「查看解析进度」时，后端根据 `mineruTaskId` 轮询 Mineru 状态：
  * 若仍在解析中：更新 `ParseStatus` 的进度字段（`mineruState` / `mineruProgress` / `progress` 等）并返回；
  * 若 Mineru 解析完成：下载 Zip，拆出约定的若干文件（包含 `content_list.json`），上传到对象存储，并把文件 URL 写入 `ParseStatus.pdf.artifacts` 中；
  * 同时从结果中抽取元数据写入 `PaperContent.metadata` / `abstract` / `keywords` 等。
* **图片修复 / Section 划分 / Block 选择** 过程都只基于 `content_list.json` 进行 JSON 级别的读写，不再建立单独的草稿表；
* 用户确认后生成正式的 `PaperContent.sections` / `appendixSections` / `references`；
* 用户可以选择是否翻译全文（会消耗额度），翻译进度通过 `ParseStatus.pdf.translation` 记录；
* 翻译完成后，`ParseStatus.status` 和 `ParseStatus.pdf.stage` 标记为 `completed`。

### 9.2 文本 / Markdown → Blocks：ParseBlock 模式

#### 9.2.1 ParseBlock 创建与更新流程

1. **前端触发解析** ：

* 前端在某个 Section 中输入 text（可以是普通文本或 Markdown），并指定要插入解析结果的大致位置（Index）；
* 将 `{ sectionId, position, text }` 发送到后端。

1. **后端创建 ParseBlock** ：

* 在对应 Section 的 `blocks` 数组中插入一个 `ParseBlock`：
  * `type = 'parse-block'`
  * `sourceText = text`
  * `status = 'pending'`（立即也可以切到 `'running'`）
* 将更新后的 Section 返回给前端，前端即可渲染一个「正在解析中」的特殊 Block。

1. **后端异步解析** ：

* 后端异步调用 LLM，将 `sourceText` 解析为 `Block[]`；
* 解析完成后，根据实际返回情况：
  * 成功：更新 `ParseBlock.candidateBlocks`，`status = 'awaiting-choice'`；
  * 失败：`status = 'failed'`，`message` 写入错误信息。

1. **用户选择并应用** ：

* 前端渲染 `candidateBlocks` 的预览，提供多选或全选能力；
* 用户选择需要保留的 Blocks，点击「应用」；
* 前端将 `{ parseBlockId, chosenBlockIndexes }`（或直接传 `chosenBlocks`）发送给后端；
* 后端在该 `ParseBlock` 的后面按顺序插入正式 Blocks（去掉任何 `parse-block` 类型）；
* 删除 `ParseBlock` 自身（或设为 `status = 'applied'` 后从 Section.blocks 中移除）；
* 整个解析流程结束，不产生额外实体。

#### 9.2.2 与额度统计的关系

* 每次创建 `ParseBlock` 并调用一次 LLM，即计一次 `llm_request`；
* 解析结束后，根据 LLM 返回的 token 使用情况累加：
  * `llm_input_tokens += inputTokens`
  * `llm_output_tokens += outputTokens`
* 这些用量会记录在 `UserDailyUsage` / `GlobalDailyUsage` 中（见第 10 章）。

### 9.3 PDF → Paper 解析：基于 ParseStatus + content_list.json

PDF 解析仍然依赖 Mineru，但不再为每个阶段单独建表，而是：

* **文件层面** ：只在对象存储中保存 PDF / content_list.json / markdown 等文件；
* **数据库层面** ：只在 `PublicPaper.parseStatus` 中记录 Mineru 任务 ID、进度和这些文件的 URL；
* **交互草稿** ：完全通过前后端对 `content_list.json` 的读写完成。

#### 9.3.1 MINERU 输出块类型（content_list.json 结构）

为描述 `content_list.json` 的结构，定义以下类型（ **仅作为 JSON 结构说明，并不要求单独建表** ）：

```ts
type BBox = [number, number, number, number] // [x0, y0, x1, y1] 映射到 0-1000

type PdfTextBlock = {
  type: 'text'
  bbox: BBox
  page_idx: number
  text?: string
  text_level?: number
}

type PdfImageBlock = {
  type: 'image'
  bbox: BBox
  page_idx: number
  img_path?: string
  image_caption?: string[]
  image_footnote?: string[]
}

type PdfTableBlock = {
  type: 'table'
  bbox: BBox
  page_idx: number
  table_caption?: string[]
  table_footnote?: string[]
  table_body?: string
}

type PdfEquationBlock = {
  type: 'equation'
  bbox: BBox
  page_idx: number
  text: string
  text_format: 'latex'
}

type PdfCodeBlock = {
  type: 'code'
  bbox: BBox
  page_idx: number
  sub_type: 'code' | 'algorithm'
  code_body: string
  code_caption?: string[]
}

type PdfListBlock = {
  type: 'list'
  bbox: BBox
  page_idx: number
  sub_type: 'text' | 'ref_text'
  list_items?: string[]
}

// Discarded blocks
type PdfHeaderBlock = {
  type: 'header'
  bbox: BBox
  page_idx: number
  text: string
}

type PdfFooterBlock = {
  type: 'footer'
  bbox: BBox
  page_idx: number
  text: string
}

type PdfPageNumberBlock = {
  type: 'page_number'
  bbox: BBox
  page_idx: number
  text: string
}

type PdfAsideTextBlock = {
  type: 'aside_text'
  bbox: BBox
  page_idx: number
  text: string
}

type PdfPageFootnoteBlock = {
  type: 'page_footnote'
  bbox: BBox
  page_idx: number
  text: string
}

type PdfContentBlock =
  | PdfTextBlock
  | PdfImageBlock
  | PdfTableBlock
  | PdfEquationBlock
  | PdfCodeBlock
  | PdfListBlock

type PdfDiscardedBlock =
  | PdfHeaderBlock
  | PdfFooterBlock
  | PdfPageNumberBlock
  | PdfAsideTextBlock
  | PdfPageFootnoteBlock

type PdfAllBlock = PdfContentBlock | PdfDiscardedBlock
```

`content_list.json` 的本质可以理解为：

```ts
type ContentListJson = {
  blocks: PdfAllBlock[]
  // 为修图和交互式 Section 构建预留若干字段
  // 如：为图片记录手动裁剪结果、为 Block 标记所属 Section 等
  extra?: Record<string, any>
}
```

> 实现上，前端/后端都只需要把 `content_list.json` 当作一个 JSON 对象来读写，
>
> 不需要为其建独立表或草稿实体。

#### 9.3.2 PDF 解析阶段与 ParseStatus 映射

1. **用户上传 PDF 并触发解析**
   * 后端保存 PDF 至对象存储，更新：
     * `PaperContent.attachments.pdf`
     * `parseStatus`：
       ```ts
       parseStatus.status = 'pending'
       parseStatus.pdf = {
         stage: 'uploading',
         // pageCount 等信息解析后更新
       }
       ```
   * 调用 Mineru 创建任务，记录：
     * `parseStatus.pdf.mineruTaskId`
     * `parseStatus.pdf.mineruState = 'pending'`
     * `parseStatus.pdf.stage = 'waiting-mineru'`
2. **前端点击「查看解析进度」**
   * 后端根据 `mineruTaskId` 查询 Mineru 状态：
     * 若 `pending` / `running` / `converting`：
       * 更新 `parseStatus.status = 'running'`；
       * 更新 `parseStatus.pdf.mineruState` / `mineruProgress` / `progress`；
       * 返回最新的 `ParseStatus` 给前端。
     * 若 `failed`：
       * 记录错误信息；
       * `parseStatus.status = 'failed'`；
       * `parseStatus.pdf.stage = 'failed'`；
       * 前端提示「解析失败」，若用户重试则从上传/调用 Mineru 开始重新走一次。
     * 若 `done`：
       * 后端下载 Mineru 的 Zip，并拆出 5 个约定文件；
       * 将这些文件上传到对象存储，并写入：
         ```ts
         parseStatus.pdf.artifacts = {
           markdownUrl,
           contentListJsonUrl,
           rawZipUrl,
           otherFiles: { ... }
         }
         parseStatus.pdf.stage = 'mineru-done'
         parseStatus.status = 'running'
         ```
       * 同时可从 markdown / 元数据文件中抽取论文元信息，填充 `PaperContent.metadata`、`abstract`、`keywords` 等。
3. **图片修复（image-fixing）**
   * 前端从 `parseStatus.pdf.artifacts.contentListJsonUrl` 拉取 `content_list.json`；
   * 提供 UI 让用户重新框选 / 替换图片等；
   * 前端将修改后的 JSON（或 diff）发给后端；
   * 后端根据新的裁剪信息读取 PDF 重新截图，并覆盖对应的图片文件，同时更新 `content_list.json` 并重新上传；
   * 整个过程只在文件级别更新 JSON 和图片资源，不在数据库中落任何「草稿表」；
   * `parseStatus.pdf.stage = 'image-fixing'`，当用户完成修图并点击「下一步」时切换到下一阶段。
4. **交互式 Section 构建（section-editing + block-selecting）**
   * 基于最新的 `content_list.json`：
     * 前端提供 UI 划分 Section / 附录范围；
     * 对每个 Section 内进一步选择要保留的 Blocks（摘要和关键词已在元数据阶段解析完成）。
   * 用户确认后，前端将「Section 划分 + Block 选择结果」以 JSON 形式发送给后端；
   * 后端基于此 JSON 构造：
     * `PaperContent.sections`
     * `PaperContent.appendixSections`
     * `PaperContent.references.raw`（参考文献可以额外处理）
   * 完成后：
     ```ts
     parseStatus.pdf.stage = 'content-built'
     parseStatus.status = 'awaiting-user' // 等待用户决定是否翻译全文
     ```
5. **用户选择是否翻译全文（translation-pending）**
   * 前端提示「是否翻译全文（将消耗余额）」；
   * 若用户选择「不翻译」：
     * 直接将：
       ```ts
       parseStatus.pdf.translation = {
         enabled: false,
         status: 'none'
       }
       parseStatus.pdf.stage = 'completed'
       parseStatus.status = 'completed'
       ```
   * 若用户选择「翻译全文」：
     * 初始化翻译进度：
       ```ts
       parseStatus.pdf.translation = {
         enabled: true,
         status: 'pending',
         currentSectionIndex: 0,
         currentBlockIndex: 0,
         totalSections,
         totalBlocks
       }
       parseStatus.pdf.stage = 'translation-pending'
       parseStatus.status = 'running'
       ```

#### 9.3.3 全文翻译与进度记录（translation-running）

1. **翻译执行方式**
   * 后端按 Section / Block 顺序遍历：
     * 对每个 Block 的 `MultilingualText.en` 调用 LLM 进行翻译；
     * 将翻译结果写入对应的 `MultilingualText.zh`；
     * 对 `abstract.en` / `keywords` 也可按相同方式翻译。
2. **进度更新**
   * 每翻译完一个 Block，更新：
     ```ts
     parseStatus.pdf.translation = {
       ...,
       status: 'running',
       currentSectionIndex,
       currentBlockIndex,
       // totalSections / totalBlocks 保持不变
     }
     parseStatus.pdf.stage = 'translation-running'
     parseStatus.status = 'running'
     ```
   * 若发生错误，则：
     ```ts
     parseStatus.pdf.translation.status = 'failed'
     parseStatus.pdf.translation.lastErrorMessage = '...'
     parseStatus.pdf.stage = 'failed'
     parseStatus.status = 'failed'
     ```
3. **翻译完成**
   * 所有 Section / Block 翻译完成后：
     ```ts
     parseStatus.pdf.translation.status = 'completed'
     parseStatus.pdf.stage = 'completed'
     parseStatus.status = 'completed'
     parseStatus.progress = 100
     ```
4. **与额度统计的关系**
   * 每次翻译调用 LLM：
     * `llm_request += 1`
     * `llm_input_tokens += inputTokens`
     * `llm_output_tokens += outputTokens`
   * 同样记录在 `UserDailyUsage` / `GlobalDailyUsage` 中。

---

## 10. 额度与会员域（Quota & Membership）

用于支持对普通/高级用户的 **每日额度限制与按量计费统计** ，包括：

* 大模型调用次数；
* 大模型 token 量；
* PDF 解析次数；
* PDF 解析页数；
* 全局总额度等。

当前主要目标：

* 实现  **额度控制** （避免滥用）；
* 实现  **用量统计** （支持按量付费）。

### 10.1 统计指标 UsageMetric

```ts
type UsageMetric =
  | 'llm_request'        // LLM 调用次数
  | 'llm_input_tokens'   // LLM 输入 token 数
  | 'llm_output_tokens'  // LLM 输出 token 数
  | 'pdf_parse_request'  // PDF 解析次数
  | 'pdf_pages_processed'// 解析的 PDF 页数
```

> 未来可扩展：如 `share_created`、`comment_posted` 等。

### 10.2 会员计划 Plan / 用户计划 UserPlan（结构预留）

当前阶段主要考虑按量付费和基本额度限制， **Plan / UserPlan 结构保留，但可以只使用一个默认 Plan（例如 free/pro）** 。

```ts
type PlanCode = 'free' | 'pro' | 'enterprise' | string

type PlanQuotaRule = {
  metric: UsageMetric
  period: 'daily'        // 当前主要考虑每日额度
  limit: number          // 如 1000
}

type Plan = {
  code: PlanCode
  name: string
  description?: string

  quotas: PlanQuotaRule[]

  createdAt: ISODateTime
  updatedAt: ISODateTime
}

type UserPlan = {
  userId: ID
  planCode: PlanCode
  effectiveFrom: ISODateTime
  effectiveTo?: ISODateTime
}
```

### 10.3 每日用量统计 UserDailyUsage / GlobalDailyUsage 与扣减策略

```ts
type UsageMetricsMap = {
  [metric in UsageMetric]?: number
}

type UserDailyUsage = {
  userId: ID
  date: string           // 'YYYY-MM-DD'
  metrics: UsageMetricsMap
}

type GlobalDailyUsage = {
  date: string
  metrics: UsageMetricsMap
}
```

**额度与扣减策略（结合当前简化解析设计）：**

* **LLM Token 计数** ：
* 使用 LLM 返回的  **真实 token 统计** （inputTokens / outputTokens）。
* 不采用粗略估算，方便后续精确计费。
* **PDF 解析额度扣减时机** ：
* 当前端发起「解析 PDF」请求（即上传 PDF 并创建 Mineru 任务）时，后端先根据用户的 `Plan` 和当天 `UserDailyUsage` 做额度预校验（例如：每日最多解析 X 次 / Y 页）。
* **只有当 Mineru 解析成功，且我们成功下载 Zip 并拆出结果文件时，才进行实际额度扣减** ：
  * `pdf_parse_request += 1`
  * `pdf_pages_processed += pageCount`
* 若 Mineru 失败，则不扣减额度，前端提示失败；用户可重新发起解析请求，后端再次进行额度校验。
* **LLM 调用额度扣减** ：
* 对于 ParseBlock 文本解析、PDF 元数据解析、全文翻译等调用：
  * 调用前根据 `llm_request` / `llm_input_tokens` 的额度做校验（可以先粗略估算，再在调用成功后根据真实值修正）。
  * 调用成功后，根据实际返回的 token 数更新：
    * `llm_request += 1`
    * `llm_input_tokens += inputTokens`
    * `llm_output_tokens += outputTokens`
* **按量付费** ：
* 通过 `UserDailyUsage` / `GlobalDailyUsage` 进行累计统计，为后续按量计费提供数据。
* 当前不区分翻译额度和解析额度，只按统一 token / 请求统计。

---

## 11. 权限、评论预留与可扩展性总结

### 11.1 权限原则

* **System Admin**
  * 管理用户与角色；
  * 查看所有 `PublicPaper` / `UserPaper`；
  * 有权删除论文，但不编辑论文内容。
* **Library Admin**
  * 对所有 `PublicPaper` 拥有创建 / 编辑 / 删除 / 设置可见性的权限；
  * 同时拥有普通用户对 `UserPaper` 的全部权限；
  * 不直接操作其他用户的 `UserPaper` 内容。
* **User**
  * 只操作自己的 `UserPaper` / Note / `PaperList`；
  * 仅读取已发布的 `PublicPaper`；
  * 通过 `Share` 查看他人的分享内容。

如需更细粒度控制，可结合 `UserPermission` 在实现层扩展，不影响当前领域模型。

### 11.2 评论与全文检索

* **公共评论功能** ：
* 目前仅预留位置，不开发具体功能。
* 未来可通过新增 `Comment` 实体实现，对 `publicPaperId` / `userPaperId` / `blockId` 进行关联：

  ```ts
  type CommentTargetType = 'public-paper' | 'user-paper' | 'block'

  type Comment = {
    id: ID
    authorUserId: ID
    targetType: CommentTargetType
    targetId: ID
    content: InlineNode[]
    createdAt: ISODateTime
    updatedAt: ISODateTime
    deletedAt?: ISODateTime
    extra?: Record<string, any>
  }
  ```
* 权限、举报、屏蔽等逻辑可在后续版本中增加。
* **全文检索** ：
* 当前  **不实现全文检索** ，也不强制维护额外的纯文本索引字段。
* 未来如需全文检索，可额外增加搜索索引服务，使用 `PaperContent` / `Note` 的数据构建索引，不需要改动现有核心模型。
