我这次按「你打算真按这套来开发」的标准，把所有你提到/暗示的情况都考虑进去，给你一份 **修订版完整架构与规范说明** 。你可以直接拿它当项目设计文档来用。

---

# 0. 总体目标回顾

在你现有的领域设计上，我们要做到：

1. **分层清晰** ：API / Service / Repository / Domain / Infra / Tasks / Auth。
2. **ID 全部使用 UUID** ：Mongo `_id` 就是 UUID 字符串，不用 ObjectId；嵌套的 Section/Block/Note 也都用 UUID。
3. **对象存储能力** ：统一抽象存储客户端，按 `papers/{paperId}/...` 组织

* 论文 PDF
* Mineru 输出的 5 个文件
* 论文中的图片（FigureBlock）

1. **鉴权模型完整** ：考虑所有情况

* 未登录访问已发布 PublicPaper
* 登录用户访问自己的数据
* Library/System Admin 管理公共库
* 通过分享链接访问（匿名 or 已登录）
* 用户状态（active/disabled/deleted）
* 未来扩展精细权限（PermissionKey）

1. **可维护 / 易扩展** ：方便以后加评论、协同阅读、更多解析方式。

---

# 1. 分层架构 & 目录结构（最终版）

## 1.1 分层

 **从外到内** ：

* **API 层** （Flask + Blueprint + DTO Schema）
* **Auth 层** （认证 + 授权 + 当前 Actor 上下文）
* **Service 层** （应用用例，组合多个 repository / client / quota / storage）
* **Repository 层** （Mongo 数据访问）
* **Domain 模型层** （Pydantic / dataclass，描述领域）
* **Infra 层** （Mongo 连接、对象存储客户端、MineruClient、LLMClient）
* **Tasks 层** （异步任务：Mineru 轮询、翻译）
* **LLM Prompt 层** （集中管理提示词模板）

## 1.2 目录结构

```text
app/
  main.py                      # Flask 入口
  __init__.py

  config/
    __init__.py
    settings.py                # 读取环境变量、配置

  core/
    __init__.py
    id.py                      # new_id() 统一生成 UUID
    typing.py                  # ID, ISODateTime, Actor 等基础类型
    errors.py                  # 统一错误定义（业务异常）
    utils.py

  infra/
    __init__.py
    db/
      __init__.py
      mongo.py                 # MongoClient 初始化、get_db()
      base_repository.py       # 通用 Repo 抽象（基于 UUID）
    storage/
      __init__.py
      base.py                  # StorageClient 协议
      local_storage.py         # 本地文件实现（或 S3/Minio 实现）
    clients/
      __init__.py
      mineru_client.py         # 调用 Mineru
      llm_client.py            # 调用大模型

  llm/
    __init__.py
    prompts/
      __init__.py
      parse_blocks.py          # 文本/Markdown -> Blocks
      pdf_metadata_extract.py  # 从 Mineru markdown 中抽元数据
      translate_block.py       # 翻译 Block
      # ... 其他 prompt

  auth/
    __init__.py
    jwt.py                     # JWT 编解码
    context.py                 # current_actor / current_user
    decorators.py              # @login_required, @roles_required, @share_access 等

  domain/
    __init__.py

    papers/                    # 论文域：整合所有论文相关模型和服务
      __init__.py
      models.py                # 整合后的论文模型：PublicPaper, UserPaper, PaperContent, Block, Section 等
      interfaces.py            # AbstractPaperRepository, PaperScope
      repositories.py          # PublicPaperRepository, UserPaperRepository
      services/               # 细分的服务模块
        __init__.py
        base.py              # 基础论文服务类
        admin.py             # 管理员论文服务（继承base）
        user.py              # 用户论文服务（继承base）
        content.py           # 论文内容管理服务
        sections.py          # 论文章节管理服务
        blocks.py            # 论文内容块管理服务
        metadata.py          # 论文元数据管理服务
        translation.py       # 论文翻译服务

    files/                     # 文件/对象存储域：专注文件存储和获取
      __init__.py
      models.py                # AttachmentFile / PaperAttachments 等文件模型
      services.py              # FileService：专注文件获取服务
      repositories.py          # 文件存储仓库

    users/                     # 用户域
      __init__.py
      models.py                # User, Badge, UserBadge, UserRelation
      repositories.py
      services.py

    notes/                     # BlockNote / GlobalNote
      __init__.py
      models.py
      repositories.py
      services.py

    lists/                     # PaperList / PaperListItem
      __init__.py
      models.py
      repositories.py
      services.py

    share/                     # Share / UserPaperShare
      __init__.py
      models.py
      repositories.py
      services.py              # share 权限判断、访问统计

    quota/                     # 额度与用量
      __init__.py
      models.py
      repositories.py
      services.py              # QuotaService：检查/扣减额度

    tools/                     # 文件操作工具层：不对外暴露API
      __init__.py
      file_upload.py             # 文件上传工具
      file_modification.py       # 文件修改工具
      file_deletion.py          # 文件删除工具

  api/
    __init__.py
    v1/
      __init__.py
      papers_api.py              # /api/v1/public-papers/** 和 /api/v1/user-papers/**
      notes_api.py
      lists_api.py
      share_api.py                 # /api/v1/share/**
      users_api.py
      quota_api.py
      files_api.py                 # 文件获取API（只提供文件获取，不提供上传）
      schemas.py                   # 请求/响应 DTO（Pydantic）

  tasks/
    __init__.py
    parse_tasks.py                 # Mineru 轮询 / 构建 content_list.json
    translate_tasks.py             # 全文翻译任务
```

