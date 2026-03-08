'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { User } from '@/features/users/domain/models';

interface DeleteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  onConfirm: (userId: string) => void;
  isLoading?: boolean;
}

export const DeleteUserDialog: React.FC<DeleteUserDialogProps> = ({
  open,
  onOpenChange,
  user,
  onConfirm,
  isLoading = false,
}) => {
  const handleConfirm = () => {
    if (user) {
      onConfirm(user.id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            删除用户确认
          </DialogTitle>
          <DialogDescription>
            您确定要删除用户 "{user?.profile.nickname || user?.username}" 吗？
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <h4 className="font-semibold text-destructive mb-2">警告</h4>
            <ul className="text-sm text-destructive space-y-1">
              <li>• 此操作不可恢复</li>
              <li>• 用户的所有数据将被永久删除</li>
              <li>• 用户的论文、笔记等关联数据也会被删除</li>
              <li>• 如果该用户有重要数据，请先进行备份</li>
            </ul>
          </div>
          
          {user && (
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-semibold mb-2">用户信息</h4>
              <div className="text-sm space-y-1">
                <p><span className="font-medium">用户名:</span> {user.username}</p>
                <p><span className="font-medium">昵称:</span> {user.profile.nickname}</p>
                <p><span className="font-medium">邮箱:</span> {user.email || '未设置'}</p>
                <p><span className="font-medium">角色:</span> {user.role}</p>
                <p><span className="font-medium">创建时间:</span> {new Date(user.created_at).toLocaleDateString('zh-CN')}</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            取消
          </Button>
          <Button 
            type="button" 
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? '删除中...' : '确认删除'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};