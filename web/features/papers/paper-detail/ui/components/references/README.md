# 参考文献组件文档

## 功能概览

参考文献组件提供完整的参考文献管理功能：
- ✅ 展示参考文献列表
- ✅ Hover 特效和复制到剪贴板
- ✅ 编辑参考文献（新增、修改、删除）
- ✅ 空状态提示
- ✅ Sonner 通知反馈

## 组件结构

### 1. ReferencesList.tsx（参考文献列表）
展示参考文献列表，支持复制和编辑功能。

**特性：**
- 条形展示序号 + 内容 `[1] content...`
- Hover 时出现复制图标和背景高亮
- 点击任意位置会复制该条参考文献到剪贴板
- 编辑按钮打开编辑对话框
- 空列表时显示"暂无参考文献"提示
- 可编辑状态下有快速添加按钮

**Props:**
```typescript
interface ReferencesListProps {
  references: StructuredReference[];
  isEditable?: boolean;
  onUpdate?: (references: StructuredReference[]) => Promise<void>;
}
```

### 2. ReferencesEditor.tsx（参考文献编辑器）
编辑参考文献的对话框组件，支持新增、编辑、删除操作。

**特性：**
- 表单化编辑界面，每条参考文献为一个卡片
- 编辑字段：
  - `content`（必填）：完整的参考文献文本
  - `title`（可选）：论文标题
  - `year`（可选）：发表年份
  - `doi`（可选）：DOI号
  - `url`（可选）：链接地址
  - `authors`（可选）：作者列表（用分号分隔）
- 删除按钮移除单条参考文献
- "添加参考文献"按钮新增空白条目
- 保存时验证必填字段
- 提交后触发 onSave 回调

**Props:**
```typescript
interface ReferencesEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  references: StructuredReference[];
  onSave: (references: StructuredReference[]) => Promise<void>;
}
```

## 使用示例

在 PaperLayout 中使用：
```typescript
<ReferencesList
  references={layoutState.references}
  isEditable={isPersonalOwner || isAdmin}
  onUpdate={handleReferenceUpdate}
/>
```

## 数据流

1. **展示流程：**
   - PaperLayout 从 usePaperState 获取 references
   - 通过 ReferencesList 展示参考文献
   - 用户可复制或编辑

2. **编辑流程：**
   - 用户点击"编辑参考文献"按钮
   - ReferencesEditor 打开，显示当前参考文献
   - 用户修改数据后点击"保存"
   - 触发 onUpdate 回调，调用 handleReferenceUpdate
   - handleReferenceUpdate 更新本地状态并调用后端 API
   - API 响应后更新全局状态

3. **API 调用：**
   - 端点：`PUT /user-papers/{paperId}/references` 或 `/public-papers/{paperId}/references`
   - 请求体：直接发送 StructuredReference[] 数组
   - 响应：返回更新后的参考文献列表

## 类型定义

**StructuredReference（参考文献结构）：**
```typescript
interface StructuredReference {
  id: string;              // 唯一标识符
  content: string;         // 完整的参考文献文本
  authors?: string[];      // 作者列表
  title?: string;          // 论文标题
  year?: number;           // 发表年份
  doi?: string;            // DOI号
  url?: string;            // 链接地址
}
```

## 交互逻辑

### 查看模式
- 显示序号 + 完整参考文献文本
- Hover 时背景色改变，显示复制图标
- 点击任意位置复制该条内容到剪贴板
- Sonner 显示"已复制到剪贴板"通知

### 编辑模式
- "编辑参考文献"按钮打开编辑对话框
- 对话框显示所有参考文献的表单
- 每条都有删除按钮
- 可点击"添加参考文献"增加新条目
- 修改后点击"保存"提交
- Sonner 显示成功或失败通知

### 空状态
- 当参考文献列表为空时，显示"暂无参考文献"
- 如果有编辑权限，显示"点击添加参考文献"链接

