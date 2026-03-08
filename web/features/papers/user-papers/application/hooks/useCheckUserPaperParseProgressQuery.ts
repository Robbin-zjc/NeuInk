import { useQuery } from '@tanstack/react-query'
import { UserPaperAccessContext } from '@/features/papers/user-papers/domain/userPaperAccessContext'
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi'
import { userPaperQueryKeys } from '@/features/papers/user-papers/application/queryKeys/userPaperQueryKeys'

interface UseCheckUserPaperParseProgressQueryProps {
  paperId: string
  accessContext: UserPaperAccessContext
  enabled?: boolean
  refetchInterval?: number
}

export const useCheckUserPaperParseProgressQuery = ({
  paperId,
  accessContext,
  enabled = true,
  refetchInterval
}: UseCheckUserPaperParseProgressQueryProps) => {
  return useQuery({
    queryKey: userPaperQueryKeys.parseProgress(paperId),
    queryFn: () => userPaperApi.checkUserPaperParseProgress(accessContext, paperId),
    enabled: enabled && !!paperId && !!accessContext,
    refetchInterval,
    staleTime: 1000 * 30, // 30秒内数据被认为是新鲜的
  })
}