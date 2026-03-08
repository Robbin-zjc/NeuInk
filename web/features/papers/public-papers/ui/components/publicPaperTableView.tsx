'use client';

import React from 'react';
import { PublicPaper } from '@/features/papers/shared/domain';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Library, Check } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export interface PublicPaperTableViewProps {
  papers: PublicPaper[];
  isLoading?: boolean;
  onViewDetails: (paper: PublicPaper) => void;
  onCopyToUser: (paper: PublicPaper) => void;
  isAuthenticated?: boolean;
  existingPaperIds?: Set<string>;
}

export const PublicPaperTableView: React.FC<PublicPaperTableViewProps> = ({
  papers,
  isLoading = false,
  onViewDetails,
  onCopyToUser,
  isAuthenticated = false,
  existingPaperIds = new Set()
}) => {
  if (isLoading) {
    return (
      <div className="w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>标题</TableHead>
              <TableHead>作者</TableHead>
              <TableHead>年份</TableHead>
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
            <TableHead>标签</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {papers.map((paper) => (
            <TableRow key={paper.id}>
              <TableCell className="font-medium max-w-md">
                <div className="line-clamp-2">{paper.metadata.title}</div>
              </TableCell>
              <TableCell>
                <div className="line-clamp-1">
                  {paper.metadata.authors.slice(0, 2).map(a => a.name).join(', ')}
                  {paper.metadata.authors.length > 2 && ' 等'}
                </div>
              </TableCell>
              <TableCell>{paper.metadata.year || '-'}</TableCell>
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
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onViewDetails(paper)}
                    className="flex items-center gap-1"
                  >
                    <Eye className="h-4 w-4" />
                    查看
                  </Button>
                  {isAuthenticated && (
                    existingPaperIds.has(paper.id) ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled
                            className="flex items-center gap-1 text-green-600"
                          >
                            <Check className="h-4 w-4" />
                            已在个人库
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>该论文已添加到您的个人论文库</p>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onCopyToUser(paper)}
                        className="flex items-center gap-1"
                      >
                        <Library className="h-4 w-4" />
                        添加到个人库
                      </Button>
                    )
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
