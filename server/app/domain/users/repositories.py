"""
用户域数据访问层：用户数据仓库实现

功能：
- 实现用户数据访问接口
- 提供用户CRUD操作
- 实现用户查询和过滤功能
- 处理用户认证相关数据操作

使用规范：
- 继承BaseRepository基类
- 使用业务ID而不是MongoDB的_id
- 实现软删除机制
- 所有方法要有适当的错误处理
"""

from typing import Optional, List, Dict, Any
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from app.core.typing import ID
from app.core.errors import NotFoundError, DatabaseError
from app.infra.db.base_repository import BaseRepository
from .models import User, UserProfile, UserStats, UserRole, UserStatus


class UserRepository(BaseRepository[User]):
    """用户数据仓库类"""
    
    collection_name = "User"
    
    def _to_domain(self, doc: Dict[str, Any]) -> User:
        """
        将数据库文档转换为用户领域对象
        
        参数:
            doc: 数据库文档
            
        返回:
            User: 用户领域对象
        """
        # 提取嵌套对象
        profile_data = doc.get('profile', {})
        stats_data = doc.get('stats', {})
        
        # 构建用户对象
        return User(
            id=doc.get('id'),
            username=doc.get('username'),
            email=doc.get('email'),
            phone=doc.get('phone'),
            password_hash=doc.get('passwordHash'),
            password_salt=doc.get('passwordSalt'),
            role=doc.get('role', UserRole.USER),
            status=doc.get('status', UserStatus.ACTIVE),
            profile=UserProfile(
                nickname=profile_data.get('nickname', ''),
                avatar_url=profile_data.get('avatarUrl'),
                bio=profile_data.get('bio'),
                organization=profile_data.get('organization'),
                research_areas=profile_data.get('researchAreas', []),
                homepage_url=profile_data.get('homepageUrl'),
                extra=profile_data.get('extra')
            ),
            stats=UserStats(
                total_papers_read=stats_data.get('totalPapersRead', 0),
                total_reading_time_sec=stats_data.get('totalReadingTimeSec', 0),
                total_notes_count=stats_data.get('totalNotesCount', 0),
                last_active_at=stats_data.get('lastActiveAt'),
                extra=stats_data.get('extra')
            ),
            created_at=doc.get('createdAt'),
            updated_at=doc.get('updatedAt'),
            last_login_at=doc.get('lastLoginAt'),
            extra=doc.get('extra')
        )
    
    def _to_doc(self, entity: User) -> Dict[str, Any]:
        """
        将用户领域对象转换为数据库文档
        
        参数:
            entity: 用户领域对象
            
        返回:
            Dict[str, Any]: 数据库文档
        """
        return {
            'id': entity.id,
            'username': entity.username,
            'email': entity.email,
            'phone': entity.phone,
            'passwordHash': entity.password_hash,
            'passwordSalt': entity.password_salt,
            'role': entity.role,
            'status': entity.status,
            'profile': {
                'nickname': entity.profile.nickname,
                'avatarUrl': entity.profile.avatar_url,
                'bio': entity.profile.bio,
                'organization': entity.profile.organization,
                'researchAreas': entity.profile.research_areas,
                'homepageUrl': entity.profile.homepage_url,
                'extra': entity.profile.extra
            },
            'stats': {
                'totalPapersRead': entity.stats.total_papers_read,
                'totalReadingTimeSec': entity.stats.total_reading_time_sec,
                'totalNotesCount': entity.stats.total_notes_count,
                'lastActiveAt': entity.stats.last_active_at,
                'extra': entity.stats.extra
            },
            'createdAt': entity.created_at,
            'updatedAt': entity.updated_at,
            'lastLoginAt': entity.last_login_at,
            'extra': entity.extra
        }
    
    def find_by_username(self, username: str) -> Optional[User]:
        """
        根据用户名查找用户
        
        参数:
            username: 用户名
            
        返回:
            Optional[User]: 找到的用户，如果不存在返回None
        """
        try:
            doc = self.collection.find_one({
                "username": username,
                "deletedAt": {"$exists": False}
            })
            
            return self._to_domain(doc) if doc else None
            
        except PyMongoError as e:
            raise DatabaseError(f"根据用户名查找用户失败: {e}")
    
    def find_by_email(self, email: str) -> Optional[User]:
        """
        根据邮箱查找用户
        
        参数:
            email: 邮箱地址
            
        返回:
            Optional[User]: 找到的用户，如果不存在返回None
        """
        try:
            doc = self.collection.find_one({
                "email": email,
                "deletedAt": {"$exists": False}
            })
            
            return self._to_domain(doc) if doc else None
            
        except PyMongoError as e:
            raise DatabaseError(f"根据邮箱查找用户失败: {e}")
    
    def find_by_role(self, role: str, **kwargs) -> List[User]:
        """
        根据角色查找用户
        
        参数:
            role: 用户角色
            **kwargs: 额外的查询参数
            
        返回:
            List[User]: 用户列表
        """
        try:
            filter_dict = {"role": role, "deletedAt": {"$exists": False}}
            
            # 添加额外的过滤条件
            for key, value in kwargs.items():
                if value is not None:
                    filter_dict[key] = value
            
            docs = self.collection.find(filter_dict)
            return [self._to_domain(doc) for doc in docs]
            
        except PyMongoError as e:
            raise DatabaseError(f"根据角色查找用户失败: {e}")
    
    def find_by_status(self, status: str, **kwargs) -> List[User]:
        """
        根据状态查找用户
        
        参数:
            status: 用户状态
            **kwargs: 额外的查询参数
            
        返回:
            List[User]: 用户列表
        """
        try:
            filter_dict = {"status": status, "deletedAt": {"$exists": False}}
            
            # 添加额外的过滤条件
            for key, value in kwargs.items():
                if value is not None:
                    filter_dict[key] = value
            
            docs = self.collection.find(filter_dict)
            return [self._to_domain(doc) for doc in docs]
            
        except PyMongoError as e:
            raise DatabaseError(f"根据状态查找用户失败: {e}")
    
    def count_by_role(self, role: str) -> int:
        """
        统计指定角色的用户数量
        
        参数:
            role: 用户角色
            
        返回:
            int: 用户数量
        """
        try:
            return self.collection.count_documents({
                "role": role,
                "deletedAt": {"$exists": False}
            })
            
        except PyMongoError as e:
            raise DatabaseError(f"统计角色用户数量失败: {e}")
    
    def count_by_status(self, status: str) -> int:
        """
        统计指定状态的用户数量
        
        参数:
            status: 用户状态
            
        返回:
            int: 用户数量
        """
        try:
            return self.collection.count_documents({
                "status": status,
                "deletedAt": {"$exists": False}
            })
            
        except PyMongoError as e:
            raise DatabaseError(f"统计状态用户数量失败: {e}")
    
    def update_last_login(self, user_id: ID) -> bool:
        """
        更新用户最后登录时间
        
        参数:
            user_id: 用户ID
            
        返回:
            bool: 是否更新成功
        """
        try:
            from app.core.utils import now_iso
            
            result = self.collection.update_one(
                {"id": str(user_id), "deletedAt": {"$exists": False}},
                {"$set": {"lastLoginAt": now_iso()}}
            )
            
            return result.modified_count > 0
            
        except PyMongoError as e:
            raise DatabaseError(f"更新用户最后登录时间失败: {e}")
    
    def update_password(self, user_id: ID, password_hash: str, password_salt: str) -> bool:
        """
        更新用户密码
        
        参数:
            user_id: 用户ID
            password_hash: 密码哈希
            password_salt: 密码盐
            
        返回:
            bool: 是否更新成功
        """
        try:
            from app.core.utils import now_iso
            
            result = self.collection.update_one(
                {"id": str(user_id), "deletedAt": {"$exists": False}},
                {"$set": {
                    "passwordHash": password_hash,
                    "passwordSalt": password_salt,
                    "updatedAt": now_iso()
                }}
            )
            
            return result.modified_count > 0
            
        except PyMongoError as e:
            raise DatabaseError(f"更新用户密码失败: {e}")
    
    def update_role(self, user_id: ID, role: str) -> bool:
        """
        更新用户角色
        
        参数:
            user_id: 用户ID
            role: 新角色
            
        返回:
            bool: 是否更新成功
        """
        try:
            from app.core.utils import now_iso
            
            result = self.collection.update_one(
                {"id": str(user_id), "deletedAt": {"$exists": False}},
                {"$set": {
                    "role": role,
                    "updatedAt": now_iso()
                }}
            )
            
            return result.modified_count > 0
            
        except PyMongoError as e:
            raise DatabaseError(f"更新用户角色失败: {e}")
    
    def update_status(self, user_id: ID, status: str) -> bool:
        """
        更新用户状态
        
        参数:
            user_id: 用户ID
            status: 新状态
            
        返回:
            bool: 是否更新成功
        """
        try:
            from app.core.utils import now_iso
            
            result = self.collection.update_one(
                {"id": str(user_id), "deletedAt": {"$exists": False}},
                {"$set": {
                    "status": status,
                    "updatedAt": now_iso()
                }}
            )
            
            return result.modified_count > 0
            
        except PyMongoError as e:
            raise DatabaseError(f"更新用户状态失败: {e}")