---

# 2. ID & 数据库规范

## 2.1 ID 策略

* **主键 ID 全局使用 UUID** (`uuid4().hex`)，32 位小写十六进制字符串。
* Mongo 文档 `_id` 直接用这个 UUID 字符串，不使用 ObjectId。
* 所有引用字段（userId, paperId, blockId, sectionId 等）也使用同样的 UUID 字符串。
* 内嵌结构（Section.id、Block.id、BlockNote.id 等）也都用 `new_id()` 生成。

`core/id.py`：

```python
import uuid

def new_id() -> str:
    return uuid.uuid4().hex
```

`core/typing.py`：

```python
from typing import NewType, NamedTuple, Optional
ID = NewType("ID", str)
ISODateTime = str
```

## 2.2 BaseRepository（统一 UUID 逻辑）

`infra/db/base_repository.py`：

```python
# infra/db/base_repository.py
from abc import ABC, abstractmethod
from typing import Generic, TypeVar, Optional
from app.core.typing import ID
from app.core.id import new_id
from .mongo import get_db

T = TypeVar("T")

class BaseRepository(ABC, Generic[T]):
    collection_name: str

    @property
    def collection(self):
        return get_db()[self.collection_name]

    @abstractmethod
    def _to_domain(self, doc: dict) -> T:
        ...

    @abstractmethod
    def _to_doc(self, entity: T) -> dict:
        ...

    # ✅ 1. 这里改成用 id 字段，而不是 _id
    def find_by_id(self, id: ID) -> Optional[T]:
        doc = self.collection.find_one({
            "id": str(id),
            "deletedAt": {"$exists": False}
        })
        return self._to_domain(doc) if doc else None

    # ✅ 2. 插入时只生成 entity.id，不管 _id，让 Mongo 默认生成 ObjectId
    def insert(self, entity: T) -> ID:
        if getattr(entity, "id", None) in (None, ""):
            setattr(entity, "id", ID(new_id()))
        doc = self._to_doc(entity)
        # 不设置 doc["_id"]，Mongo 会自己生成 ObjectId
        self.collection.insert_one(doc)
        return entity.id

    # ✅ 3. 更新也按业务 id 更新，不用 _id
    def update(self, id: ID, updates: dict) -> None:
        self.collection.update_one(
            {"id": str(id)},
            {"$set": updates}
        )


```

