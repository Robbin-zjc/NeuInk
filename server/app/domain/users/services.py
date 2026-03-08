"""
用户域服务层：用户业务逻辑实现

功能：
- 实现用户CRUD操作逻辑
- 实现用户角色管理逻辑
- 实现密码哈希和验证逻辑
- 提供用户认证相关服务
- 处理用户业务规则

使用规范：
- 所有方法要有适当的权限检查
- 使用仓库层进行数据操作
- 业务逻辑与数据访问分离
- 完整的错误处理和日志记录
"""

import os
import bcrypt
from typing import Optional, List, Dict, Any
import logging

from app.core.typing import ID, Actor, ISODateTime
from app.core.id import new_id
from app.core.utils import now_iso
from app.core.errors import NotFoundError, AuthenticationError, AuthorizationError, ValidationError, DatabaseError
from .models import User, UserProfile, UserStats, UserRole, UserStatus
from .repositories import UserRepository


logger = logging.getLogger(__name__)


class UserService:
    """用户服务类"""
    
    def __init__(self, user_repository: UserRepository = None):
        """
        初始化用户服务
        
        参数:
            user_repository: 用户仓库实例，如果为None则创建新实例
        """
        self.user_repo = user_repository or UserRepository()
    
    def hash_password(self, password: str) -> tuple[str, str]:
        """
        哈希密码
        
        参数:
            password: 明文密码
            
        返回:
            tuple[str, str]: (密码哈希, 密码盐)
            
        异常:
            ValidationError: 当密码无效时
        """
        if not password or len(password) < 6:
            raise ValidationError("密码长度不能少于6位")
        
        try:
            # 生成盐
            salt = bcrypt.gensalt()
            # 哈希密码
            password_hash = bcrypt.hashpw(password.encode('utf-8'), salt)
            
            return password_hash.decode('utf-8'), salt.decode('utf-8')
            
        except Exception as e:
            logger.error(f"密码哈希失败: {e}")
            raise ValidationError(f"密码处理失败: {e}")
    
    def verify_password(self, password: str, password_hash: str, password_salt: str) -> bool:
        """
        验证密码
        
        参数:
            password: 明文密码
            password_hash: 存储的密码哈希
            password_salt: 存储的密码盐
            
        返回:
            bool: 密码是否正确
        """
        try:
            # 使用存储的盐重新哈希输入的密码
            test_hash = bcrypt.hashpw(password.encode('utf-8'), password_salt.encode('utf-8'))
            # 比较哈希值
            return test_hash.decode('utf-8') == password_hash
            
        except Exception as e:
            logger.error(f"密码验证失败: {e}")
            return False
    
    def authenticate_user(self, username: str, password: str) -> User:
        """
        用户认证
        
        参数:
            username: 用户名
            password: 密码
            
        返回:
            User: 认证成功的用户对象
            
        异常:
            AuthenticationError: 当认证失败时
            NotFoundError: 当用户不存在时
        """
        # 查找用户
        user = self.user_repo.find_by_username(username)
        if not user:
            raise NotFoundError("用户名或密码错误")
        
        # 检查用户状态
        if user.status != UserStatus.ACTIVE:
            raise AuthenticationError("账号已被禁用")
        
        # 验证密码
        if not user.password_hash or not user.password_salt:
            raise AuthenticationError("用户账号配置错误")
        
        if not self.verify_password(password, user.password_hash, user.password_salt):
            raise AuthenticationError("用户名或密码错误")
        
        # 更新最后登录时间
        try:
            self.user_repo.update_last_login(user.id)
        except Exception as e:
            logger.error(f"更新用户最后登录时间失败: {e}")
        
        logger.info(f"用户认证成功: {username}")
        return user
    
    def create_user(self, actor: Actor, username: str, password: str, nickname: str, 
                  email: Optional[str] = None, phone: Optional[str] = None, 
                  organization: Optional[str] = None, role: str = UserRole.USER) -> User:
        """
        创建用户（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            username: 用户名
            password: 密码
            nickname: 昵称
            email: 邮箱
            phone: 电话
            organization: 机构
            role: 角色
            
        返回:
            User: 创建的用户对象
            
        异常:
            AuthorizationError: 当非管理员尝试创建用户时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 权限检查
        if not actor or actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("只有系统管理员可以创建用户")
        
        # 验证用户名唯一性
        existing_user = self.user_repo.find_by_username(username)
        if existing_user:
            raise ValidationError("用户名已存在")
        
        # 验证邮箱唯一性（如果提供）
        if email and email.strip():
            existing_email_user = self.user_repo.find_by_email(email)
            if existing_email_user:
                raise ValidationError("邮箱已存在")
        
        # 哈希密码
        password_hash, password_salt = self.hash_password(password)
        
        # 创建用户对象
        user = User(
            id=ID(new_id()),
            username=username,
            email=email if email and email.strip() else None,
            phone=phone if phone and phone.strip() else None,
            password_hash=password_hash,
            password_salt=password_salt,
            role=role,
            status=UserStatus.ACTIVE,
            profile=UserProfile(
                nickname=nickname,
                organization=organization
            ),
            stats=UserStats(),
            created_at=now_iso(),
            updated_at=now_iso()
        )
        
        # 保存用户
        try:
            user_id = self.user_repo.insert(user)
            logger.info(f"用户创建成功: {username} (ID: {user_id})")
            return self.user_repo.find_by_id(user_id)
            
        except Exception as e:
            logger.error(f"创建用户失败: {e}")
            raise DatabaseError(f"创建用户失败: {e}")
    
    def get_user_by_id(self, actor: Actor, user_id: ID) -> User:
        """
        根据ID获取用户详情
        
        参数:
            actor: 当前操作者
            user_id: 用户ID
            
        返回:
            User: 用户对象
            
        异常:
            NotFoundError: 当用户不存在时
            AuthorizationError: 当权限不足时
        """
        # 权限检查：用户只能查看自己的详情，管理员可以查看所有用户
        if actor and actor.id != str(user_id) and actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("权限不足")
        
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError("用户不存在")
        
        return user
    
    def get_users_list(self, actor: Actor, page: int = 1, per_page: int = 20, 
                     role: Optional[str] = None, status: Optional[str] = None,
                     sort_by: str = "createdAt", sort_order: str = "desc") -> Dict[str, Any]:
        """
        获取用户列表（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            page: 页码
            per_page: 每页数量
            role: 角色过滤
            status: 状态过滤
            sort_by: 排序字段
            sort_order: 排序方向
            
        返回:
            Dict[str, Any]: 分页用户列表
            
        异常:
            AuthorizationError: 当非管理员尝试查看用户列表时
        """
        # 权限检查
        if not actor or actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("只有系统管理员可以查看用户列表")
        
        # 构建过滤条件
        filter_dict = {}
        if role:
            filter_dict["role"] = role
        if status:
            filter_dict["status"] = status
        
        # 分页查询
        try:
            result = self.user_repo.find_with_pagination(
                filter_dict=filter_dict if filter_dict else None,
                sort_field=sort_by,
                sort_order=1 if sort_order == "asc" else -1,
                page=page,
                per_page=per_page
            )
            
            # 转换为响应格式
            return {
                "items": [self._user_to_dict(user) for user in result["items"]],
                "total": result["total"],
                "page": result["page"],
                "per_page": result["per_page"],
                "pages": result["pages"],
                "has_prev": result["has_prev"],
                "has_next": result["has_next"]
            }
            
        except Exception as e:
            logger.error(f"获取用户列表失败: {e}")
            raise DatabaseError(f"获取用户列表失败: {e}")
    
    def update_user(self, actor: Actor, user_id: ID, **kwargs) -> User:
        """
        更新用户信息
        
        参数:
            actor: 当前操作者
            user_id: 用户ID
            **kwargs: 更新字段
            
        返回:
            User: 更新后的用户对象
            
        异常:
            NotFoundError: 当用户不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
        """
        # 获取现有用户
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError("用户不存在")
        
        # 权限检查：用户只能更新自己的基本信息，管理员可以更新任何用户
        if actor and actor.id != str(user_id) and actor.role != UserRole.SYSTEM_ADMIN:
            # 普通用户不能修改其他用户的信息
            raise AuthorizationError("权限不足")
        
        # 如果是普通用户且不是管理员，检查是否尝试修改受限字段
        if actor and actor.role != UserRole.SYSTEM_ADMIN and actor.id == str(user_id):
            # 普通用户只能更新自己的基本信息，不能更新角色和状态
            restricted_fields = {"role", "status"}
            for field in restricted_fields:
                if field in kwargs:
                    raise AuthorizationError(f"普通用户不能更新{field}字段")
        
        # 验证邮箱唯一性（如果更新邮箱）
        if "email" in kwargs and kwargs["email"]:
            existing_user = self.user_repo.find_by_email(kwargs["email"])
            if existing_user and existing_user.id != user_id:
                raise ValidationError("邮箱已存在")
        
        # 构建更新数据
        update_data = {}
        
        # 更新基本信息
        if "nickname" in kwargs:
            if not user.profile:
                user.profile = UserProfile(nickname=kwargs["nickname"])
            else:
                user.profile.nickname = kwargs["nickname"]
            update_data["profile.nickname"] = kwargs["nickname"]
        
        if "organization" in kwargs:
            if not user.profile:
                user.profile = UserProfile(organization=kwargs["organization"])
            else:
                user.profile.organization = kwargs["organization"]
            update_data["profile.organization"] = kwargs["organization"]
        
        if "bio" in kwargs:
            if not user.profile:
                user.profile = UserProfile(bio=kwargs["bio"])
            else:
                user.profile.bio = kwargs["bio"]
            update_data["profile.bio"] = kwargs["bio"]
        
        if "avatar_url" in kwargs:
            if not user.profile:
                user.profile = UserProfile(avatar_url=kwargs["avatar_url"])
            else:
                user.profile.avatar_url = kwargs["avatar_url"]
            update_data["profile.avatar_url"] = kwargs["avatar_url"]
        
        if "homepage_url" in kwargs:
            if not user.profile:
                user.profile = UserProfile(homepage_url=kwargs["homepage_url"])
            else:
                user.profile.homepage_url = kwargs["homepage_url"]
            update_data["profile.homepage_url"] = kwargs["homepage_url"]
        
        if "research_areas" in kwargs:
            if not user.profile:
                user.profile = UserProfile(research_areas=kwargs["research_areas"])
            else:
                user.profile.research_areas = kwargs["research_areas"]
            update_data["profile.research_areas"] = kwargs["research_areas"]
        
        # 更新角色和状态（仅管理员）
        if actor and actor.role == UserRole.SYSTEM_ADMIN:
            if "role" in kwargs:
                user.role = kwargs["role"]
                update_data["role"] = kwargs["role"]
            
            if "status" in kwargs:
                user.status = kwargs["status"]
                update_data["status"] = kwargs["status"]
        
        # 执行更新
        try:
            self.user_repo.update(user_id, update_data)
            logger.info(f"用户更新成功: {user_id}")
            return self.user_repo.find_by_id(user_id)
            
        except Exception as e:
            logger.error(f"更新用户失败: {e}")
            raise DatabaseError(f"更新用户失败: {e}")
    
    def change_user_role(self, actor: Actor, user_id: ID, new_role: str) -> User:
        """
        修改用户角色（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            user_id: 用户ID
            new_role: 新角色
            
        返回:
            User: 更新后的用户对象
            
        异常:
            NotFoundError: 当用户不存在时
            AuthorizationError: 当非管理员尝试修改角色时
            ValidationError: 当角色无效时
        """
        # 权限检查
        if not actor or actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("只有系统管理员可以修改用户角色")
        
        # 验证角色
        valid_roles = [UserRole.SYSTEM_ADMIN, UserRole.LIBRARY_ADMIN, UserRole.USER]
        if new_role not in valid_roles:
            raise ValidationError(f"无效的角色: {new_role}")
        
        # 获取用户
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError("用户不存在")
        
        # 不能修改自己的角色
        if actor.id == str(user_id):
            raise AuthorizationError("不能修改自己的角色")
        
        # 更新角色
        try:
            self.user_repo.update_role(user_id, new_role)
            logger.info(f"用户角色修改成功: {user_id} -> {new_role}")
            return self.user_repo.find_by_id(user_id)
            
        except Exception as e:
            logger.error(f"修改用户角色失败: {e}")
            raise DatabaseError(f"修改用户角色失败: {e}")
    
    def delete_user(self, actor: Actor, user_id: ID) -> bool:
        """
        删除用户（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            user_id: 用户ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            NotFoundError: 当用户不存在时
            AuthorizationError: 当非管理员尝试删除用户时
        """
        # 权限检查
        if not actor or actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("只有系统管理员可以删除用户")
        
        # 获取用户
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError("用户不存在")
        
        # 不能删除自己
        if actor.id == str(user_id):
            raise AuthorizationError("不能删除自己的账号")
        
        # 执行软删除
        try:
            result = self.user_repo.delete(user_id)
            logger.info(f"用户删除成功: {user_id}")
            return result
            
        except Exception as e:
            logger.error(f"删除用户失败: {e}")
            raise DatabaseError(f"删除用户失败: {e}")
    
    def reset_user_password(self, actor: Actor, user_id: ID, new_password: str) -> bool:
        """
        重置用户密码（仅管理员可操作）
        
        参数:
            actor: 当前操作者
            user_id: 用户ID
            new_password: 新密码
            
        返回:
            bool: 是否重置成功
            
        异常:
            NotFoundError: 当用户不存在时
            AuthorizationError: 当非管理员尝试重置密码时
            ValidationError: 当密码无效时
        """
        # 权限检查
        if not actor or actor.role != UserRole.SYSTEM_ADMIN:
            raise AuthorizationError("只有系统管理员可以重置用户密码")
        
        # 获取用户
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError("用户不存在")
        
        # 哈希新密码
        password_hash, password_salt = self.hash_password(new_password)
        
        # 更新密码
        try:
            self.user_repo.update_password(user_id, password_hash, password_salt)
            logger.info(f"用户密码重置成功: {user_id}")
            return True
            
        except Exception as e:
            logger.error(f"重置用户密码失败: {e}")
            raise DatabaseError(f"重置用户密码失败: {e}")
    
    def initialize_system_admin(self) -> User:
        """
        初始化系统管理员账号
        
        返回:
            User: 创建或获取的系统管理员账号
            
        异常:
            DatabaseError: 当数据库操作失败时
        """
        try:
            # 检查是否已存在系统管理员
            admin_users = self.user_repo.find_by_role(UserRole.SYSTEM_ADMIN)
            if admin_users:
                logger.info("系统管理员账号已存在，跳过初始化")
                return admin_users[0]
            
            # 哈希密码
            password_hash, password_salt = self.hash_password("admin123")
            
            # 创建默认系统管理员（直接创建，不通过create_user方法避免权限检查）
            admin_user = User(
                id=ID(new_id()),
                username="admin",
                password_hash=password_hash,
                password_salt=password_salt,
                role=UserRole.SYSTEM_ADMIN,
                status=UserStatus.ACTIVE,
                profile=UserProfile(nickname="系统管理员"),
                stats=UserStats(),
                created_at=now_iso(),
                updated_at=now_iso()
            )
            
            # 保存用户
            user_id = self.user_repo.insert(admin_user)
            logger.warning("系统管理员账号已初始化，用户名: admin, 密码: admin123")
            logger.warning("请在首次登录后立即修改默认密码！")
            
            return self.user_repo.find_by_id(user_id)
            
        except Exception as e:
            logger.error(f"初始化系统管理员失败: {e}")
            raise DatabaseError(f"初始化系统管理员失败: {e}")
    
    def _user_to_dict(self, user: User) -> Dict[str, Any]:
        """
        将用户对象转换为字典（用于API响应）
        
        参数:
            user: 用户对象
            
        返回:
            Dict[str, Any]: 用户字典
        """
        return {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "phone": user.phone,
            "role": user.role,
            "status": user.status,
            "profile": {
                "nickname": user.profile.nickname,
                "avatar_url": user.profile.avatar_url,
                "bio": user.profile.bio,
                "organization": user.profile.organization,
                "research_areas": user.profile.research_areas,
                "homepage_url": user.profile.homepage_url
            },
            "stats": {
                "total_papers_read": user.stats.total_papers_read,
                "total_reading_time_sec": user.stats.total_reading_time_sec,
                "total_notes_count": user.stats.total_notes_count,
                "last_active_at": user.stats.last_active_at
            },
            "created_at": user.created_at,
            "updated_at": user.updated_at,
            "last_login_at": user.last_login_at
        }