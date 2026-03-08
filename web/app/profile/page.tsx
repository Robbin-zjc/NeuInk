'use client';

import React from 'react';

const ProfilePage: React.FC = () => {
  return (
    <div className="flex flex-col h-full p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          个人信息
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          管理您的个人资料和账户设置
        </p>
      </div>

      <div className="flex-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-full mb-4">
            <svg className="w-8 h-8 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            个人信息管理
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            在这里您可以查看和编辑个人信息、管理账户设置、查看使用统计等。
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8 text-left max-w-2xl mx-auto">
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">👤 基本资料</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                编辑昵称、头像、个人简介等基本信息
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🔐 账户安全</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                修改密码、设置两步验证等安全选项
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">📊 使用统计</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                查看阅读时长、论文数量等使用数据
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">⚙️ 偏好设置</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                配置界面主题、语言、通知等个人偏好
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🏢 机构信息</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                设置所属机构、研究领域等专业信息
              </p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">🔗 社交链接</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                添加个人主页、社交媒体等链接
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;