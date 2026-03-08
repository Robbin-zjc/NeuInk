import { useQuery } from '@tanstack/react-query'
import { PublicPaperAccessContext } from '@/features/papers/public-papers/domain/publicPaperAccessContext'
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi'
import { publicPaperQueryKeys } from '@/features/papers/public-papers/application/queryKeys/publicPaperQueryKeys'

interface UseCheckPublicPaperParseProgressQueryProps {
  paperId: string
  accessContext: PublicPaperAccessContext
  enabled?: boolean
  refetchInterval?: number
}

export const useCheckPublicPaperParseProgressQuery = ({
  paperId,
  accessContext,
  enabled = true,
  refetchInterval
}: UseCheckPublicPaperParseProgressQueryProps) => {
  return useQuery({
    queryKey: publicPaperQueryKeys.parseProgress(paperId),
    queryFn: () => publicPaperApi.checkPublicPaperParseProgress(accessContext, paperId),
    enabled: enabled && !!paperId && !!accessContext,
    refetchInterval,
    staleTime: 1000 * 30, // 30秒内数据被认为是新鲜的
  })
}