> 所有具体仓库（UserRepository, PublicPaperRepository, UserPaperRepository ...）都继承它，集合名使用  **大驼峰** （`User`, `PublicPaper`, `UserPaper` 等）。
>
> 以后你所有基于 id 的查 / 改 / 删，都统一走 `"id": str(id)` 这个条件。
>
> `_id` 只留着给 Mongo 自己用（索引、内部优化、兼容性），我们业务完全不用。
>
> 重点：
>
> * 你在模型里已经有 `id: ID` 字段，插入时 BaseRepository 会保证 doc 里有 `"id": "uuid..."`。
> * `_id` 不需要显式删掉，Pydantic 默认会忽略模型里没定义的字段；如果你想干净点，也可以 `doc.pop("_id", None)`。

---

# 3. 对象存储 & 论文文件规范

## 3.1 StorageClient 抽象

`infra/storage/base.py`：

```python
from typing import Protocol, BinaryIO, NamedTuple

class StoredObject(NamedTuple):
    key: str
    url: str
    size: int

class StorageClient(Protocol):
    def upload_file(self, file_obj: BinaryIO, key: str, content_type: str) -> StoredObject:
        ...
    def delete_file(self, key: str) -> None:
        ...
    def get_url(self, key: str) -> str:
        ...
```

可以有 `LocalStorageClient` / `S3StorageClient` / `MinioStorageClient` 实现。

## 3.2 文件领域模型（沿用你的 AttachmentFile）

`domain/files/models.py`：

```python
from pydantic import BaseModel
from typing import Optional, Dict
from app.core.typing import ISODateTime

class AttachmentFile(BaseModel):
    url: str
    key: str
    size: int
    uploadedAt: ISODateTime

class PaperAttachments(BaseModel):
    pdf: Optional[AttachmentFile] = None
    markdown: Optional[AttachmentFile] = None
    contentList: Optional[AttachmentFile] = None
    model: Optional[AttachmentFile] = None
    layout: Optional[AttachmentFile] = None
    extra: Dict[str, AttachmentFile] = {}
```

在 `PaperContent` 直接引用 `PaperAttachments`。

## 3.3 FileService：专注文件获取服务

`domain/files/services.py`：

```python
from typing import Optional, Dict, Any
from app.core.typing import ID, Actor
from app.infra.storage.base import StorageClient
from .models import AttachmentFile

class FileService:
    def __init__(self, storage: StorageClient):
        self.storage = storage

    def get_file_by_key(self, actor: Actor, file_key: str) -> Dict[str, Any]:
        """根据文件键获取文件信息"""
        # 权限检查和文件获取逻辑
        ...

    def get_file_url(self, actor: Actor, file_key: str) -> str:
        """获取文件访问URL"""
        # 权限检查和URL生成逻辑
        ...
```

## 3.4 Tools层：文件操作工具

`tools/` 目录包含文件操作工具，不对外暴露API：

* `file_upload.py`：文件上传工具
* `file_modification.py`：文件修改工具
* `file_deletion.py`：文件删除工具

这些工具被Service层调用，但不直接暴露为HTTP API。

**路径规范：**

* 论文 PDF: `papers/{paperId}/pdf/{originalFilename}`
* Mineru 输出：
  * `papers/{paperId}/mineru/markdown.md`
  * `papers/{paperId}/mineru/content_list.json`
  * `papers/{paperId}/mineru/raw.zip`
  * `papers/{paperId}/mineru/model.json`
  * `papers/{paperId}/mineru/layout.json`
* 图片：
  * `papers/{paperId}/images/{blockId}/{uuid}.png`

`FigureBlock.src` 直接存 URL。

---

# 4. Auth 统一模型：把所有情况都考虑进去

这里是你刚才提示我“没考虑到其他情况”的重点： **不仅要考虑登录用户，还得考虑匿名访问、公用分享链接、用户状态等** 。

