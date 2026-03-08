"""
论文元数据管理服务：专门处理论文元数据的增删改查

功能：
- 论文元数据的创建、更新、删除
- 元数据验证和完整性检查
- 作者信息管理
- 分类和标签管理
- 期刊和会议信息管理

使用规范：
- 继承BasePaperService类
- 专注于元数据操作，不涉及内容管理
- 所有方法要有适当的权限检查
- 完整的错误处理和日志记录
"""

from typing import Optional, List, Dict, Any, Union
import logging

from app.core.typing import ID, Actor
from app.domain.papers.services.base import BasePaperService
from app.domain.papers.models import (
    PaperContent, PaperMetadata, Author, Reference, PaperReferences
)
from app.domain.papers.repositories import BasePaperRepository
from app.core.errors import (
    AuthenticationError, AuthorizationError, NotFoundError, 
    ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)


class PaperMetadataService(BasePaperService):
    """论文元数据管理服务类"""
    
    def __init__(self, repository: BasePaperRepository = None):
        """
        初始化论文元数据服务
        
        参数:
            repository: 论文仓库实例，如果为None则创建新实例
        """
        super().__init__(repository)
    
    def get_paper_metadata(self, actor: Actor, paper_id: ID) -> PaperMetadata:
        """
        获取论文元数据
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            
        返回:
            PaperMetadata: 论文元数据对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文并进行权限检查
        paper = self._get_paper_with_permission_check(actor, paper_id)
        return paper.content.metadata
    
    def update_paper_metadata(self, actor: Actor, paper_id: ID, 
                              metadata_updates: Dict[str, Any]) -> PaperMetadata:
        """
        更新论文元数据
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            metadata_updates: 元数据更新数据
            
        返回:
            PaperMetadata: 更新后的元数据对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 更新元数据
            metadata = paper.content.metadata
            updated_metadata = metadata.copy()
            
            # 应用更新
            for key, value in metadata_updates.items():
                if hasattr(updated_metadata, key):
                    if key == "authors" and isinstance(value, list):
                        # 处理作者列表
                        authors = []
                        for author_data in value:
                            if isinstance(author_data, dict):
                                authors.append(Author(
                                    name=author_data.get("name", ""),
                                    affiliation=author_data.get("affiliation"),
                                    email=author_data.get("email")
                                ))
                            else:
                                authors.append(author_data)
                        setattr(updated_metadata, key, authors)
                    else:
                        setattr(updated_metadata, key, value)
                else:
                    logger.warning(f"未知的元数据字段: {key}")
            
            # 验证元数据
            self._validate_metadata(updated_metadata)
            
            # 使用仓库的元数据更新方法
            metadata_dict = updated_metadata.model_dump()
            self.repository.update_metadata(paper_id, metadata_dict)
            
            logger.info(f"更新论文元数据成功: {paper_id}")
            return updated_metadata
            
        except Exception as e:
            logger.error(f"更新论文元数据失败: {e}")
            raise DatabaseError(f"更新论文元数据失败: {e}")
    
    def add_author(self, actor: Actor, paper_id: ID, 
                   author_data: Dict[str, Any],
                   position: Optional[int] = None) -> Author:
        """
        添加作者
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            author_data: 作者数据
            position: 插入位置（None表示末尾）
            
        返回:
            Author: 新添加的作者对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 创建新作者
            author = Author(
                name=author_data["name"],
                affiliation=author_data.get("affiliation"),
                email=author_data.get("email")
            )
            
            # 验证作者
            self._validate_author(author)
            
            # 插入作者
            metadata = paper.content.metadata
            if position is None or position >= len(metadata.authors):
                metadata.authors.append(author)
            else:
                metadata.authors.insert(position, author)
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"添加作者成功: {author.name} 到论文 {paper_id}")
            return author
            
        except Exception as e:
            logger.error(f"添加作者失败: {e}")
            raise DatabaseError(f"添加作者失败: {e}")
    
    def update_author(self, actor: Actor, paper_id: ID, 
                      author_index: int, 
                      author_updates: Dict[str, Any]) -> Author:
        """
        更新作者信息
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            author_index: 作者索引
            author_updates: 作者更新数据
            
        返回:
            Author: 更新后的作者对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当作者不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找作者
            metadata = paper.content.metadata
            if author_index < 0 or author_index >= len(metadata.authors):
                raise NotFoundError(f"作者索引无效: {author_index}")
            
            author = metadata.authors[author_index]
            
            # 应用更新
            for key, value in author_updates.items():
                if hasattr(author, key):
                    setattr(author, key, value)
                else:
                    logger.warning(f"未知的作者字段: {key}")
            
            # 验证作者
            self._validate_author(author)
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"更新作者成功: 索引 {author_index}")
            return author
            
        except Exception as e:
            logger.error(f"更新作者失败: {e}")
            raise DatabaseError(f"更新作者失败: {e}")
    
    def remove_author(self, actor: Actor, paper_id: ID, 
                      author_index: int) -> bool:
        """
        删除作者
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            author_index: 作者索引
            
        返回:
            bool: 是否删除成功
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当作者不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 查找并删除作者
            metadata = paper.content.metadata
            if author_index < 0 or author_index >= len(metadata.authors):
                raise NotFoundError(f"作者索引无效: {author_index}")
            
            del metadata.authors[author_index]
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"删除作者成功: 索引 {author_index}")
            return True
            
        except Exception as e:
            logger.error(f"删除作者失败: {e}")
            raise DatabaseError(f"删除作者失败: {e}")
    
    def reorder_authors(self, actor: Actor, paper_id: ID, 
                        author_indices: List[int]) -> List[Author]:
        """
        重新排序作者
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            author_indices: 作者索引列表（新顺序）
            
        返回:
            List[Author]: 重新排序后的作者列表
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当作者不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 获取作者列表
            metadata = paper.content.metadata
            authors = metadata.authors
            
            # 验证所有索引都有效
            for index in author_indices:
                if index < 0 or index >= len(authors):
                    raise NotFoundError(f"作者索引无效: {index}")
            
            # 重新排序
            reordered_authors = [authors[index] for index in author_indices]
            
            # 更新作者列表
            metadata.authors = reordered_authors
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"重新排序作者成功: 论文 {paper_id}")
            return reordered_authors
            
        except Exception as e:
            logger.error(f"重新排序作者失败: {e}")
            raise DatabaseError(f"重新排序作者失败: {e}")
    
    def add_category(self, actor: Actor, paper_id: ID, 
                     category: str) -> List[str]:
        """
        添加分类
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            category: 分类名称
            
        返回:
            List[str]: 更新后的分类列表
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 添加分类
            metadata = paper.content.metadata
            if category not in metadata.categories:
                metadata.categories.append(category)
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"添加分类成功: {category} 到论文 {paper_id}")
            return metadata.categories
            
        except Exception as e:
            logger.error(f"添加分类失败: {e}")
            raise DatabaseError(f"添加分类失败: {e}")
    
    def remove_category(self, actor: Actor, paper_id: ID, 
                        category: str) -> List[str]:
        """
        删除分类
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            category: 分类名称
            
        返回:
            List[str]: 更新后的分类列表
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 删除分类
            metadata = paper.content.metadata
            if category in metadata.categories:
                metadata.categories.remove(category)
            
            # 更新论文
            updated_paper = paper.copy()
            updated_paper = self.repository.update(paper_id, updated_paper)
            
            logger.info(f"删除分类成功: {category} 从论文 {paper_id}")
            return metadata.categories
            
        except Exception as e:
            logger.error(f"删除分类失败: {e}")
            raise DatabaseError(f"删除分类失败: {e}")
    
    
    
    def _validate_metadata(self, metadata: PaperMetadata):
        """
        验证论文元数据
        
        参数:
            metadata: 论文元数据对象
            
        异常:
            ValidationError: 当元数据无效时
        """
        if not metadata.title:
            raise ValidationError("论文标题不能为空")
        
        # 验证作者
        for author in metadata.authors:
            self._validate_author(author)
        
        # 验证年份
        if metadata.year and (metadata.year < 1900 or metadata.year > 2100):
            raise ValidationError("论文年份无效")
        
        # 验证影响因子
        if metadata.impact_factor and metadata.impact_factor < 0:
            raise ValidationError("影响因子不能为负数")
        
        # 验证页数
        if metadata.page_count and metadata.page_count < 0:
            raise ValidationError("页数不能为负数")
    
    def _validate_author(self, author: Author):
        """
        验证作者信息
        
        参数:
            author: 作者对象
            
        异常:
            ValidationError: 当作者信息无效时
        """
        if not author.name:
            raise ValidationError("作者姓名不能为空")
        
        if author.email and "@" not in author.email:
            raise ValidationError("作者邮箱格式无效")
    
    def update_metadata_excluding_abstract_keywords(self, actor: Actor, paper_id: ID,
                                                   metadata_updates: Dict[str, Any]) -> PaperMetadata:
        """
        更新元数据（不包括摘要和关键词）
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            metadata_updates: 元数据更新数据
            
        返回:
            PaperMetadata: 更新后的元数据对象
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 更新元数据
            metadata = paper.content.metadata
            updated_metadata = metadata.copy()
            
            # 排除摘要和关键词字段
            excluded_fields = {'abstract', 'keywords'}
            
            # 应用更新
            for key, value in metadata_updates.items():
                if key not in excluded_fields and hasattr(updated_metadata, key):
                    if key == "authors" and isinstance(value, list):
                        # 处理作者列表
                        authors = []
                        for author_data in value:
                            if isinstance(author_data, dict):
                                authors.append(Author(
                                    name=author_data.get("name", ""),
                                    affiliation=author_data.get("affiliation"),
                                    email=author_data.get("email")
                                ))
                            else:
                                authors.append(author_data)
                        setattr(updated_metadata, key, authors)
                    else:
                        setattr(updated_metadata, key, value)
                elif key not in excluded_fields:
                    logger.warning(f"未知的元数据字段: {key}")
            
            # 验证元数据
            self._validate_metadata(updated_metadata)
            
            # 使用仓库的元数据更新方法
            metadata_dict = updated_metadata.model_dump()
            self.repository.update_metadata(paper_id, metadata_dict)
            
            logger.info(f"更新论文元数据成功（不包括摘要和关键词）: {paper_id}")
            return updated_metadata
            
        except Exception as e:
            logger.error(f"更新论文元数据失败: {e}")
            raise DatabaseError(f"更新论文元数据失败: {e}")
    
    def update_abstract_and_keywords(self, actor: Actor, paper_id: ID,
                                    abstract: Optional[Dict[str, str]] = None,
                                    keywords: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        更新摘要和关键词
        
        参数:
            actor: 当前操作者
            paper_id: 论文ID
            abstract: 摘要，支持多语言
            keywords: 关键词列表
            
        返回:
            Dict[str, Any]: 更新后的摘要和关键词
            
        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)
        
        try:
            # 更新摘要和关键词
            content = paper.content
            updated_content = content.copy()
            
            if abstract is not None:
                # 验证摘要格式
                if not isinstance(abstract, dict):
                    raise ValidationError("摘要必须是字典格式")
                
                for lang, text in abstract.items():
                    if lang not in ['en', 'zh']:
                        raise ValidationError("摘要语言只支持en和zh")
                    if not isinstance(text, str):
                        raise ValidationError(f"摘要的{lang}部分必须是字符串")
                
                updated_content.abstract = abstract
            
            if keywords is not None:
                # 验证关键词
                if not isinstance(keywords, list):
                    raise ValidationError("关键词必须是列表格式")
                
                for keyword in keywords:
                    if not isinstance(keyword, str):
                        raise ValidationError("关键词必须是字符串")
                    if len(keyword.strip()) == 0:
                        raise ValidationError("关键词不能为空字符串")
                
                updated_content.keywords = keywords
            
            # 使用仓库的摘要和关键词更新方法
            self.repository.update_abstract_and_keywords(paper_id, abstract, keywords)
            
            result = {
                "abstract": updated_content.abstract,
                "keywords": updated_content.keywords
            }
            
            logger.info(f"更新论文摘要和关键词成功: {paper_id}")
            return result
            
        except Exception as e:
            logger.error(f"更新论文摘要和关键词失败: {e}")
            raise DatabaseError(f"更新论文摘要和关键词失败: {e}")
    
    def update_references(self, actor: Actor, paper_id: ID,
                          references_data: List[Dict[str, Any]]) -> PaperReferences:
        """
        更新参考文献

        参数:
            actor: 当前操作者
            paper_id: 论文ID
            references_data: 参考文献数据列表 [{"id": "...", "content": "...", ...}]

        返回:
            PaperReferences: 更新后的参考文献列表

        异常:
            AuthenticationError: 当用户未认证时
            NotFoundError: 当论文不存在时
            AuthorizationError: 当权限不足时
            ValidationError: 当数据无效时
            DatabaseError: 当数据库操作失败时
        """
        # 获取论文
        paper = self._get_paper_with_permission_check(actor, paper_id)

        try:
            if not isinstance(references_data, list):
                raise ValidationError("参考文献数据必须是列表")

            # 构建参考文献列表
            references_items = []
            for item_data in references_data:
                if not isinstance(item_data, dict):
                    raise ValidationError("每个参考文献条目必须是字典对象")

                # 验证必需字段
                if "id" not in item_data:
                    raise ValidationError("每个参考文献条目必须包含'id'字段")
                if "content" not in item_data:
                    raise ValidationError("每个参考文献条目必须包含'content'字段")

                # 创建Reference对象
                reference = Reference(
                    id=item_data.get("id"),
                    content=item_data.get("content"),
                    authors=item_data.get("authors"),
                    title=item_data.get("title"),
                    year=item_data.get("year"),
                    doi=item_data.get("doi"),
                    url=item_data.get("url")
                )
                references_items.append(reference)

            # 更新内容中的参考文献
            content = paper.content
            updated_content = content.copy()
            updated_content.references = references_items

            # 使用仓库的参考文献更新方法
            self.repository.update_references(paper_id, references_items)

            logger.info(f"更新论文参考文献成功: {paper_id}")
            return references_items

        except ValidationError:
            raise
        except Exception as e:
            logger.error(f"更新论文参考文献失败: {e}")
            raise DatabaseError(f"更新论文参考文献失败: {e}")