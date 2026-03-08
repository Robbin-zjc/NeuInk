'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { User, UserRole, UpdateUserRoleRequest } from '@/features/users/domain/models';

interface ChangeUserRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSubmit: (userId: string, roleData: UpdateUserRoleRequest) => void;
  isLoading?: boolean;
}

const roleOptions = [
  { value: UserRole.USER, label: '普通用户', description: '只能查看和管理自己的论文' },
  { value: UserRole.LIBRARY_ADMIN, label: '图书馆管理员', description: '可以管理公共论文库' },
  { value: UserRole.SYSTEM_ADMIN, label: '系统管理员', description: '可以管理所有用户和系统设置' },
];

export const ChangeUserRoleDialog: React.FC<ChangeUserRoleDialogProps> = ({
  open,
  onOpenChange,
  user,
  onSubmit,
  isLoading = false,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.USER);

  // 当用户数据变化时，更新选中的角色
  useEffect(() => {
    if (user) {
      setSelectedRole(user.role);
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user && selectedRole !== user.role) {
      onSubmit(user.id, { role: selectedRole });
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && user) {
      setSelectedRole(user.role);
    }
    onOpenChange(isOpen);
  };

  const getCurrentRoleLabel = () => {
    const role = roleOptions.find(r => r.value === selectedRole);
    return role?.label || '';
  };

  const getCurrentRoleDescription = () => {
    const role = roleOptions.find(r => r.value === selectedRole);
    return role?.description || '';
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>修改用户角色</DialogTitle>
          <DialogDescription>
            修改用户 "{user?.profile.nickname || user?.username}" 的角色权限。
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role">用户角色</Label>
            <Select
              value={selectedRole}
              onValueChange={(value: string) => setSelectedRole(value as UserRole)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择角色" />
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex flex-col">
                      <span>{option.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {getCurrentRoleDescription()}
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
            >
              取消
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading || selectedRole === user?.role}
            >
              {isLoading ? '修改中...' : '确认修改'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};