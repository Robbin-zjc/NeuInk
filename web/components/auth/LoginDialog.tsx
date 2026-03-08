'use client';

import * as React from 'react';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { LoginRequest } from '@/features/users/domain/models';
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

/**
 * 登录弹窗组件 - 纯UI组件
 * 
 * 职责说明：
 * - 只负责UI渲染和用户交互
 * - 不包含业务逻辑，所有登录逻辑通过AuthContext处理
 * - 显示错误、loading状态等UI反馈
 */
export function LoginDialog() {
  const { isOpen, isLoading, error, closeLoginModal, setError, executeSuccessCallback } = useLoginModal();
  const { login } = useAuth();
  
  // 表单状态
  const [formData, setFormData] = useState<LoginRequest>({
    username: '',
    password: '',
  });

  // 处理表单输入变化
  const handleInputChange = (field: keyof LoginRequest) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
    
    // 清除错误信息
    if (error) {
      setError(null);
    }
  };

  // 处理登录提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 基本验证
    if (!formData.username.trim() || !formData.password.trim()) {
      setError('请输入用户名和密码');
      return;
    }

    try {
      // 调用AuthContext的login方法
      await login(formData);
      
      // 登录成功，执行回调并关闭弹窗
      executeSuccessCallback();
      
      // 重置表单
      setFormData({ username: '', password: '' });
    } catch (err: any) {
      // 错误信息已经在AuthContext中处理，这里只需要显示
      setError(err.message || '登录失败，请重试');
    }
  };

  // 处理弹窗关闭
  const handleClose = () => {
    if (!isLoading) {
      closeLoginModal();
      // 重置表单和错误
      setFormData({ username: '', password: '' });
      setError(null);
    }
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSubmit(e as any);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[425px]" showCloseButton={!isLoading}>
        <DialogHeader>
          <DialogTitle>登录</DialogTitle>
          <DialogDescription>
            请输入您的用户名和密码进行登录
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">用户名</Label>
            <Input
              id="username"
              type="text"
              placeholder="请输入用户名"
              value={formData.username}
              onChange={handleInputChange('username')}
              disabled={isLoading}
              autoComplete="username"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input
              id="password"
              type="password"
              placeholder="请输入密码"
              value={formData.password}
              onChange={handleInputChange('password')}
              disabled={isLoading}
              autoComplete="current-password"
              onKeyDown={handleKeyDown}
              required
            />
          </div>
          
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              {error}
            </div>
          )}
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !formData.username.trim() || !formData.password.trim()}
            >
              {isLoading ? '登录中...' : '登录'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