## 4.1 Actor 模型（统一“当前身份”）

`core/typing.py` 增加：

```python
from typing import NamedTuple, Optional, Set
from app.domain.share.models import ShareTargetType  # 伪代码

class ShareContext(NamedTuple):
    shareId: str
    shareToken: str
    targetType: str   # 'user-paper' | 'paper-list'
    targetId: str

class Actor(NamedTuple):
    id: Optional[str]               # 登录用户 id，匿名/分享访客为 None
    role: str                       # 'anonymous' | 'user' | 'library-admin' | 'system-admin' | 'share-guest'
    status: Optional[str] = None    # 用户状态：active / disabled / deleted / pending
    permissions: Optional[Set[str]] = None  # 未来可拓展 PermissionKey
    share: Optional[ShareContext] = None    # 若通过分享访问，填这里
```

**几种情况：**

1. **未登录浏览已发布 PublicPaper**
   * `Actor(id=None, role='anonymous', share=None)`
   * 允许访问：`GET /api/v1/public-papers`、`GET /api/v1/public-papers/<id>`（只返回 published）。
2. **正常登录用户**
   * `Actor(id=user.id, role=user.role, status=user.status, permissions=None, share=None)`
   * role: `'user' | 'library-admin' | 'system-admin'`。
3. **禁用/删除用户**
   * `Actor(id=user.id, role=user.role, status='disabled'/'deleted')`
   * API 装饰器直接阻止访问，返回 401/403。
4. **分享访客（无登录）**
   * 访问 `/s/<shareToken>` / `GET /api/v1/share/view?token=...`
   * 校验 Share / UserPaperShare 后构造：
     * `Actor(id=None, role='share-guest', share=ShareContext(...))`
5. **登录用户访问分享链接**
   * 同时有登录信息 & shareToken：
     * `Actor(id=user.id, role=user.role, status=user.status, share=ShareContext(...))`
   * Service 可以根据 actor.id 来决定“允许复制到我的个人库”等操作。

## 4.2 JWT 登录认证（Authentication）

`auth/jwt.py`：

```python
import jwt
from datetime import datetime, timedelta

SECRET_KEY = "..."  # 从 settings 读

def encode_access_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=2),
        "iat": datetime.utcnow(),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def decode_access_token(token: str) -> dict:
    return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
```

## 4.3 当前 Actor 上下文

`auth/context.py`：

```python
from flask import g
from typing import Optional
from app.core.typing import Actor

def set_current_actor(actor: Optional[Actor]):
    g.current_actor = actor

def get_current_actor() -> Optional[Actor]:
    return getattr(g, "current_actor", None)
```

## 4.4 全局 before_request：综合处理所有情况

在 `create_app()` 中：

```python
from flask import Flask, request
from app.auth.jwt import decode_access_token
from app.auth.context import set_current_actor
from app.domain.users.repositories import UserRepository
from app.domain.share.repositories import ShareRepository, UserPaperShareRepository
from app.core.typing import Actor, ShareContext

def create_app():
    app = Flask(__name__)
    # ... init config, mongo, blueprints 等

    @app.before_request
    def load_actor():
        user_repo = UserRepository()
        share_repo = ShareRepository()
        user_paper_share_repo = UserPaperShareRepository()

        actor = Actor(id=None, role="anonymous", status=None, permissions=None, share=None)

        # 1. 尝试解析 Authorization Bearer token
        auth_header = request.headers.get("Authorization")
        user = None
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1]
            try:
                payload = decode_access_token(token)
                user_id = payload["sub"]
                user = user_repo.find_by_id(user_id)
            except Exception:
                user = None

        # 2. 尝试解析分享 token（path 或 query 或 header 中）
        share_token = request.args.get("shareToken") or request.headers.get("X-Share-Token")
        share_ctx = None
        if share_token:
            # 先查 UserPaperShare，再查 Share（paper-list）
            ups = user_paper_share_repo.find_by_token(share_token)
            if ups and ups.is_valid():
                share_ctx = ShareContext(
                    shareId=ups.id,
                    shareToken=share_token,
                    targetType="user-paper",
                    targetId=ups.userPaperId,
                )
            else:
                share = share_repo.find_by_token(share_token)
                if share and share.is_valid():
                    share_ctx = ShareContext(
                        shareId=share.id,
                        shareToken=share_token,
                        targetType=share.target.type,
                        targetId=share.target.id,
                    )

        # 3. 组合成 Actor
        if user:
            actor = Actor(
                id=user.id,
                role=user.role,             # 'user' / 'library-admin' / 'system-admin'
                status=user.status,
                permissions=None,           # 如果未来有 PermissionKey，可以在这里填
                share=share_ctx
            )
        else:
            if share_ctx:
                actor = Actor(
                    id=None,
                    role="share-guest",
                    status=None,
                    permissions=None,
                    share=share_ctx
                )
            # else: 保持匿名 anonymous

        set_current_actor(actor)

    return app
```

