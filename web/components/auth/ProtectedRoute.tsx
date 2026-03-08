'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/features/users/domain/models';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  fallback?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole = UserRole.SYSTEM_ADMIN,
  fallback,
}) => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();

  // 检查是否已认证
  if (!isAuthenticated || !user) {
    const defaultFallback = (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <div className="text-center space-y-2">
          <h2 className="text-lg font-semibold">需要登录</h2>
          <p className="text-muted-foreground">请先登录以访问此页面</p>
          <Button onClick={() => router.push('/')}>返回首页</Button>
        </div>
      </div>
    );

    return fallback || defaultFallback;
  }

  // 检查用户角色权限
  if (requiredRole && user.role !== requiredRole) {
    const defaultFallback = (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <div className="text-center space-y-2">
          <h2 className="text-lg font-semibold">权限不足</h2>
          <p className="text-muted-foreground">
            您的账户权限不足，无法访问用户管理页面。只有系统管理员才能访问此页面。
          </p>
          <Button onClick={() => router.push('/')}>返回首页</Button>
        </div>
      </div>
    );

    return fallback || defaultFallback;
  }

  return <>{children}</>;
};
