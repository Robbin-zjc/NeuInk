/**
 * 块翻译Hook
 */
import { useMutation } from '@tanstack/react-query';
import { translateBlock, TranslateBlockRequest, TranslateBlockResponse } from '../../infrastructure/translationApi';
import { toast } from 'sonner';

export function useBlockTranslation() {
  return useMutation<TranslateBlockResponse, Error, TranslateBlockRequest>({
    mutationFn: translateBlock,
    onError: (error) => {
      toast.error('翻译失败，请稍后重试');
    }
  });
}

