/**
 * 论文总结生成相关的API接口 Hooks
 */

import { useMutation } from '@tanstack/react-query';
import { getHttpClient } from '@/api/httpClient';

export type SummaryType = 'overview' | 'problem' | 'method' | 'comparison' | 'experiment';

export interface GenerateSummaryRequest {
  summary_type: SummaryType;
}

export interface GenerateSummaryResponse {
  content: string;
}

/**
 * 生成论文总结
 */
export const useGeneratePaperSummary = () => {
  return useMutation({
    mutationFn: async ({ paperId, summaryType }: {
      paperId: string;
      summaryType: SummaryType;
    }) => {
      const httpClient = getHttpClient();
      const response = await httpClient.post<GenerateSummaryResponse>(
        `/user-papers/${paperId}/generate-summary`,
        { summary_type: summaryType },
        { timeout: 120000 }
      );
      return response.data;
    }
  });
};

