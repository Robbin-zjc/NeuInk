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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { User, UpdateUserRequest, UserRole, UserStatus } from '@/features/users/domain/models';

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onSubmit: (userId: string, userData: UpdateUserRequest) => void;
  isLoading?: boolean;
}

const roleOptions = [
  { value: UserRole.USER, label: '普通用户' },
  { value: UserRole.LIBRARY_ADMIN, label: '图书馆管理员' },
  { value: UserRole.SYSTEM_ADMIN, label: '系统管理员' },
];

const statusOptions = [
  { value: UserStatus.ACTIVE, label: '活跃' },
  { value: UserStatus.INACTIVE, label: '非活跃' },
  { value: UserStatus.SUSPENDED, label: '暂停' },
  { value: UserStatus.DELETED, label: '已删除' },
];

export const EditUserDialog: React.FC<EditUserDialogProps> = ({
  open,
  onOpenChange,
  user,
  onSubmit,
  isLoading = false,
}) => {
  const [formData, setFormData] = useState<UpdateUserRequest>({
    nickname: '',
    avatar_url: '',
    bio: '',
    organization: '',
    research_areas: [],
    homepage_url: '',
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof UpdateUserRequest, string>>>({});

  // 当用户数据变化时，更新表单数据
  useEffect(() => {
    if (user) {
      setFormData({
        nickname: user.profile.nickname || '',
        avatar_url: user.profile.avatar_url || '',
        bio: user.profile.bio || '',
        organization: user.profile.organization || '',
        research_areas: user.profile.research_areas || [],
        homepage_url: user.profile.homepage_url || '',
        role: user.role,
        status: user.status,
      });
      setErrors({});
    }
  }, [user]);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof UpdateUserRequest, string>> = {};

    if (!formData.nickname?.trim()) {
      newErrors.nickname = '昵称不能为空';
    } else if (formData.nickname.length < 1 || formData.nickname.length > 50) {
      newErrors.nickname = '昵称长度应在1-50字符之间';
    }

    if (formData.avatar_url && formData.avatar_url.length > 500) {
      newErrors.avatar_url = '头像URL长度不能超过500字符';
    }

    if (formData.bio && formData.bio.length > 1000) {
      newErrors.bio = '个人简介长度不能超过1000字符';
    }

    if (formData.organization && formData.organization.length > 100) {
      newErrors.organization = '机构名称长度不能超过100字符';
    }

    if (formData.homepage_url && formData.homepage_url.length > 500) {
      newErrors.homepage_url = '个人主页URL长度不能超过500字符';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user && validateForm()) {
      onSubmit(user.id, formData);
    }
  };

  const handleInputChange = (field: keyof UpdateUserRequest, value: string | UserRole | UserStatus | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // 清除该字段的错误信息
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleReset = () => {
    if (user) {
      setFormData({
        nickname: user.profile.nickname || '',
        avatar_url: user.profile.avatar_url || '',
        bio: user.profile.bio || '',
        organization: user.profile.organization || '',
        research_areas: user.profile.research_areas || [],
        homepage_url: user.profile.homepage_url || '',
        role: user.role,
        status: user.status,
      });
    }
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
          <DialogTitle>编辑用户信息</DialogTitle>
          <DialogDescription>
            修改用户的基本信息和权限设置。
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nickname">昵称 *</Label>
            <Input
              id="nickname"
              value={formData.nickname}
              onChange={(e) => handleInputChange('nickname', e.target.value)}
              placeholder="请输入昵称"
              disabled={isLoading}
            />
            {errors.nickname && (
              <p className="text-sm text-destructive">{errors.nickname}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="avatar_url">头像URL</Label>
            <Input
              id="avatar_url"
              value={formData.avatar_url}
              onChange={(e) => handleInputChange('avatar_url', e.target.value)}
              placeholder="请输入头像URL"
              disabled={isLoading}
            />
            {errors.avatar_url && (
              <p className="text-sm text-destructive">{errors.avatar_url}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">个人简介</Label>
            <textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              placeholder="请输入个人简介"
              className="w-full min-h-20 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 border rounded-md"
              disabled={isLoading}
            />
            {errors.bio && (
              <p className="text-sm text-destructive">{errors.bio}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="organization">机构</Label>
            <Input
              id="organization"
              value={formData.organization}
              onChange={(e) => handleInputChange('organization', e.target.value)}
              placeholder="请输入机构"
              disabled={isLoading}
            />
            {errors.organization && (
              <p className="text-sm text-destructive">{errors.organization}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="homepage_url">个人主页</Label>
            <Input
              id="homepage_url"
              value={formData.homepage_url}
              onChange={(e) => handleInputChange('homepage_url', e.target.value)}
              placeholder="请输入个人主页URL"
              disabled={isLoading}
            />
            {errors.homepage_url && (
              <p className="text-sm text-destructive">{errors.homepage_url}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="role">角色</Label>
              <Select
                value={formData.role}
                onValueChange={(value: string) => handleInputChange('role', value as UserRole)}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择角色" />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status">状态</Label>
              <Select
                value={formData.status}
                onValueChange={(value: string) => handleInputChange('status', value as UserStatus)}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
              {isLoading ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};