> 这样无论是 **普通访问 / 登录访问 / 分享访问** ，Service 层拿到的都是一个统一的 `Actor` 实例。

## 4.5 授权装饰器（Authorization）

`auth/decorators.py`：

```python
from functools import wraps
from flask import jsonify
from app.auth.context import get_current_actor

def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        actor = get_current_actor()
        if not actor or actor.id is None:
            return jsonify({"error": "unauthorized"}), 401
        if actor.status and actor.status != "active":
            return jsonify({"error": "user_disabled"}), 403
        return f(*args, **kwargs)
    return wrapper

def roles_required(*allowed_roles):
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            actor = get_current_actor()
            if not actor or actor.id is None:
                return jsonify({"error": "unauthorized"}), 401
            if actor.role not in allowed_roles:
                return jsonify({"error": "forbidden"}), 403
            if actor.status and actor.status != "active":
                return jsonify({"error": "user_disabled"}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorator

def share_access_required(target_type: str):
    """只能通过分享访问的接口使用，比如 /share/view"""
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            actor = get_current_actor()
            if not actor or not actor.share:
                return jsonify({"error": "share_token_required"}), 401
            if actor.share.targetType != target_type:
                return jsonify({"error": "share_token_target_mismatch"}), 403
            return f(*args, **kwargs)
        return wrapper
    return decorator
```

**API 层使用示例：**

* 普通用户接口：
  ```python
  @bp.route("/from-pdf", methods=["POST"])
  @login_required
  def create_user_paper_from_pdf():
      actor = get_current_actor()
      ...
  ```
* 管理员公共库接口：
  ```python
  @bp.route("/from-pdf", methods=["POST"])
  @login_required
  @roles_required("library-admin", "system-admin")
  def create_public_from_pdf():
      actor = get_current_actor()
      ...
  ```
* 分享访问接口：
  ```python
  @bp.route("/view", methods=["GET"])
  @share_access_required("user-paper")
  def view_shared_user_paper():
      actor = get_current_actor()
      ...
  ```

## 4.6 Service 层的业务级权限判断

所有 Service 方法都显式接收 `actor: Actor`，并在内部判断：

* 是否有权操作这个资源（是否 owner、是否 admin、是否 share 访客等）；
* 是否满足 share 权限（allowView / allowCopy / includeNotes 等）。

例：UserPaperService 中更新个人论文内容：

```python
from app.core.typing import Actor, ID
from app.domain.papers.interfaces import PaperScope

class PaperService:
    def __init__(..., scope: PaperScope, ...):
        self.scope = scope
        ...

    def update_user_paper_content(self, actor: Actor, paper_id: ID, payload):
        if self.scope != PaperScope.USER:
            raise PermissionError("invalid scope")

        if actor.id is None or actor.status != "active":
            raise PermissionError("login required")

        paper = self.repo.find_by_id(paper_id)
        if not paper:
            raise NotFoundError("user paper not found")

        if paper.userId != actor.id and actor.role not in ("system-admin",):
            # 一般来说 admin 不直接改用户论文，这里留扩展点
            raise PermissionError("cannot modify others' papers")

        # 通过校验 -> 更新 content
        self.repo.update(paper_id, {
            "content": payload["content"],
            "updatedAt": now(),
        })
```

