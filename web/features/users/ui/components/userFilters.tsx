'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, RotateCcw } from 'lucide-react';
import { UserRole, UserStatus } from '@/features/users/domain/models';

interface UserFiltersProps {
  searchKeyword: string;
  onSearchChange: (value: string) => void;
  selectedRole: UserRole | '';
  onRoleChange: (value: UserRole | '') => void;
  selectedStatus: UserStatus | '';
  onStatusChange: (value: UserStatus | '') => void;
  onReset: () => void;
}

// 角色选项
const roleOptions = [
  { value: '', label: '全部角色' },
  { value: UserRole.SYSTEM_ADMIN, label: '系统管理员' },
  { value: UserRole.LIBRARY_ADMIN, label: '管理员' },
  { value: UserRole.USER, label: '普通用户' },
];

// 状态选项
const statusOptions = [
  { value: '', label: '全部状态' },
  { value: UserStatus.ACTIVE, label: '活跃' },
  { value: UserStatus.INACTIVE, label: '非活跃' },
  { value: UserStatus.SUSPENDED, label: '暂停' },
  { value: UserStatus.DELETED, label: '已删除' },
];

export const UserFilters: React.FC<UserFiltersProps> = ({
  searchKeyword,
  onSearchChange,
  selectedRole,
  onRoleChange,
  selectedStatus,
  onStatusChange,
  onReset,
}) => {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="搜索用户名、昵称或邮箱..."
          value={searchKeyword}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>
      
      <div className="flex gap-2">
        <Select value={selectedRole || 'role-all'} onValueChange={(value: string) => onRoleChange(value === 'role-all' ? '' : value as UserRole)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="选择角色" />
          </SelectTrigger>
          <SelectContent>
            {roleOptions.map((option) => (
              <SelectItem key={`role-${option.value || 'role-all'}`} value={option.value || 'role-all'}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus || 'status-all'} onValueChange={(value: string) => onStatusChange(value === 'status-all' ? '' : value as UserStatus)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="选择状态" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={`status-${option.value || 'status-all'}`} value={option.value || 'status-all'}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" onClick={onReset} className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4" />
          重置
        </Button>
      </div>
    </div>
  );
};