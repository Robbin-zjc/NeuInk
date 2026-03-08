'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const SettingsPage: React.FC = () => {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">设置页面 - 用户个人设置、偏好配置、安全选项等</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>界面设置</CardTitle>
          <CardDescription>
            应用当前使用拟物化设计风格，提供真实的触感和视觉体验
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium">当前主题:</span>
            <span className="text-sm text-muted-foreground">拟物化主题</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPage;