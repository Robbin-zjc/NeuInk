"""
论文块翻译API
"""
from flask import Blueprint
from app.api.v1.schemas import BaseResponse, ErrorResponse
from app.auth.decorators import login_required
from app.auth.context import get_current_actor
from app.domain.papers.repositories import UserPaperRepository, PublicPaperRepository
from app.domain.papers.services.translation import BlockTranslationService
from app.core.typing import ID
from app.core.errors import NotFoundError, AuthorizationError
import logging

logger = logging.getLogger(__name__)

translation_bp = Blueprint('translation', __name__)


@translation_bp.route('/user-papers/<paper_id>/blocks/<block_id>/translate', methods=['POST'])
@login_required
def translate_user_paper_block(paper_id: str, block_id: str):
    """翻译用户论文块（英译中）"""
    try:
        actor = get_current_actor()

        repository = UserPaperRepository()
        service = BlockTranslationService(repository)

        translated_block = service.translate_block(
            actor=actor,
            paper_id=ID(paper_id),
            block_id=ID(block_id),
            source_lang='en',
            target_lang='zh'
        )

        return BaseResponse(
            message="翻译成功",
            data=translated_block
        ).to_dict()
    except NotFoundError as e:
        logger.error(f"翻译失败 - 资源不存在: {e}")
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except AuthorizationError as e:
        logger.error(f"翻译失败 - 权限不足: {e}")
        return ErrorResponse(error="forbidden", message=str(e)).to_dict(), 403
    except Exception as e:
        logger.error(f"翻译失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="翻译失败").to_dict(), 500


@translation_bp.route('/public-papers/<paper_id>/blocks/<block_id>/translate', methods=['POST'])
@login_required
def translate_public_paper_block(paper_id: str, block_id: str):
    """翻译公共论文块（英译中）"""
    try:
        actor = get_current_actor()

        repository = PublicPaperRepository()
        service = BlockTranslationService(repository)

        translated_block = service.translate_block(
            actor=actor,
            paper_id=ID(paper_id),
            block_id=ID(block_id),
            source_lang='en',
            target_lang='zh'
        )

        return BaseResponse(
            message="翻译成功",
            data=translated_block
        ).to_dict()
    except NotFoundError as e:
        logger.error(f"翻译失败 - 资源不存在: {e}")
        return ErrorResponse(error="not_found", message=str(e)).to_dict(), 404
    except AuthorizationError as e:
        logger.error(f"翻译失败 - 权限不足: {e}")
        return ErrorResponse(error="forbidden", message=str(e)).to_dict(), 403
    except Exception as e:
        logger.error(f"翻译失败: {e}", exc_info=True)
        return ErrorResponse(error="internal_error", message="翻译失败").to_dict(), 500

