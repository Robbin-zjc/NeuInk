'use client';

import React from 'react';
import { PublicPaper } from '@/features/papers/shared/domain';
import { UserRole } from '@/features/users/domain/models';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Edit, Trash2, Loader2, RefreshCw, FileCheck } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useApp, PageType } from '@/contexts/AppContext';

export interface AdminPaperTableViewProps {
  papers: PublicPaper[];
  isLoading?: boolean;
  currentUserRole?: UserRole;
  onViewDetails: (paper: PublicPaper) => void;
  onEdit: (paper: PublicPaper) => void;
  onDelete: (paper: PublicPaper) => void;
  onCheckParseProgress?: (paper: PublicPaper) => void;
  checkingProgressPaperId?: string | null; // 正在查询进度的论文ID
}

export const AdminPaperTableView: React.FC<AdminPaperTableViewProps> = ({
  papers,
  isLoading = false,
  currentUserRole = UserRole.USER,
  onViewDetails,
  onEdit,
  onDelete,
  onCheckParseProgress,
  checkingProgressPaperId
}) => {
  const router = useRouter();
  const { openTab } = useApp();
  const canEdit = currentUserRole === UserRole.SYSTEM_ADMIN || currentUserRole === UserRole.LIBRARY_ADMIN;
  const canDelete = currentUserRole === UserRole.SYSTEM_ADMIN;

  const isParsing = (paper: PublicPaper) => {
    const status = paper.parse_status?.status;
    return status === 'idle' || status === 'mineru-parsing';
  };

  const isParseFailed = (paper: PublicPaper) => {
    return paper.parse_status?.status === 'failed';
  };

  const isAwaitingUser = (paper: PublicPaper) => {
    return paper.parse_status?.status === 'parse-review';
  };

  const getParseProgress = (paper: PublicPaper) => {
    return paper.parse_status?.progress || 0;
  };

  if (isLoading) {
    return (
      <div className="w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>标题</TableHead>
              <TableHead>作者</TableHead>
              <TableHead>年份</TableHead>
              <TableHead>可见性</TableHead>
              <TableHead>标签</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i}>
                <TableCell><div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 rounded w-20 ml-auto animate-pulse"></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (papers.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        暂无论文数据
      </div>
    );
  }

  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>标题</TableHead>
            <TableHead>作者</TableHead>
            <TableHead>年份</TableHead>
            <TableHead>可见性</TableHead>
            <TableHead>标签</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {papers.map((paper) => {
            const parsing = isParsing(paper);
            const parseFailed = isParseFailed(paper);
            const awaitingUser = isAwaitingUser(paper);
            const parseProgress = getParseProgress(paper);

            return (
              <TableRow key={paper.id}>
                <TableCell className="font-medium max-w-md">
                  <div className="line-clamp-2">{paper.metadata.title}</div>
                  {/* 解析完成等待交互 */}
                  {awaitingUser && (
                    <div className="mt-2">
                      <Badge variant="default" className="text-xs bg-green-600">✅ 解析完成</Badge>
                      <p className="text-xs text-green-600 mt-1">
                        {paper.parse_status?.status === 'parse-review'
                          ? '点击审核解析结果按钮进入审核页面'
                          : '点击查看解析结果按钮进入交互页面'}
                      </p>
                    </div>
                  )}
                  {/* 解析状态显示 */}
                  {parsing && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-1">
                        <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                        <span className="text-xs text-blue-600">正在解析中...</span>
                      </div>
                      <p className="text-xs text-blue-600">请点击"查看进度"按钮查看解析进度</p>
                    </div>
                  )}
                  {parseFailed && (
                    <div className="mt-2">
                      <Badge variant="destructive" className="text-xs">解析失败</Badge>
                      {paper.parse_status?.message && (
                        <p className="text-xs text-red-600 mt-1 line-clamp-2">{paper.parse_status.message}</p>
                      )}
                    </div>
                  )}
                </TableCell>
              <TableCell>
                <div className="line-clamp-1">
                  {paper.metadata.authors.slice(0, 2).map(a => a.name).join(', ')}
                  {paper.metadata.authors.length > 2 && ' 等'}
                </div>
              </TableCell>
              <TableCell>{paper.metadata.year || '-'}</TableCell>
              <TableCell>
                <Badge variant={paper.visibility === 'published' ? 'default' : 'secondary'}>
                  {paper.visibility}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {paper.metadata.tags?.slice(0, 2).map((tag, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {paper.metadata.tags && paper.metadata.tags.length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{paper.metadata.tags.length - 2}
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    {awaitingUser ? (
                      // 解析完成等待交互：显示查看解析结果按钮
                      <>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => openTab(PageType.PUBLIC_PAPER_PARSE_REVIEW, paper.id)}
                          title={paper.parse_status?.status === 'parse-review' ? '审核解析结果' : '查看解析结果'}
                        >
                          <FileCheck className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onViewDetails(paper)}
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onDelete(paper)}
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    ) : parsing ? (
                      // 解析中显示查看进度按钮
                      <>
                        {onCheckParseProgress && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onCheckParseProgress(paper)}
                            title="查看进度"
                            disabled={checkingProgressPaperId === paper.id}
                          >
                            {checkingProgressPaperId === paper.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onViewDetails(paper)}
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onDelete(paper)}
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    ) : (
                      // 正常状态显示所有按钮
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onViewDetails(paper)}
                          title="查看详情"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onEdit(paper)}
                            title="编辑"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onDelete(paper)}
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};