例：通过分享访问某篇 UserPaper 的 Service：

```python
def view_shared_user_paper(self, actor: Actor) -> UserPaperViewDTO:
    if not actor.share or actor.share.targetType != "user-paper":
        raise PermissionError("share token invalid")

    user_paper_id = actor.share.targetId
    share = self.user_paper_share_repo.find_by_id(actor.share.shareId)
    if not share or not share.is_valid():
        raise PermissionError("share expired or revoked")

    # 校验 allowView
    if not share.allowView():
        raise PermissionError("view not allowed")

    user_paper = self.user_paper_repo.find_by_id(user_paper_id)
    # 构造只读视图 DTO，根据 includeNotes 决定是否返回笔记 overlay
    ...
```

> 这样所有情况都覆盖到了：
>
> * 匿名/登录/分享访客
> * 用户状态
> * 角色
> * share 权限细粒度。

---

# 5. PaperService 抽象：公共库 & 个人库共用逻辑

结合前面所有设计，这里给出最终形态的思路。

## 5.1 通用接口 + Scope + Repository 注入

`domain/papers/interfaces.py`：

```python
from typing import Protocol
from app.core.typing import ID
from .models import PublicPaper, UserPaper

class PaperScope:
    PUBLIC = "public"
    USER = "user"

class AbstractPaperRepository(Protocol):
    def find_by_id(self, paper_id: ID):
        ...
    def insert(self, paper) -> ID:
        ...
    def update(self, paper_id: ID, updates: dict) -> None:
        ...
```

`domain/papers/services.py`（简略）：

```python
from app.core.typing import Actor, ID
from app.domain.files.services import PaperFileService
from app.infra.clients.mineru_client import MineruClient
from app.domain.quota.services import QuotaService
from .interfaces import AbstractPaperRepository, PaperScope

class PaperService:
    def __init__(
        self,
        repo: AbstractPaperRepository,
        scope: str,
        mineru: MineruClient,
        file_service: PaperFileService,
        quota_service: QuotaService,
    ):
        self.repo = repo
        self.scope = scope
        self.mineru = mineru
        self.files = file_service
        self.quota = quota_service

    def create_from_pdf(self, actor: Actor, file_obj, filename, content_type) -> ID:
        # 1. 权限
        if self.scope == PaperScope.PUBLIC:
            if actor.role not in ("library-admin", "system-admin"):
                raise PermissionError("only admin can create public paper")
        elif self.scope == PaperScope.USER:
            if actor.id is None or actor.status != "active":
                raise PermissionError("login required")
        else:
            raise PermissionError("invalid scope")

        # 2. 额度校验（pdf_parse_request / pdf_pages_processed）
        self.quota.ensure_can_parse_pdf(actor)

        # 3. 生成 paperId
        from app.core.id import new_id
        paper_id = new_id()

        # 4. 上传 PDF
        attachment = self.files.upload_paper_pdf(paper_id, file_obj, filename, content_type)

        # 5. 构造 PaperContent + ParseStatus
        # 具体字段按你的模型来，这里略写
        paper = build_initial_paper(
            scope=self.scope,
            paper_id=paper_id,
            actor=actor,
            pdf_attachment=attachment,
        )

        self.repo.insert(paper)

        # 6. 调用 Mineru 创建任务，更新 parseStatus
        task_id = self.mineru.create_task(attachment.url)
        self.repo.update(paper_id, {
            "parseStatus.status": "running",
            "parseStatus.pdf.stage": "waiting-mineru",
            "parseStatus.pdf.mineruTaskId": task_id,
        })

        # 7. 真正 Mineru 页数出来后再扣减 pdf_pages_processed（在 tasks 中）

        return paper_id
```

