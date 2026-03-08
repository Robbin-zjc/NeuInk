/**
 * 翻译API客户端
 */
import { getHttpClient } from '@/api/httpClient';

export interface TranslateBlockRequest {
  blockId: string;
  paperId: string;
  paperType: 'public' | 'user';
}

export interface TranslateBlockResponse {
  id: string;
  type: string;
  translated_content: Record<string, any>;
  section_id: string;
}

/**
 * 翻译块内容（英译中）
 */
export async function translateBlock(
  request: TranslateBlockRequest
): Promise<TranslateBlockResponse> {
  const httpClient = getHttpClient();
  const { paperId, blockId, paperType } = request;
  
  const endpoint = paperType === 'public'
    ? `/public-papers/${paperId}/blocks/${blockId}/translate`
    : `/user-papers/${paperId}/blocks/${blockId}/translate`;
  
  const response = await httpClient.post<{ data: TranslateBlockResponse }>(endpoint, {});
  return response.data;
}

