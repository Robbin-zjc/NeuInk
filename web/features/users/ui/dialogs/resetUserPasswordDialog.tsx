'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User } from '@/features/users/domain/models';

interface ResetUserPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSubmit: (userId: string, passwordData: { new_password: string }) => void;
  isLoading?: boolean;
}

export const ResetUserPasswordDialog: React.FC<ResetUserPasswordDialogProps> = ({
  open,
  onOpenChange,
  user,
  onSubmit,
  isLoading = false,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ new_password?: string; confirm_password?: string }>({});

  const validateForm = (): boolean => {
    const newErrors: { new_password?: string; confirm_password?: string } = {};

    if (!newPassword.trim()) {
      newErrors.new_password = '新密码不能为空';
    } else if (newPassword.length < 6 || newPassword.length > 100) {
      newErrors.new_password = '密码长度应在6-100字符之间';
    }

    if (!confirmPassword.trim()) {
      newErrors.confirm_password = '确认密码不能为空';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirm_password = '两次输入的密码不一致';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm() && user) {
      onSubmit(user.id, { new_password: newPassword });
    }
  };

  const handleInputChange = (field: 'new_password' | 'confirm_password', value: string) => {
    if (field === 'new_password') {
      setNewPassword(value);
    } else {
      setConfirmPassword(value);
    }
    // 清除该字段的错误信息
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleReset = () => {
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      handleReset();
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>重置用户密码</DialogTitle>
          <DialogDescription>
            为用户 <span className="font-semibold">{user?.username}</span> 重置密码。
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new_password">新密码 *</Label>
            <Input
              id="new_password"
              type="text"
              value={newPassword}
              onChange={(e) => handleInputChange('new_password', e.target.value)}
              placeholder="请输入新密码"
              disabled={isLoading}
            />
            {errors.new_password && (
              <p className="text-sm text-destructive">{errors.new_password}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm_password">确认密码 *</Label>
            <Input
              id="confirm_password"
              type="text"
              value={confirmPassword}
              onChange={(e) => handleInputChange('confirm_password', e.target.value)}
              placeholder="请再次输入新密码"
              disabled={isLoading}
            />
            {errors.confirm_password && (
              <p className="text-sm text-destructive">{errors.confirm_password}</p>
            )}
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
            <Button type="submit" disabled={isLoading}>
              {isLoading ? '重置中...' : '重置密码'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};