Admin & User 的 API 则只是 **注入不同的 repo & scope** ：

```python
# api/v1/admin_public_papers_api.py
service = PaperService(
    repo=PublicPaperRepository(),
    scope=PaperScope.PUBLIC,
    mineru=MineruClient(...),
    file_service=PaperFileService(...),
    quota_service=QuotaService(...),
)

# api/v1/user_papers_api.py
service = PaperService(
    repo=UserPaperRepository(),
    scope=PaperScope.USER,
    mineru=MineruClient(...),
    file_service=PaperFileService(...),
    quota_service=QuotaService(...),
)
```

---

# 6. LLM & Mineru & Quota & Prompt 统一规范

## 6.1 Prompt 管理

* 所有提示词放在 `llm/prompts/*.py` 中。
* 每个 prompt 模块包含：
  * `TEMPLATE`（或多个模板）
  * `PROMPT_VERSION = "xxx-v1"`
* Service 调用 LLM 时：
  * 使用对应模板生成最终 prompt。
  * LLM 返回的 token 用量用于更新 `UserDailyUsage`。
  * 把 `PROMPT_VERSION` 写入 `ParseBlock.extra` 或 `ParseStatus.extra`。

示例：`llm/prompts/parse_blocks.py`：

```python
TEMPLATE = """
你是一个学术论文结构分析助手...
用户输入的文本：
{text}
请输出 JSON 数组，表示 Block 列表...
"""

PROMPT_VERSION = "parse-blocks-v1"
```

## 6.2 QuotaService

`domain/quota/services.py`：

```python
class QuotaService:
    def ensure_can_parse_pdf(self, actor: Actor):
        # 根据 actor.id 和 plan / UserDailyUsage 的 pdf_parse_request / pdf_pages_processed 做校验
        ...

    def record_llm_usage(self, actor: Actor, input_tokens: int, output_tokens: int):
        # 更新 UserDailyUsage & GlobalDailyUsage
        ...
```

所有 LLM / Mineru 入口都必须经由 QuotaService。

---

# 7. API 设计规范（风格 + 错误）

简要规范：

* REST 风格：
  * `/api/v1/admin/public-papers/**`
  * `/api/v1/user/papers/**`
  * `/api/v1/share/**`
  * `/api/v1/notes/**`
* 响应统一结构建议：
  * 成功：`{ "data": ..., "meta": {...} }`
  * 失败：`{ "error": "code", "message": "..." }`
* 错误处理：
  * Service 层抛出自定义异常（如 `PermissionError`, `NotFoundError`, `QuotaExceededError`），在 Flask 全局 error handler 中统一转为 JSON。
  * 鉴权不通过由装饰器直接返回 401/403。

---

# 8. 编码规范 & 约定（简版）

1. **命名**
   * 集合：大驼峰（`PublicPaper`, `UserPaper`, `PaperList`, ...）。
   * Python 类：与领域名一致，首字母大写。
   * 字段：`camelCase`，保持与原 TS 定义一致，方便前端直用。
2. **分层约束**
   * API 层不 import `pymongo` / `StorageClient`，只调用 Service。
   * Service 层不 import Flask，只接收 `actor` + 普通参数。
   * Repository 层不做业务校验，只做数据读写。
   * Domain 模型不依赖 Flask/Mongo，可以单元测试。
3. **ID & 时间**
   * ID 全用 `new_id()`。
   * 时间统一 `datetime.utcnow().isoformat() + "Z"`，类型都用 `ISODateTime`。
4. **未来扩展**
   * 精细权限：通过 `UserPermission` + `actor.permissions` 注入。
   * 多租户：可以引入 `tenantId` 并作为查询条件的一部分。
   * 评论/协同阅读：按你的领域模型新增 `domain/comments` 包即可，不需要改基础架构。
