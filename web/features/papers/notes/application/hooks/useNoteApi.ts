/**
 * 笔记相关的API接口 Hooks
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getHttpClient } from '@/api/httpClient';

// ========== 类型定义 ==========

export interface InlineNode {
  type: string;
  text?: string;
  [key: string]: any;
}

export interface Note {
  id: string;
  user_paper_id: string;
  block_id?: string;
  title?: string;
  content: InlineNode[];
  created_at: string;
  updated_at: string;
}

export interface CreateNoteRequest {
  content: InlineNode[];
  title?: string;
}

export interface UpdateNoteRequest {
  content?: InlineNode[];
  title?: string;
}

// ========== 块级笔记 API Hooks ==========

/**
 * 创建块级笔记
 */
export const useCreateBlockNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ paperId, blockId, content }: {
      paperId: string;
      blockId: string;
      content: InlineNode[]
    }) => {
      const httpClient = getHttpClient();
      const response = await httpClient.post(
        `/notes/user-papers/${paperId}/blocks/${blockId}/notes`,
        { content }
      );
      return response.data;
    },
    onSuccess: (_, variables) => {
      // 刷新块级笔记列表
      queryClient.invalidateQueries({
        queryKey: ['block-notes', variables.paperId]
      });
      // 刷新特定块的笔记
      queryClient.invalidateQueries({
        queryKey: ['block-note', variables.blockId]
      });
    }
  });
};

/**
 * 获取块级笔记
 */
export const useBlockNote = (paperId: string, blockId: string) => {
  return useQuery({
    queryKey: ['block-note', blockId],
    queryFn: async () => {
      const httpClient = getHttpClient();
      const response = await httpClient.get(
        `/notes/user-papers/${paperId}/blocks/${blockId}/notes`
      );
      return response.data as Note | null;
    },
    enabled: !!paperId && !!blockId
  });
};

/**
 * 获取论文的所有块级笔记
 */
export const useBlockNotes = (paperId: string) => {
  return useQuery({
    queryKey: ['block-notes', paperId],
    queryFn: async () => {
      const httpClient = getHttpClient();
      const response = await httpClient.get(
        `/notes/user-papers/${paperId}/block-notes`
      );
      return ((response.data as any)?.items as Note[]) || [];
    },
    enabled: !!paperId
  });
};

/**
 * 更新笔记（块级或全局）
 */
export const useUpdateNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ noteId, content, title }: {
      noteId: string;
      content?: InlineNode[];
      title?: string;
    }) => {
      const httpClient = getHttpClient();
      const response = await httpClient.put(
        `/notes/note/${noteId}`,
        { content, title }
      );
      return response.data;
    },
    onSuccess: () => {
      // 刷新所有笔记查询
      queryClient.invalidateQueries({ queryKey: ['block-notes'] });
      queryClient.invalidateQueries({ queryKey: ['block-note'] });
      queryClient.invalidateQueries({ queryKey: ['global-notes'] });
    }
  });
};

/**
 * 删除笔记（块级或全局）
 */
export const useDeleteNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noteId: string) => {
      const httpClient = getHttpClient();
      const response = await httpClient.delete(
        `/notes/note/${noteId}`
      );
      return response.data;
    },
    onSuccess: () => {
      // 刷新所有笔记查询
      queryClient.invalidateQueries({ queryKey: ['block-notes'] });
      queryClient.invalidateQueries({ queryKey: ['block-note'] });
      queryClient.invalidateQueries({ queryKey: ['global-notes'] });
    }
  });
};

// ========== 全局笔记 API Hooks ==========

/**
 * 创建全局笔记
 */
export const useCreateGlobalNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ paperId, content, title }: {
      paperId: string;
      content: InlineNode[];
      title?: string;
    }) => {
      const httpClient = getHttpClient();
      const response = await httpClient.post(
        `/notes/user-papers/${paperId}/global-notes`,
        { content, title }
      );
      return response.data;
    },
    onSuccess: (_, variables) => {
      // 刷新全局笔记列表
      queryClient.invalidateQueries({
        queryKey: ['global-notes', variables.paperId]
      });
    }
  });
};

/**
 * 获取论文的所有全局笔记
 */
export const useGlobalNotes = (paperId: string) => {
  return useQuery({
    queryKey: ['global-notes', paperId],
    queryFn: async () => {
      const httpClient = getHttpClient();
      const response = await httpClient.get(
        `/notes/user-papers/${paperId}/global-notes`
      );
      return ((response.data as any)?.items as Note[]) || [];
    },
    enabled: !!paperId
  });
};

