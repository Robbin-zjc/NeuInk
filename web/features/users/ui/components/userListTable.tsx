'use client';

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2, Shield, Key } from 'lucide-react';
import { User, UserRole, UserStatus } from '@/features/users/domain/models';

interface UserListTableProps {
  users: User[];
  onEditUser: (user: User) => void;
  onDeleteUser: (user: User) => void;
  onChangeUserRole: (user: User) => void;
  onResetPassword?: (user: User) => void;
  isLoading?: boolean;
}

// 角色显示映射
const roleLabels: Record<UserRole, string> = {
  [UserRole.SYSTEM_ADMIN]: '系统管理员',
  [UserRole.LIBRARY_ADMIN]: '管理员',
  [UserRole.USER]: '普通用户',
};

// 角色颜色映射
const roleColors: Record<UserRole, string> = {
  [UserRole.SYSTEM_ADMIN]: 'destructive',
  [UserRole.LIBRARY_ADMIN]: 'default',
  [UserRole.USER]: 'secondary',
};

// 状态显示映射
const statusLabels: Record<UserStatus, string> = {
  [UserStatus.ACTIVE]: '活跃',
  [UserStatus.INACTIVE]: '非活跃',
  [UserStatus.SUSPENDED]: '暂停',
  [UserStatus.DELETED]: '已删除',
};

// 状态颜色映射
const statusColors: Record<UserStatus, string> = {
  [UserStatus.ACTIVE]: 'default',
  [UserStatus.INACTIVE]: 'secondary',
  [UserStatus.SUSPENDED]: 'destructive',
  [UserStatus.DELETED]: 'outline',
};

export const UserListTable: React.FC<UserListTableProps> = ({
  users,
  onEditUser,
  onDeleteUser,
  onChangeUserRole,
  onResetPassword,
  isLoading = false,
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>用户名</TableHead>
            <TableHead>昵称</TableHead>
            <TableHead>邮箱</TableHead>
            <TableHead>机构</TableHead>
            <TableHead>角色</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>创建时间</TableHead>
            <TableHead>最后登录</TableHead>
            <TableHead className="w-[70px]">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8">
                加载中...
              </TableCell>
            </TableRow>
          ) : users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8">
                暂无用户数据
              </TableCell>
            </TableRow>
          ) : (
            users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.username}</TableCell>
                <TableCell>{user.profile.nickname}</TableCell>
                <TableCell>{user.email || '-'}</TableCell>
                <TableCell>{user.profile.organization || '-'}</TableCell>
                <TableCell>
                  <Badge variant={roleColors[user.role] as any}>
                    {roleLabels[user.role]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={statusColors[user.status] as any}>
                    {statusLabels[user.status]}
                  </Badge>
                </TableCell>
                <TableCell>{formatDate(user.created_at)}</TableCell>
                <TableCell>
                  {user.last_login_at ? formatDate(user.last_login_at) : '-'}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEditUser(user)}>
                        <Edit className="mr-2 h-4 w-4" />
                        编辑
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onChangeUserRole(user)}>
                        <Shield className="mr-2 h-4 w-4" />
                        修改角色
                      </DropdownMenuItem>
                      {onResetPassword && (
                        <DropdownMenuItem onClick={() => onResetPassword(user)}>
                          <Key className="mr-2 h-4 w-4" />
                          重置密码
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => onDeleteUser(user)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};