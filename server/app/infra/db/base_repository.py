"""
基础仓库抽象类

功能：
- 提供统一的数据访问接口
- 实现通用的CRUD操作
- 支持软删除和查询过滤
- 统一ID策略（UUID字符串）

使用规范：
- 所有具体Repository必须继承此类
- 集合名称使用大驼峰格式
- 实现_to_domain和_to_doc方法进行数据转换
- 使用业务ID而不是MongoDB的_id进行查询
- 软删除使用deletedAt字段
"""

from abc import ABC, abstractmethod
from typing import Generic, TypeVar, Optional, List, Dict, Any
from datetime import datetime

from pymongo.collection import Collection
from pymongo.results import InsertOneResult, UpdateResult, DeleteResult

from app.core.typing import ID, ISODateTime
from app.core.id import new_id
from app.core.utils import now_iso
from app.core.errors import NotFoundError, DatabaseError
from .mongo import get_db

T = TypeVar("T")


class BaseRepository(ABC, Generic[T]):
    """基础仓库抽象类"""
    
    # 子类必须定义集合名称（使用大驼峰格式）
    collection_name: str
    
    def __init__(self):
        """初始化仓库"""
        self._collection = None
    
    @property
    def collection(self) -> Collection:
        """获取MongoDB集合实例"""
        if self._collection is None:
            self._collection = get_db()[self.collection_name]
        return self._collection
    
    @abstractmethod
    def _to_domain(self, doc: Dict[str, Any]) -> T:
        """
        将数据库文档转换为领域对象
        
        参数:
            doc: 数据库文档
            
        返回:
            T: 领域对象
        """
        pass
    
    @abstractmethod
    def _to_doc(self, entity: T) -> Dict[str, Any]:
        """
        将领域对象转换为数据库文档
        
        参数:
            entity: 领域对象
            
        返回:
            Dict[str, Any]: 数据库文档
        """
        pass
    
    def find_by_id(self, id: ID) -> Optional[T]:
        """
        根据ID查找实体

        参数:
            id: 实体ID

        返回:
            Optional[T]: 找到的实体，如果不存在返回None
        """
        import logging
        logger = logging.getLogger(__name__)

        query = {
            "id": str(id),
            "$or": [{"deletedAt": {"$exists": False}}, {"deletedAt": None}]
        }
        logger.info(f"[FIND_BY_ID] 集合={self.collection_name}, ID={id}")

        # 先列出所有文档
        all_docs = list(self.collection.find())
        logger.info(f"[FIND_BY_ID] 集合中总数: {len(all_docs)}")
        for doc in all_docs:
            logger.info(f"[FIND_BY_ID]   - id={doc.get('id')}")

        # 无过滤查询
        doc_no_filter = self.collection.find_one({"id": str(id)})
        logger.info(f"[FIND_BY_ID] 无过滤查询结果: {doc_no_filter is not None}")

        # 有过滤查询
        doc = self.collection.find_one(query)
        logger.info(f"[FIND_BY_ID] 有过滤查询结果: {doc is not None}")

        if doc:
            logger.info(f"[FIND_BY_ID] 文档存在: deletedAt={doc.get('deletedAt')}")
        elif doc_no_filter:
            logger.info(f"[FIND_BY_ID] 无过滤找到但过滤后不存在: deletedAt={doc_no_filter.get('deletedAt')}")

        return self._to_domain(doc) if doc else None
    
    def find_all(self, filter_dict: Optional[Dict[str, Any]] = None) -> List[T]:
        """
        查找所有未删除的实体

        参数:
            filter_dict: 额外的过滤条件

        返回:
            List[T]: 实体列表
        """
        if filter_dict is None:
            filter_dict = {}

        filter_dict["$or"] = [{"deletedAt": {"$exists": False}}, {"deletedAt": None}]

        docs = self.collection.find(filter_dict)
        return [self._to_domain(doc) for doc in docs]
    
    def find_with_pagination(
        self,
        filter_dict: Optional[Dict[str, Any]] = None,
        sort_field: str = "created_at",
        sort_order: int = -1,
        page: int = 1,
        per_page: int = 20
    ) -> Dict[str, Any]:
        """
        分页查询实体
        
        参数:
            filter_dict: 过滤条件
            sort_field: 排序字段
            sort_order: 排序方向（1升序，-1降序）
            page: 页码
            per_page: 每页数量
            
        返回:
            Dict[str, Any]: 包含分页信息和数据的字典
        """
        if filter_dict is None:
            filter_dict = {}
        
        filter_dict["deletedAt"] = {"$exists": False}
        
        # 计算总数
        total = self.collection.count_documents(filter_dict)
        
        # 计算分页
        skip = (page - 1) * per_page
        
        # 查询数据
        docs = list(self.collection.find(filter_dict)
                  .sort(sort_field, sort_order)
                  .skip(skip)
                  .limit(per_page))
        
        entities = [self._to_domain(doc) for doc in docs]
        
        return {
            "items": entities,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": (total + per_page - 1) // per_page,
            "has_prev": page > 1,
            "has_next": page * per_page < total
        }
    
    def insert(self, entity: T) -> ID:
        """
        插入新实体

        参数:
            entity: 要插入的实体

        返回:
            ID: 新实体的ID

        异常:
            DatabaseError: 当插入失败时抛出
        """
        import logging
        logger = logging.getLogger(__name__)

        try:
            # 确保实体有ID
            if not hasattr(entity, "id") or getattr(entity, "id", None) in (None, ""):
                setattr(entity, "id", ID(new_id()))

            # 设置创建时间
            if hasattr(entity, "created_at"):
                setattr(entity, "created_at", now_iso())
            if hasattr(entity, "updated_at"):
                setattr(entity, "updated_at", now_iso())

            doc = self._to_doc(entity)
            logger.debug(f"准备插入文档到 {self.collection_name}: {doc}")

            # 插入文档
            result: InsertOneResult = self.collection.insert_one(doc)

            logger.info(f"插入结果 - acknowledged: {result.acknowledged}, inserted_id: {result.inserted_id}")

            if not result.acknowledged:
                raise DatabaseError("插入操作未被确认")

            logger.info(f"成功插入实体到 {self.collection_name}: ID={entity.id}")
            return entity.id

        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"插入实体到 {self.collection_name} 失败: {e}", exc_info=True)
            raise DatabaseError(f"插入实体失败: {e}")
    
    def update(self, id: ID, updates: Dict[str, Any]) -> bool:
        """
        更新实体
        
        参数:
            id: 实体ID
            updates: 更新内容
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            updates["updatedAt"] = now_iso()
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": updates}
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新实体失败: {e}")
    
    def delete(self, id: ID) -> bool:
        """
        软删除实体
        
        参数:
            id: 实体ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当删除失败时抛出
        """
        try:
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": {"deletedAt": now_iso()}}
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"删除实体失败: {e}")
    
    def hard_delete(self, id: ID) -> bool:
        """
        硬删除实体（物理删除）
        
        参数:
            id: 实体ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            DatabaseError: 当删除失败时抛出
        """
        try:
            result: DeleteResult = self.collection.delete_one({"id": str(id)})
            return result.deleted_count > 0
            
        except Exception as e:
            raise DatabaseError(f"硬删除实体失败: {e}")
    
    def count(self, filter_dict: Optional[Dict[str, Any]] = None) -> int:
        """
        统计实体数量
        
        参数:
            filter_dict: 过滤条件
            
        返回:
            int: 实体数量
        """
        if filter_dict is None:
            filter_dict = {}
        
        filter_dict["deletedAt"] = {"$exists": False}
        
        return self.collection.count_documents(filter_dict)
    
    def exists(self, id: ID) -> bool:
        """
        检查实体是否存在
        
        参数:
            id: 实体ID
            
        返回:
            bool: 实体是否存在
        """
        return self.collection.count_documents({
            "id": str(id),
            "deletedAt": {"$exists": False}
        }) > 0
    
    def update_metadata(self, id: ID, metadata_updates: Dict[str, Any]) -> bool:
        """
        更新论文元数据
        
        参数:
            id: 实体ID
            metadata_updates: 元数据更新内容
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            metadata_updates["updatedAt"] = now_iso()
            
            # 构建更新路径
            update_fields = {}
            for key, value in metadata_updates.items():
                update_fields[f"content.metadata.{key}"] = value
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": update_fields}
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新元数据失败: {e}")
    
    def update_abstract_and_keywords(self, id: ID, abstract: Optional[Dict[str, str]] = None,
                                keywords: Optional[List[str]] = None) -> bool:
        """
        更新论文摘要和关键词
        
        参数:
            id: 实体ID
            abstract: 摘要内容
            keywords: 关键词列表
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {"updatedAt": now_iso()}
            
            if abstract is not None:
                for lang, text in abstract.items():
                    update_fields[f"content.abstract.{lang}"] = text
            
            if keywords is not None:
                update_fields["content.keywords"] = keywords
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": update_fields}
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新摘要和关键词失败: {e}")
    
    def update_references(self, id: ID, references_list: List[Dict[str, Any]]) -> bool:
        """
        更新论文参考文献

        参数:
            id: 实体ID
            references_list: 参考文献列表

        返回:
            bool: 是否更新成功

        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {
                "updatedAt": now_iso(),
                "content.references": references_list
            }

            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": update_fields}
            )

            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")

            return result.modified_count > 0

        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新参考文献失败: {e}")
    
    def add_section(self, id: ID, section_data: Dict[str, Any], position: Optional[int] = None) -> bool:
        """
        添加论文章节
        
        参数:
            id: 实体ID
            section_data: 章节数据
            position: 插入位置
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 如果指定了位置，使用位置操作
            if position is not None:
                # 先在指定位置插入章节
                result: UpdateResult = self.collection.update_one(
                    {"id": str(id), "deletedAt": {"$exists": False}},
                    {
                        "$set": {"updatedAt": now_iso()},
                        "$push": {
                            "content.sections": {
                                "$each": [section_data],
                                "$position": position
                            }
                        }
                    }
                )
            else:
                # 直接添加到末尾
                result: UpdateResult = self.collection.update_one(
                    {"id": str(id), "deletedAt": {"$exists": False}},
                    {
                        "$set": {"updatedAt": now_iso()},
                        "$push": {"content.sections": section_data}
                    }
                )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"添加章节失败: {e}")
    
    def update_section(self, id: ID, section_id: ID, section_updates: Dict[str, Any]) -> bool:
        """
        更新论文章节
        
        参数:
            id: 实体ID
            section_id: 章节ID
            section_updates: 章节更新内容
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {"updatedAt": now_iso()}
            
            # 构建更新路径
            for key, value in section_updates.items():
                update_fields[f"content.sections.$[section].{key}"] = value
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": update_fields},
                array_filters=[{"section.id": str(section_id)}]
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新章节失败: {e}")
    
    def delete_section(self, id: ID, section_id: ID) -> bool:
        """
        删除论文章节
        
        参数:
            id: 实体ID
            section_id: 章节ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当删除失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {
                "updatedAt": now_iso()
            }
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {
                    "$set": update_fields,
                    "$pull": {"content.sections": {"id": str(section_id)}}
                }
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"删除章节失败: {e}")
    
    def add_block(self, id: ID, section_id: ID, block_data: Dict[str, Any], position: Optional[int] = None) -> bool:
        """
        添加论文内容块
        
        参数:
            id: 实体ID
            section_id: 章节ID
            block_data: 块数据
            position: 插入位置
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {"updatedAt": now_iso()}
            
            # 如果指定了位置，使用位置操作
            if position is not None:
                # 先在指定位置插入块
                result: UpdateResult = self.collection.update_one(
                    {"id": str(id), "deletedAt": {"$exists": False}},
                    {
                        "$set": update_fields,
                        "$push": {
                            "content.sections.$[section].blocks": {
                                "$each": [block_data],
                                "$position": position
                            }
                        }
                    },
                    array_filters=[{"section.id": str(section_id)}]
                )
            else:
                # 直接添加到末尾
                result: UpdateResult = self.collection.update_one(
                    {"id": str(id), "deletedAt": {"$exists": False}},
                    {
                        "$set": update_fields,
                        "$push": {"content.sections.$[section].blocks": block_data}
                    },
                    array_filters=[{"section.id": str(section_id)}]
                )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"添加内容块失败: {e}")
    
    def update_block(self, id: ID, section_id: ID, block_id: ID, block_updates: Dict[str, Any]) -> bool:
        """
        更新论文内容块
        
        参数:
            id: 实体ID
            section_id: 章节ID
            block_id: 块ID
            block_updates: 块更新内容
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {"updatedAt": now_iso()}
            
            # 构建更新路径
            for key, value in block_updates.items():
                update_fields[f"content.sections.$[section].blocks.$[block].{key}"] = value
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {"$set": update_fields},
                array_filters=[
                    {"section.id": str(section_id)},
                    {"block.id": str(block_id)}
                ]
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"更新内容块失败: {e}")
    
    def delete_block(self, id: ID, section_id: ID, block_id: ID) -> bool:
        """
        删除论文内容块
        
        参数:
            id: 实体ID
            section_id: 章节ID
            block_id: 块ID
            
        返回:
            bool: 是否删除成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            update_fields = {"updatedAt": now_iso()}
            
            result: UpdateResult = self.collection.update_one(
                {"id": str(id), "deletedAt": {"$exists": False}},
                {
                    "$set": update_fields,
                    "$pull": {"content.sections.$[section].blocks": {"id": str(block_id)}}
                },
                array_filters=[{"section.id": str(section_id)}]
            )
            
            if result.matched_count == 0:
                raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            raise DatabaseError(f"删除内容块失败: {e}")
    
    def transactional_insert(self, entities: List[T]) -> List[ID]:
        """
        事务性插入多个实体
        
        参数:
            entities: 要插入的实体列表
            
        返回:
            List[ID]: 插入的实体ID列表
            
        异常:
            DatabaseError: 当插入失败时抛出
        """
        try:
            from pymongo import InsertOne
            inserted_ids = []
            
            # 开始事务
            with self.collection.database.client.start_session() as session:
                with session.start_transaction():
                    for entity in entities:
                        # 确保实体有ID
                        if not hasattr(entity, "id") or getattr(entity, "id", None) in (None, ""):
                            setattr(entity, "id", ID(new_id()))
                        
                        # 设置创建时间
                        if hasattr(entity, "created_at"):
                            setattr(entity, "created_at", now_iso())
                        if hasattr(entity, "updated_at"):
                            setattr(entity, "updated_at", now_iso())
                        
                        doc = self._to_doc(entity)
                        result: InsertOneResult = self.collection.insert_one(doc, session=session)
                        
                        if not result.acknowledged:
                            raise DatabaseError("插入操作未被确认")
                        
                        inserted_ids.append(entity.id)
            
            return inserted_ids
            
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"事务性插入实体失败: {e}", exc_info=True)
            raise DatabaseError(f"事务性插入实体失败: {e}")
    
    def transactional_update(self, id: ID, updates: Dict[str, Any]) -> bool:
        """
        事务性更新实体
        
        参数:
            id: 实体ID
            updates: 更新内容
            
        返回:
            bool: 是否更新成功
            
        异常:
            NotFoundError: 当实体不存在时抛出
            DatabaseError: 当更新失败时抛出
        """
        try:
            # 添加更新时间
            updates["updatedAt"] = now_iso()
            
            # 开始事务
            with self.collection.database.client.start_session() as session:
                with session.start_transaction():
                    result: UpdateResult = self.collection.update_one(
                        {"id": str(id), "deletedAt": {"$exists": False}},
                        {"$set": updates},
                        session=session
                    )
                    
                    if result.matched_count == 0:
                        raise NotFoundError(f"未找到ID为{id}的实体")
            
            return result.modified_count > 0
            
        except NotFoundError:
            raise
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"事务性更新实体失败: {e}", exc_info=True)
            raise DatabaseError(f"事务性更新实体失败: {e}")